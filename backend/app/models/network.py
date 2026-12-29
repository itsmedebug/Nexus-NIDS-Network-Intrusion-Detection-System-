"""Network flow and traffic models."""

import enum
from datetime import datetime, UTC
from typing import Optional
from uuid import uuid4

from sqlalchemy import (
    DateTime,
    Enum,
    Float,
    Index,
    Integer,
    String,
    Text,
    func,
)
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import BaseModel


class Protocol(str, enum.Enum):
    """Network protocol types."""
    TCP = "TCP"
    UDP = "UDP"
    ICMP = "ICMP"
    OTHER = "OTHER"


# Custom Enum that stores the name that matches our PostgreSQL enum
# When using native_enum=False in SQLAlchemy, the .name attribute is used for comparison
class FlowClassificationStr(str, enum.Enum):
    """Flow classification categories with proper database mapping."""
    Benign = "Benign"
    Dos = "DoS"
    Ddos = "DDoS"
    PortScan = "PortScan"
    BruteForce = "BruteForce"
    Botnet = "Botnet"
    WebAttack = "WebAttack"
    Infiltration = "Infiltration"

    def __str__(self):
        return self.value


class SeverityStr(str, enum.Enum):
    """Severity levels with proper database mapping."""
    Critical = "Critical"
    High = "High"
    Medium = "Medium"
    Low = "Low"

    def __str__(self):
        return self.value


# Aliases for backward compatibility
FlowClassification = FlowClassificationStr
Severity = SeverityStr


class NetworkFlow(BaseModel):
    """Network flow record."""

    __tablename__ = "network_flows"

    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
    )
    source_ip: Mapped[str] = mapped_column(String(45), nullable=False, index=True)
    destination_ip: Mapped[str] = mapped_column(String(45), nullable=False, index=True)
    source_port: Mapped[int] = mapped_column(Integer, nullable=False)
    destination_port: Mapped[int] = mapped_column(Integer, nullable=False)
    protocol: Mapped[Protocol] = mapped_column(
        Enum(Protocol, native_enum=False),
        nullable=False,
    )
    packet_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    byte_count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    flow_duration: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    flow_bytes_per_second: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    flow_packets_per_second: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    packet_length_mean: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    packet_length_std: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    classification: Mapped[FlowClassification] = mapped_column(
        Enum(FlowClassification, native_enum=False),
        nullable=False,
        default=FlowClassification.Benign,
        index=True,
    )
    severity: Mapped[Severity] = mapped_column(
        Enum(Severity, native_enum=False),
        nullable=False,
        default=Severity.Low,
        index=True,
    )
    confidence: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    is_demo: Mapped[bool] = mapped_column(default=False, nullable=False, index=True)

    __table_args__ = (
        Index("ix_network_flows_timestamp_desc", timestamp.desc()),
        Index("ix_network_flows_src_dst", "source_ip", "destination_ip"),
        Index("ix_network_flows_class_sev", "classification", "severity"),
        Index("ix_network_flows_demo_timestamp", "is_demo", "timestamp"),
    )

    def __repr__(self) -> str:
        return f"<NetworkFlow {self.source_ip}:{self.source_port} -> {self.destination_ip}:{self.destination_port} ({self.classification})>"


class TrafficDataPoint(BaseModel):
    """Aggregated traffic data point for charts."""

    __tablename__ = "traffic_data_points"

    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
    )
    incoming: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    outgoing: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    normal: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    suspicious: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    time_bucket: Mapped[str] = mapped_column(String(10), nullable=False, index=True)  # e.g., "1h", "6h", "24h"
    is_demo: Mapped[bool] = mapped_column(default=False, nullable=False)

    __table_args__ = (
        Index("ix_traffic_timestamp_bucket", "timestamp", "time_bucket"),
        Index("ix_traffic_demo_bucket", "is_demo", "time_bucket"),
    )


class ThreatDistribution(BaseModel):
    """Threat distribution statistics."""

    __tablename__ = "threat_distributions"

    category: Mapped[FlowClassification] = mapped_column(
        Enum(FlowClassification, native_enum=False),
        nullable=False,
        index=True,
    )
    count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    percentage: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    time_bucket: Mapped[str] = mapped_column(String(10), nullable=False, index=True)
    is_demo: Mapped[bool] = mapped_column(default=False, nullable=False)

    __table_args__ = (
        Index("ix_threat_dist_bucket", "time_bucket", "category"),
    )


class TopEntity(BaseModel):
    """Top entities (IPs, ports, etc.) statistics."""

    __tablename__ = "top_entities"

    entity_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)  # "source_ip", "dest_ip", "port"
    value: Mapped[str] = mapped_column(String(255), nullable=False, index=True)
    count: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    percentage: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    time_bucket: Mapped[str] = mapped_column(String(10), nullable=False, index=True)
    is_demo: Mapped[bool] = mapped_column(default=False, nullable=False)

    __table_args__ = (
        Index("ix_top_entity_type_bucket", "entity_type", "time_bucket"),
    )


class NetworkEvent(BaseModel):
    """Network event record."""

    __tablename__ = "network_events"

    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
    )
    event_type: Mapped[str] = mapped_column(String(50), nullable=False, index=True)  # connection, alert, anomaly, scan, blocked
    source_ip: Mapped[str] = mapped_column(String(45), nullable=False, index=True)
    destination_ip: Mapped[str] = mapped_column(String(45), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    severity: Mapped[Severity] = mapped_column(
        Enum(Severity, native_enum=False),
        nullable=False,
        index=True,
    )
    is_demo: Mapped[bool] = mapped_column(default=False, nullable=False, index=True)

    __table_args__ = (
        Index("ix_network_events_timestamp_desc", timestamp.desc()),
        Index("ix_network_events_type_severity", "event_type", "severity"),
    )