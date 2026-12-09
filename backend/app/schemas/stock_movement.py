from datetime import datetime
from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models.stock_movement import MovementType


class StockMovementCreate(BaseModel):
    product_id: int = Field(gt=0)
    type: MovementType
    quantity: int = Field(gt=0, le=1_000_000)
    reason: str | None = Field(default=None, max_length=255)
    reference_number: str | None = Field(default=None, max_length=100)
    notes: str | None = Field(default=None, max_length=1000)

    @model_validator(mode="after")
    def validate_stock_out_reason(self) -> "StockMovementCreate":
        if self.type == MovementType.OUT and not (self.reason and self.reason.strip()):
            raise ValueError("Reason is required for Stock Out transactions.")
        return self


class StockMovementResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    product_id: int
    product_name: str
    product_category: str
    type: MovementType
    quantity: int
    previous_stock: int
    new_stock: int
    performed_by: int
    performed_by_name: str
    performed_by_role: str
    reason: str | None
    reference_number: str | None
    notes: str | None
    created_at: datetime


class StockMovementListResponse(BaseModel):
    items: list[StockMovementResponse]
    total: int
    page: int
    page_size: int
    total_pages: int
