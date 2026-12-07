"""
main.py — FastAPI application entry point.

Run with:
    uvicorn app.main:app --reload
"""
from fastapi import FastAPI
from fastapi.staticfiles import StaticFiles
from fastapi.templating import Jinja2Templates

from app.database import engine, SessionLocal
from app import models
from app.routers import auth_router, public, doctor, admin, statistician

# ── Create all tables if they don't exist ─────────────────────────────────────
models.Base.metadata.create_all(bind=engine)


def seed_ml_questions():
    """Ensure the ML training research questions exist without duplicating."""
    ml_questions = [
        ("Average number of cigarettes smoked per day?", models.AnswerTypeEnum.number, True),
        ("Has the patient quit smoking?", models.AnswerTypeEnum.yesno, True),
        ("If quit, in what year did the patient stop smoking?", models.AnswerTypeEnum.number, False),
        ("Does the patient also use betel quid, beedi, or e-cigarettes/vapes?", models.AnswerTypeEnum.yesno, False),
        ("Current respiratory symptoms (chronic cough, shortness of breath, wheezing)?", models.AnswerTypeEnum.yesno, False),
        ("Existing chronic conditions (Hypertension, Diabetes, High Cholesterol)?", models.AnswerTypeEnum.text, False),
        ("Alcohol consumption (None / Occasional / Regular)?", models.AnswerTypeEnum.text, False),
        ("Family history of lung cancer or early heart disease?", models.AnswerTypeEnum.yesno, False),
        ("Regular exposure to secondhand smoke or occupational dust/fumes?", models.AnswerTypeEnum.yesno, False),
    ]
    db = SessionLocal()
    try:
        existing_texts = {q.question_text for q in db.query(models.ExtraQuestion).all()}
        for text, ans_type, required in ml_questions:
            if text not in existing_texts:
                db.add(models.ExtraQuestion(
                    question_text=text,
                    answer_type=ans_type,
                    is_required=required,
                    is_visible=True,
                ))
        db.commit()
    finally:
        db.close()


seed_ml_questions()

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
