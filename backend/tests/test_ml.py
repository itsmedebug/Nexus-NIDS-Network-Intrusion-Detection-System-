"""ML service tests."""

import pytest
import pandas as pd
import numpy as np
from datetime import datetime, UTC
from uuid import uuid4

from app.services.ml_service import ml_service
from app.models.ml import ModelType
from app.models.dataset import Dataset, ValidationStatus


def create_test_dataset(file_path: str = "/tmp/test_flow_data.csv"):
    """Create a synthetic test dataset for ML testing."""
    np.random.seed(42)
    n_samples = 2000

    # Generate benign traffic
    n_benign = int(n_samples * 0.6)
    benign_data = {
        "flow_duration": np.random.exponential(10, n_benign),
        "packet_count": np.random.poisson(50, n_benign),
        "byte_count": np.random.poisson(5000, n_benign),
        "flow_bytes_per_second": np.random.exponential(5000, n_benign),
        "flow_packets_per_second": np.random.exponential(50, n_benign),
        "packet_length_mean": np.random.normal(100, 20, n_benign),
        "packet_length_std": np.random.exponential(50, n_benign),
        "source_port": np.random.randint(1024, 65535, n_benign),
        "destination_port": np.random.choice([80, 443, 22, 53, 3306], n_benign),
        "protocol": np.random.choice(["TCP", "UDP"], n_benign, p=[0.8, 0.2]),
        "label": ["Benign"] * n_benign,
    }

    # Generate DoS traffic
    n_dos = int(n_samples * 0.15)
    dos_data = {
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

    # Generate PortScan traffic
    n_scan = int(n_samples * 0.1)
    scan_data = {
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

    # Generate DDoS traffic
    n_ddos = n_samples - n_benign - n_dos - n_scan
    ddos_data = {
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

    # Combine
    all_data = {}
    for key in benign_data.keys():
        all_data[key] = np.concatenate([
            benign_data[key], dos_data[key], scan_data[key], ddos_data[key]
        ])

    df = pd.DataFrame(all_data)
    df = df.sample(frac=1, random_state=42).reset_index(drop=True)
    df.to_csv(file_path, index=False)
    return file_path


def test_ml_service_initialization():
    """Test ML service can be initialized."""
    assert ml_service is not None
    assert hasattr(ml_service, 'train_model')
    assert hasattr(ml_service, 'predict')
    assert hasattr(ml_service, 'predict_batch')


def test_preprocess_data():
    """Test data preprocessing."""
    file_path = create_test_dataset()
    df = pd.read_csv(file_path)

    X, y = ml_service._preprocess_data(df, fit_scaler=True, model_type=ModelType.RandomForest)

    assert X.shape[0] == len(df)
    assert X.shape[1] == len(ml_service.FEATURE_COLUMNS)
    assert y.shape[0] == len(df)
    assert len(np.unique(y)) >= 3  # At least 3 classes


def test_create_model():
    """Test model creation."""
    for model_type in ModelType:
        model = ml_service._create_model(model_type)
        assert model is not None
        assert hasattr(model, 'fit')
        assert hasattr(model, 'predict')


@pytest.mark.asyncio
async def test_train_random_forest():
    """Test training Random Forest model."""
    file_path = create_test_dataset()

    # Create a mock dataset object
    dataset = Dataset(
        id=uuid4(),
        created_at=datetime.now(UTC),
        name="Test Dataset",
        file_name="test_flow_data.csv",
        file_size=100000,
        row_count=2000,
        feature_count=10,
        upload_date=datetime.now(UTC),
        validation_status=ValidationStatus.Valid,
        validation_errors=None,
        description="Test dataset for ML training",
        file_path=file_path,
        is_demo=True,
    )

    # We can't easily test the full async train without a database session
    # Just test the model creation and preprocessing
    X, y = ml_service._preprocess_data(pd.read_csv(file_path), fit_scaler=True, model_type=ModelType.RandomForest)

    model = ml_service._create_model(ModelType.RandomForest)
    model.fit(X[:1000], y[:1000])

    # Test prediction
    y_pred = model.predict(X[1000:1010])
    assert len(y_pred) == 10

    # Test confidence
    if hasattr(model, 'predict_proba'):
        proba = model.predict_proba(X[1000:1010])
        assert proba.shape[1] >= 3


def test_predict():
    """Test prediction functionality."""
    file_path = create_test_dataset()
    df = pd.read_csv(file_path)

    X, y = ml_service._preprocess_data(df, fit_scaler=True, model_type=ModelType.RandomForest)

    model = ml_service._create_model(ModelType.RandomForest)
    model.fit(X, y)

    ml_service._models[ModelType.RandomForest] = model

    # Test single prediction
    test_flow = {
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

    result = ml_service.predict(ModelType.RandomForest, test_flow)

    assert "prediction" in result
    assert "confidence" in result
    assert "severity" in result
    assert "features" in result
    assert result["confidence"] >= 0.0
    assert result["confidence"] <= 1.0


if __name__ == "__main__":
    test_ml_service_initialization()
    test_preprocess_data()
    test_create_model()
    test_predict()
    print("All tests passed!")