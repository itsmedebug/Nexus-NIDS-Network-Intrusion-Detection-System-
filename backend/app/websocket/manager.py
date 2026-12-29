"""WebSocket connection manager for real-time updates."""

import asyncio
import json
from datetime import datetime, UTC
from typing import Dict, Set, Optional, Any
from uuid import uuid4
from dataclasses import dataclass, field

from fastapi import WebSocket, WebSocketDisconnect
from loguru import logger


@dataclass
class Connection:
    """WebSocket connection info."""
    websocket: WebSocket
    client_id: str
    connected_at: datetime = field(default_factory=lambda: datetime.now(UTC))
    subscriptions: Set[str] = field(default_factory=set)
    metadata: Dict[str, Any] = field(default_factory=dict)


class ConnectionManager:
    """Manages WebSocket connections and broadcasting."""

    def __init__(self, max_connections: int = 1000):
        self.max_connections = max_connections
        self.active_connections: Dict[str, Connection] = {}
        self._lock = asyncio.Lock()
        self._heartbeat_task: Optional[asyncio.Task] = None

    async def connect(self, websocket: WebSocket, client_id: Optional[str] = None) -> str:
        """Accept new WebSocket connection."""
        await websocket.accept()

        async with self._lock:
            if len(self.active_connections) >= self.max_connections:
                await websocket.close(code=1013, reason="Server at capacity")
                raise ConnectionError("Maximum connections reached")

            conn_id = client_id or str(uuid4())
            connection = Connection(websocket=websocket, client_id=conn_id)
            self.active_connections[conn_id] = connection

            logger.info(f"Client {conn_id} connected. Total connections: {len(self.active_connections)}")

            # Start heartbeat if not running
            if self._heartbeat_task is None or self._heartbeat_task.done():
                self._heartbeat_task = asyncio.create_task(self._heartbeat())

            return conn_id

    async def disconnect(self, client_id: str) -> None:
        """Disconnect a client."""
        async with self._lock:
            if client_id in self.active_connections:
                connection = self.active_connections.pop(client_id)
                try:
                    await connection.websocket.close()
                except Exception:
                    pass
                logger.info(f"Client {client_id} disconnected. Total connections: {len(self.active_connections)}")

    async def send_personal_message(self, client_id: str, message: Dict[str, Any]) -> bool:
        """Send message to specific client."""
        if client_id not in self.active_connections:
            return False

        connection = self.active_connections[client_id]
        try:
            await connection.websocket.send_json(message)
            return True
        except Exception as e:
            logger.error(f"Error sending to {client_id}: {e}")
            await self.disconnect(client_id)
            return False

    async def broadcast(self, message: Dict[str, Any], subscription: Optional[str] = None) -> int:
        """Broadcast message to all connected clients or those with subscription."""
        if not self.active_connections:
            return 0

        sent = 0
        disconnected = []

        async with self._lock:
            connections = list(self.active_connections.values())

        for connection in connections:
            # Check subscription filter
            if subscription and subscription not in connection.subscriptions:
                continue

            try:
                await connection.websocket.send_json(message)
                sent += 1
            except Exception as e:
                logger.error(f"Error broadcasting to {connection.client_id}: {e}")
                disconnected.append(connection.client_id)

        # Clean up disconnected clients
        for client_id in disconnected:
            await self.disconnect(client_id)

        return sent

    async def subscribe(self, client_id: str, subscription: str) -> bool:
        """Subscribe client to a topic."""
        if client_id not in self.active_connections:
            return False

        self.active_connections[client_id].subscriptions.add(subscription)
        logger.debug(f"Client {client_id} subscribed to {subscription}")
        return True

    async def unsubscribe(self, client_id: str, subscription: str) -> bool:
        """Unsubscribe client from a topic."""
        if client_id not in self.active_connections:
            return False

        self.active_connections[client_id].subscriptions.discard(subscription)
        logger.debug(f"Client {client_id} unsubscribed from {subscription}")
        return True

    def get_connection_count(self) -> int:
        """Get number of active connections."""
        return len(self.active_connections)

    def get_subscription_count(self, subscription: str) -> int:
        """Get number of clients subscribed to a topic."""
        return sum(1 for c in self.active_connections.values() if subscription in c.subscriptions)

    async def _heartbeat(self) -> None:
        """Send periodic heartbeat to keep connections alive."""
        from app.core.config import settings
        interval = settings.WS_HEARTBEAT_INTERVAL

        while True:
            await asyncio.sleep(interval)

            if not self.active_connections:
                break

            heartbeat_msg = {
                "type": "heartbeat",
                "timestamp": datetime.now(UTC).isoformat(),
            }

            disconnected = []
            for client_id, connection in list(self.active_connections.items()):
                try:
                    await connection.websocket.send_json(heartbeat_msg)
                except Exception:
                    disconnected.append(client_id)

            for client_id in disconnected:
                await self.disconnect(client_id)

    async def shutdown(self) -> None:
        """Shutdown manager and close all connections."""
        if self._heartbeat_task:
            self._heartbeat_task.cancel()
            try:
                await self._heartbeat_task
            except asyncio.CancelledError:
                pass

        for client_id in list(self.active_connections.keys()):
            await self.disconnect(client_id)


# Global connection manager instance
ws_manager = ConnectionManager()


