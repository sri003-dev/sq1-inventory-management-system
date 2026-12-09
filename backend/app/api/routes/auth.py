from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Request, Response, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.dependencies import (
    ACCESS_COOKIE_NAME,
    REFRESH_COOKIE_NAME,
    get_current_user,
)
from app.database.connection import get_db
from app.models.user import User
from app.schemas.auth import (
    AuthResponse,
    ForgotPasswordRequest,
    LoginRequest,
    MessageResponse,
    RegisterRequest,
    ResetPasswordRequest,
    UserPublic,
)
from app.services import auth_service

router = APIRouter(prefix="/auth", tags=["Authentication"])


def _set_auth_cookies(
    response: Response,
    access_token: str,
    refresh_token: str,
    refresh_expires_at: datetime,
    remember_me: bool,
) -> None:
    settings = get_settings()
    secure = settings.is_production
    samesite = "none" if settings.is_production else "lax"

    response.set_cookie(
        key=ACCESS_COOKIE_NAME,
        value=access_token,
        httponly=True,
        secure=secure,
        samesite=samesite,
        max_age=settings.JWT_ACCESS_TOKEN_EXPIRES_MINUTES * 60,
        path="/",
    )

    refresh_max_age = (
        int((refresh_expires_at - datetime.now(timezone.utc)).total_seconds())
        if remember_me
        else None
    )
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        httponly=True,
        secure=secure,
        samesite=samesite,
        max_age=refresh_max_age,
        path="/api/auth",
    )


def _clear_auth_cookies(response: Response) -> None:
    settings = get_settings()
    secure = settings.is_production
    samesite = "none" if settings.is_production else "lax"

    response.delete_cookie(
        key=ACCESS_COOKIE_NAME,
        path="/",
        secure=secure,
        samesite=samesite,
    )
    response.delete_cookie(
        key=REFRESH_COOKIE_NAME,
        path="/api/auth",
        secure=secure,
        samesite=samesite,
    )


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)):
    user = auth_service.register_user(db, payload)
    return AuthResponse(
        message="Account created successfully. You can now log in.",
        user=UserPublic.model_validate(user),
    )


@router.post("/login", response_model=AuthResponse)
def login(payload: LoginRequest, response: Response, db: Session = Depends(get_db)):
    user, access_token, refresh_token, refresh_expires_at = auth_service.authenticate_user(
        db, payload
    )
    _set_auth_cookies(
        response,
        access_token=access_token,
        refresh_token=refresh_token,
        refresh_expires_at=refresh_expires_at,
        remember_me=payload.remember_me,
    )
    return AuthResponse(
        message="Logged in successfully.",
        user=UserPublic.model_validate(user),
    )


@router.post("/refresh", response_model=AuthResponse)
def refresh_session(request: Request, response: Response, db: Session = Depends(get_db)):
    raw_refresh = request.cookies.get(REFRESH_COOKIE_NAME)
    user, access_token, new_refresh, refresh_expires_at, remember_me = (
        auth_service.rotate_refresh_token(db, raw_refresh)
    )
    _set_auth_cookies(
        response,
        access_token=access_token,
        refresh_token=new_refresh,
        refresh_expires_at=refresh_expires_at,
        remember_me=remember_me,
    )
    return AuthResponse(
        message="Session refreshed.",
        user=UserPublic.model_validate(user),
    )


@router.post("/logout", response_model=MessageResponse)
def logout(request: Request, response: Response, db: Session = Depends(get_db)):
    raw_refresh = request.cookies.get(REFRESH_COOKIE_NAME)
    auth_service.revoke_refresh_token(db, raw_refresh)
    _clear_auth_cookies(response)
    return MessageResponse(message="Logged out successfully.")


@router.get("/me", response_model=UserPublic)
def get_me(current_user: User = Depends(get_current_user)):
    return UserPublic.model_validate(current_user)


@router.post("/forgot-password", response_model=MessageResponse)
def forgot_password(payload: ForgotPasswordRequest, db: Session = Depends(get_db)):
    auth_service.request_password_reset(db, payload.email)
    return MessageResponse(
        message="If an account with that email exists, a password reset link has been sent."
    )


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(payload: ResetPasswordRequest, db: Session = Depends(get_db)):
    auth_service.reset_password_with_token(db, payload.token, payload.new_password)
    return MessageResponse(
        message="Your password has been reset successfully. You can now log in."
    )
