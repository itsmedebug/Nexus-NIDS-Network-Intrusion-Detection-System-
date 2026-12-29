"""API routes for SOC sensor ingestion, connected devices inventory, and evidence-based investigation."""

from fastapi import APIRouter, HTTPException, Body, Header, Depends
from pydantic import BaseModel
from typing import Optional, List, Dict, Any

from app.services.soc_sensor_service import soc_sensor_service
from app.core.config import settings

router = APIRouter(prefix="/soc", tags=["SOC Sensor & Connected Devices"])


def verify_sensor_key(x_sensor_key: Optional[str] = Header(default=None, alias="X-Sensor-Key")) -> None:
    """Verify authorized sensor ingestion API key if configured."""
    if settings.SENSOR_API_KEY and settings.SENSOR_API_KEY.strip():
        if not x_sensor_key or x_sensor_key != settings.SENSOR_API_KEY:
            raise HTTPException(
                status_code=403,
                detail="Forbidden: Invalid or missing X-Sensor-Key header for sensor ingestion."
            )


class IPChangeRecord(BaseModel):
    mac: str
    old_ip: str
    new_ip: str
    reason: Optional[str] = "DHCP Lease / AP Roaming"


@router.get("/devices")
async def get_connected_devices() -> List[Dict[str, Any]]:
    """Get list of observed connected devices with MAC, IP, and traffic stats."""
    return soc_sensor_service.get_devices()


@router.get("/ip-history")
async def get_ip_history() -> List[Dict[str, Any]]:
    """Get IP address change timeline correlated via MAC / DHCP / AP logs."""
    return soc_sensor_service.get_ip_history()


@router.get("/suricata-alerts")
async def get_suricata_alerts() -> List[Dict[str, Any]]:
    """Get real Suricata IDS detection events."""
    return soc_sensor_service.get_suricata_alerts()


@router.get("/sensor-status")
async def get_sensor_status() -> Dict[str, Any]:
    """Get status of connected SOC sensors (Suricata, Zeek, Local Scapy)."""
    return soc_sensor_service.get_sensor_status()


@router.get("/investigate/{ip}")
async def investigate_target(ip: str) -> Dict[str, Any]:
    """
    Produce a comprehensive, evidence-backed device and intruder investigation report
    correlating Suricata alerts, Zeek connections, AP logs, IP history, and VPN/proxy intelligence.
    """
    try:
        return soc_sensor_service.investigate_ip(ip)
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/external-activity")
async def get_external_activity(ip: Optional[str] = None) -> List[Dict[str, Any]]:
    """Get observed external domain/connection activity."""
    return soc_sensor_service.get_external_activity(ip)


@router.post("/ingest/lab-activity", dependencies=[Depends(verify_sensor_key)])
async def ingest_lab_activity(payload: Dict[str, Any] = Body(...)) -> Dict[str, Any]:
    """Ingest external activity (DNS/connection metadata) from a lab gateway or device sensor."""
    try:
        result = soc_sensor_service.submit_external_activity(payload)
        return {"status": "success", **result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.get("/lab-events")
async def get_lab_events() -> List[Dict[str, Any]]:
    """Get actual lab web-traffic events observed by the test server."""
    return soc_sensor_service.get_lab_events()


@router.post("/ingest/lab-traffic", dependencies=[Depends(verify_sensor_key)])
async def ingest_lab_traffic(payload: Dict[str, Any] = Body(...)) -> Dict[str, Any]:
    """Ingest actual lab-web-traffic event from the authenticated lab test server."""
    try:
        result = soc_sensor_service.submit_lab_event(payload)
        return {"status": "success", **result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/ingest/suricata", dependencies=[Depends(verify_sensor_key)])
async def ingest_suricata_event(payload: Dict[str, Any] = Body(...)) -> Dict[str, Any]:
    """Ingest a Suricata EVE JSON event from an authorized campus sensor or lab feed."""
    try:
        result = soc_sensor_service.process_eve_event(payload)
        return {"status": "success", "processed": True, "alert_generated": result is not None, "alert": result}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))


@router.post("/ip-change", dependencies=[Depends(verify_sensor_key)])
async def record_ip_change(req: IPChangeRecord) -> Dict[str, Any]:
    """Record a consented device IP change event for the timeline."""
    try:
        record = soc_sensor_service.record_ip_change(req.mac, req.old_ip, req.new_ip, req.reason)
        return {"status": "success", "record": record}
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
