"""Authentication schemas."""

from typing import Optional, Literal
from pydantic import BaseModel, Field, EmailStr, ConfigDict


class Token(BaseModel):
    """Token response."""
    model_config = ConfigDict(populate_by_name=True)

    access_token: str = Field(alias="accessToken")
    refresh_token: str = Field(alias="refreshToken")
    token_type: str = Field(default="bearer", alias="tokenType")
    expires_in: int = Field(alias="expiresIn")


class TokenPayload(BaseModel):
    """JWT token payload."""
    model_config = ConfigDict(populate_by_name=True)

    sub: str
    email: str
    role: str
    exp: int
    iat: int
    jti: str
    type: str = "access"


class LoginRequest(BaseModel):
    """Login request."""
    email: EmailStr
    password: str


class RegisterRequest(BaseModel):
    """Register request."""
    email: EmailStr
    username: str = Field(min_length=3, max_length=50)
    password: str = Field(min_length=8)
    full_name: Optional[str] = Field(default=None, alias="fullName")


class RefreshTokenRequest(BaseModel):
    """Refresh token request."""
    refresh_token: str = Field(alias="refreshToken")


class PasswordChangeRequest(BaseModel):
    """Password change request."""
    current_password: str = Field(alias="currentPassword")
    new_password: str = Field(min_length=8, alias="newPassword")


UserRole = Literal["admin", "analyst", "viewer"]


class UserResponse(BaseModel):
    """User response."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: str
    email: str
    username: str
    full_name: Optional[str] = Field(default=None, alias="fullName")
    role: UserRole
    is_active: bool = Field(alias="isActive")
    is_superuser: bool = Field(alias="isSuperuser")
    last_login: Optional[str] = Field(default=None, alias="lastLogin")

    @classmethod
    def model_validate(cls, obj):
        """Convert UUID to string for id field and datetime to string for last_login."""
        if hasattr(obj, 'id') and not isinstance(obj.id, str):
            obj.id = str(obj.id)
        if hasattr(obj, 'last_login') and obj.last_login is not None and not isinstance(obj.last_login, str):
            obj.last_login = obj.last_login.isoformat()
        return super().model_validate(obj)


class APIKeyCreate(BaseModel):
    """API key creation request."""
    name: str
    scopes: list[str] = Field(default=[])
    expires_in_days: Optional[int] = Field(default=None, alias="expiresInDays", ge=1)


class APIKeyResponse(BaseModel):
    """API key response (includes raw key only on creation)."""
    model_config = ConfigDict(from_attributes=True, populate_by_name=True)

    id: str
    name: str
    key_prefix: str = Field(alias="keyPrefix")
    scopes: list[str]
    expires_at: Optional[str] = Field(default=None, alias="expiresAt")
    last_used_at: Optional[str] = Field(default=None, alias="lastUsedAt")
    is_active: bool = Field(alias="isActive")
    created_at: str = Field(alias="createdAt")
    # Only included on creation
    raw_key: Optional[str] = Field(default=None, alias="rawKey")