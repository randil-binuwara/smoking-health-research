"""
routers/auth_router.py — Login and logout routes.
"""
from fastapi import APIRouter, Depends, Form, HTTPException, Request, Response
from fastapi.responses import HTMLResponse, RedirectResponse
from fastapi.templating import Jinja2Templates
from sqlalchemy.orm import Session

from app.database import get_db
from app.auth import verify_password, create_access_token
from app import models

router = APIRouter(prefix="/auth", tags=["auth"])
templates = Jinja2Templates(directory="app/templates")


@router.get("/login", response_class=HTMLResponse)
def login_page(request: Request):
    """Show the login form."""
    return templates.TemplateResponse("auth/login.html", {"request": request})


@router.post("/login")
def do_login(
    request: Request,
    response: Response,
    username: str = Form(...),
    password: str = Form(...),
    db: Session = Depends(get_db),
):
    """Verify credentials, set JWT cookie, redirect to the correct dashboard."""
    user = db.query(models.User).filter(models.User.username == username).first()

    if user is None or not verify_password(password, user.hashed_password):
        return templates.TemplateResponse(
            "auth/login.html",
            {"request": request, "error": "Invalid username or password."},
            status_code=401,
        )
    if not user.is_active:
        return templates.TemplateResponse(
            "auth/login.html",
            {"request": request, "error": "Your account has been blocked."},
            status_code=403,
        )

    token = create_access_token({"sub": user.username, "role": user.role})
    redirect_url = {
        models.RoleEnum.doctor: "/doctor/",
        models.RoleEnum.admin: "/admin/",
        models.RoleEnum.statistician: "/statistician/",
    }.get(user.role, "/")

    resp = RedirectResponse(url=redirect_url, status_code=302)
    resp.set_cookie(
        key="access_token",
        value=token,
        httponly=True,   # JS cannot read this cookie
        samesite="lax",
        # secure=True,   # Uncomment when running on HTTPS
    )
    return resp


@router.get("/logout")
def logout():
    """Clear the cookie and redirect to the home page."""
    resp = RedirectResponse(url="/", status_code=302)
    resp.delete_cookie("access_token")
    return resp
