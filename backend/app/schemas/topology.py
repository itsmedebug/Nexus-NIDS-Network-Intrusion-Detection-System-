"""Network topology schemas."""

from datetime import datetime
from typing import Optional, Dict, Any, Literal
from uuid import UUID
from pydantic import BaseModel, Field, ConfigDict


NodeType = Literal["gateway", "router", "firewall", "server", "database", "dns", "workstation", "suspicious"]
NodeStatus = Literal["normal", "warning", "suspicious", "critical"]
Protocol = Literal["TCP", "UDP", "ICMP", "OTHER"]


class NetworkNodeBase(BaseModel):
    """Base network node schema."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    label: str
    node_type: NodeType = Field(alias="nodeType")
    status: NodeStatus
    ip: str
    hostname: str
    traffic_volume: int = Field(alias="trafficVolume")
    threat_count: int = Field(alias="threatCount")
    last_activity: datetime = Field(alias="lastActivity")
    position_x: Optional[float] = Field(default=None, alias="positionX")
    position_y: Optional[float] = Field(default=None, alias="positionY")
    is_demo: bool = Field(default=False, alias="isDemo")
    node_metadata: Dict[str, Any] = Field(default_factory=dict, alias="nodeMetadata")


class NetworkNode(NetworkNodeBase):
    """Network node with ID."""
    id: UUID
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    updated_at: Optional[datetime] = Field(default=None, alias="updatedAt")


class NetworkEdgeBase(BaseModel):
    """Base network edge schema."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    source_id: UUID = Field(alias="sourceId")
    target_id: UUID = Field(alias="targetId")
    protocol: Protocol
    traffic_volume: int = Field(alias="trafficVolume")
    is_suspicious: bool = Field(default=False, alias="isSuspicious")
    edge_label: Optional[str] = Field(default=None, alias="edgeLabel")
    is_demo: bool = Field(default=False, alias="isDemo")
    edge_metadata: Dict[str, Any] = Field(default_factory=dict, alias="edgeMetadata")


class NetworkEdge(NetworkEdgeBase):
    """Network edge with ID."""
    id: UUID
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    updated_at: Optional[datetime] = Field(default=None, alias="updatedAt")


class TopologyData(BaseModel):
    """Complete topology data for React Flow."""
    model_config = ConfigDict(populate_by_name=True)

    nodes: list[NetworkNode]
    edges: list[NetworkEdge]


class NodeDetail(BaseModel):
    """Detailed node information for side panel."""
    model_config = ConfigDict(populate_by_name=True)

    node: NetworkNode
    connections: list[NetworkEdge]
    recent_alerts: list[Dict[str, Any]] = Field(default=[], alias="recentAlerts")
    traffic_history: list[Dict[str, Any]] = Field(default=[], alias="trafficHistory")