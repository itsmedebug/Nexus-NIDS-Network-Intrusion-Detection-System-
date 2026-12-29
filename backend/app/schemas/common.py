"""Common Pydantic schemas."""

from datetime import datetime
from typing import Generic, TypeVar, Optional, List
from uuid import UUID
from pydantic import BaseModel, Field, ConfigDict


T = TypeVar("T")


class BaseSchema(BaseModel):
    """Base schema with common configuration."""
    model_config = ConfigDict(
        from_attributes=True,
        populate_by_name=True,
        json_encoders={
            datetime: lambda v: v.isoformat() if v else None,
            UUID: lambda v: str(v) if v else None,
        },
    )


class PaginatedResponse(BaseSchema, Generic[T]):
    """Paginated response schema."""
    data: List[T]
    total: int
    page: int
    page_size: int = Field(alias="pageSize")
    total_pages: int = Field(alias="totalPages")

    @classmethod
    def create(cls, items: List[T], total: int, page: int, page_size: int) -> "PaginatedResponse[T]":
        return cls(
            data=items,
            total=total,
            page=page,
            pageSize=page_size,
            totalPages=(total + page_size - 1) // page_size if page_size > 0 else 0,
        )


class FilterParams(BaseSchema):
    """Common filter parameters."""
    search: Optional[str] = None
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100, alias="pageSize")
    sort_by: Optional[str] = Field(default=None, alias="sortBy")
    sort_order: Optional[str] = Field(default="desc", alias="sortOrder", pattern="^(asc|desc)$")


class TimeRange(BaseSchema):
    """Time range for queries."""
    label: str
    value: str
    hours: int


class BaseEntity(BaseSchema):
    """Base entity with ID and timestamps."""
    id: UUID
    created_at: datetime = Field(alias="createdAt")
    updated_at: datetime = Field(alias="updatedAt")


class MessageResponse(BaseSchema):
    """Simple message response."""
    message: str
    detail: Optional[str] = None


class ErrorResponse(BaseSchema):
    """Error response schema."""
    error: str
    detail: Optional[str] = None
    status_code: int = Field(alias="statusCode")