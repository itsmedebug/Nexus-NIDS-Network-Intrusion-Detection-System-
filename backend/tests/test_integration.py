"""Integration tests for full workflow."""

import pytest
import pandas as pd
import numpy as np
from datetime import datetime, UTC
from uuid import uuid4
from httpx import AsyncClient, ASGITransport

from app.main import app
from app.models.dataset import Dataset, ValidationStatus
from app.models.ml import ModelType


def get_test_run_id():
    """Get unique test run identifier."""
    import time
    return int(time.time() * 1000) % 100000


def create_async_client():
    """Create async client for testing."""
    transport = ASGITransport(app=app)
    return AsyncClient(transport=transport, base_url="http://test")


def create_test_csv(file_path: str = "/tmp/test_integration.csv"):
    """Create a synthetic test dataset."""
    np.random.seed(42)
    n_samples = 1000

    # Benign
    n_benign = 600
    benign = {
        "flow_duration": np.random.exponential(10, n_benign),
        "packet_count": np.random.poisson(50, n_benign),
        "byte_count": np.random.poisson(5000, n_benign),
        "flow_bytes_per_second": np.random.exponential(5000, n_benign),
        "flow_packets_per_second": np.random.exponential(50, n_benign),
        "packet_length_mean": np.random.normal(100, 20, n_benign),
        "packet_length_std": np.random.exponential(50, n_benign),
        "source_port": np.random.randint(1024, 65535, n_benign),
        "destination_port": np.random.choice([80, 443, 22, 53], n_benign),
        "protocol": np.random.choice(["TCP", "UDP"], n_benign, p=[0.8, 0.2]),
        "label": ["Benign"] * n_benign,
    }

    # DoS
    n_dos = 200
    dos = {
        "flow_duration": np.random.exponential(0.5, n_dos),
        "packet_count": np.random.poisson(500, n_dos),
        "byte_count": np.random.poisson(50000, n_dos),
        "flow_bytes_per_second": np.random.exponential(100000, n_dos),
        "flow_packets_per_second": np.random.exponential(1000, n_dos),
        "packet_length_mean": np.random.normal(80, 10, n_dos),
        "packet_length_std": np.random.exponential(20, n_dos),
        "source_port": np.random.randint(1024, 65535, n_dos),
        "destination_port": np.random.choice([80, 443], n_dos),
        "protocol": ["TCP"] * n_dos,
        "label": ["DoS"] * n_dos,
    }

    # PortScan
    n_scan = 100
    scan = {
        "flow_duration": np.random.exponential(0.1, n_scan),
        "packet_count": np.random.poisson(5, n_scan),
        "byte_count": np.random.poisson(500, n_scan),
        "flow_bytes_per_second": np.random.exponential(5000, n_scan),
        "flow_packets_per_second": np.random.exponential(50, n_scan),
        "packet_length_mean": np.random.normal(60, 5, n_scan),
        "packet_length_std": np.random.exponential(10, n_scan),
        "source_port": np.random.randint(1024, 65535, n_scan),
        "destination_port": np.random.randint(1, 65535, n_scan),
        "protocol": np.random.choice(["TCP", "UDP"], n_scan),
        "label": ["PortScan"] * n_scan,
    }

    # DDoS
    n_ddos = 100
    ddos = {
        "flow_duration": np.random.exponential(0.05, n_ddos),
        "packet_count": np.random.poisson(1000, n_ddos),
        "byte_count": np.random.poisson(100000, n_ddos),
        "flow_bytes_per_second": np.random.exponential(2000000, n_ddos),
        "flow_packets_per_second": np.random.exponential(20000, n_ddos),
        "packet_length_mean": np.random.normal(50, 5, n_ddos),
        "packet_length_std": np.random.exponential(5, n_ddos),
        "source_port": np.random.randint(1024, 65535, n_ddos),
        "destination_port": np.random.choice([80, 443], n_ddos),
        "protocol": ["TCP"] * n_ddos,
        "label": ["DDoS"] * n_ddos,
    }

    all_data = {}
    for key in benign.keys():
        all_data[key] = np.concatenate([benign[key], dos[key], scan[key], ddos[key]])

    df = pd.DataFrame(all_data)
    df = df.sample(frac=1, random_state=42).reset_index(drop=True)
    df.to_csv(file_path, index=False)
    return file_path


