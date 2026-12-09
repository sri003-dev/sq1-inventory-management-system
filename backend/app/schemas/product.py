from datetime import datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


StockStatus = Literal["IN_STOCK", "LOW_STOCK", "OUT_OF_STOCK"]


class ProductSupplierSummary(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str


class ProductCreate(BaseModel):
    name: str = Field(min_length=2, max_length=180)
    description: str | None = Field(default=None, max_length=2000)
    category: str = Field(min_length=2, max_length=100)
    quantity: int = Field(ge=0, default=0)
    unit_price: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    minimum_stock_level: int = Field(ge=0, default=5)
    supplier_id: int = Field(gt=0)


class ProductUpdate(BaseModel):
    name: str = Field(min_length=2, max_length=180)
    description: str | None = Field(default=None, max_length=2000)
    category: str = Field(min_length=2, max_length=100)
    unit_price: Decimal = Field(ge=0, max_digits=12, decimal_places=2)
    minimum_stock_level: int = Field(ge=0)
    supplier_id: int = Field(gt=0)


class ProductResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str | None
    category: str
    quantity: int
    unit_price: Decimal
    minimum_stock_level: int
    supplier_id: int
    supplier_name: str
    stock_status: StockStatus
    created_at: datetime
    updated_at: datetime


class ProductListResponse(BaseModel):
    items: list[ProductResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
    categories: list[str]
