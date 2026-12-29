"""Security alert and investigation models."""

import enum
from datetime import datetime, UTC
from typing import Optional, List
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
from sqlalchemy.dialects.postgresql import UUID
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel
from app.models.network import Severity, FlowClassification, Protocol


# Custom Enum that stores the name that matches our PostgreSQL enum
# When using native_enum=False in SQLAlchemy, the .name attribute is used for comparison
class AlertStatusStr(str, enum.Enum):
    """Security alert status with proper database mapping."""
    New = "New"
    Investigating = "Investigating"
    Resolved = "Resolved"
    Dismissed = "Dismissed"

    def __str__(self):
        return self.value


# Aliases for backward compatibility
AlertStatus = AlertStatusStr


# Custom Enum that stores the name that matches our PostgreSQL enum
class DetectionEngineStr(str, enum.Enum):
    """Detection engine types with proper database mapping."""
    AI_MODEL = "AI Model"
    SURICATA = "Suricata"
    ZEEK = "Zeek"
    HYBRID = "Hybrid"

    def __str__(self):
        return self.value


# Aliases for backward compatibility
DetectionEngine = DetectionEngineStr


class SecurityAlert(BaseModel):
    """Security alert record."""

    __tablename__ = "security_alerts"

    alert_id: Mapped[str] = mapped_column(String(50), unique=True, nullable=False, index=True)
    severity: Mapped[Severity] = mapped_column(
        Enum(Severity, native_enum=False),
        nullable=False,
        index=True,
    )
    attack_type: Mapped[FlowClassification] = mapped_column(
        Enum(FlowClassification, native_enum=False),
        nullable=False,
        index=True,
    )
    source_ip: Mapped[str] = mapped_column(String(45), nullable=False, index=True)
    destination_ip: Mapped[str] = mapped_column(String(45), nullable=False)
    source_port: Mapped[int] = mapped_column(Integer, nullable=False)
    destination_port: Mapped[int] = mapped_column(Integer, nullable=False)
    protocol: Mapped[Protocol] = mapped_column(
        Enum(Protocol, native_enum=False),
        nullable=False,
    )
    detection_engine: Mapped[DetectionEngine] = mapped_column(
        Enum(DetectionEngine, native_enum=False),
        nullable=False,
    )
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
    )
    status: Mapped[AlertStatus] = mapped_column(
        Enum(AlertStatus, native_enum=False),
        nullable=False,
        default=AlertStatus.New,
        index=True,
    )
    confidence: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    flow_id: Mapped[Optional[uuid4]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("network_flows.id"),
        nullable=True,
    )
    description: Mapped[str] = mapped_column(Text, nullable=False)
    is_demo: Mapped[bool] = mapped_column(default=False, nullable=False, index=True)

    # Relationships
    investigation_notes: Mapped[List["InvestigationNote"]] = relationship(
        back_populates="alert",
        cascade="all, delete-orphan",
    )
    flow: Mapped[Optional["NetworkFlow"]] = relationship()

    __table_args__ = (
        Index("ix_security_alerts_timestamp_desc", timestamp.desc()),
        Index("ix_security_alerts_status_severity", "status", "severity"),
        Index("ix_security_alerts_src_dst", "source_ip", "destination_ip"),
        Index("ix_security_alerts_demo_timestamp", "is_demo", "timestamp"),
    )

    def __repr__(self) -> str:
        return f"<SecurityAlert {self.alert_id} - {self.attack_type} ({self.severity})>"


class InvestigationNote(BaseModel):
    """Investigation note for an alert."""

    __tablename__ = "investigation_notes"

    alert_id: Mapped[uuid4] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("security_alerts.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    author: Mapped[str] = mapped_column(String(255), nullable=False)
    content: Mapped[str] = mapped_column(Text, nullable=False)
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        nullable=False,
    )

    # Relationships
    alert: Mapped["SecurityAlert"] = relationship(back_populates="investigation_notes")

    __table_args__ = (
        Index("ix_investigation_notes_alert_timestamp", "alert_id", "timestamp"),
    )

    def __repr__(self) -> str:
        return f"<InvestigationNote alert={self.alert_id} author={self.author}>"


class AlertStats(BaseModel):
    """Cached alert statistics."""

    __tablename__ = "alert_stats"

    time_bucket: Mapped[str] = mapped_column(String(10), nullable=False, index=True)
    total: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    critical: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    high: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    medium: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    low: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    resolved: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    is_demo: Mapped[bool] = mapped_column(default=False, nullable=False)

    __table_args__ = (
        Index("ix_alert_stats_bucket_demo", "time_bucket", "is_demo"),
    )