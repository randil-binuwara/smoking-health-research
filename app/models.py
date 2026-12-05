"""
models.py — All SQLAlchemy ORM models (database tables).

Tables:
  User          — doctors, admins, statisticians
  Patient       — one record per patient
  Disease       — one or more diseases per patient
  ExtraQuestion — custom questions added by admin
  ExtraAnswer   — patient answers to extra questions
  AuditLog      — record of who viewed/changed what
"""
import random
import string
from datetime import datetime, date
from sqlalchemy import (
    Column, Integer, String, Boolean, Date, DateTime,
    Float, ForeignKey, Text, Enum
)
from sqlalchemy.orm import relationship
import enum

from app.database import Base


# ── Enums ────────────────────────────────────────────────────────────────────

class RoleEnum(str, enum.Enum):
    doctor = "doctor"
    admin = "admin"
    statistician = "statistician"


class AnswerTypeEnum(str, enum.Enum):
    text = "text"
    number = "number"
    yesno = "yesno"


# ── Helper ───────────────────────────────────────────────────────────────────

def generate_patient_id() -> str:
    """Return a random ID like PT-72ZFFSQM."""
    chars = string.ascii_uppercase + string.digits
    suffix = "".join(random.choices(chars, k=8))
    return f"PT-{suffix}"


# ── Tables ───────────────────────────────────────────────────────────────────

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(64), unique=True, nullable=False, index=True)
    hashed_password = Column(String(256), nullable=False)
    role = Column(Enum(RoleEnum), nullable=False)
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

    # Back-reference: patients entered by this doctor
    patients = relationship("Patient", back_populates="doctor")


class Patient(Base):
    __tablename__ = "patients"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(String(16), unique=True, nullable=False, index=True,
                        default=generate_patient_id)

    # Required fields
    birthday = Column(Date, nullable=False)
    smoking_start_year = Column(Integer, nullable=False)

    # Optional fields
    name = Column(String(128), nullable=True, index=True)          # optional — never shown publicly
    sex = Column(String(16), nullable=True)
    cigarette_type = Column(String(128), nullable=True)
    height_cm = Column(Float, nullable=True)
    weight_kg = Column(Float, nullable=True)

    # System-generated
    doctor_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    entered_at = Column(DateTime, default=datetime.utcnow, index=True)

    # Relationships
    doctor = relationship("User", back_populates="patients")
    diseases = relationship("Disease", back_populates="patient",
                            cascade="all, delete-orphan")
    extra_answers = relationship("ExtraAnswer", back_populates="patient",
                                 cascade="all, delete-orphan")

    # ── Computed properties ──────────────────────────────────────────────────

    @property
    def age(self) -> int | None:
        """Age in full years as of today."""
        today = date.today()
        if self.birthday is None:
            return None
        years = today.year - self.birthday.year
        if (today.month, today.day) < (self.birthday.month, self.birthday.day):
            years -= 1
        return years

    @property
    def years_smoked(self) -> int | None:
        """Years smoked = current year − smoking start year."""
        if self.smoking_start_year is None:
            return None
        return date.today().year - self.smoking_start_year

    @property
    def bmi(self) -> float | None:
        """BMI = weight_kg / (height_m)^2."""
        if self.height_cm and self.weight_kg and self.height_cm > 0:
            height_m = self.height_cm / 100
            return round(self.weight_kg / (height_m ** 2), 1)
        return None


class Disease(Base):
    __tablename__ = "diseases"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    disease_name = Column(String(256), nullable=False, index=True)
    diagnosis_year = Column(Integer, nullable=False)
    is_cancer = Column(Boolean, default=False, index=True)

    patient = relationship("Patient", back_populates="diseases")

    def age_at_diagnosis(self, birthday: date) -> int:
        """Age at diagnosis = diagnosis year − birth year."""
        return self.diagnosis_year - birthday.year

    def years_smoked_before_diagnosis(self, smoking_start_year: int) -> int:
        """Years smoked before diagnosis = diagnosis year − smoking start year."""
        return self.diagnosis_year - smoking_start_year


class ExtraQuestion(Base):
    """Custom questions added by an admin that appear on the doctor's form."""
    __tablename__ = "extra_questions"

    id = Column(Integer, primary_key=True, index=True)
    question_text = Column(String(512), nullable=False)
    answer_type = Column(Enum(AnswerTypeEnum), nullable=False, default=AnswerTypeEnum.text)
    is_required = Column(Boolean, default=False)
    is_visible = Column(Boolean, default=True)   # admin can hide without deleting
    created_at = Column(DateTime, default=datetime.utcnow)

    answers = relationship("ExtraAnswer", back_populates="question",
                           cascade="all, delete-orphan")


class ExtraAnswer(Base):
    """A patient's answer to an ExtraQuestion."""
    __tablename__ = "extra_answers"

    id = Column(Integer, primary_key=True, index=True)
    patient_id = Column(Integer, ForeignKey("patients.id"), nullable=False, index=True)
    question_id = Column(Integer, ForeignKey("extra_questions.id"), nullable=False, index=True)
    answer_text = Column(Text, nullable=True)

    patient = relationship("Patient", back_populates="extra_answers")
    question = relationship("ExtraQuestion", back_populates="answers")


class AuditLog(Base):
    """Every view or change of a patient record is logged here."""
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    action = Column(String(64), nullable=False)       # e.g. "view", "create", "update"
    target_type = Column(String(64), nullable=True)   # e.g. "patient"
    target_id = Column(String(64), nullable=True)     # patient_id string
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    detail = Column(Text, nullable=True)
