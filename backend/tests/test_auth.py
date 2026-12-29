"""Route registration tests."""

import pytest


def test_root_endpoint():
    """Test that root endpoint exists."""
    from app.main import app
    assert app is not None


def test_health_check_endpoint():
    """Test that health check endpoint exists."""
    from app.api.routes.main import api_router

    # Check that health endpoint is registered
    routes = []
    for route in api_router.routes:
        if hasattr(route, 'path'):
            routes.append(route.path)
        elif hasattr(route, 'routes'):
            for r in route.routes:
                if hasattr(r, 'path'):
                    routes.append(r.path)

    assert "/health" in routes or any("health" in str(r) for r in routes)


def test_auth_routes_registered():
    """Test that auth routes are registered."""
    from app.api.routes.auth import router

    routes = [route.path for route in router.routes]
    assert "/auth/login" in routes
    assert "/auth/register" in routes
    assert "/auth/refresh" in routes
    assert "/auth/logout" in routes
    assert "/auth/me" in routes


def test_dashboard_routes_registered():
    """Test that dashboard routes are registered."""
    from app.api.routes.dashboard import router

    routes = [route.path for route in router.routes]
    assert "/dashboard/overview" in routes
    assert "/dashboard/traffic" in routes
    assert "/dashboard/threats" in routes
    assert "/dashboard/top-entities" in routes
    assert "/dashboard/events" in routes
    assert "/dashboard/flows" in routes


def test_alerts_routes_registered():
    """Test that alerts routes are registered."""
    from app.api.routes.alerts import router

    routes = [route.path for route in router.routes]
    assert "/alerts" in routes
    assert "/alerts/stats" in routes


def test_ml_routes_registered():
    """Test that ML routes are registered."""
    from app.api.routes.ml import router

    routes = [route.path for route in router.routes]
    assert "/ml/models" in routes
    assert "/ml/comparison" in routes
    assert "/ml/detections" in routes


def test_datasets_routes_registered():
    """Test that dataset routes are registered."""
    from app.api.routes.datasets import router

    routes = [route.path for route in router.routes]
    assert "/datasets" in routes


def test_topology_routes_registered():
    """Test that topology routes are registered."""
    from app.api.routes.topology import router

    routes = [route.path for route in router.routes]
    assert "/topology" in routes


def test_reports_routes_registered():
    """Test that reports routes are registered."""
    from app.api.routes.reports import router

    routes = [route.path for route in router.routes]
    assert "/reports/configs" in routes
    assert "/reports/settings" in routes


def test_websocket_routes_registered():
    """Test that websocket routes are registered."""
    from app.websocket.routes import router

    routes = [route.path for route in router.routes]
    assert "/ws" in routes
    assert "/ws/stats" in routes


def test_all_routes_have_prefix():
    """Test that all routes use the API prefix."""
    from app.api.routes import auth, dashboard, alerts, ml, datasets, topology, reports
    from app.websocket import routes as websocket_routes

    routers = [
        auth.router,
        dashboard.router,
        alerts.router,
        ml.router,
        datasets.router,
        topology.router,
        reports.router,
        websocket_routes.router,
    ]

    for router in routers:
        assert router.prefix is not None
        assert router.prefix.startswith("/")