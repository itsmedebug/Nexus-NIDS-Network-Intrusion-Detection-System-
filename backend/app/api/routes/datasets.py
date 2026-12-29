"""Dataset management API routes."""

from typing import Annotated, Optional
from fastapi import APIRouter, Depends, Query, HTTPException, UploadFile, File, Form
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_async_session
from app.schemas.dataset import (
    Dataset,
    DatasetCreate,
    DatasetUpdate,
    DatasetPreview,
    DatasetUploadResponse,
)
from app.models.dataset import ValidationStatus
from app.schemas.common import PaginatedResponse, FilterParams, MessageResponse
from app.services.data_service import data_service


router = APIRouter(prefix="/datasets", tags=["Dataset Management"])


@router.get("", response_model=list[Dataset])
async def get_datasets() -> list[Dataset]:
    """Get all datasets."""
    return await data_service.get_datasets()


@router.get("/{dataset_id}", response_model=Dataset)
async def get_dataset(dataset_id: str) -> Dataset:
    """Get dataset by ID."""
    dataset = await data_service.get_dataset_by_id(dataset_id)
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return dataset


@router.get("/{dataset_id}/preview", response_model=DatasetPreview)
async def get_dataset_preview(dataset_id: str) -> DatasetPreview:
    """Get dataset preview."""
    preview = await data_service.get_dataset_preview(dataset_id)
    if not preview:
        raise HTTPException(status_code=404, detail="Dataset not found or preview unavailable")
    return preview


@router.post("", response_model=DatasetUploadResponse, status_code=201)
async def upload_dataset(
    file: Annotated[UploadFile, File()],
    name: Annotated[str, Form()],
    description: Annotated[Optional[str], Form()] = None,
) -> DatasetUploadResponse:
    """Upload a new dataset CSV file."""
    # Validate file type
    if not file.filename or not file.filename.endswith('.csv'):
        raise HTTPException(status_code=400, detail="Only CSV files are allowed")

    # Read file to get size
    content = await file.read()
    file_size = len(content)

    # Create dataset record
    dataset = await data_service.create_dataset(
        name=name,
        file_name=file.filename,
        file_size=file_size,
        description=description,
    )

    # Simulate validation (in real implementation, this would be async background task)
    # For demo, we'll mark as valid with mock data
    import random
    row_count = random.randint(100000, 3000000)
    feature_count = 78

    dataset = await data_service.update_dataset_validation(
        dataset_id=str(dataset.id),
        status=ValidationStatus.Valid,
        row_count=row_count,
        feature_count=feature_count,
        errors=None,
    )

    # Generate preview
    preview = await data_service.get_dataset_preview(str(dataset.id))

    return DatasetUploadResponse(
        dataset=dataset,
        preview=preview,
        validation_status=ValidationStatus.Valid,
    )


@router.patch("/{dataset_id}", response_model=Dataset)
async def update_dataset(
    dataset_id: str,
    update_data: DatasetUpdate,
) -> Dataset:
    """Update dataset metadata."""
    dataset = await data_service.get_dataset_by_id(dataset_id)
    if not dataset:
        raise HTTPException(status_code=404, detail="Dataset not found")

    if update_data.name is not None:
        dataset.name = update_data.name
    if update_data.description is not None:
        dataset.description = update_data.description
    if update_data.validation_status is not None:
        dataset.validation_status = update_data.validation_status
    if update_data.validation_errors is not None:
        dataset.validation_errors = update_data.validation_errors

    return dataset


@router.delete("/{dataset_id}", response_model=MessageResponse)
async def delete_dataset(dataset_id: str) -> MessageResponse:
    """Delete a dataset."""
    success = await data_service.delete_dataset(dataset_id)
    if not success:
        raise HTTPException(status_code=404, detail="Dataset not found")
    return MessageResponse(message="Dataset deleted successfully")