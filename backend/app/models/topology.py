"""Network topology models."""

import enum
import uuid
from datetime import datetime, UTC
from typing import Optional, Dict, Any
from uuid import uuid4

from sqlalchemy import (
    DateTime,
    Enum,
    Float,
    ForeignKey,
    Index,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import JSONB, UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import BaseModel


class NodeType(str, enum.Enum):
    """Network node types."""
    GATEWAY = "gateway"
    ROUTER = "router"
    FIREWALL = "firewall"
    SERVER = "server"
    DATABASE = "database"
    DNS = "dns"
    WORKSTATION = "workstation"
    SUSPICIOUS = "suspicious"


class NodeStatus(str, enum.Enum):
    """Network node status."""
    NORMAL = "normal"
    WARNING = "warning"
    SUSPICIOUS = "suspicious"
    CRITICAL = "critical"


class NetworkNode(BaseModel):
    """Network topology node."""

    __tablename__ = "network_nodes"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
        unique=True,
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
    label: Mapped[str] = mapped_column(String(255), nullable=False)
    node_type: Mapped[NodeType] = mapped_column(
        Enum(NodeType, native_enum=False),
        nullable=False,
        index=True,
    )
    status: Mapped[NodeStatus] = mapped_column(
        Enum(NodeStatus, native_enum=False),
        nullable=False,
        default=NodeStatus.NORMAL,
        index=True,
    )
    ip: Mapped[str] = mapped_column(String(45), nullable=False, unique=True, index=True)
    hostname: Mapped[str] = mapped_column(String(255), nullable=False)
    traffic_volume: Mapped[int] = mapped_column(Integer, nullable=False, default=0)  # bytes
    threat_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    last_activity: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    position_x: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    position_y: Mapped[Optional[float]] = mapped_column(Float, nullable=True)
    is_demo: Mapped[bool] = mapped_column(default=False, nullable=False, index=True)

    # Additional metadata
    node_metadata: Mapped[Dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)

    __table_args__ = (
        Index("ix_network_nodes_type_status", "node_type", "status"),
        Index("ix_network_nodes_demo", "is_demo"),
    )

    def __repr__(self) -> str:
        return f"<NetworkNode {self.label} ({self.node_type})>"


class NetworkEdge(BaseModel):
    """Network topology edge."""

    __tablename__ = "network_edges"

    id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        primary_key=True,
        default=uuid4,
        unique=True,
        nullable=False,
    )
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
    source_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("network_nodes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    target_id: Mapped[uuid.UUID] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("network_nodes.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    protocol: Mapped[str] = mapped_column(String(10), nullable=False)  # TCP, UDP, ICMP, etc.
    traffic_volume: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_suspicious: Mapped[bool] = mapped_column(default=False, nullable=False, index=True)
    edge_label: Mapped[Optional[str]] = mapped_column(String(100), nullable=True)
    is_demo: Mapped[bool] = mapped_column(default=False, nullable=False, index=True)

    # Additional metadata
    edge_metadata: Mapped[Dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)

    __table_args__ = (
        Index("ix_network_edges_source_target", "source_id", "target_id"),
        Index("ix_network_edges_suspicious", "is_suspicious"),
        Index("ix_network_edges_demo", "is_demo"),
    )

    def __repr__(self) -> str:
        return f"<NetworkEdge {self.source_id} -> {self.target_id} ({self.protocol})>"