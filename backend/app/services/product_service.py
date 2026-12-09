import math
from fastapi import HTTPException, status
from sqlalchemy import asc, desc, or_
from sqlalchemy.orm import Session, joinedload

from app.models.product import Product
from app.models.stock_movement import MovementType, StockMovement
from app.models.supplier import Supplier
from app.models.user import User
from app.schemas.product import ProductCreate, ProductListResponse, ProductResponse, ProductUpdate, StockStatus


def calculate_stock_status(quantity: int, minimum_stock_level: int) -> StockStatus:
    if quantity <= 0:
        return "OUT_OF_STOCK"
    if quantity <= minimum_stock_level:
        return "LOW_STOCK"
    return "IN_STOCK"


def to_product_response(product: Product) -> ProductResponse:
    return ProductResponse(
        id=product.id,
        name=product.name,
        description=product.description,
        category=product.category,
        quantity=product.quantity,
        unit_price=product.unit_price,
        minimum_stock_level=product.minimum_stock_level,
        supplier_id=product.supplier_id,
        supplier_name=product.supplier.name if product.supplier else "Unknown",
        stock_status=calculate_stock_status(product.quantity, product.minimum_stock_level),
        created_at=product.created_at,
        updated_at=product.updated_at,
    )


def list_products(
    db: Session,
    search: str | None = None,
    category: str | None = None,
    status_filter: str | None = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
    page: int = 1,
    page_size: int = 10,
) -> ProductListResponse:
    query = db.query(Product).options(joinedload(Product.supplier))

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Product.name.ilike(pattern),
                Product.description.ilike(pattern),
                Product.category.ilike(pattern),
            )
        )

    if category and category.strip() and category != "ALL":
        query = query.filter(Product.category == category.strip())

    if status_filter == "OUT_OF_STOCK":
        query = query.filter(Product.quantity <= 0)
    elif status_filter == "LOW_STOCK":
        query = query.filter(Product.quantity > 0, Product.quantity <= Product.minimum_stock_level)
    elif status_filter == "IN_STOCK":
        query = query.filter(Product.quantity > Product.minimum_stock_level)

    sort_columns = {
        "name": Product.name,
        "category": Product.category,
        "quantity": Product.quantity,
        "unit_price": Product.unit_price,
        "created_at": Product.created_at,
    }
    sort_column = sort_columns.get(sort_by, Product.created_at)
    order_fn = asc if sort_order.lower() == "asc" else desc

    total = query.count()
    total_pages = max(1, math.ceil(total / page_size))
    offset = (page - 1) * page_size

    products = (
        query.order_by(order_fn(sort_column), desc(Product.id))
        .offset(offset)
        .limit(page_size)
        .all()
    )

    categories_rows = (
        db.query(Product.category)
        .distinct()
        .order_by(Product.category.asc())
        .all()
    )
    categories = [row[0] for row in categories_rows]

    return ProductListResponse(
        items=[to_product_response(p) for p in products],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
        categories=categories,
    )


def get_product_by_id(db: Session, product_id: int) -> ProductResponse:
    product = (
        db.query(Product)
        .options(joinedload(Product.supplier))
        .filter(Product.id == product_id)
        .first()
    )
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    return to_product_response(product)


def create_product(db: Session, payload: ProductCreate, current_user: User) -> ProductResponse:
    supplier = db.query(Supplier).filter(Supplier.id == payload.supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected supplier not found.")

    product = Product(
        name=payload.name.strip(),
        description=payload.description.strip() if payload.description else None,
        category=payload.category.strip(),
        quantity=payload.quantity,
        unit_price=payload.unit_price,
        minimum_stock_level=payload.minimum_stock_level,
        supplier_id=payload.supplier_id,
    )
    db.add(product)
    db.flush()

    if payload.quantity > 0:
        db.add(
            StockMovement(
                product_id=product.id,
                type=MovementType.IN,
                quantity=payload.quantity,
                previous_stock=0,
                new_stock=payload.quantity,
                performed_by=current_user.id,
                reference_number="INITIAL",
                notes="Initial stock on product creation",
            )
        )

    db.commit()
    db.refresh(product)
    return get_product_by_id(db, product.id)


def update_product(db: Session, product_id: int, payload: ProductUpdate) -> ProductResponse:
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")

    supplier = db.query(Supplier).filter(Supplier.id == payload.supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Selected supplier not found.")

    product.name = payload.name.strip()
    product.description = payload.description.strip() if payload.description else None
    product.category = payload.category.strip()
    product.unit_price = payload.unit_price
    product.minimum_stock_level = payload.minimum_stock_level
    product.supplier_id = payload.supplier_id

    db.commit()
    return get_product_by_id(db, product.id)


def delete_product(db: Session, product_id: int) -> None:
    product = db.query(Product).filter(Product.id == product_id).first()
    if not product:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found.")
    db.delete(product)
    db.commit()
