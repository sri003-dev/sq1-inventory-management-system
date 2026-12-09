from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import require_authentication
from app.database.connection import get_db
from app.models.user import User
from app.schemas.auth import MessageResponse, UserPublic
from app.schemas.user import ChangePasswordRequest, ProfileUpdateRequest
from app.services import user_service

router = APIRouter(prefix="/profile", tags=["Profile"])


@router.get("", response_model=UserPublic)
def get_profile(current_user: User = Depends(require_authentication)):
    return UserPublic.model_validate(current_user)


@router.put("", response_model=UserPublic)
def update_profile(
    payload: ProfileUpdateRequest,
    current_user: User = Depends(require_authentication),
    db: Session = Depends(get_db),
):
    updated = user_service.update_own_profile(db, current_user, payload)
    return UserPublic.model_validate(updated)


@router.put("/password", response_model=MessageResponse)
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(require_authentication),
    db: Session = Depends(get_db),
):
    user_service.change_own_password(db, current_user, payload)
    return MessageResponse(message="Password updated successfully.")
