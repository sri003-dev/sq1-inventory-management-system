from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import require_authentication, require_role
from app.database.connection import get_db
from app.models.user import User, UserRole
from app.schemas.auth import MessageResponse
from app.schemas.supplier import (
    SupplierCreate,
    SupplierListResponse,
    SupplierResponse,
    SupplierUpdate,
)
from app.services import supplier_service

router = APIRouter(prefix="/suppliers", tags=["Suppliers"])


@router.get("", response_model=SupplierListResponse)
def list_suppliers(
    search: str | None = Query(default=None),
    _: User = Depends(require_authentication),
    db: Session = Depends(get_db),
):
    items, total = supplier_service.list_suppliers(db, search=search)
    return SupplierListResponse(items=items, total=total)


@router.get("/{supplier_id}", response_model=SupplierResponse)
def get_supplier(
    supplier_id: int,
    _: User = Depends(require_authentication),
    db: Session = Depends(get_db),
):
    return supplier_service.get_supplier_by_id(db, supplier_id)


@router.post("", response_model=SupplierResponse, status_code=status.HTTP_201_CREATED)
def create_supplier(
    payload: SupplierCreate,
    _: User = Depends(require_role(UserRole.ADMIN)),
    db: Session = Depends(get_db),
):
    return supplier_service.create_supplier(db, payload)


@router.put("/{supplier_id}", response_model=SupplierResponse)
def update_supplier(
    supplier_id: int,
    payload: SupplierUpdate,
    _: User = Depends(require_role(UserRole.ADMIN)),
    db: Session = Depends(get_db),
):
    return supplier_service.update_supplier(db, supplier_id, payload)


@router.delete("/{supplier_id}", response_model=MessageResponse)
def delete_supplier(
    supplier_id: int,
    _: User = Depends(require_role(UserRole.ADMIN)),
    db: Session = Depends(get_db),
):
    supplier_service.delete_supplier(db, supplier_id)
    return MessageResponse(message="Supplier deleted successfully.")
