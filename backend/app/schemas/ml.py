"""ML model and detection schemas."""

from datetime import datetime
from typing import Optional, List, Dict, Any, Literal
from uuid import UUID
from pydantic import BaseModel, Field, ConfigDict


ModelType = Literal["RandomForest", "XGBoost", "MLP"]
ModelStatus = Literal["Active", "Training", "Inactive", "Error"]
Severity = Literal["Critical", "High", "Medium", "Low"]
FlowClassification = Literal[
    "Benign", "DoS", "DDoS", "PortScan", "BruteForce", "Botnet", "WebAttack", "Infiltration"
]


class ModelInfoBase(BaseModel):
    """Base model info schema."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    model_type: ModelType = Field(alias="modelType")
    name: str
    version: str
    status: ModelStatus
    last_updated: datetime = Field(alias="lastUpdated")
    accuracy: float
    precision: float
    recall: float
    f1_score: float = Field(alias="f1Score")
    false_positive_rate: float = Field(alias="falsePositiveRate")
    training_duration: int = Field(alias="trainingDuration")
    is_demo: bool = Field(default=False, alias="isDemo")


class ModelInfo(ModelInfoBase):
    """Model info with ID."""
    id: UUID
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    updated_at: Optional[datetime] = Field(default=None, alias="updatedAt")


class ModelPerformance(BaseModel):
    """Model performance metrics."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    model_id: UUID = Field(alias="modelId")
    accuracy: float
    precision: float
    recall: float
    f1_score: float = Field(alias="f1Score")
    false_positive_rate: float = Field(alias="falsePositiveRate")
    training_duration: int = Field(alias="trainingDuration")
    confusion_matrix: Dict[str, Any] = Field(alias="confusionMatrix")
    per_class_metrics: Dict[str, Any] = Field(alias="perClassMetrics")
    training_history: Dict[str, Any] = Field(alias="trainingHistory")


class FeatureImportance(BaseModel):
    """Feature importance for a model."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: UUID
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    updated_at: Optional[datetime] = Field(default=None, alias="updatedAt")
    model_id: UUID = Field(alias="modelId")
    feature_name: str = Field(alias="featureName")
    importance: float
    rank: int


class DetectionResultBase(BaseModel):
    """Base detection result schema."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    model_id: UUID = Field(alias="modelId")
    flow_id: Optional[UUID] = Field(default=None, alias="flowId")
    timestamp: datetime
    prediction: FlowClassification
    confidence: float
    severity: Severity
    is_demo: bool = Field(default=False, alias="isDemo")
    features: List[FeatureImportance]
    flow_features: Dict[str, Any] = Field(default={}, alias="flowFeatures")


class DetectionResult(DetectionResultBase):
    """Detection result with ID."""
    id: UUID
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    updated_at: Optional[datetime] = Field(default=None, alias="updatedAt")


class ThreatAnalysisOverview(BaseModel):
    """Threat analysis overview for a specific detection."""
    model_config = ConfigDict(populate_by_name=True)

    detection: DetectionResult
    model: ModelInfo
    related_flows: List[Dict[str, Any]] = Field(default=[], alias="relatedFlows")
    similar_threats: List[DetectionResult] = Field(default=[], alias="similarThreats")


class ModelComparison(BaseModel):
    """Model comparison data."""
    model_config = ConfigDict(populate_by_name=True)

    model: str
    model_type: ModelType = Field(alias="modelType")
    accuracy: float
    precision: float
    recall: float
    f1_score: float = Field(alias="f1Score")
    false_positive_rate: float = Field(alias="falsePositiveRate")
    training_time: int = Field(alias="trainingTime")