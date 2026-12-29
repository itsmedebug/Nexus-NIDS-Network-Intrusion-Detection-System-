"""Security alerts API routes."""

from typing import Annotated, Optional, List
from fastapi import APIRouter, Depends, Query, HTTPException, Body
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_async_session
from app.schemas.alert import (
    SecurityAlert,
    InvestigationNote,
    InvestigationNoteCreate,
    AlertStats,
    SecurityAlertUpdate,
    BulkAlertAction,
)
from app.schemas.common import PaginatedResponse, FilterParams, MessageResponse
from app.services.data_service import data_service
from app.models.network import Severity, FlowClassification
from app.models.alert import AlertStatus, DetectionEngine


router = APIRouter(prefix="/alerts", tags=["Security Alerts"])


@router.get("", response_model=PaginatedResponse[SecurityAlert])
async def get_alerts(
    filter_params: Annotated[FilterParams, Depends()],
    severity: Annotated[Optional[str], Query()] = None,
    attack_type: Annotated[Optional[str], Query(alias="attackType")] = None,
    status: Annotated[Optional[str], Query()] = None,
    detection_engine: Annotated[Optional[str], Query(alias="detectionEngine")] = None,
    time_range_hours: Annotated[int, Query(alias="timeRangeHours", ge=1, le=168)] = 24,
) -> PaginatedResponse[SecurityAlert]:
    """Get paginated security alerts with filters."""
    severity_filter = Severity(severity) if severity else None
    attack_filter = FlowClassification(attack_type) if attack_type else None
    status_filter = AlertStatus(status) if status else None
    engine_filter = DetectionEngine(detection_engine) if detection_engine else None

    result = await data_service.get_alerts(
        page=filter_params.page,
        page_size=filter_params.page_size,
        search=filter_params.search,
        severity=severity_filter,
        attack_type=attack_filter,
        status=status_filter,
        detection_engine=engine_filter,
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


@router.get("/stats", response_model=AlertStats)
async def get_alert_stats(
    time_bucket: Annotated[str, Query(alias="timeBucket")] = "1h",
) -> AlertStats:
    """Get alert statistics."""
    return await data_service.get_alert_stats(time_bucket)


@router.get("/{alert_id}", response_model=SecurityAlert)
async def get_alert(alert_id: str) -> SecurityAlert:
    """Get alert by ID."""
    alert = await data_service.get_alert_by_id(alert_id)
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return alert


@router.patch("/{alert_id}", response_model=SecurityAlert)
async def update_alert(
    alert_id: str,
    update_data: SecurityAlertUpdate,
) -> SecurityAlert:
    """Update alert status and/or add investigation notes."""
    if update_data.status:
        alert = await data_service.update_alert_status(
            alert_id,
            update_data.status,
            note=update_data.investigation_notes[0].content if update_data.investigation_notes else None,
        )
    else:
        alert = await data_service.get_alert_by_id(alert_id)

    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")
    return alert


@router.post("/{alert_id}/notes", response_model=InvestigationNote)
async def add_investigation_note(
    alert_id: str,
    note_data: InvestigationNoteCreate,
) -> InvestigationNote:
    """Add investigation note to alert."""
    alert = await data_service.update_alert_status(
        alert_id,
        AlertStatus.Investigating,
        note=note_data.content,
    )
    if not alert:
        raise HTTPException(status_code=404, detail="Alert not found")

    # Return the newly added note (last one)
    return alert.investigation_notes[-1]


@router.post("/bulk", response_model=MessageResponse)
async def bulk_update_alerts(
    action_data: BulkAlertAction,
) -> MessageResponse:
    """Perform bulk action on multiple alerts."""
    updated = await data_service.bulk_update_alerts(
        alert_ids=[str(id) for id in action_data.alert_ids],
        action=action_data.action,
        note=action_data.note,
    )
    return MessageResponse(
        message=f"Successfully {action_data.action}d {updated} alerts",
        detail=f"Updated {updated} out of {len(action_data.alert_ids)} alerts",
    )