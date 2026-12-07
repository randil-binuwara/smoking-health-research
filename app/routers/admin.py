"""
routers/admin.py — Admin-only routes.

Admins can:
  - Create user accounts (doctor, statistician, admin)
  - Block / unblock accounts (cannot block their own)
  - Add / edit / hide extra questions on the doctor form
"""
from fastapi import APIRouter, Depends, Form, HTTPException, Request
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.auth import hash_password
from app.dependencies import require_admin
from app import models

router = APIRouter(prefix="/admin", tags=["admin"])
templates = Jinja2Templates(directory="app/templates")


# ── Dashboard ─────────────────────────────────────────────────────────────────

@router.get("/", response_class=HTMLResponse)
def dashboard(
    request: Request,
    current_user: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    users = db.query(models.User).order_by(models.User.created_at.desc()).all()
    return templates.TemplateResponse("admin/dashboard.html", {
        "request": request,
        "user": current_user,
        "users": users,
    })


# ── Create account ────────────────────────────────────────────────────────────

@router.get("/accounts/new", response_class=HTMLResponse)
def new_account_form(
    request: Request,
    current_user: models.User = Depends(require_admin),
):
    return templates.TemplateResponse("admin/accounts.html", {
        "request": request, "user": current_user,
    })


@router.post("/accounts/new")
def create_account(
    request: Request,
    current_user: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
    username: str = Form(...),
    password: str = Form(...),
    role: str = Form(...),
):
    # Check username not taken
    existing = db.query(models.User).filter(models.User.username == username).first()
    if existing:
        return templates.TemplateResponse("admin/accounts.html", {
            "request": request,
            "user": current_user,
            "error": f"Username '{username}' is already taken.",
        }, status_code=409)

    if role not in [r.value for r in models.RoleEnum]:
        raise HTTPException(status_code=422, detail="Invalid role.")

    new_user = models.User(
        username=username,
        hashed_password=hash_password(password),
        role=models.RoleEnum(role),
    )
    db.add(new_user)
    db.commit()
    return RedirectResponse(url="/admin/", status_code=302)


# ── Block / unblock account ───────────────────────────────────────────────────

@router.post("/accounts/{user_id}/toggle-block")
def toggle_block(
    user_id: int,
    current_user: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    if user_id == current_user.id:
        raise HTTPException(status_code=400, detail="You cannot block your own account.")

    target = db.query(models.User).filter(models.User.id == user_id).first()
    if not target:
        raise HTTPException(status_code=404, detail="User not found.")

    target.is_active = not target.is_active
    db.commit()
    return RedirectResponse(url="/admin/", status_code=302)


# ── Extra questions ───────────────────────────────────────────────────────────

@router.get("/questions", response_class=HTMLResponse)
def questions_page(
    request: Request,
    current_user: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    questions = db.query(models.ExtraQuestion).order_by(
        models.ExtraQuestion.created_at.asc()
    ).all()
    return templates.TemplateResponse("admin/form_questions.html", {
        "request": request,
        "user": current_user,
        "questions": questions,
    })


@router.post("/questions/add")
def add_question(
    current_user: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
    question_text: str = Form(...),
    answer_type: str = Form(...),
    is_required: bool = Form(default=False),
):
    q = models.ExtraQuestion(
        question_text=question_text,
        answer_type=models.AnswerTypeEnum(answer_type),
        is_required=is_required,
        is_visible=True,
    )
    db.add(q)
    db.commit()
    return RedirectResponse(url="/admin/questions", status_code=302)


@router.post("/questions/{question_id}/toggle-visible")
def toggle_question_visibility(
    question_id: int,
    current_user: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    q = db.query(models.ExtraQuestion).filter(
        models.ExtraQuestion.id == question_id
    ).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found.")
    q.is_visible = not q.is_visible
    db.commit()
    return RedirectResponse(url="/admin/questions", status_code=302)


@router.post("/questions/{question_id}/toggle-required")
def toggle_question_required(
    question_id: int,
    current_user: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    q = db.query(models.ExtraQuestion).filter(
        models.ExtraQuestion.id == question_id
    ).first()
    if not q:
        raise HTTPException(status_code=404, detail="Question not found.")
    q.is_required = not q.is_required
    db.commit()
    return RedirectResponse(url="/admin/questions", status_code=302)


# ── Patient records (view & delete — Admin only) ─────────────────────────────

@router.get("/patients", response_class=HTMLResponse)
def list_patients(
    request: Request,
    current_user: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    patients = (
        db.query(models.Patient)
        .order_by(models.Patient.entered_at.desc())
        .limit(200)
        .all()
    )
    return templates.TemplateResponse("admin/patients.html", {
        "request": request,
        "user": current_user,
        "patients": patients,
    })


@router.post("/patients/{patient_id}/delete")
def delete_patient(
    patient_id: str,
    current_user: models.User = Depends(require_admin),
    db: Session = Depends(get_db),
):
    patient = (
        db.query(models.Patient)
        .filter(models.Patient.patient_id == patient_id)
        .first()
    )
    if not patient:
        raise HTTPException(status_code=404, detail="Patient not found.")

    db.delete(patient)
    db.add(models.AuditLog(
        user_id=current_user.id,
        action="delete",
        target_type="patient",
        target_id=patient_id,
        detail=f"Deleted by admin '{current_user.username}'",
    ))
    db.commit()
    return RedirectResponse(url="/admin/patients", status_code=302)
