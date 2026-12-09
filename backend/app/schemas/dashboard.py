from decimal import Decimal
from pydantic import BaseModel

from app.schemas.product import ProductResponse
from app.schemas.stock_movement import StockMovementResponse


class CategoryDistributionItem(BaseModel):
    category: str
    product_count: int
    total_quantity: int
    total_value: Decimal


class MonthlyMovementItem(BaseModel):
    month: str
    stock_in: int
    stock_out: int


class AdminDashboardResponse(BaseModel):
    role: str = "ADMIN"
    total_products: int
    total_stock_quantity: int
    total_inventory_value: Decimal
    low_stock_products: int
    out_of_stock_products: int
    total_suppliers: int
    recent_movements: list[StockMovementResponse]
    low_stock_alerts: list[ProductResponse]
    category_distribution: list[CategoryDistributionItem]
    monthly_movements: list[MonthlyMovementItem]


class StaffDashboardResponse(BaseModel):
    role: str = "STAFF"
    available_products: int
    low_stock_products: int
    out_of_stock_products: int
    my_movements_count: int
    recent_activity: list[StockMovementResponse]
    low_stock_alerts: list[ProductResponse]
