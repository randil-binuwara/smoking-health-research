"""
routers/doctor.py — Doctor-only routes.

Doctors can:
  - View their own patient list / dashboard
  - Add a new patient
  - View an individual patient's profile
  - Add a disease to a patient
  - Search patients by ID or name
"""
from datetime import date
from fastapi import APIRouter, Depends, Form, HTTPException, Request
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.dependencies import require_doctor
from app import models

router = APIRouter(prefix="/doctor", tags=["doctor"])
templates = Jinja2Templates(directory="app/templates")


# ── Dashboard ─────────────────────────────────────────────────────────────────

@router.get("/", response_class=HTMLResponse)
def dashboard(
    request: Request,
    current_user: models.User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    patients = (
        db.query(models.Patient)
        .filter(models.Patient.doctor_id == current_user.id)
        .order_by(models.Patient.entered_at.desc())
        .limit(20)
        .all()
    )
    return templates.TemplateResponse("doctor/dashboard.html", {
        "request": request,
        "user": current_user,
        "patients": patients,
    })


# ── Add patient (GET — show form) ─────────────────────────────────────────────

@router.get("/add-patient", response_class=HTMLResponse)
def add_patient_form(
    request: Request,
    current_user: models.User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    extra_questions = (
        db.query(models.ExtraQuestion)
        .filter(models.ExtraQuestion.is_visible == True)
        .all()
    )
    return templates.TemplateResponse("doctor/add_patient.html", {
        "request": request,
        "user": current_user,
        "extra_questions": extra_questions,
        "current_year": date.today().year,
    })


# ── Add patient (POST — save to DB) ──────────────────────────────────────────

@router.post("/add-patient")
async def add_patient_submit(
    request: Request,
    current_user: models.User = Depends(require_doctor),
    db: Session = Depends(get_db),
    # Required fields
    birthday: date = Form(...),
    smoking_start_year: int = Form(...),
    # Optional fields
    name: Optional[str] = Form(default=None),
    sex: Optional[str] = Form(default=None),
    cigarette_type: Optional[str] = Form(default=None),
    height_cm: Optional[float] = Form(default=None),
    weight_kg: Optional[float] = Form(default=None),
):
    # ── Validation ────────────────────────────────────────────────────────────
    errors = []
    if smoking_start_year < birthday.year:
        errors.append("Smoking start year cannot be earlier than the patient's birth year.")
    if smoking_start_year > date.today().year:
        errors.append("Smoking start year cannot be in the future.")

    extra_questions = (
        db.query(models.ExtraQuestion)
        .filter(models.ExtraQuestion.is_visible == True)
        .all()
    )

    if errors:
        return templates.TemplateResponse("doctor/add_patient.html", {
            "request": request,
            "user": current_user,
            "errors": errors,
            "extra_questions": extra_questions,
            "current_year": date.today().year,
        }, status_code=422)

    # ── Create patient ────────────────────────────────────────────────────────
    patient = models.Patient(
        patient_id=models.generate_patient_id(),
        birthday=birthday,
        smoking_start_year=smoking_start_year,
        name=name or None,
        sex=sex or None,
        cigarette_type=cigarette_type or None,
        height_cm=height_cm,
        weight_kg=weight_kg,
        doctor_id=current_user.id,
    )
    db.add(patient)
    db.commit()
    db.refresh(patient)

    # Save answers to dynamic extra questions
    form_data = await request.form()
    for q in extra_questions:
        val = form_data.get(f"extra_{q.id}")
        if val is not None and str(val).strip() != "":
            db.add(models.ExtraAnswer(
                patient_id=patient.id,
                question_id=q.id,
                answer_text=str(val).strip(),
            ))

    # Audit log
    log = models.AuditLog(
        user_id=current_user.id,
        action="create",
        target_type="patient",
        target_id=patient.patient_id,
    )
    db.add(log)
    db.commit()

    return RedirectResponse(url=f"/doctor/patient/{patient.patient_id}", status_code=302)


# ── Patient detail ────────────────────────────────────────────────────────────

@router.get("/patient/{patient_id}", response_class=HTMLResponse)
def patient_detail(
    patient_id: str,
    request: Request,
    current_user: models.User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    patient = (
        db.query(models.Patient)
        .filter(
            models.Patient.patient_id == patient_id,
            models.Patient.doctor_id == current_user.id,  # own patients only
        )
        .first()
    )
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")

    # Audit log — view
    db.add(models.AuditLog(
        user_id=current_user.id, action="view",
        target_type="patient", target_id=patient.patient_id,
    ))
    db.commit()

    return templates.TemplateResponse("doctor/patient_detail.html", {
        "request": request,
        "user": current_user,
        "patient": patient,
        "now_year": date.today().year,
    })


# ── Add disease ───────────────────────────────────────────────────────────────

@router.post("/patient/{patient_id}/add-disease")
def add_disease(
    patient_id: str,
    request: Request,
    current_user: models.User = Depends(require_doctor),
    db: Session = Depends(get_db),
    disease_name: str = Form(...),
    diagnosis_year: int = Form(...),
    is_cancer: bool = Form(default=False),
):
    patient = (
        db.query(models.Patient)
        .filter(
            models.Patient.patient_id == patient_id,
            models.Patient.doctor_id == current_user.id,
        )
        .first()
    )
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")

    # Validation
    current_year = date.today().year
    if diagnosis_year > current_year:
        raise HTTPException(status_code=422, detail="Diagnosis year cannot be in the future.")
    if diagnosis_year < patient.birthday.year:
        raise HTTPException(status_code=422,
                            detail="Diagnosis year cannot be before the patient's birth year.")

    disease = models.Disease(
        patient_id=patient.id,
        disease_name=disease_name,
        diagnosis_year=diagnosis_year,
        is_cancer=is_cancer,
    )
    db.add(disease)
    db.commit()
    return RedirectResponse(url=f"/doctor/patient/{patient_id}", status_code=302)


# ── Search ────────────────────────────────────────────────────────────────────

@router.get("/search", response_class=HTMLResponse)
def search(
    request: Request,
    q: Optional[str] = None,
    current_user: models.User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    results = []
    if q:
        results = (
            db.query(models.Patient)
            .filter(
                models.Patient.doctor_id == current_user.id,
                (models.Patient.patient_id.ilike(f"%{q}%")) |
                (models.Patient.name.ilike(f"%{q}%")),
            )
            .all()
        )
    return templates.TemplateResponse("doctor/search.html", {
        "request": request,
        "user": current_user,
        "results": results,
        "query": q or "",
    })


# ── Research Questions (separate view & per-patient questionnaire) ────────────

@router.get("/questions", response_class=HTMLResponse)
def research_questions_overview(
    request: Request,
    current_user: models.User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    questions = (
        db.query(models.ExtraQuestion)
        .filter(models.ExtraQuestion.is_visible == True)
        .order_by(models.ExtraQuestion.created_at.asc())
        .all()
    )
    patients = (
        db.query(models.Patient)
        .filter(models.Patient.doctor_id == current_user.id)
        .order_by(models.Patient.entered_at.desc())
        .limit(50)
        .all()
    )
    return templates.TemplateResponse("doctor/questions.html", {
        "request": request,
        "user": current_user,
        "questions": questions,
        "patients": patients,
    })


@router.get("/patient/{patient_id}/questions", response_class=HTMLResponse)
def patient_questions_form(
    patient_id: str,
    request: Request,
    saved: Optional[str] = None,
    current_user: models.User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    patient = (
        db.query(models.Patient)
        .filter(
            models.Patient.patient_id == patient_id,
            models.Patient.doctor_id == current_user.id,
        )
        .first()
    )
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")

    questions = (
        db.query(models.ExtraQuestion)
        .filter(models.ExtraQuestion.is_visible == True)
        .order_by(models.ExtraQuestion.created_at.asc())
        .all()
    )
    existing_answers = {
        a.question_id: a.answer_text
        for a in patient.extra_answers
    }
    return templates.TemplateResponse("doctor/patient_questions.html", {
        "request": request,
        "user": current_user,
        "patient": patient,
        "questions": questions,
        "existing_answers": existing_answers,
        "saved": saved == "1",
    })


@router.post("/patient/{patient_id}/questions")
async def patient_questions_submit(
    patient_id: str,
    request: Request,
    current_user: models.User = Depends(require_doctor),
    db: Session = Depends(get_db),
):
    patient = (
        db.query(models.Patient)
        .filter(
            models.Patient.patient_id == patient_id,
            models.Patient.doctor_id == current_user.id,
        )
        .first()
    )
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")

    questions = (
        db.query(models.ExtraQuestion)
        .filter(models.ExtraQuestion.is_visible == True)
        .all()
    )
    form_data = await request.form()

    existing_map = {a.question_id: a for a in patient.extra_answers}
    for q in questions:
        val = form_data.get(f"extra_{q.id}")
        clean_val = str(val).strip() if val is not None else ""
        if q.id in existing_map:
            existing_map[q.id].answer_text = clean_val or None
        elif clean_val:
            db.add(models.ExtraAnswer(
                patient_id=patient.id,
                question_id=q.id,
                answer_text=clean_val,
            ))

    db.add(models.AuditLog(
        user_id=current_user.id,
        action="update",
        target_type="patient_questions",
        target_id=patient.patient_id,
    ))
    db.commit()
    return RedirectResponse(
        url=f"/doctor/patient/{patient_id}/questions?saved=1",
        status_code=302,
    )
