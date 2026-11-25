"""
routers/statistician.py — Statistician-only routes.

Statisticians can:
  - See totals (patients, disease records)
  - Download anonymous CSV files (patients, diseases, extra answers)
"""
import csv
import io
from datetime import date
from fastapi import APIRouter, Depends, Request
from fastapi.responses import HTMLResponse, StreamingResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy import func
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import require_statistician
from app import models

router = APIRouter(prefix="/statistician", tags=["statistician"])
templates = Jinja2Templates(directory="app/templates")


@router.get("/", response_class=HTMLResponse)
def dashboard(
    request: Request,
    current_user: models.User = Depends(require_statistician),
    db: Session = Depends(get_db),
):
    total_patients = db.query(func.count(models.Patient.id)).scalar()
    total_diseases = db.query(func.count(models.Disease.id)).scalar()
    return templates.TemplateResponse("statistician/dashboard.html", {
        "request": request,
        "user": current_user,
        "total_patients": total_patients,
        "total_diseases": total_diseases,
    })


@router.get("/download/patients.csv")
def download_patients(
    current_user: models.User = Depends(require_statistician),
    db: Session = Depends(get_db),
):
    """
    Anonymous patient CSV.
    Contains: patient_id, birth_year (NOT full birthday), sex,
              cigarette_type, height_cm, weight_kg, smoking_start_year,
              age (computed), years_smoked (computed), bmi (computed).
    NO name, NO doctor identity.
    """
    patients = db.query(models.Patient).all()

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "patient_id", "birth_year", "sex", "cigarette_type",
        "height_cm", "weight_kg", "smoking_start_year",
        "age", "years_smoked", "bmi",
    ])
    for p in patients:
        writer.writerow([
            p.patient_id,
            p.birthday.year,         # birth year only — no full date
            p.sex or "",
            p.cigarette_type or "",
            p.height_cm or "",
            p.weight_kg or "",
            p.smoking_start_year,
            p.age,
            p.years_smoked,
            p.bmi or "",
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=patients.csv"},
    )


@router.get("/download/diseases.csv")
def download_diseases(
    current_user: models.User = Depends(require_statistician),
    db: Session = Depends(get_db),
):
    """
    Anonymous diseases CSV.
    Contains: patient_id, disease_name, diagnosis_year, is_cancer,
              age_at_diagnosis, years_smoked_before_diagnosis.
    """
    diseases = (
        db.query(models.Disease, models.Patient)
        .join(models.Patient, models.Disease.patient_id == models.Patient.id)
        .all()
    )

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow([
        "patient_id", "disease_name", "diagnosis_year", "is_cancer",
        "age_at_diagnosis", "years_smoked_before_diagnosis",
    ])
    for disease, patient in diseases:
        writer.writerow([
            patient.patient_id,
            disease.disease_name,
            disease.diagnosis_year,
            disease.is_cancer,
            disease.age_at_diagnosis(patient.birthday),
            disease.years_smoked_before_diagnosis(patient.smoking_start_year),
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=diseases.csv"},
    )


@router.get("/download/extra_answers.csv")
def download_extra_answers(
    current_user: models.User = Depends(require_statistician),
    db: Session = Depends(get_db),
):
    """
    Anonymous extra answers CSV.
    Contains: patient_id, question_text, answer.
    """
    answers = (
        db.query(models.ExtraAnswer, models.Patient, models.ExtraQuestion)
        .join(models.Patient, models.ExtraAnswer.patient_id == models.Patient.id)
        .join(models.ExtraQuestion,
              models.ExtraAnswer.question_id == models.ExtraQuestion.id)
        .all()
    )

    output = io.StringIO()
    writer = csv.writer(output)
    writer.writerow(["patient_id", "question", "answer"])
    for answer, patient, question in answers:
        writer.writerow([
            patient.patient_id,
            question.question_text,
            answer.answer_text or "",
        ])

    output.seek(0)
    return StreamingResponse(
        iter([output.getvalue()]),
        media_type="text/csv",
        headers={"Content-Disposition": "attachment; filename=extra_answers.csv"},
    )
