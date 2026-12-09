from datetime import datetime, timedelta, timezone

import jwt
from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    generate_reset_token,
    hash_password,
    hash_token,
    needs_password_rehash,
    verify_password,
)
from app.email.smtp import send_password_reset_email
from app.models.token import PasswordResetToken, RefreshToken
from app.models.user import User, UserRole
from app.schemas.auth import LoginRequest, RegisterRequest


def register_user(db: Session, payload: RegisterRequest) -> User:
    """
    Register a new user. Always assigns UserRole.STAFF regardless of client input.
    """
    normalized_email = payload.email.strip().lower()
    existing = db.query(User).filter(User.email == normalized_email).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists.",
        )

    user = User(
        name=payload.name.strip(),
        email=normalized_email,
        password_hash=hash_password(payload.password),
        role=UserRole.STAFF,  # Enforced server-side: public registration is always STAFF
        is_active=True,
        email_verified=False,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    return user


def authenticate_user(
    db: Session, payload: LoginRequest
) -> tuple[User, str, str, datetime]:
    """
    Verify credentials, issue access + refresh tokens, and store the hashed
    refresh token in PostgreSQL.
    """
    normalized_email = payload.email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email).first()

    if not user or not user.password_hash:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )

    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your account is inactive. Please contact an administrator.",
        )

    # Upgrade Argon2id parameters transparently if needed
    if needs_password_rehash(user.password_hash):
        user.password_hash = hash_password(payload.password)

    access_token = create_access_token(user.id, user.role.value)
    refresh_token, refresh_expires_at = create_refresh_token(
        user.id, remember_me=payload.remember_me
    )

    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(refresh_token),
            expires_at=refresh_expires_at,
        )
    )
    db.commit()
    db.refresh(user)
    return user, access_token, refresh_token, refresh_expires_at


def rotate_refresh_token(
    db: Session, raw_refresh_token: str | None
) -> tuple[User, str, str, datetime, bool]:
    """
    Validate an incoming refresh token, revoke it, and issue a new rotated pair.
    If a previously revoked token is reused, revoke all active tokens for that user.
    """
    if not raw_refresh_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token missing.",
        )

    try:
        payload = decode_token(raw_refresh_token, expected_type="refresh")
        user_id = int(payload["sub"])
        remember_me = bool(payload.get("remember_me", False))
    except (jwt.PyJWTError, ValueError, KeyError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token.",
        )

    token_digest = hash_token(raw_refresh_token)
    stored_token = (
        db.query(RefreshToken)
        .filter(RefreshToken.token_hash == token_digest)
        .first()
    )

    now = datetime.now(timezone.utc)

    if not stored_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token not recognized.",
        )

    if stored_token.revoked_at is not None:
        # Refresh token reuse detected -> revoke all active tokens for safety
        db.query(RefreshToken).filter(
            RefreshToken.user_id == user_id,
            RefreshToken.revoked_at.is_(None),
        ).update({"revoked_at": now}, synchronize_session=False)
        db.commit()
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session invalidated due to token reuse. Please log in again.",
        )

    expires_at = stored_token.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if expires_at <= now:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token has expired. Please log in again.",
        )

    user = db.query(User).filter(User.id == user_id).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account is unavailable or inactive.",
        )

    # Revoke old refresh token and issue a new rotated refresh token atomically
    stored_token.revoked_at = now
    new_access_token = create_access_token(user.id, user.role.value)
    new_refresh_token, new_expires_at = create_refresh_token(
        user.id, remember_me=remember_me
    )

    db.add(
        RefreshToken(
            user_id=user.id,
            token_hash=hash_token(new_refresh_token),
            expires_at=new_expires_at,
        )
    )
    db.commit()
    return user, new_access_token, new_refresh_token, new_expires_at, remember_me


def revoke_refresh_token(db: Session, raw_refresh_token: str | None) -> None:
    """Revoke a refresh token on logout."""
    if not raw_refresh_token:
        return
    token_digest = hash_token(raw_refresh_token)
    stored_token = (
        db.query(RefreshToken)
        .filter(
            RefreshToken.token_hash == token_digest,
            RefreshToken.revoked_at.is_(None),
        )
        .first()
    )
    if stored_token:
        stored_token.revoked_at = datetime.now(timezone.utc)
        db.commit()


def request_password_reset(db: Session, email: str) -> None:
    """
    Create a single-use hashed password reset token and email the reset link
    via Google SMTP. Never reveals whether the email exists.
    """
    settings = get_settings()
    normalized_email = email.strip().lower()
    user = db.query(User).filter(User.email == normalized_email, User.is_active.is_(True)).first()

    if not user:
        return

    now = datetime.now(timezone.utc)
    # Invalidate any previously unused reset tokens for this user
    db.query(PasswordResetToken).filter(
        PasswordResetToken.user_id == user.id,
        PasswordResetToken.used_at.is_(None),
    ).update({"used_at": now}, synchronize_session=False)

    raw_token = generate_reset_token()
    expires_at = now + timedelta(minutes=settings.PASSWORD_RESET_TOKEN_EXPIRES_MINUTES)

    db.add(
        PasswordResetToken(
            user_id=user.id,
            token_hash=hash_token(raw_token),
            expires_at=expires_at,
        )
    )
    db.commit()

    reset_link = f"{settings.FRONTEND_URL.rstrip('/')}/reset-password?token={raw_token}"
    send_password_reset_email(user.email, user.name, reset_link)


def reset_password_with_token(db: Session, raw_token: str, new_password: str) -> None:
    """Verify single-use reset token, update password with Argon2id, and revoke sessions."""
    now = datetime.now(timezone.utc)
    token_digest = hash_token(raw_token)

    reset_record = (
        db.query(PasswordResetToken)
        .filter(PasswordResetToken.token_hash == token_digest)
        .first()
    )

    if not reset_record or reset_record.used_at is not None:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link is invalid or has already been used.",
        )

    expires_at = reset_record.expires_at
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)

    if expires_at <= now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This password reset link has expired. Please request a new one.",
        )

    user = db.query(User).filter(User.id == reset_record.user_id).first()
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Account is unavailable or inactive.",
        )

    user.password_hash = hash_password(new_password)
    reset_record.used_at = now

    # Revoke all active refresh tokens so old sessions cannot remain logged in
    db.query(RefreshToken).filter(
        RefreshToken.user_id == user.id,
        RefreshToken.revoked_at.is_(None),
    ).update({"revoked_at": now}, synchronize_session=False)

    db.commit()
