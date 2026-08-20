from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
import logging
import sys
import os

sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from config import settings
from database.connection import create_all_tables, test_connection

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s"
)
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("RareDx AI System Starting...")

    if test_connection():
        logger.info("PostgreSQL connected")
    else:
        logger.error("PostgreSQL connection failed!")

    create_all_tables()
    logger.info("Database tables ready")

    from nlp.extractor import nlp_extractor
    nlp_extractor.initialize()
    logger.info("NLP pipeline ready")

    from agents.discussion_engine import DiscussionEngine
    logger.info("AI Agents ready")

    logger.info("RareDx AI System Online!")
    yield
    logger.info("RareDx AI System Shutting down...")


app = FastAPI(
    title="RareDx AI",
    description="Multi-Agent Rare Disease Diagnosis System",
    version="1.0.0",
    lifespan=lifespan
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Include ALL routers
from api.routes import auth, nlp, agents, feedback, dashboard, cases, analytics, knowledge, agent_registry, newcase, analysis

app.include_router(auth.router)
app.include_router(nlp.router)
app.include_router(agents.router)
app.include_router(feedback.router)
app.include_router(dashboard.router)
app.include_router(cases.router)
app.include_router(analytics.router)
app.include_router(knowledge.router)
app.include_router(agent_registry.router)
app.include_router(newcase.router)
app.include_router(analysis.router)


@app.get("/health")
async def health_check():
    db_status = test_connection()
    return {
        "status": "running",
        "system": "RareDx AI",
        "version": "1.0.0",
        "database": "connected" if db_status else "disconnected",
    }


@app.get("/")
async def root():
    return {
        "message": "Welcome to RareDx AI API",
        "docs": "http://localhost:8000/docs",
        "health": "http://localhost:8000/health"
    }







