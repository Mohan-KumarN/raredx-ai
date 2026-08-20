from sqlalchemy import create_engine, text
from sqlalchemy.orm import sessionmaker, Session
from sqlalchemy.exc import SQLAlchemyError
from typing import Generator
import logging
import sys
import os

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config import settings
from database.models import Base

logger = logging.getLogger(__name__)

# Create database engine
engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,        # Test connection before using
    pool_size=10,              # Max connections in pool
    max_overflow=20,           # Extra connections allowed
    echo=settings.DEBUG        # Log SQL queries in debug mode
)

# Session factory
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine
)


def create_all_tables():
    """Create all tables in database"""
    try:
        Base.metadata.create_all(bind=engine)
        logger.info("✅ All database tables created successfully")
    except SQLAlchemyError as e:
        logger.error(f"❌ Failed to create tables: {e}")
        raise


def get_db() -> Generator[Session, None, None]:
    """FastAPI dependency — provides database session"""
    db = SessionLocal()
    try:
        yield db
    except SQLAlchemyError as e:
        logger.error(f"Database error: {e}")
        db.rollback()
        raise
    finally:
        db.close()


def test_connection() -> bool:
    """Test if database connection works"""
    try:
        with engine.connect() as conn:
            conn.execute(text("SELECT 1"))
        logger.info("✅ Database connection successful")
        return True
    except Exception as e:
        logger.error(f"❌ Database connection failed: {e}")
        return False