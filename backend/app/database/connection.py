from collections.abc import Generator
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import get_settings

settings = get_settings()

# Create SQLAlchemy engine for Supabase PostgreSQL.
# pool_pre_ping=True ensures stale connections from poolers are recycled cleanly.
engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,
    pool_size=5,
    max_overflow=10,
) if settings.DATABASE_URL else None

SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
) if engine else None


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency that yields a database session and closes it safely."""
    if SessionLocal is None:
        raise RuntimeError(
            "DATABASE_URL is not configured. Please set DATABASE_URL in backend/.env."
        )
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
