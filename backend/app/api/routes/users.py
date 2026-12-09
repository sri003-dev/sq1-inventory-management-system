from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.core.dependencies import require_role
from app.database.connection import get_db
from app.models.user import User, UserRole
from app.schemas.auth import UserPublic
from app.schemas.user import (
    UserListResponse,
    UserRoleUpdateRequest,
    UserStatusUpdateRequest,
)
from app.services import user_service

router = APIRouter(prefix="/users", tags=["User Management"])


@router.get("", response_model=UserListResponse)
def list_users(
    search: str | None = Query(default=None),
    _: User = Depends(require_role(UserRole.ADMIN)),
    db: Session = Depends(get_db),
):
    users, total = user_service.list_users(db, search=search)
    return UserListResponse(
        items=[UserPublic.model_validate(u) for u in users],
        total=total,
    )


@router.get("/{user_id}", response_model=UserPublic)
def get_user(
    user_id: int,
    _: User = Depends(require_role(UserRole.ADMIN)),
    db: Session = Depends(get_db),
):
    user = user_service.get_user_by_id(db, user_id)
    return UserPublic.model_validate(user)


@router.patch("/{user_id}/role", response_model=UserPublic)
def update_user_role(
    user_id: int,
    payload: UserRoleUpdateRequest,
    acting_admin: User = Depends(require_role(UserRole.ADMIN)),
    db: Session = Depends(get_db),
):
    updated = user_service.update_user_role(db, user_id, payload.role, acting_admin)
    return UserPublic.model_validate(updated)


@router.patch("/{user_id}/status", response_model=UserPublic)
def update_user_status(
    user_id: int,
    payload: UserStatusUpdateRequest,
    acting_admin: User = Depends(require_role(UserRole.ADMIN)),
    db: Session = Depends(get_db),
):
    updated = user_service.update_user_status(db, user_id, payload.is_active, acting_admin)
    return UserPublic.model_validate(updated)
