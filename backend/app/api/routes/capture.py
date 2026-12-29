"""Real-time packet capture and interface API routes."""

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

from app.services.capture_service import capture_service

router = APIRouter(prefix="/capture", tags=["Capture"])


class StartCaptureRequest(BaseModel):
    interface: str


@router.get("/interfaces")
async def get_interfaces() -> List[Dict[str, str]]:
    """Get available network interfaces for capture."""
    return capture_service.get_interfaces()


@router.post("/start")
async def start_capture(req: StartCaptureRequest) -> Dict[str, Any]:
    """Start real-time traffic capture on the specified interface."""
    try:
        result = await capture_service.start_capture(req.interface)
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/stop")
async def stop_capture() -> Dict[str, Any]:
    """Stop active traffic capture."""
    try:
        result = await capture_service.stop_capture()
        return result
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@router.get("/status")
async def get_capture_status() -> Dict[str, Any]:
    """Get current capture status and statistics."""
    return capture_service.get_status()


@router.get("/flows")
async def get_captured_flows(limit: int = 50) -> List[Dict[str, Any]]:
    """Get recently captured flows from live monitoring."""
    return capture_service.get_flows(limit)
