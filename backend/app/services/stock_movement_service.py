import math
from fastapi import HTTPException, status
from sqlalchemy import desc, or_
from sqlalchemy.orm import Session, joinedload

from app.models.product import Product
from app.models.stock_movement import MovementType, StockMovement
from app.models.user import User
from app.schemas.stock_movement import (
    StockMovementCreate,
    StockMovementListResponse,
    StockMovementResponse,
)


def to_movement_response(movement: StockMovement) -> StockMovementResponse:
    return StockMovementResponse(
        id=movement.id,
        product_id=movement.product_id,
        product_name=movement.product.name if movement.product else "Deleted Product",
        product_category=movement.product.category if movement.product else "N/A",
        type=movement.type,
        quantity=movement.quantity,
        previous_stock=movement.previous_stock,
        new_stock=movement.new_stock,
        performed_by=movement.performed_by,
        performed_by_name=movement.performed_by_user.name if movement.performed_by_user else "Unknown",
        performed_by_role=movement.performed_by_user.role.value if movement.performed_by_user else "STAFF",
        reason=movement.reason,
        reference_number=movement.reference_number,
        notes=movement.notes,
        created_at=movement.created_at,
    )


def record_stock_movement(
    db: Session, payload: StockMovementCreate, current_user: User
) -> StockMovementResponse:
    """
    Atomically update product stock and append an immutable StockMovement record.
    Uses SELECT ... FOR UPDATE row locking inside a PostgreSQL transaction to
    handle concurrent stock updates safely and prevent negative stock.
    """
    try:
        product = (
            db.query(Product)
            .filter(Product.id == payload.product_id)
            .with_for_update()
            .first()
        )
        if not product:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Product not found.",
            )

        previous_stock = product.quantity

        if payload.type == MovementType.IN:
            new_stock = previous_stock + payload.quantity
        else:
            if previous_stock < payload.quantity:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail=f"Insufficient stock. Available quantity is {previous_stock}.",
                )
            new_stock = previous_stock - payload.quantity

        product.quantity = new_stock

        movement = StockMovement(
            product_id=product.id,
            type=payload.type,
            quantity=payload.quantity,
            previous_stock=previous_stock,
            new_stock=new_stock,
            performed_by=current_user.id,
            reason=payload.reason.strip() if payload.reason else None,
            reference_number=payload.reference_number.strip() if payload.reference_number else None,
            notes=payload.notes.strip() if payload.notes else None,
        )
        db.add(movement)
        db.commit()
        db.refresh(movement)
    except HTTPException:
        db.rollback()
        raise
    except Exception:
        db.rollback()
        raise

    created = (
        db.query(StockMovement)
        .options(
            joinedload(StockMovement.product),
            joinedload(StockMovement.performed_by_user),
        )
        .filter(StockMovement.id == movement.id)
        .first()
    )
    return to_movement_response(created)


def list_stock_movements(
    db: Session,
    search: str | None = None,
    movement_type: str | None = None,
    product_id: int | None = None,
    page: int = 1,
    page_size: int = 15,
) -> StockMovementListResponse:
    query = (
        db.query(StockMovement)
        .join(Product, StockMovement.product_id == Product.id)
        .join(User, StockMovement.performed_by == User.id)
        .options(
            joinedload(StockMovement.product),
            joinedload(StockMovement.performed_by_user),
        )
    )

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Product.name.ilike(pattern),
                User.name.ilike(pattern),
                StockMovement.reference_number.ilike(pattern),
                StockMovement.reason.ilike(pattern),
                StockMovement.notes.ilike(pattern),
            )
        )

    if movement_type in ("IN", "OUT"):
        query = query.filter(StockMovement.type == MovementType(movement_type))

    if product_id:
        query = query.filter(StockMovement.product_id == product_id)

    total = query.count()
    total_pages = max(1, math.ceil(total / page_size))
    offset = (page - 1) * page_size

    items = (
        query.order_by(desc(StockMovement.created_at), desc(StockMovement.id))
        .offset(offset)
        .limit(page_size)
        .all()
    )

    return StockMovementListResponse(
        items=[to_movement_response(m) for m in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )
