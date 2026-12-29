"""Report and settings models."""

import enum
from datetime import datetime, UTC
from typing import Optional, Dict, Any
from uuid import uuid4

from sqlalchemy import (
    DateTime,
    Enum,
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
from app.models.network import Severity, FlowClassification


class ReportType(str, enum.Enum):
    """Report types."""
    NETWORK_ACTIVITY = "NetworkActivity"
    THREAT_DETECTION = "ThreatDetection"
    SECURITY_ALERTS = "SecurityAlerts"
    MODEL_PERFORMANCE = "ModelPerformance"
    INCIDENT_INVESTIGATION = "IncidentInvestigation"


class ReportStatus(str, enum.Enum):
    """Report generation status."""
    PENDING = "Pending"
    GENERATING = "Generating"
    COMPLETED = "Completed"
    FAILED = "Failed"


class ReportConfig(BaseModel):
    """Report configuration template."""

    __tablename__ = "report_configs"

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    report_type: Mapped[ReportType] = mapped_column(
        Enum(ReportType, native_enum=False),
        nullable=False,
    )
    description: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    is_default: Mapped[bool] = mapped_column(default=False, nullable=False)

    # Configuration stored as JSON
    config: Mapped[Dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)

    def __repr__(self) -> str:
        return f"<ReportConfig {self.name} ({self.report_type})>"


class Report(BaseModel):
    """Generated report record."""

    __tablename__ = "reports"

    name: Mapped[str] = mapped_column(String(255), nullable=False)
    report_type: Mapped[ReportType] = mapped_column(
        Enum(ReportType, native_enum=False),
        nullable=False,
    )
    config_id: Mapped[Optional[uuid4]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("report_configs.id"),
        nullable=True,
    )
    status: Mapped[ReportStatus] = mapped_column(
        Enum(ReportStatus, native_enum=False),
        nullable=False,
        default=ReportStatus.PENDING,
        index=True,
    )
    date_range_start: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )
    date_range_end: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
    )

    # Report data stored as JSON
    data: Mapped[Dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)

    # File path for exported reports
    file_path: Mapped[Optional[str]] = mapped_column(String(500), nullable=True)
    file_size: Mapped[Optional[int]] = mapped_column(Integer, nullable=True)

    error_message: Mapped[Optional[str]] = mapped_column(Text, nullable=True)
    generated_at: Mapped[Optional[datetime]] = mapped_column(
        DateTime(timezone=True),
        nullable=True,
    )

    __table_args__ = (
        Index("ix_reports_type_status", "report_type", "status"),
        Index("ix_reports_date_range", "date_range_start", "date_range_end"),
        Index("ix_reports_generated_desc", "generated_at"),
    )

    def __repr__(self) -> str:
        return f"<Report {self.name} ({self.report_type}) - {self.status}>"


class AppSettings(BaseModel):
    """Application settings (per-user or global)."""

    __tablename__ = "app_settings"

    user_id: Mapped[Optional[uuid4]] = mapped_column(
        UUID(as_uuid=True),
        nullable=True,
        index=True,
    )
    key: Mapped[str] = mapped_column(String(100), nullable=False, index=True)
    value: Mapped[Dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)

    __table_args__ = (
        Index("ix_app_settings_user_key", "user_id", "key", unique=True),
    )

    def __repr__(self) -> str:
        return f"<AppSettings user={self.user_id} key={self.key}>"