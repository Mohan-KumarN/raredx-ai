from pydantic_settings import BaseSettings
from typing import Optional


class Settings(BaseSettings):
    # App
    APP_NAME: str = "RareDx AI"
    APP_VERSION: str = "1.0.0"
    DEBUG: bool = True
    SECRET_KEY: str = "raredx-super-secret-key"

    # Database
    DATABASE_URL: str = "postgresql://admin:raredx_pass@localhost:5432/raredx_db"
    POSTGRES_USER: str = "admin"
    POSTGRES_PASSWORD: str = "raredx_pass"
    POSTGRES_DB: str = "raredx_db"

    # ChromaDB
    CHROMA_HOST: str = "localhost"
    CHROMA_PORT: int = 8001
    CHROMA_COLLECTION: str = "medical_knowledge"

    # Ollama
    OLLAMA_HOST: str = "http://localhost:11434"
    OLLAMA_MODEL: str = "llama3"

    # PubMed
    PUBMED_EMAIL: str = "your_email@gmail.com"

    # JWT
    JWT_SECRET: str = "raredx-jwt-secret-2024"
    JWT_ALGORITHM: str = "HS256"
    JWT_EXPIRE_MINUTES: int = 1440

    # Frontend
    FRONTEND_URL: str = "http://localhost:3000"

    class Config:
        env_file = ".env"
        extra = "allow"


# Global settings instance
settings = Settings()