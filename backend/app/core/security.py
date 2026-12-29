"""Security utilities for authentication and authorization."""

from datetime import datetime, timedelta, UTC
from typing import Optional, Dict, Any
from uuid import uuid4

from jose import jwt, JWTError
from passlib.context import CryptContext
from pydantic import BaseModel

from app.core.config import settings


# Password hashing
pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto", bcrypt__truncate_error=False)


class TokenPayload(BaseModel):
    """JWT token payload structure."""
    sub: str  # user id
    email: str
    role: str
    exp: int
    iat: int
    jti: str  # JWT ID for token revocation
    type: str = "access"  # access or refresh


class TokenData(BaseModel):
    """Token data returned to client."""
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    expires_in: int  # seconds


def verify_password(plain_password: str, hashed_password: str) -> bool:
    """Verify a plain password against its hash."""
    return pwd_context.verify(plain_password, hashed_password)


def get_password_hash(password: str) -> str:
    """Hash a password."""
    return pwd_context.hash(password)


def create_access_token(
    subject: str,
    email: str,
    role: str = "analyst",
    expires_delta: Optional[timedelta] = None,
) -> str:
    """Create a new access token."""
    if expires_delta:
        expire = datetime.now(UTC) + expires_delta
    else:
        expire = datetime.now(UTC) + timedelta(
            minutes=settings.ACCESS_TOKEN_EXPIRE_MINUTES
        )

    now = datetime.now(UTC)
    payload = {
        "sub": subject,
        "email": email,
        "role": role,
        "exp": int(expire.timestamp()),
        "iat": int(now.timestamp()),
        "jti": str(uuid4()),
        "type": "access",
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_refresh_token(
    subject: str,
    email: str,
    role: str = "analyst",
) -> str:
    """Create a new refresh token."""
    expire = datetime.now(UTC) + timedelta(days=settings.REFRESH_TOKEN_EXPIRE_DAYS)
    now = datetime.now(UTC)
    payload = {
        "sub": subject,
        "email": email,
        "role": role,
        "exp": int(expire.timestamp()),
        "iat": int(now.timestamp()),
        "jti": str(uuid4()),
        "type": "refresh",
    }
    return jwt.encode(payload, settings.SECRET_KEY, algorithm=settings.ALGORITHM)


def create_token_pair(
    subject: str,
    email: str,
    role: str = "analyst",
) -> TokenData:
    """Create both access and refresh tokens."""
    access_token = create_access_token(subject, email, role)
    refresh_token = create_refresh_token(subject, email, role)

    return TokenData(
        access_token=access_token,
        refresh_token=refresh_token,
        expires_in=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
    )


def decode_token(token: str) -> Optional[TokenPayload]:
    """Decode and validate a JWT token."""
    try:
        payload = jwt.decode(
            token,
            settings.SECRET_KEY,
            algorithms=[settings.ALGORITHM],
        )
        return TokenPayload(**payload)
    except JWTError:
        return None


def decode_access_token(token: str) -> Optional[TokenPayload]:
    """Decode and validate an access token specifically."""
    payload = decode_token(token)
    if payload and payload.type == "access":
        return payload
    return None


def decode_refresh_token(token: str) -> Optional[TokenPayload]:
    """Decode and validate a refresh token specifically."""
    payload = decode_token(token)
    if payload and payload.type == "refresh":
        return payload
    return None


# Token blacklist for revocation (in production, use Redis)
_token_blacklist: Dict[str, datetime] = {}


def revoke_token(jti: str, expires_at: datetime) -> None:
    """Add a token to the blacklist."""
    _token_blacklist[jti] = expires_at


def is_token_revoked(jti: str) -> bool:
    """Check if a token is revoked."""
    if jti in _token_blacklist:
        if _token_blacklist[jti] > datetime.now(UTC):
            return True
        else:
            # Clean up expired blacklist entries
            del _token_blacklist[jti]
    return False


def cleanup_expired_blacklist() -> None:
    """Remove expired tokens from blacklist."""
    now = datetime.now(UTC)
    expired = [jti for jti, exp in _token_blacklist.items() if exp <= now]
    for jti in expired:
        del _token_blacklist[jti]