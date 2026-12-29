"""Reports API routes."""

from datetime import datetime
from typing import Annotated, Optional
from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_async_session
from app.schemas.report import (
    ReportConfig,
    ReportConfigCreate,
    Report,
    ReportCreate,
    ReportData,
    AppSettingsSchema,
    AppSettingsUpdate,
)
from app.schemas.common import MessageResponse
from app.services.data_service import data_service


router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("/configs", response_model=list[ReportConfig])
async def get_report_configs() -> list[ReportConfig]:
    """Get available report configurations."""
    configs = await data_service.get_report_configs()
    return [ReportConfig(**c) for c in configs]


@router.post("/configs", response_model=ReportConfig, status_code=201)
async def create_report_config(config_data: ReportConfigCreate) -> ReportConfig:
    """Create a new report configuration."""
    import uuid
    config = ReportConfig(
        id=uuid.uuid4(),
        created_at=datetime.now(),
        updated_at=datetime.now(),
        **config_data.model_dump(),
    )
    return config


@router.get("/settings", response_model=AppSettingsSchema)
async def get_app_settings() -> AppSettingsSchema:
    """Get application settings."""
    settings = await data_service.get_app_settings()
    return AppSettingsSchema(**settings)


@router.patch("/settings", response_model=AppSettingsSchema)
async def update_app_settings(settings_update: AppSettingsUpdate) -> AppSettingsSchema:
    """Update application settings."""
    current = await data_service.get_app_settings()

    if settings_update.general is not None:
        current["general"].update(settings_update.general)
    if settings_update.appearance is not None:
        current["appearance"].update(settings_update.appearance)
    if settings_update.monitoring is not None:
        current["monitoring"].update(settings_update.monitoring)
    if settings_update.alerts is not None:
        current["alerts"].update(settings_update.alerts)
    if settings_update.detection is not None:
        current["detection"].update(settings_update.detection)

    updated = await data_service.update_app_settings(current)
    return AppSettingsSchema(**updated)


@router.get("", response_model=list[Report])
async def get_reports() -> list[Report]:
    """Get all generated reports."""
    # In a real implementation, this would fetch from database
    return []


@router.post("", response_model=Report, status_code=201)
async def generate_report(report_data: ReportCreate) -> Report:
    """Generate a new report."""
    report = await data_service.generate_report(
        name=report_data.name,
        report_type=report_data.report_type.value,
        date_range_start=report_data.date_range_start,
        date_range_end=report_data.date_range_end,
        config=report_data.config,
    )
    return Report(**report)


@router.get("/{report_id}", response_model=Report)
async def get_report(report_id: str) -> Report:
    """Get report by ID."""
    # In a real implementation, this would fetch from database
    raise HTTPException(status_code=404, detail="Report not found")


@router.get("/{report_id}/data", response_model=ReportData)
async def get_report_data(report_id: str) -> ReportData:
    """Get report data for rendering."""
    # In a real implementation, this would fetch from database
    raise HTTPException(status_code=404, detail="Report not found")