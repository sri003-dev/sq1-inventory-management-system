from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.dependencies import require_authentication
from app.database.connection import get_db
from app.models.user import User, UserRole
from app.schemas.dashboard import AdminDashboardResponse, StaffDashboardResponse
from app.services import dashboard_service

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("", response_model=AdminDashboardResponse | StaffDashboardResponse)
def get_dashboard(
    current_user: User = Depends(require_authentication),
    db: Session = Depends(get_db),
):
    if current_user.role == UserRole.ADMIN:
        return dashboard_service.get_admin_dashboard(db)
    return dashboard_service.get_staff_dashboard(db, current_user)
