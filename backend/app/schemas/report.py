"""Report and settings schemas."""

from datetime import datetime
from typing import Optional, Dict, Any, List, Literal
from uuid import UUID
from pydantic import BaseModel, Field, ConfigDict


ReportType = Literal[
    "NetworkActivity", "ThreatDetection", "SecurityAlerts", "ModelPerformance", "IncidentInvestigation"
]
ReportStatus = Literal["Pending", "Generating", "Completed", "Failed"]


class ReportConfigBase(BaseModel):
    """Base report config schema."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    name: str
    report_type: ReportType = Field(alias="reportType")
    description: Optional[str] = None
    is_default: bool = Field(default=False, alias="isDefault")
    config: Dict[str, Any] = Field(default={})


class ReportConfig(ReportConfigBase):
    """Report config with ID."""
    id: UUID
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    updated_at: Optional[datetime] = Field(default=None, alias="updatedAt")


class ReportConfigCreate(ReportConfigBase):
    """Schema for creating report config."""
    pass


class ReportBase(BaseModel):
    """Base report schema."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    name: str
    report_type: ReportType = Field(alias="reportType")
    config_id: Optional[UUID] = Field(default=None, alias="configId")
    status: ReportStatus
    date_range_start: datetime = Field(alias="dateRangeStart")
    date_range_end: datetime = Field(alias="dateRangeEnd")
    data: Dict[str, Any] = Field(default={})
    file_path: Optional[str] = Field(default=None, alias="filePath")
    file_size: Optional[int] = Field(default=None, alias="fileSize")
    error_message: Optional[str] = Field(default=None, alias="errorMessage")
    generated_at: Optional[datetime] = Field(default=None, alias="generatedAt")


class Report(ReportBase):
    """Report with ID."""
    id: UUID
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    updated_at: Optional[datetime] = Field(default=None, alias="updatedAt")


class ReportCreate(BaseModel):
    """Schema for creating a report."""
    name: str
    report_type: ReportType = Field(alias="reportType")
    config_id: Optional[UUID] = Field(default=None, alias="configId")
    date_range_start: datetime = Field(alias="dateRangeStart")
    date_range_end: datetime = Field(alias="dateRangeEnd")
    config: Optional[Dict[str, Any]] = None


class ReportData(BaseModel):
    """Report data structure matching frontend."""
    model_config = ConfigDict(populate_by_name=True)

    summary: Dict[str, int]
    threat_distribution: List[Dict[str, Any]] = Field(alias="threatDistribution")
    traffic_summary: List[Dict[str, Any]] = Field(alias="trafficSummary")
    model_performance_summary: List[Dict[str, Any]] = Field(alias="modelPerformanceSummary")
    alerts: List[Dict[str, Any]]
    generated_at: datetime = Field(alias="generatedAt")


class AppSettingsSchema(BaseModel):
    """Application settings schema matching frontend."""
    model_config = ConfigDict(populate_by_name=True)

    general: Dict[str, Any]
    appearance: Dict[str, Any]
    monitoring: Dict[str, Any]
    alerts: Dict[str, Any]
    detection: Dict[str, Any]


class AppSettingsUpdate(BaseModel):
    """Schema for updating app settings."""
    general: Optional[Dict[str, Any]] = None
    appearance: Optional[Dict[str, Any]] = None
    monitoring: Optional[Dict[str, Any]] = None
    alerts: Optional[Dict[str, Any]] = None
    detection: Optional[Dict[str, Any]] = None