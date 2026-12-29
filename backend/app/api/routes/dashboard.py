"""Dashboard API routes for Overview page."""

from typing import Annotated, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_async_session
from app.schemas.network import (
    NetworkFlow,
    TrafficDataPoint,
    ThreatDistribution,
    TopEntity,
    NetworkEvent,
    OverviewStats,
    LiveMonitoringStats,
)
from app.schemas.alert import AlertStats
from app.schemas.common import PaginatedResponse, FilterParams
from app.services.data_service import data_service


router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/overview", response_model=OverviewStats)
async def get_overview_stats(
    time_bucket: Annotated[str, Query(alias="timeBucket")] = "1h",
) -> OverviewStats:
    """Get overview dashboard statistics."""
    stats = await data_service.get_overview_stats(time_bucket)
    return OverviewStats(**stats)


@router.get("/traffic", response_model=list[TrafficDataPoint])
async def get_traffic_data(
    time_bucket: Annotated[str, Query(alias="timeBucket")] = "1h",
    hours: Annotated[int, Query(ge=1, le=168)] = 24,
) -> list[TrafficDataPoint]:
    """Get traffic data for charts."""
    return await data_service.get_traffic_data(time_bucket, hours)


@router.get("/threats", response_model=list[ThreatDistribution])
async def get_threat_distribution(
    time_bucket: Annotated[str, Query(alias="timeBucket")] = "1h",
) -> list[ThreatDistribution]:
    """Get threat distribution for charts."""
    return await data_service.get_threat_distribution(time_bucket)


@router.get("/top-entities", response_model=list[TopEntity])
async def get_top_entities(
    entity_type: Annotated[str, Query(alias="entityType", pattern="^(source_ip|destination_ip|destination_port)$")],
    time_bucket: Annotated[str, Query(alias="timeBucket")] = "1h",
    limit: Annotated[int, Query(ge=1, le=50)] = 10,
) -> list[TopEntity]:
    """Get top entities (IPs, ports)."""
    return await data_service.get_top_entities(entity_type, time_bucket, limit)


@router.get("/events", response_model=list[NetworkEvent])
async def get_network_events(
    limit: Annotated[int, Query(ge=1, le=100)] = 50,
) -> list[NetworkEvent]:
    """Get recent network events."""
    return await data_service.get_network_events(limit)


@router.get("/flows", response_model=PaginatedResponse[NetworkFlow])
async def get_flows(
    filter_params: Annotated[FilterParams, Depends()],
    classification: Annotated[Optional[str], Query()] = None,
    severity: Annotated[Optional[str], Query()] = None,
    protocol: Annotated[Optional[str], Query()] = None,
    time_range_hours: Annotated[int, Query(alias="timeRangeHours", ge=1, le=168)] = 24,
) -> PaginatedResponse[NetworkFlow]:
    """Get paginated network flows with filters."""
    from app.models.network import FlowClassification, Severity, Protocol

    class_filter = FlowClassification(classification) if classification else None
    severity_filter = Severity(severity) if severity else None
    protocol_filter = Protocol(protocol) if protocol else None

    result = await data_service.get_flows(
        page=filter_params.page,
        page_size=filter_params.page_size,
        search=filter_params.search,
        classification=class_filter,
        severity=severity_filter,
        protocol=protocol_filter,
        time_range_hours=time_range_hours,
        sort_by=filter_params.sort_by or "timestamp",
        sort_order=filter_params.sort_order or "desc",
    )
    return PaginatedResponse.create(
        items=result["data"],
        total=result["total"],
        page=result["page"],
        page_size=result["page_size"],
    )


@router.get("/flows/{flow_id}", response_model=NetworkFlow)
async def get_flow(flow_id: str) -> NetworkFlow:
    """Get flow by ID."""
    flow = await data_service.get_flow_by_id(flow_id)
    if not flow:
        from fastapi import HTTPException
        raise HTTPException(status_code=404, detail="Flow not found")
    return flow


@router.get("/live/stats", response_model=LiveMonitoringStats)
async def get_live_monitoring_stats() -> LiveMonitoringStats:
    """Get live monitoring statistics."""
    # This would connect to real-time data source
    # For now, return simulated data
    return LiveMonitoringStats(
        flowsPerSecond=random.uniform(10, 500),
        bytesPerSecond=random.uniform(100000, 10000000),
        packetsPerSecond=random.uniform(100, 50000),
        activeConnections=random.randint(50, 500),
        threatsDetected=random.randint(0, 20),
        isSimulating=True,
        simulationSpeed=1.0,
    )


import random
from datetime import datetime, UTC