from pydantic import BaseModel, Field

from app.models.user import UserRole
from app.schemas.auth import UserPublic


class ProfileUpdateRequest(BaseModel):
    # Role cannot be modified via profile updates.
    name: str = Field(min_length=2, max_length=120)


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class UserRoleUpdateRequest(BaseModel):
    role: UserRole


class UserStatusUpdateRequest(BaseModel):
    is_active: bool


class UserListResponse(BaseModel):
    items: list[UserPublic]
    total: int