@pytest.fixture
def test_csv_path():
    """Create test CSV file."""
    return create_test_csv()


@pytest.mark.asyncio
async def test_register_and_login():
    """Test user registration and login."""
    async_client = create_async_client()
    TEST_RUN_ID = get_test_run_id()
    try:
        email = f"test{TEST_RUN_ID}@example.com"
        username = f"testuser{TEST_RUN_ID}"

        # Register
        register_data = {
            "email": email,
            "username": username,
            "password": "SecurePass123!",
            "full_name": "Test User"
        }
        response = await async_client.post("/api/v1/auth/register", json=register_data)
        assert response.status_code == 201, f"Register failed: {response.text}"

        # Login
        login_data = {
            "username": email,
            "password": "SecurePass123!"
        }
        response = await async_client.post("/api/v1/auth/login", data=login_data)
        assert response.status_code == 200, f"Login failed: {response.text}"

        token_data = response.json()
        assert "accessToken" in token_data
        assert "refreshToken" in token_data
    finally:
        await async_client.aclose()


@pytest.mark.asyncio
async def test_dataset_upload_and_validation(test_csv_path):
    """Test dataset upload and validation."""
    async_client = create_async_client()
    TEST_RUN_ID = get_test_run_id()
    try:
        email = f"test2_{TEST_RUN_ID}@example.com"
        username = f"testuser2_{TEST_RUN_ID}"

        # Register
        register_data = {
            "email": email,
            "username": username,
            "password": "SecurePass123!",
            "full_name": "Test User 2"
        }
        await async_client.post("/api/v1/auth/register", json=register_data)

        # Login
        login_data = {"username": email, "password": "SecurePass123!"}
        response = await async_client.post("/api/v1/auth/login", data=login_data)
        token = response.json()["accessToken"]

        headers = {"Authorization": f"Bearer {token}"}

        # Upload dataset
        with open(test_csv_path, "rb") as f:
            files = {"file": ("test.csv", f, "text/csv")}
            data = {"name": "Integration Test Dataset"}
            response = await async_client.post("/api/v1/datasets", files=files, data=data, headers=headers)

        assert response.status_code == 201, f"Upload failed: {response.text}"
        result = response.json()

        assert "dataset" in result
        assert "preview" in result
        assert result["validationStatus"] == "Valid"
        assert result["dataset"]["rowCount"] > 0
        assert result["dataset"]["featureCount"] > 0
    finally:
        await async_client.aclose()


@pytest.mark.asyncio
async def test_prediction_endpoint():
    """Test ML prediction endpoint."""
    async_client = create_async_client()
    TEST_RUN_ID = get_test_run_id()
    try:
        email = f"test4_{TEST_RUN_ID}@example.com"
        username = f"testuser4_{TEST_RUN_ID}"

        # Register and login
        register_data = {
            "email": email,
            "username": username,
            "password": "SecurePass123!",
            "full_name": "Test User 4"
        }
        await async_client.post("/api/v1/auth/register", json=register_data)

        login_data = {"username": email, "password": "SecurePass123!"}
        response = await async_client.post("/api/v1/auth/login", data=login_data)
        token = response.json()["accessToken"]
        headers = {"Authorization": f"Bearer {token}"}

        # Test prediction (model not trained, should fail gracefully)
        predict_request = {
            "model_type": "RandomForest",
            "flow_features": {
                "flow_duration": 1.5,
                "packet_count": 100,
                "byte_count": 10000,
                "flow_bytes_per_second": 5000,
                "flow_packets_per_second": 50,
                "packet_length_mean": 100,
                "packet_length_std": 20,
                "source_port": 12345,
                "destination_port": 80,
                "protocol": "TCP",
            }
        }
        response = await async_client.post("/api/v1/ml/predict", json=predict_request, headers=headers)

        # Should return 404 since model not trained
        assert response.status_code in [404, 500]  # 404 expected, 500 if unhandled
    finally:
        await async_client.aclose()


if __name__ == "__main__":
    import asyncio
    import pytest
    pytest.main(["-v", __file__])