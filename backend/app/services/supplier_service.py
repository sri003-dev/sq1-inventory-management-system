from fastapi import HTTPException, status
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from app.models.product import Product
from app.models.supplier import Supplier
from app.schemas.supplier import SupplierCreate, SupplierResponse, SupplierUpdate


def _to_supplier_response(supplier: Supplier, product_count: int) -> SupplierResponse:
    return SupplierResponse(
        id=supplier.id,
        name=supplier.name,
        contact_person=supplier.contact_person,
        email=supplier.email,
        phone=supplier.phone,
        address=supplier.address,
        product_count=product_count,
        created_at=supplier.created_at,
        updated_at=supplier.updated_at,
    )


def list_suppliers(db: Session, search: str | None = None) -> tuple[list[SupplierResponse], int]:
    query = db.query(
        Supplier,
        func.count(Product.id).label("product_count"),
    ).outerjoin(Product, Product.supplier_id == Supplier.id)

    if search and search.strip():
        pattern = f"%{search.strip()}%"
        query = query.filter(
            or_(
                Supplier.name.ilike(pattern),
                Supplier.contact_person.ilike(pattern),
                Supplier.email.ilike(pattern),
                Supplier.phone.ilike(pattern),
            )
        )

    rows = query.group_by(Supplier.id).order_by(Supplier.name.asc()).all()
    items = [_to_supplier_response(supplier, count) for supplier, count in rows]
    return items, len(items)


def get_supplier_by_id(db: Session, supplier_id: int) -> SupplierResponse:
    row = (
        db.query(Supplier, func.count(Product.id).label("product_count"))
        .outerjoin(Product, Product.supplier_id == Supplier.id)
        .filter(Supplier.id == supplier_id)
        .group_by(Supplier.id)
        .first()
    )
    if not row:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found.")
    supplier, count = row
    return _to_supplier_response(supplier, count)


def create_supplier(db: Session, payload: SupplierCreate) -> SupplierResponse:
    supplier = Supplier(
        name=payload.name.strip(),
        contact_person=payload.contact_person.strip(),
        email=payload.email.strip().lower(),
        phone=payload.phone.strip(),
        address=payload.address.strip(),
    )
    db.add(supplier)
    db.commit()
    db.refresh(supplier)
    return _to_supplier_response(supplier, 0)


def update_supplier(db: Session, supplier_id: int, payload: SupplierUpdate) -> SupplierResponse:
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found.")

    supplier.name = payload.name.strip()
    supplier.contact_person = payload.contact_person.strip()
    supplier.email = payload.email.strip().lower()
    supplier.phone = payload.phone.strip()
    supplier.address = payload.address.strip()

    db.commit()
    db.refresh(supplier)
    product_count = db.query(func.count(Product.id)).filter(Product.supplier_id == supplier.id).scalar() or 0
    return _to_supplier_response(supplier, product_count)


def delete_supplier(db: Session, supplier_id: int) -> None:
    supplier = db.query(Supplier).filter(Supplier.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Supplier not found.")

    linked_products = db.query(Product.id).filter(Product.supplier_id == supplier_id).first()
    if linked_products:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Cannot delete supplier while products are still associated with them.",
        )

    db.delete(supplier)
    db.commit()
