"""ML model and detection models."""

import enum
import json
from datetime import datetime, UTC
from typing import Optional, List, Dict, Any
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
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.models.base import BaseModel
from app.models.network import Severity, FlowClassification


# Custom Enum that stores the name that matches our PostgreSQL enum
# When using native_enum=False in SQLAlchemy, the .name attribute is used for comparison
class ModelTypeStr(str, enum.Enum):
    """ML model types with proper database mapping."""
    RandomForest = "RandomForest"
    XGBoost = "XGBoost"
    MLP = "MLP"

    def __str__(self):
        return self.value


class ModelStatusStr(str, enum.Enum):
    """ML model status with proper database mapping."""
    Active = "Active"
    Training = "Training"
    Inactive = "Inactive"
    Error = "Error"

    def __str__(self):
        return self.value


# Aliases for backward compatibility
ModelType = ModelTypeStr
ModelStatus = ModelStatusStr


class ModelInfo(BaseModel):
    """ML model information."""

    __tablename__ = "model_info"

    model_type: Mapped[ModelType] = mapped_column(
        Enum(ModelType, native_enum=False),
        nullable=False,
        unique=True,
        index=True,
    )
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    version: Mapped[str] = mapped_column(String(50), nullable=False)
    status: Mapped[ModelStatus] = mapped_column(
        Enum(ModelStatus, native_enum=False),
        nullable=False,
        default=ModelStatus.Inactive,
        index=True,
    )
    last_updated: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )
    accuracy: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    precision: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    recall: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    f1_score: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    false_positive_rate: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    training_duration: Mapped[int] = mapped_column(Integer, nullable=False, default=0)  # seconds
    is_demo: Mapped[bool] = mapped_column(default=False, nullable=False)

    # Relationships
    performance: Mapped[Optional["ModelPerformance"]] = relationship(
        back_populates="model",
        cascade="all, delete-orphan",
    )
    detection_results: Mapped[List["DetectionResult"]] = relationship(
        back_populates="model",
        cascade="all, delete-orphan",
    )

    def __repr__(self) -> str:
        return f"<ModelInfo {self.name} v{self.version} ({self.status.value})>"


class ModelPerformance(BaseModel):
    """ML model performance metrics."""

    __tablename__ = "model_performance"

    model_id: Mapped[uuid4] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("model_info.id", ondelete="CASCADE"),
        nullable=False,
        unique=True,
        index=True,
    )

    # Overall metrics
    accuracy: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    precision: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    recall: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    f1_score: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    false_positive_rate: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    training_duration: Mapped[int] = mapped_column(Integer, nullable=False, default=0)

    # Confusion matrix stored as JSON
    confusion_matrix: Mapped[Dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)

    # Per-class metrics stored as JSON
    per_class_metrics: Mapped[Dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)

    # Training history stored as JSON
    training_history: Mapped[Dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)

    # Relationships
    model: Mapped["ModelInfo"] = relationship(back_populates="performance")

    def __repr__(self) -> str:
        return f"<ModelPerformance model={self.model_id} acc={self.accuracy:.3f}>"


class DetectionResult(BaseModel):
    """ML detection result."""

    __tablename__ = "detection_results"

    model_id: Mapped[uuid4] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("model_info.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    flow_id: Mapped[Optional[uuid4]] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("network_flows.id"),
        nullable=True,
    )
    timestamp: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        nullable=False,
        index=True,
    )
    prediction: Mapped[FlowClassification] = mapped_column(
        Enum(FlowClassification, native_enum=False),
        nullable=False,
        index=True,
    )
    confidence: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    severity: Mapped[Severity] = mapped_column(
        Enum(Severity, native_enum=False),
        nullable=False,
        index=True,
    )
    is_demo: Mapped[bool] = mapped_column(default=False, nullable=False, index=True)

    # Feature importance stored as JSON
    features: Mapped[Dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)

    # Raw flow features for debugging
    flow_features: Mapped[Dict[str, Any]] = mapped_column(JSONB, nullable=False, default=dict)

    # Relationships
    model: Mapped["ModelInfo"] = relationship(back_populates="detection_results")
    flow: Mapped[Optional["NetworkFlow"]] = relationship()

    __table_args__ = (
        Index("ix_detection_results_timestamp_desc", timestamp.desc()),
        Index("ix_detection_results_pred_severity", "prediction", "severity"),
        Index("ix_detection_results_demo_timestamp", "is_demo", "timestamp"),
    )

    def __repr__(self) -> str:
        return f"<DetectionResult {self.prediction} ({self.confidence:.2f})>"

class FeatureImportance(BaseModel):
    """Feature importance for a model."""

    __tablename__ = "feature_importance"

    model_id: Mapped[uuid4] = mapped_column(
        UUID(as_uuid=True),
        ForeignKey("model_info.id", ondelete="CASCADE"),
        nullable=False,
        index=True,
    )
    feature_name: Mapped[str] = mapped_column(String(255), nullable=False)
    importance: Mapped[float] = mapped_column(Float, nullable=False)
    rank: Mapped[int] = mapped_column(Integer, nullable=False)

    __table_args__ = (
        Index("ix_feature_importance_model_rank", "model_id", "rank"),
    )