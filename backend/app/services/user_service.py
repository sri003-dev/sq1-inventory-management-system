from datetime import datetime, timezone

from fastapi import HTTPException, status
from sqlalchemy import or_
from sqlalchemy.orm import Session

from app.core.security import hash_password, verify_password
from app.models.token import RefreshToken
from app.models.user import User, UserRole
from app.schemas.user import ChangePasswordRequest, ProfileUpdateRequest


def update_own_profile(db: Session, current_user: User, payload: ProfileUpdateRequest) -> User:
    current_user.name = payload.name.strip()
    db.commit()
    db.refresh(current_user)
    return current_user


def change_own_password(db: Session, current_user: User, payload: ChangePasswordRequest) -> None:
    if not current_user.password_hash or not verify_password(
        payload.current_password, current_user.password_hash
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )

    current_user.password_hash = hash_password(payload.new_password)
    now = datetime.now(timezone.utc)

    # Revoke other refresh tokens on password change
    db.query(RefreshToken).filter(
        RefreshToken.user_id == current_user.id,
        RefreshToken.revoked_at.is_(None),
    ).update({"revoked_at": now}, synchronize_session=False)
    db.commit()


def list_users(db: Session, search: str | None = None) -> tuple[list[User], int]:
    query = db.query(User)
    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                User.name.ilike(pattern),
                User.email.ilike(pattern),
            )
        )
    users = query.order_by(User.created_at.desc()).all()
    return users, len(users)


def get_user_by_id(db: Session, user_id: int) -> User:
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found.")
    return user


def update_user_role(
    db: Session, target_user_id: int, new_role: UserRole, acting_admin: User
) -> User:
    if target_user_id == acting_admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot change your own administrative role.",
        )

    user = get_user_by_id(db, target_user_id)
    if user.role == UserRole.ADMIN and new_role != UserRole.ADMIN:
        other_active_admins = (
            db.query(User)
            .filter(
                User.role == UserRole.ADMIN,
                User.is_active.is_(True),
                User.id != user.id,
            )
            .count()
        )
        if other_active_admins == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot demote the last active administrator.",
            )

    user.role = new_role
    db.commit()
    db.refresh(user)
    return user


def update_user_status(
    db: Session, target_user_id: int, is_active: bool, acting_admin: User
) -> User:
    if target_user_id == acting_admin.id:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You cannot deactivate your own account.",
        )

    user = get_user_by_id(db, target_user_id)
    if user.role == UserRole.ADMIN and not is_active:
        other_active_admins = (
            db.query(User)
            .filter(
                User.role == UserRole.ADMIN,
                User.is_active.is_(True),
                User.id != user.id,
            )
            .count()
        )
        if other_active_admins == 0:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Cannot deactivate the last active administrator.",
            )

    user.is_active = is_active
    if not is_active:
        now = datetime.now(timezone.utc)
        db.query(RefreshToken).filter(
            RefreshToken.user_id == user.id,
            RefreshToken.revoked_at.is_(None),
        ).update({"revoked_at": now}, synchronize_session=False)

    db.commit()
    db.refresh(user)
    return user
