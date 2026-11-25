"""
dependencies.py — FastAPI dependencies for role-based access control.

Usage in a router:
    @router.get("/my-page")
    def my_page(current_user: User = Depends(require_doctor)):
        ...
"""
from fastapi import Cookie, HTTPException, status, Depends
from sqlalchemy.orm import Session
from typing import Optional

from app.database import get_db
from app.auth import decode_access_token
from app import models


def _get_current_user(
    access_token: Optional[str] = Cookie(default=None),
    db: Session = Depends(get_db),
) -> models.User:
    """
    Read the JWT from the 'access_token' cookie.
    Raises 401 if missing/invalid, 403 if account is blocked.
    """
    if not access_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated. Please log in.",
        )
    payload = decode_access_token(access_token)
    if payload is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired or invalid. Please log in again.",
        )
    username: str = payload.get("sub", "")
    user = db.query(models.User).filter(models.User.username == username).first()
    if user is None:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED,
                            detail="User not found.")
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="Your account has been blocked.")
    return user


def require_doctor(current_user: models.User = Depends(_get_current_user)):
    if current_user.role != models.RoleEnum.doctor:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="Doctors only.")
    return current_user


def require_admin(current_user: models.User = Depends(_get_current_user)):
    if current_user.role != models.RoleEnum.admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="Admins only.")
    return current_user


def require_statistician(current_user: models.User = Depends(_get_current_user)):
    if current_user.role != models.RoleEnum.statistician:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN,
                            detail="Statisticians only.")
    return current_user


def get_optional_user(
    access_token: Optional[str] = Cookie(default=None),
    db: Session = Depends(get_db),
) -> Optional[models.User]:
    """Returns the logged-in user, or None for public visitors."""
    if not access_token:
        return None
    payload = decode_access_token(access_token)
    if payload is None:
        return None
    username = payload.get("sub", "")
    return db.query(models.User).filter(models.User.username == username).first()
