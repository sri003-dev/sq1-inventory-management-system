import hashlib
import secrets
import uuid
from datetime import datetime, timedelta, timezone

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError

from app.core.config import get_settings

# Argon2id password hasher (default type in argon2-cffi is Argon2id)
_password_hasher = PasswordHasher(
    time_cost=2,
    memory_cost=65536,  # 64 MiB
    parallelism=1,
)


def hash_password(plain_password: str) -> str:
    """Hash a plain-text password using Argon2id."""
    return _password_hasher.hash(plain_password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plain-text password against an Argon2id hash."""
    try:
        return _password_hasher.verify(password_hash, plain_password)
    except (VerifyMismatchError, InvalidHashError, VerificationError):
        return False


def needs_password_rehash(password_hash: str) -> bool:
    """Check whether an existing Argon2id hash should be upgraded."""
    return _password_hasher.check_needs_rehash(password_hash)


def hash_token(raw_token: str) -> str:
    """Hash a token with SHA-256 before storing it in PostgreSQL."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def generate_reset_token() -> str:
    """Generate a cryptographically secure URL-safe token for password reset."""
    return secrets.token_urlsafe(32)


def _require_jwt_secret() -> str:
    settings = get_settings()
    if not settings.JWT_SECRET or settings.JWT_SECRET == "replace-with-a-long-random-secret-key":
        raise RuntimeError("JWT_SECRET is not configured. Set a strong JWT_SECRET in backend/.env.")
    return settings.JWT_SECRET


def create_access_token(user_id: int, role: str) -> str:
    """Create a short-lived signed JWT access token."""
    settings = get_settings()
    secret = _require_jwt_secret()
    now = datetime.now(timezone.utc)
    expires_at = now + timedelta(minutes=settings.JWT_ACCESS_TOKEN_EXPIRES_MINUTES)

    payload = {
        "sub": str(user_id),
        "role": role,
        "type": "access",
        "iss": settings.JWT_ISSUER,
        "iat": now,
        "exp": expires_at,
    }
    return jwt.encode(payload, secret, algorithm=settings.JWT_ALGORITHM)


def create_refresh_token(user_id: int, remember_me: bool = False) -> tuple[str, datetime]:
    """Create a signed JWT refresh token and return (token, expires_at)."""
    settings = get_settings()
    secret = _require_jwt_secret()
    now = datetime.now(timezone.utc)
    days = (
        settings.JWT_REMEMBER_ME_REFRESH_TOKEN_EXPIRES_DAYS
        if remember_me
        else settings.JWT_REFRESH_TOKEN_EXPIRES_DAYS
    )
    expires_at = now + timedelta(days=days)

    payload = {
        "sub": str(user_id),
        "jti": str(uuid.uuid4()),
        "type": "refresh",
        "remember_me": remember_me,
        "iss": settings.JWT_ISSUER,
        "iat": now,
        "exp": expires_at,
    }
    token = jwt.encode(payload, secret, algorithm=settings.JWT_ALGORITHM)
    return token, expires_at


def decode_token(token: str, expected_type: str) -> dict:
    """
    Verify JWT signature, expiration, issuer, and token type.
    Raises jwt.InvalidTokenError on any validation failure.
    """
    settings = get_settings()
    secret = _require_jwt_secret()

    payload = jwt.decode(
        token,
        secret,
        algorithms=[settings.JWT_ALGORITHM],
        issuer=settings.JWT_ISSUER,
        options={"require": ["sub", "type", "iss", "exp", "iat"]},
    )
    if payload.get("type") != expected_type:
        raise jwt.InvalidTokenError(f"Invalid token type: expected {expected_type}")
    return payload
