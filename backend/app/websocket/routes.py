"""WebSocket API routes."""

from typing import Optional
from fastapi import APIRouter, WebSocket, Query, Depends
from fastapi.websockets import WebSocketDisconnect

from app.core.security import decode_access_token
from app.websocket.manager import websocket_endpoint, ws_manager, WSTopics


router = APIRouter(prefix="/ws", tags=["WebSocket"])


@router.websocket("")
async def websocket_route(
    websocket: WebSocket,
    token: Optional[str] = Query(None),
    client_id: Optional[str] = Query(None),
):
    """WebSocket endpoint for real-time updates."""
    # Optional: Validate token for authenticated connections
    user = None
    if token:
        payload = decode_access_token(token)
        if payload:
            user = {"id": payload.sub, "email": payload.email, "role": payload.role}

    # Pass user info via websocket state
    websocket.state.user = user

    await websocket_endpoint(websocket, client_id)


@router.get("/stats")
async def get_websocket_stats():
    """Get WebSocket connection statistics."""
    return {
        "active_connections": ws_manager.get_connection_count(),
        "subscriptions": {
            "flows": ws_manager.get_subscription_count(WSTopics.FLOWS),
            "alerts": ws_manager.get_subscription_count(WSTopics.ALERTS),
            "threats": ws_manager.get_subscription_count(WSTopics.THREATS),
            "traffic": ws_manager.get_subscription_count(WSTopics.TRAFFIC),
            "topology": ws_manager.get_subscription_count(WSTopics.TOPOLOGY),
            "models": ws_manager.get_subscription_count(WSTopics.MODELS),
            "system": ws_manager.get_subscription_count(WSTopics.SYSTEM),
        },
        "max_connections": ws_manager.max_connections,
    }