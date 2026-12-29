"""Security alert and investigation schemas."""

from datetime import datetime
from typing import Optional, List, Literal
from uuid import UUID
from pydantic import BaseModel, Field, ConfigDict


AlertStatus = Literal["New", "Investigating", "Resolved", "Dismissed"]
DetectionEngine = Literal["AI Model", "Suricata", "Zeek", "Hybrid"]
Severity = Literal["Critical", "High", "Medium", "Low"]
FlowClassification = Literal[
    "Benign", "DoS", "DDoS", "PortScan", "BruteForce", "Botnet", "WebAttack", "Infiltration"
]
Protocol = Literal["TCP", "UDP", "ICMP", "OTHER"]


class InvestigationNoteBase(BaseModel):
    """Base investigation note schema."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    author: str
    content: str


class InvestigationNote(InvestigationNoteBase):
    """Investigation note with ID."""
    id: UUID
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    updated_at: Optional[datetime] = Field(default=None, alias="updatedAt")
    alert_id: UUID = Field(alias="alertId")
    timestamp: datetime


class InvestigationNoteCreate(InvestigationNoteBase):
    """Schema for creating investigation note."""
    pass


class SecurityAlertBase(BaseModel):
    """Base security alert schema."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    alert_id: str = Field(alias="alertId")
    severity: Severity
    attack_type: FlowClassification = Field(alias="attackType")
    source_ip: str = Field(alias="sourceIp")
    destination_ip: str = Field(alias="destinationIp")
    source_port: int = Field(alias="sourcePort")
    destination_port: int = Field(alias="destinationPort")
    protocol: Protocol
    detection_engine: DetectionEngine = Field(alias="detectionEngine")
    timestamp: datetime
    status: AlertStatus
    confidence: float
    flow_id: Optional[UUID] = Field(default=None, alias="flowId")
    description: str
    is_demo: bool = Field(default=False, alias="isDemo")


class SecurityAlert(SecurityAlertBase):
    """Security alert with ID and relationships."""
    id: UUID
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    updated_at: Optional[datetime] = Field(default=None, alias="updatedAt")
    investigation_notes: List[InvestigationNote] = Field(default=[], alias="investigationNotes")
    related_alerts: List[str] = Field(default=[], alias="relatedAlerts")


class SecurityAlertCreate(SecurityAlertBase):
    """Schema for creating security alert."""
    pass


class SecurityAlertUpdate(BaseModel):
    """Schema for updating security alert."""
    status: Optional[AlertStatus] = None
    investigation_notes: Optional[List[InvestigationNoteCreate]] = Field(default=None, alias="investigationNotes")


class AlertStats(BaseModel):
    """Alert statistics."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: UUID
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    updated_at: Optional[datetime] = Field(default=None, alias="updatedAt")
    total: int
    critical: int
    high: int
    medium: int
    low: int
    resolved: int
    time_bucket: str = Field(alias="timeBucket")
    is_demo: bool = Field(alias="isDemo")


class BulkAlertAction(BaseModel):
    """Bulk action on alerts."""
    alert_ids: List[UUID] = Field(alias="alertIds")
    action: Literal["resolve", "dismiss", "investigate"]
    note: Optional[str] = None