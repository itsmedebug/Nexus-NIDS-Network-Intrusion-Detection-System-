"""Network topology API routes."""

from typing import Annotated
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_async_session
from app.schemas.topology import TopologyData, NetworkNode, NetworkEdge, NodeDetail
from app.services.data_service import data_service


router = APIRouter(prefix="/topology", tags=["Network Topology"])


@router.get("", response_model=TopologyData)
async def get_topology() -> TopologyData:
    """Get complete network topology data."""
    return await data_service.get_topology()


@router.get("/nodes/{node_id}", response_model=NetworkNode)
async def get_node(node_id: str) -> NetworkNode:
    """Get node by ID."""
    node = await data_service.get_node_by_id(node_id)
    if not node:
        raise HTTPException(status_code=404, detail="Node not found")
    return node


@router.get("/nodes/{node_id}/details", response_model=NodeDetail)
async def get_node_details(node_id: str) -> NodeDetail:
    """Get detailed node information for side panel."""
    details = await data_service.get_node_details(node_id)
    if not details:
        raise HTTPException(status_code=404, detail="Node not found")
    return NodeDetail(**details)