# Predefined subscription topics
class WSTopics:
    """WebSocket subscription topics."""
    FLOWS = "flows"
    ALERTS = "alerts"
    THREATS = "threats"
    TRAFFIC = "traffic"
    TOPOLOGY = "topology"
    MODELS = "models"
    SYSTEM = "system"
    ALL = "all"


async def websocket_endpoint(websocket: WebSocket, client_id: Optional[str] = None):
    """Main WebSocket endpoint handler."""
    conn_id = await ws_manager.connect(websocket, client_id)

    try:
        # Send welcome message
        await ws_manager.send_personal_message(conn_id, {
            "type": "connected",
            "client_id": conn_id,
            "timestamp": datetime.now(UTC).isoformat(),
            "available_topics": [
                WSTopics.FLOWS,
                WSTopics.ALERTS,
                WSTopics.THREATS,
                WSTopics.TRAFFIC,
                WSTopics.TOPOLOGY,
                WSTopics.MODELS,
                WSTopics.SYSTEM,
            ],
        })

        # Message handling loop
        while True:
            data = await websocket.receive_json()
            await handle_websocket_message(conn_id, data)

    except WebSocketDisconnect:
        logger.info(f"Client {conn_id} disconnected")
    except Exception as e:
        logger.error(f"WebSocket error for {conn_id}: {e}")
    finally:
        await ws_manager.disconnect(conn_id)


async def handle_websocket_message(client_id: str, message: Dict[str, Any]) -> None:
    """Handle incoming WebSocket message."""
    msg_type = message.get("type")

    if msg_type == "subscribe":
        topic = message.get("topic")
        if topic:
            await ws_manager.subscribe(client_id, topic)
            await ws_manager.send_personal_message(client_id, {
                "type": "subscribed",
                "topic": topic,
                "timestamp": datetime.now(UTC).isoformat(),
            })

    elif msg_type == "unsubscribe":
        topic = message.get("topic")
        if topic:
            await ws_manager.unsubscribe(client_id, topic)
            await ws_manager.send_personal_message(client_id, {
                "type": "unsubscribed",
                "topic": topic,
                "timestamp": datetime.now(UTC).isoformat(),
            })

    elif msg_type == "ping":
        await ws_manager.send_personal_message(client_id, {
            "type": "pong",
            "timestamp": datetime.now(UTC).isoformat(),
        })

    elif msg_type == "get_status":
        await ws_manager.send_personal_message(client_id, {
            "type": "status",
            "connections": ws_manager.get_connection_count(),
            "subscriptions": {
                topic: ws_manager.get_subscription_count(topic)
                for topic in [
                    WSTopics.FLOWS, WSTopics.ALERTS, WSTopics.THREATS,
                    WSTopics.TRAFFIC, WSTopics.TOPOLOGY, WSTopics.MODELS,
                    WSTopics.SYSTEM,
                ]
            },
            "timestamp": datetime.now(UTC).isoformat(),
        })


# Helper functions for broadcasting updates from other parts of the application
async def broadcast_new_flow(flow_data: Dict[str, Any]) -> int:
    """Broadcast new network flow to subscribers."""
    return await ws_manager.broadcast({
        "type": "new_flow",
        "data": flow_data,
        "timestamp": datetime.now(UTC).isoformat(),
    }, subscription=WSTopics.FLOWS)


async def broadcast_new_alert(alert_data: Dict[str, Any]) -> int:
    """Broadcast new alert to subscribers."""
    return await ws_manager.broadcast({
        "type": "new_alert",
        "data": alert_data,
        "timestamp": datetime.now(UTC).isoformat(),
    }, subscription=WSTopics.ALERTS)


async def broadcast_threat_detection(threat_data: Dict[str, Any]) -> int:
    """Broadcast threat detection to subscribers."""
    return await ws_manager.broadcast({
        "type": "threat_detected",
        "data": threat_data,
        "timestamp": datetime.now(UTC).isoformat(),
    }, subscription=WSTopics.THREATS)


async def broadcast_traffic_update(traffic_data: Dict[str, Any]) -> int:
    """Broadcast traffic update to subscribers."""
    return await ws_manager.broadcast({
        "type": "traffic_update",
        "data": traffic_data,
        "timestamp": datetime.now(UTC).isoformat(),
    }, subscription=WSTopics.TRAFFIC)


async def broadcast_topology_change(topology_data: Dict[str, Any]) -> int:
    """Broadcast topology change to subscribers."""
    return await ws_manager.broadcast({
        "type": "topology_update",
        "data": topology_data,
        "timestamp": datetime.now(UTC).isoformat(),
    }, subscription=WSTopics.TOPOLOGY)


async def broadcast_model_update(model_data: Dict[str, Any]) -> int:
    """Broadcast model update to subscribers."""
    return await ws_manager.broadcast({
        "type": "model_update",
        "data": model_data,
        "timestamp": datetime.now(UTC).isoformat(),
    }, subscription=WSTopics.MODELS)


async def broadcast_system_status(status_data: Dict[str, Any]) -> int:
    """Broadcast system status to subscribers."""
    return await ws_manager.broadcast({
        "type": "system_status",
        "data": status_data,
        "timestamp": datetime.now(UTC).isoformat(),
    }, subscription=WSTopics.SYSTEM)