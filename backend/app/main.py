import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

import app.models  # noqa: F401  Ensure all SQLAlchemy models are registered on Base.metadata
from app.api.routes import auth, dashboard, products, profile, stock_movements, suppliers, users
from app.core.config import get_settings
from app.database.base import Base
from app.database.connection import engine

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s [%(levelname)s] %(name)s: %(message)s",
)
logger = logging.getLogger("stockflow")


@asynccontextmanager
async def lifespan(_: FastAPI):
    if engine is not None:
        logger.info("Initializing database tables via SQLAlchemy create_all()...")
        Base.metadata.create_all(bind=engine)
    else:
        logger.warning("DATABASE_URL is not set. Skipping create_all() on startup.")
    yield


settings = get_settings()

app = FastAPI(
    title=f"{settings.APP_NAME} API",
    version="1.0.0",
    description="Inventory Management System with custom JWT authentication and RBAC.",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[settings.FRONTEND_URL.rstrip("/")],
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization"],
)


@app.get("/api/health", tags=["Health"])
def health_check():
    return {"status": "ok", "app": settings.APP_NAME}


app.include_router(auth.router, prefix="/api")
app.include_router(dashboard.router, prefix="/api")
app.include_router(products.router, prefix="/api")
app.include_router(suppliers.router, prefix="/api")
app.include_router(stock_movements.router, prefix="/api")
app.include_router(profile.router, prefix="/api")
app.include_router(users.router, prefix="/api")
