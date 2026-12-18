"""
routers/public.py — Public-facing pages (no login required).
"""
from datetime import date
from fastapi import APIRouter, Depends, Request
from fastapi.responses import HTMLResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app import models

router = APIRouter(tags=["public"])
templates = Jinja2Templates(directory="app/templates")

PRIVACY_THRESHOLD = 5   # Hide groups smaller than this


@router.get("/", response_class=HTMLResponse)
def home(request: Request, db: Session = Depends(get_db)):
    """Public home page with totals."""
    total_patients = db.query(func.count(models.Patient.id)).scalar()
    total_cancer = db.query(func.count(models.Disease.id)).filter(
        models.Disease.is_cancer == True
    ).scalar()
    return templates.TemplateResponse("public/home.html", {
        "request": request,
        "total_patients": total_patients,
        "total_cancer": total_cancer,
    })


@router.get("/health-effects", response_class=HTMLResponse)
def health_effects_article(request: Request):
    """Clinical tobacco & health evidence article sourced from CDC."""
    return templates.TemplateResponse("public/article.html", {"request": request})


@router.get("/api/stats/graphs")
def graph_data(db: Session = Depends(get_db)):
    """
    Return JSON for Chart.js.  Privacy rule: any group < 5 is hidden (set to null).

    Returns:
      cancer_by_smoking_years  — avg age at cancer diagnosis grouped by years smoked
      top_diseases             — top 10 most common diseases
      totals                   — patient and cancer counts
    """
    current_year = date.today().year

    # ── 1. Average cancer diagnosis age grouped by years smoked before diagnosis ─
    buckets = {"0-9": [], "10-19": [], "20-29": [], "30+": []}

    cancer_diseases = (
        db.query(models.Disease, models.Patient)
        .join(models.Patient, models.Disease.patient_id == models.Patient.id)
        .filter(models.Disease.is_cancer == True)
        .all()
    )

    for disease, patient in cancer_diseases:
        yrs = disease.diagnosis_year - patient.smoking_start_year
        if yrs < 0:
            continue   # cancer diagnosed before smoking started — exclude
        age_dx = disease.diagnosis_year - patient.birthday.year
        if yrs < 10:
            buckets["0-9"].append(age_dx)
        elif yrs < 20:
            buckets["10-19"].append(age_dx)
        elif yrs < 30:
            buckets["20-29"].append(age_dx)
        else:
            buckets["30+"].append(age_dx)

    cancer_chart = {}
    for label, ages in buckets.items():
        if len(ages) < PRIVACY_THRESHOLD:
            cancer_chart[label] = None     # hidden — too few cases
        else:
            cancer_chart[label] = round(sum(ages) / len(ages), 1)

    # ── 2. Top 10 diseases ───────────────────────────────────────────────────
    top_rows = (
        db.query(models.Disease.disease_name, func.count(models.Disease.id).label("cnt"))
        .group_by(models.Disease.disease_name)
        .order_by(func.count(models.Disease.id).desc())
        .limit(10)
        .all()
    )
    top_diseases = {row.disease_name: row.cnt for row in top_rows
                    if row.cnt >= PRIVACY_THRESHOLD}

    # ── 3. Totals ────────────────────────────────────────────────────────────
    totals = {
        "patients": db.query(func.count(models.Patient.id)).scalar(),
        "cancer_cases": db.query(func.count(models.Disease.id)).filter(
            models.Disease.is_cancer == True).scalar(),
    }

    return {
        "cancer_by_smoking_years": cancer_chart,
        "top_diseases": top_diseases,
        "totals": totals,
    }
