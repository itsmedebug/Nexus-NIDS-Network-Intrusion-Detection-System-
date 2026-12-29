"""ML models and threat analysis API routes."""

from typing import Annotated, Optional, List, Dict, Any
from fastapi import APIRouter, Depends, Query, HTTPException, BackgroundTasks
from sqlalchemy.ext.asyncio import AsyncSession
from pydantic import BaseModel

from app.core.database import get_async_session
from app.schemas.ml import (
    ModelInfo,
    ModelPerformance,
    DetectionResult,
    ThreatAnalysisOverview,
    ModelComparison,
    FeatureImportance,
)
from app.schemas.dataset import Dataset
from app.schemas.common import PaginatedResponse, FilterParams, MessageResponse
from app.services.data_service import data_service
from app.services.ml_service import ml_service
from app.models.ml import ModelType, ModelStatus
from app.models.dataset import ValidationStatus


router = APIRouter(prefix="/ml", tags=["ML Models"])


class TrainRequest(BaseModel):
    """Request model for training."""
    dataset_id: str
    model_type: ModelType
    test_size: float = 0.2
    cross_validate: bool = True


class PredictRequest(BaseModel):
    """Request model for single prediction."""
    model_type: ModelType
    flow_features: Dict[str, Any]


class BatchPredictRequest(BaseModel):
    """Request model for batch prediction."""
    model_type: ModelType
    flows: List[Dict[str, Any]]


@router.get("/models", response_model=list[ModelInfo])
async def get_models() -> list[ModelInfo]:
    """Get all ML models."""
    return await data_service.get_models()


@router.get("/models/{model_type}", response_model=ModelInfo)
async def get_model(model_type: ModelType) -> ModelInfo:
    """Get model by type."""
    model = await data_service.get_model_by_type(model_type)
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")
    return model


@router.get("/models/{model_type}/performance", response_model=ModelPerformance)
async def get_model_performance(model_type: ModelType) -> ModelPerformance:
    """Get model performance details."""
    perf = await data_service.get_model_performance(model_type)
    if not perf:
        raise HTTPException(status_code=404, detail="Model performance not found")
    return perf


@router.get("/models/{model_type}/feature-importance", response_model=list[FeatureImportance])
async def get_feature_importance(model_type: ModelType) -> list[FeatureImportance]:
    """Get feature importance for a model."""
    model = await data_service.get_model_by_type(model_type)
    if not model:
        raise HTTPException(status_code=404, detail="Model not found")

    # Try to get from database
    from app.models.ml import FeatureImportance as FeatureImportanceModel
    from sqlalchemy import select
    from app.core.database import get_async_session

    # Get from ML service if loaded
    if model_type in ml_service._models and hasattr(ml_service._models[model_type], "feature_importances_"):
        features = []
        for idx, (name, imp) in enumerate(zip(ml_service.FEATURE_COLUMNS, ml_service._models[model_type].feature_importances_)):
            features.append(FeatureImportance(
                id=str(uuid4()),
                created_at=datetime.now(UTC),
                updated_at=datetime.now(UTC),
                model_id=model.id,
                feature_name=name,
                importance=float(imp),
                rank=idx + 1,
            ))
        features.sort(key=lambda x: x.importance, reverse=True)
        for idx, f in enumerate(features):
            f.rank = idx + 1
        return features

    # Fallback to static
    features = [
        FeatureImportance(
            id=str(uuid4()),
            created_at=datetime.now(UTC),
            updated_at=datetime.now(UTC),
            model_id=model.id,
            feature_name="flow_duration",
            importance=0.23,
            rank=1,
        ),
        FeatureImportance(
            id=str(uuid4()),
            created_at=datetime.now(UTC),
            updated_at=datetime.now(UTC),
            model_id=model.id,
            feature_name="packet_count",
            importance=0.18,
            rank=2,
        ),
        FeatureImportance(
            id=str(uuid4()),
            created_at=datetime.now(UTC),
            updated_at=datetime.now(UTC),
            model_id=model.id,
            feature_name="byte_count",
            importance=0.15,
            rank=3,
        ),
        FeatureImportance(
            id=str(uuid4()),
            created_at=datetime.now(UTC),
            updated_at=datetime.now(UTC),
            model_id=model.id,
            feature_name="flow_bytes_per_second",
            importance=0.12,
            rank=4,
        ),
        FeatureImportance(
            id=str(uuid4()),
            created_at=datetime.now(UTC),
            updated_at=datetime.now(UTC),
            model_id=model.id,
            feature_name="packet_length_mean",
            importance=0.10,
            rank=5,
        ),
        FeatureImportance(
            id=str(uuid4()),
            created_at=datetime.now(UTC),
            updated_at=datetime.now(UTC),
            model_id=model.id,
            feature_name="destination_port",
            importance=0.08,
            rank=6,
        ),
        FeatureImportance(
            id=str(uuid4()),
            created_at=datetime.now(UTC),
            updated_at=datetime.now(UTC),
            model_id=model.id,
            feature_name="protocol",
            importance=0.07,
            rank=7,
        ),
        FeatureImportance(
            id=str(uuid4()),
            created_at=datetime.now(UTC),
            updated_at=datetime.now(UTC),
            model_id=model.id,
            feature_name="packet_length_std",
            importance=0.07,
            rank=8,
        ),
    ]
    return features


