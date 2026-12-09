from datetime import datetime, timedelta, timezone
from decimal import Decimal

from sqlalchemy import desc, func
from sqlalchemy.orm import Session, joinedload

from app.models.product import Product
from app.models.stock_movement import MovementType, StockMovement
from app.models.supplier import Supplier
from app.models.user import User
from app.schemas.dashboard import (
    AdminDashboardResponse,
    CategoryDistributionItem,
    MonthlyMovementItem,
    StaffDashboardResponse,
)
from app.services.product_service import to_product_response
from app.services.stock_movement_service import to_movement_response


def get_admin_dashboard(db: Session) -> AdminDashboardResponse:
    total_products = db.query(func.count(Product.id)).scalar() or 0
    total_stock_quantity = db.query(func.coalesce(func.sum(Product.quantity), 0)).scalar() or 0
    total_inventory_value = (
        db.query(
            func.coalesce(func.sum(Product.quantity * Product.unit_price), Decimal("0.00"))
        ).scalar()
        or Decimal("0.00")
    )
    low_stock_products = (
        db.query(func.count(Product.id))
        .filter(Product.quantity > 0, Product.quantity <= Product.minimum_stock_level)
        .scalar()
        or 0
    )
    out_of_stock_products = (
        db.query(func.count(Product.id)).filter(Product.quantity <= 0).scalar() or 0
    )
    total_suppliers = db.query(func.count(Supplier.id)).scalar() or 0

    recent_movements_rows = (
        db.query(StockMovement)
        .options(
            joinedload(StockMovement.product),
            joinedload(StockMovement.performed_by_user),
        )
        .order_by(desc(StockMovement.created_at), desc(StockMovement.id))
        .limit(8)
        .all()
    )

    low_stock_rows = (
        db.query(Product)
        .options(joinedload(Product.supplier))
        .filter(Product.quantity <= Product.minimum_stock_level)
        .order_by(Product.quantity.asc(), Product.name.asc())
        .limit(6)
        .all()
    )

    category_rows = (
        db.query(
            Product.category,
            func.count(Product.id).label("product_count"),
            func.coalesce(func.sum(Product.quantity), 0).label("total_quantity"),
            func.coalesce(
                func.sum(Product.quantity * Product.unit_price), Decimal("0.00")
            ).label("total_value"),
        )
        .group_by(Product.category)
        .order_by(desc("total_quantity"))
        .all()
    )

    # Monthly stock-in vs stock-out for the last 6 months
    now = datetime.now(timezone.utc)
    six_months_ago = (now.replace(day=1, hour=0, minute=0, second=0, microsecond=0) - timedelta(days=150)).replace(day=1)

    movements_last_6m = (
        db.query(StockMovement.type, StockMovement.quantity, StockMovement.created_at)
        .filter(StockMovement.created_at >= six_months_ago)
        .all()
    )

    # Build ordered month buckets
    buckets: dict[str, dict[str, int]] = {}
    cursor = six_months_ago
    for _ in range(6):
        key = cursor.strftime("%b %Y")
        buckets[key] = {"stock_in": 0, "stock_out": 0}
        # Advance to next month
        next_month = (cursor.replace(day=28) + timedelta(days=4)).replace(day=1)
        cursor = next_month

    for m_type, qty, created_at in movements_last_6m:
        key = created_at.strftime("%b %Y")
        if key in buckets:
            if m_type == MovementType.IN:
                buckets[key]["stock_in"] += qty
            else:
                buckets[key]["stock_out"] += qty

    monthly_movements = [
        MonthlyMovementItem(
            month=month_label,
            stock_in=vals["stock_in"],
            stock_out=vals["stock_out"],
        )
        for month_label, vals in buckets.items()
    ]

    return AdminDashboardResponse(
        total_products=total_products,
        total_stock_quantity=int(total_stock_quantity),
        total_inventory_value=Decimal(total_inventory_value),
        low_stock_products=low_stock_products,
        out_of_stock_products=out_of_stock_products,
        total_suppliers=total_suppliers,
        recent_movements=[to_movement_response(m) for m in recent_movements_rows],
        low_stock_alerts=[to_product_response(p) for p in low_stock_rows],
        category_distribution=[
            CategoryDistributionItem(
                category=row.category,
                product_count=row.product_count,
                total_quantity=int(row.total_quantity),
                total_value=Decimal(row.total_value),
            )
            for row in category_rows
        ],
        monthly_movements=monthly_movements,
    )


def get_staff_dashboard(db: Session, current_user: User) -> StaffDashboardResponse:
    available_products = (
        db.query(func.count(Product.id)).filter(Product.quantity > 0).scalar() or 0
    )
    low_stock_products = (
        db.query(func.count(Product.id))
        .filter(Product.quantity > 0, Product.quantity <= Product.minimum_stock_level)
        .scalar()
        or 0
    )
    out_of_stock_products = (
        db.query(func.count(Product.id)).filter(Product.quantity <= 0).scalar() or 0
    )
    my_movements_count = (
        db.query(func.count(StockMovement.id))
        .filter(StockMovement.performed_by == current_user.id)
        .scalar()
        or 0
    )

    recent_activity_rows = (
        db.query(StockMovement)
        .options(
            joinedload(StockMovement.product),
            joinedload(StockMovement.performed_by_user),
        )
        .filter(StockMovement.performed_by == current_user.id)
        .order_by(desc(StockMovement.created_at), desc(StockMovement.id))
        .limit(8)
        .all()
    )

    low_stock_rows = (
        db.query(Product)
        .options(joinedload(Product.supplier))
        .filter(Product.quantity <= Product.minimum_stock_level)
        .order_by(Product.quantity.asc(), Product.name.asc())
        .limit(6)
        .all()
    )

    return StaffDashboardResponse(
        available_products=available_products,
        low_stock_products=low_stock_products,
        out_of_stock_products=out_of_stock_products,
        my_movements_count=my_movements_count,
        recent_activity=[to_movement_response(m) for m in recent_activity_rows],
        low_stock_alerts=[to_product_response(p) for p in low_stock_rows],
    )
