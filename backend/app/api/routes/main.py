"""Main API router combining all routes."""

from fastapi import APIRouter

from app.api.routes import auth, dashboard, alerts, ml, datasets, topology, reports, capture, soc
from app.websocket import routes as websocket_routes


api_router = APIRouter()

# Include all routers
api_router.include_router(auth.router)
api_router.include_router(dashboard.router)
api_router.include_router(alerts.router)
api_router.include_router(ml.router)
api_router.include_router(datasets.router)
api_router.include_router(topology.router)
api_router.include_router(reports.router)
api_router.include_router(capture.router)
api_router.include_router(soc.router)
api_router.include_router(websocket_routes.router)


@api_router.get("/health")
async def health_check():
    """Health check endpoint."""
    return {"status": "healthy", "service": "nexus-nids-api"}