@router.post("/models/{model_type}/train", response_model=Dict[str, Any])
async def train_model(
    model_type: ModelType,
    train_request: TrainRequest,
    session: Annotated[AsyncSession, Depends(get_async_session)],
) -> Dict[str, Any]:
    """Train a model on the specified dataset."""
    import traceback
    import sys

    try:
        print(f"DEBUG 1: Starting train_model", file=sys.stderr)
        sys.stderr.flush()

        # Get dataset
        dataset = await data_service.get_dataset_by_id(train_request.dataset_id)
        print(f"DEBUG 2: Got dataset = {dataset}", file=sys.stderr)
        sys.stderr.flush()
        if not dataset:
            raise HTTPException(status_code=404, detail="Dataset not found")

        # Check validation status using enum comparison
        print(f"DEBUG 3: dataset.validation_status = {dataset.validation_status}", file=sys.stderr)
        print(f"DEBUG 3: type = {type(dataset.validation_status)}", file=sys.stderr)
        sys.stderr.flush()
        # Compare using enum member directly
        if dataset.validation_status != ValidationStatus.Valid:
            raise HTTPException(status_code=400, detail="Dataset must be validated before training")

        print(f"DEBUG 5: About to call ml_service.train_model", file=sys.stderr)
        sys.stderr.flush()
        # Train the model
        result = await ml_service.train_model(
            model_type=model_type,
            dataset=dataset,
            session=session,
            test_size=train_request.test_size,
            cross_validate=train_request.cross_validate,
        )
        print(f"DEBUG 6: ml_service.train_model returned", file=sys.stderr)
        sys.stderr.flush()

        return result
    except HTTPException:
        raise
    except Exception as e:
        print(f"DEBUG EXCEPTION: {type(e).__name__}: {e}", file=sys.stderr)
        traceback.print_exc(file=sys.stderr)
        sys.stderr.flush()
        raise HTTPException(status_code=500, detail=f"Error: {type(e).__name__}: {e}")


@router.post("/predict", response_model=Dict[str, Any])
async def predict(
    predict_request: PredictRequest,
) -> Dict[str, Any]:
    """Predict on a single flow."""
    if predict_request.model_type not in ml_service.get_available_models():
        raise HTTPException(status_code=404, detail=f"Model {predict_request.model_type.value} not trained")

    result = ml_service.predict(
        model_type=predict_request.model_type,
        flow_features=predict_request.flow_features,
    )

    return result


@router.post("/predict/batch", response_model=List[DetectionResult])
async def predict_batch(
    predict_request: BatchPredictRequest,
    session: Annotated[AsyncSession, Depends(get_async_session)],
) -> List[DetectionResult]:
    """Predict on multiple flows."""
    if predict_request.model_type not in ml_service.get_available_models():
        raise HTTPException(status_code=404, detail=f"Model {predict_request.model_type.value} not trained")

    results = await ml_service.predict_batch(
        model_type=predict_request.model_type,
        flows=predict_request.flows,
        session=session,
    )

    return results


@router.get("/comparison", response_model=list[ModelComparison])
async def get_model_comparison() -> list[ModelComparison]:
    """Get model comparison data."""
    return await data_service.get_model_comparison()


@router.get("/detections", response_model=PaginatedResponse[DetectionResult])
async def get_detections(
    filter_params: Annotated[FilterParams, Depends()],
    model_type: Annotated[Optional[ModelType], Query(alias="modelType")] = None,
) -> PaginatedResponse[DetectionResult]:
    """Get detection results with pagination."""
    results = await data_service.get_detection_results(model_type=model_type)

    # Apply pagination
    start = (filter_params.page - 1) * filter_params.page_size
    end = start + filter_params.page_size
    paginated = results[start:end]

    return PaginatedResponse.create(
        items=paginated,
        total=len(results),
        page=filter_params.page,
        page_size=filter_params.page_size,
    )


@router.get("/threats/{detection_id}", response_model=ThreatAnalysisOverview)
async def get_threat_analysis(detection_id: str) -> ThreatAnalysisOverview:
    """Get detailed threat analysis for a specific detection."""
    # Find the detection
    results = await data_service.get_detection_results(limit=200)
    detection = next((r for r in results if str(r.id) == detection_id), None)

    if not detection:
        raise HTTPException(status_code=404, detail="Detection not found")

    model = await data_service.get_model_by_type(detection.model_id) if hasattr(detection, 'model_id') else None

    # Get related flows (simulated)
    related_flows = [
        {
            "id": str(f.id),
            "timestamp": f.timestamp.isoformat(),
            "source_ip": f.source_ip,
            "destination_ip": f.destination_ip,
            "classification": f.classification.value,
            "severity": f.severity.value,
        }
        for f in data_service._flows_cache[:10]
    ]

    # Get similar threats
    similar = [r for r in results if r.prediction == detection.prediction and r.id != detection.id][:5]

    return ThreatAnalysisOverview(
        detection=detection,
        model=model or (await data_service.get_models())[0],
        related_flows=related_flows,
        similar_threats=similar,
    )


# Add missing imports
from datetime import datetime, UTC
from uuid import uuid4