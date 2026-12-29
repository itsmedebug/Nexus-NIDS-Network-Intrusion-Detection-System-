"""Database models package - exports all models."""

from app.models.base import Base, BaseModel, UUIDMixin, TimestampMixin
from app.models.network import (
    NetworkFlow,
    TrafficDataPoint,
    ThreatDistribution,
    TopEntity,
    NetworkEvent,
    Protocol,
    FlowClassification,
    Severity,
)
from app.models.alert import (
    SecurityAlert,
    InvestigationNote,
    AlertStats,
    AlertStatus,
    DetectionEngine,
)
from app.models.ml import (
    ModelInfo,
    ModelPerformance,
    DetectionResult,
    FeatureImportance,
    ModelType,
    ModelStatus,
)
from app.models.dataset import (
    Dataset,
    DatasetPreview,
    ValidationStatus,
)
from app.models.topology import (
    NetworkNode,
    NetworkEdge,
    NodeType,
    NodeStatus,
)
from app.models.report import (
    ReportConfig,
    Report,
    AppSettings,
    ReportType,
    ReportStatus,
)
from app.models.user import (
    User,
    RefreshToken,
    APIKey,
    UserRole,
)

__all__ = [
    # Base
    "Base",
    "BaseModel",
    "UUIDMixin",
    "TimestampMixin",
    # Network
    "NetworkFlow",
    "TrafficDataPoint",
    "ThreatDistribution",
    "TopEntity",
    "NetworkEvent",
    "Protocol",
    "FlowClassification",
    "Severity",
    # Alert
    "SecurityAlert",
    "InvestigationNote",
    "AlertStats",
    "AlertStatus",
    "DetectionEngine",
    # ML
    "ModelInfo",
    "ModelPerformance",
    "DetectionResult",
    "FeatureImportance",
    "ModelType",
    "ModelStatus",
    # Dataset
    "Dataset",
    "DatasetPreview",
    "ValidationStatus",
    # Topology
    "NetworkNode",
    "NetworkEdge",
    "NodeType",
    "NodeStatus",
    # Report
    "ReportConfig",
    "Report",
    "AppSettings",
    "ReportType",
    "ReportStatus",
    # User
    "User",
    "RefreshToken",
    "APIKey",
    "UserRole",
]