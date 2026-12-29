"""Dataset management schemas."""

from datetime import datetime
from typing import Optional, Dict, Any, List, Literal
from uuid import UUID
from pydantic import BaseModel, Field, ConfigDict


ValidationStatus = Literal["Valid", "Invalid", "Pending", "Processing"]


class DatasetBase(BaseModel):
    """Base dataset schema."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    name: str
    file_name: str = Field(alias="fileName")
    file_size: int = Field(alias="fileSize")
    row_count: int = Field(alias="rowCount")
    feature_count: int = Field(alias="featureCount")
    upload_date: datetime = Field(alias="uploadDate")
    validation_status: ValidationStatus = Field(alias="validationStatus")
    validation_errors: Optional[List[str]] = Field(default=None, alias="validationErrors")
    description: Optional[str] = None
    is_demo: bool = Field(default=False, alias="isDemo")
    file_path: Optional[str] = Field(default=None, alias="filePath")


class Dataset(DatasetBase):
    """Dataset with ID."""
    id: UUID
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    updated_at: Optional[datetime] = Field(default=None, alias="updatedAt")


class DatasetCreate(BaseModel):
    """Schema for creating dataset (metadata only)."""
    name: str
    description: Optional[str] = None
    file_name: str = Field(alias="fileName")
    file_size: int = Field(alias="fileSize")


class DatasetUpdate(BaseModel):
    """Schema for updating dataset."""
    name: Optional[str] = None
    description: Optional[str] = None
    validation_status: Optional[ValidationStatus] = Field(default=None, alias="validationStatus")
    validation_errors: Optional[List[str]] = Field(default=None, alias="validationErrors")


class DatasetPreview(BaseModel):
    """Dataset preview data."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: UUID
    created_at: Optional[datetime] = Field(default=None, alias="createdAt")
    updated_at: Optional[datetime] = Field(default=None, alias="updatedAt")
    dataset_id: UUID = Field(alias="datasetId")
    columns: List[str]
    sample_rows: List[Dict[str, Any]] = Field(alias="sampleRows")
    row_count: int = Field(alias="rowCount")
    missing_values: Dict[str, int] = Field(alias="missingValues")
    feature_summary: Dict[str, Dict[str, Any]] = Field(alias="featureSummary")


class DatasetUploadResponse(BaseModel):
    """Response for dataset upload."""
    model_config = ConfigDict(populate_by_name=True)

    dataset: Dataset
    preview: Optional[DatasetPreview] = None
    validation_status: ValidationStatus = Field(alias="validationStatus")