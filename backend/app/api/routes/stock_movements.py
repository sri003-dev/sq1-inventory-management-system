from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import require_role
from app.database.connection import get_db
from app.models.user import User, UserRole
from app.schemas.stock_movement import (
    StockMovementCreate,
    StockMovementListResponse,
    StockMovementResponse,
)
from app.services import stock_movement_service

router = APIRouter(prefix="/stock-movements", tags=["Stock Movements"])


@router.get("", response_model=StockMovementListResponse)
def list_stock_movements(
    search: str | None = Query(default=None),
    type: str | None = Query(default=None),
    product_id: int | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=15, ge=1, le=100),
    _: User = Depends(require_role(UserRole.ADMIN, UserRole.STAFF)),
    db: Session = Depends(get_db),
):
    return stock_movement_service.list_stock_movements(
        db=db,
        search=search,
        movement_type=type,
        product_id=product_id,
        page=page,
        page_size=page_size,
    )


@router.post("", response_model=StockMovementResponse, status_code=status.HTTP_201_CREATED)
def record_stock_movement(
    payload: StockMovementCreate,
    current_user: User = Depends(require_role(UserRole.ADMIN, UserRole.STAFF)),
    db: Session = Depends(get_db),
):
    return stock_movement_service.record_stock_movement(db, payload, current_user)
