"""Network flow and traffic schemas."""

from datetime import datetime
from typing import Optional, List, Literal
from uuid import UUID
from pydantic import BaseModel, Field, ConfigDict


Protocol = Literal["TCP", "UDP", "ICMP", "OTHER"]
FlowClassification = Literal[
    "Benign", "DoS", "DDoS", "PortScan", "BruteForce", "Botnet", "WebAttack", "Infiltration"
]
Severity = Literal["Critical", "High", "Medium", "Low"]


class NetworkFlowBase(BaseModel):
    """Base network flow schema."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    timestamp: datetime
    source_ip: str = Field(alias="sourceIp")
    destination_ip: str = Field(alias="destinationIp")
    source_port: int = Field(alias="sourcePort")
    destination_port: int = Field(alias="destinationPort")
    protocol: Protocol
    packet_count: int = Field(alias="packetCount")
    byte_count: int = Field(alias="byteCount")
    flow_duration: float = Field(alias="flowDuration")
    flow_bytes_per_second: float = Field(alias="flowBytesPerSecond")
    flow_packets_per_second: float = Field(alias="flowPacketsPerSecond")
    packet_length_mean: float = Field(alias="packetLengthMean")
    packet_length_std: float = Field(alias="packetLengthStd")
    classification: FlowClassification
    severity: Severity
    confidence: float
    is_demo: bool = Field(default=False, alias="isDemo")


class NetworkFlow(NetworkFlowBase):
    """Network flow with ID."""
    id: UUID
    created_at: datetime = Field(alias="createdAt")
    updated_at: datetime = Field(alias="updatedAt")


class NetworkFlowCreate(NetworkFlowBase):
    """Schema for creating network flow."""
    pass


class TrafficDataPoint(BaseModel):
    """Traffic data point for charts."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: UUID
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    updated_at: Optional[datetime] = Field(default=None, alias="updatedAt")
    timestamp: datetime
    incoming: int
    outgoing: int
    normal: int
    suspicious: int
    time_bucket: str = Field(alias="timeBucket")
    is_demo: bool = Field(alias="isDemo")


class ThreatDistribution(BaseModel):
    """Threat distribution statistics."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: UUID
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    updated_at: Optional[datetime] = Field(default=None, alias="updatedAt")
    category: FlowClassification
    count: int
    percentage: float
    time_bucket: str = Field(alias="timeBucket")
    is_demo: bool = Field(alias="isDemo")


class TopEntity(BaseModel):
    """Top entity (IP, port) statistics."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: UUID
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    updated_at: Optional[datetime] = Field(default=None, alias="updatedAt")
    entity_type: str = Field(alias="entityType")
    value: str
    count: int
    percentage: float
    time_bucket: str = Field(alias="timeBucket")
    is_demo: bool = Field(alias="isDemo")


class NetworkEvent(BaseModel):
    """Network event record."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: UUID
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    updated_at: Optional[datetime] = Field(default=None, alias="updatedAt")
    timestamp: datetime
    event_type: str = Field(alias="eventType")
    source_ip: str = Field(alias="sourceIp")
    destination_ip: str = Field(alias="destinationIp")
    description: str
    severity: Severity
    is_demo: bool = Field(alias="isDemo")


class OverviewStats(BaseModel):
    """Overview dashboard statistics."""
    model_config = ConfigDict(populate_by_name=True)

    total_flows: int = Field(alias="totalFlows")
    total_threats: int = Field(alias="totalThreats")
    critical_alerts: int = Field(alias="criticalAlerts")
    active_models: int = Field(alias="activeModels")
    incoming_traffic: int = Field(alias="incomingTraffic")
    outgoing_traffic: int = Field(alias="outgoingTraffic")
    blocked_ips: int = Field(alias="blockedIPs")
    system_health: float = Field(alias="systemHealth")
    time_bucket: str = Field(alias="timeBucket")
    is_demo: bool = Field(alias="isDemo")


class LiveMonitoringStats(BaseModel):
    """Live monitoring statistics."""
    model_config = ConfigDict(populate_by_name=True)

    flows_per_second: float = Field(alias="flowsPerSecond")
    bytes_per_second: float = Field(alias="bytesPerSecond")
    packets_per_second: float = Field(alias="packetsPerSecond")
    active_connections: int = Field(alias="activeConnections")
    threats_detected: int = Field(alias="threatsDetected")
    is_simulating: bool = Field(alias="isSimulating")
    simulation_speed: float = Field(alias="simulationSpeed")