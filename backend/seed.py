"""
Secure seed script to create the initial ADMIN account and optional demo inventory
data (suppliers, products, and stock movements) for StockFlow.
Reads ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD from backend/.env.

Usage:
    python seed.py
"""

import sys
from datetime import datetime, timedelta, timezone
from decimal import Decimal

import app.models  # noqa: F401
from app.core.config import get_settings
from app.core.security import hash_password
from app.database.base import Base
from app.database.connection import SessionLocal, engine
from app.models.product import Product
from app.models.stock_movement import MovementType, StockMovement
from app.models.supplier import Supplier
from app.models.user import User, UserRole


def seed_demo_inventory(db, admin_user: User) -> None:
    """Seed initial suppliers, products, and stock movements if the catalog is empty."""
    has_suppliers = db.query(Supplier.id).first() is not None
    has_products = db.query(Product.id).first() is not None
    if has_suppliers or has_products:
        print("Catalog already contains data. Skipping demo inventory seed.")
        return

    suppliers = [
        Supplier(
            name="Apex Tech Distributors",
            contact_person="Priya Nair",
            email="orders@apextech.in",
            phone="+91 98765 43210",
            address="42 MG Road, Indiranagar, Bengaluru, Karnataka 560038",
        ),
        Supplier(
            name="Nova Office & Ergonomics",
            contact_person="Rohan Mehta",
            email="supply@novaoffice.in",
            phone="+91 98201 11223",
            address="Plot 18, MIDC Industrial Area, Pune, Maharashtra 411019",
        ),
        Supplier(
            name="VoltEdge Components",
            contact_person="Ananya Iyer",
            email="sales@voltedge.in",
            phone="+91 99400 77889",
            address="12 Guindy Industrial Estate, Chennai, Tamil Nadu 600032",
        ),
    ]
    db.add_all(suppliers)
    db.flush()

    products = [
        Product(
            name="Dell UltraSharp 27\" 4K Monitor",
            description="27-inch IPS USB-C Hub Monitor (U2723QE)",
            category="Electronics",
            quantity=18,
            unit_price=Decimal("54999.00"),
            minimum_stock_level=5,
            supplier_id=suppliers[0].id,
        ),
        Product(
            name="Logitech MX Master 3S Mouse",
            description="Wireless ergonomic mouse with quiet clicks and MagSpeed scroll",
            category="Peripherals",
            quantity=4,
            unit_price=Decimal("8995.00"),
            minimum_stock_level=8,
            supplier_id=suppliers[0].id,
        ),
        Product(
            name="Keychron K2 Pro Mechanical Keyboard",
            description="Wireless QMK/VIA hot-swappable mechanical keyboard",
            category="Peripherals",
            quantity=25,
            unit_price=Decimal("9499.00"),
            minimum_stock_level=6,
            supplier_id=suppliers[0].id,
        ),
        Product(
            name="ErgoFlow Mesh Task Chair",
            description="Adjustable lumbar support ergonomic office chair",
            category="Furniture",
            quantity=11,
            unit_price=Decimal("18500.00"),
            minimum_stock_level=4,
            supplier_id=suppliers[1].id,
        ),
        Product(
            name="Ubiquiti UniFi 6 Pro Access Point",
            description="Dual-band Wi-Fi 6 enterprise access point",
            category="Networking",
            quantity=0,
            unit_price=Decimal("16200.00"),
            minimum_stock_level=3,
            supplier_id=suppliers[2].id,
        ),
        Product(
            name="APC Back-UPS 1100VA",
            description="Uninterruptible power supply with surge protection",
            category="Power & Backup",
            quantity=14,
            unit_price=Decimal("7450.00"),
            minimum_stock_level=5,
            supplier_id=suppliers[2].id,
        ),
    ]
    db.add_all(products)
    db.flush()

    now = datetime.now(timezone.utc)
    movements = [
        StockMovement(
            product_id=products[0].id,
            type=MovementType.IN,
            quantity=20,
            previous_stock=0,
            new_stock=20,
            performed_by=admin_user.id,
            reference_number="PO-2026-101",
            notes="Initial warehouse restock",
            created_at=now - timedelta(days=25),
        ),
        StockMovement(
            product_id=products[0].id,
            type=MovementType.OUT,
            quantity=2,
            previous_stock=20,
            new_stock=18,
            performed_by=admin_user.id,
            reason="New engineering onboarding",
            reference_number="REQ-2026-014",
            created_at=now - timedelta(days=10),
        ),
        StockMovement(
            product_id=products[1].id,
            type=MovementType.IN,
            quantity=12,
            previous_stock=0,
            new_stock=12,
            performed_by=admin_user.id,
            reference_number="PO-2026-102",
            created_at=now - timedelta(days=20),
        ),
        StockMovement(
            product_id=products[1].id,
            type=MovementType.OUT,
            quantity=8,
            previous_stock=12,
            new_stock=4,
            performed_by=admin_user.id,
            reason="Team equipment dispatch",
            reference_number="REQ-2026-019",
            created_at=now - timedelta(days=5),
        ),
        StockMovement(
            product_id=products[4].id,
            type=MovementType.IN,
            quantity=6,
            previous_stock=0,
            new_stock=6,
            performed_by=admin_user.id,
            reference_number="PO-2026-105",
            created_at=now - timedelta(days=18),
        ),
        StockMovement(
            product_id=products[4].id,
            type=MovementType.OUT,
            quantity=6,
            previous_stock=6,
            new_stock=0,
            performed_by=admin_user.id,
            reason="Floor 3 Wi-Fi upgrade deployment",
            reference_number="REQ-2026-022",
            created_at=now - timedelta(days=2),
        ),
    ]
    db.add_all(movements)
    db.commit()
    print(f"Seeded {len(suppliers)} suppliers, {len(products)} products, and {len(movements)} stock movements.")


def seed_initial_admin() -> None:
    settings = get_settings()

    if engine is None or SessionLocal is None:
        print("ERROR: DATABASE_URL is not configured in backend/.env.")
        sys.exit(1)

    if not settings.ADMIN_EMAIL or not settings.ADMIN_PASSWORD:
        print("ERROR: ADMIN_EMAIL and ADMIN_PASSWORD must be set in backend/.env.")
        sys.exit(1)

    if len(settings.ADMIN_PASSWORD) < 8:
        print("ERROR: ADMIN_PASSWORD must be at least 8 characters long.")
        sys.exit(1)

    Base.metadata.create_all(bind=engine)

    db = SessionLocal()
    try:
        email = settings.ADMIN_EMAIL.strip().lower()
        admin = db.query(User).filter(User.email == email).first()

        if admin:
            if admin.role != UserRole.ADMIN:
                admin.role = UserRole.ADMIN
                db.commit()
                print(f"Updated existing user '{email}' to ADMIN role.")
            else:
                print(f"Admin user '{email}' already exists.")
        else:
            admin = User(
                name=settings.ADMIN_NAME.strip() or "StockFlow Admin",
                email=email,
                password_hash=hash_password(settings.ADMIN_PASSWORD),
                role=UserRole.ADMIN,
                is_active=True,
                email_verified=True,
            )
            db.add(admin)
            db.commit()
            db.refresh(admin)
            print(f"Initial ADMIN user '{email}' created successfully.")

        seed_demo_inventory(db, admin)
    finally:
        db.close()


if __name__ == "__main__":
    seed_initial_admin()
