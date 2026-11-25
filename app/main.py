"""
main.py — FastAPI application entry point.

Run with:
    uvicorn app.main:app --reload
"""
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from app.database import engine
from app import models
from app.routers import auth_router, public, doctor, admin, statistician

# ── Create all tables if they don't exist ─────────────────────────────────────
models.Base.metadata.create_all(bind=engine)

# ── App ───────────────────────────────────────────────────────────────────────
app = FastAPI(
    title="Smoking & Health Research",
    description="Research data system for studying smoking and disease.",
    version="1.0.0",
    docs_url="/api/docs",        # Swagger UI for developers
    redoc_url="/api/redoc",
)

# ── Static files (CSS, JS) ────────────────────────────────────────────────────
app.mount("/static", StaticFiles(directory="static"), name="static")

# ── Routers ───────────────────────────────────────────────────────────────────
app.include_router(auth_router.router)
app.include_router(public.router)
app.include_router(doctor.router)
app.include_router(admin.router)
app.include_router(statistician.router)
