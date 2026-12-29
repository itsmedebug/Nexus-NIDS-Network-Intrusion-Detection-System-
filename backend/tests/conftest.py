"""Pytest configuration and fixtures."""

import pytest
from typing import Generator
from fastapi import FastAPI
from fastapi.testclient import TestClient


# Create a minimal test app that doesn't require database
def create_test_app() -> FastAPI:
    """Create a test app without database dependencies."""
    from fastapi.middleware.cors import CORSMiddleware

    test_app = FastAPI(
        title="NEXUS NIDS Backend Test",
        version="1.0.0",
    )

    test_app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # Include only the routes we want to test without DB
    from app.api.routes.auth import router as auth_router
    test_app.include_router(auth_router, prefix="/api/v1")

    return test_app


@pytest.fixture(scope="function")
def client() -> Generator[TestClient, None, None]:
    """Create test client with test app."""
    test_app = create_test_app()
    with TestClient(test_app) as test_client:
        yield test_client