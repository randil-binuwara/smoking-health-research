# Smoking & Health Research Web Application

A research system for studying the relationship between smoking history and disease.

## Quick Start

### 1. Create virtual environment and install packages
```bash
python -m venv venv
venv\Scripts\activate          # Windows
pip install -r requirements.txt
```

### 2. Create the first admin account
```bash
python create_admin.py
```
Follow the prompts to set a username and password.

### 3. Run the server
```bash
uvicorn app.main:app --reload
```
Open your browser at: **http://localhost:8000**

---

## Project Structure

```
smoking_websites/
├── app/
│   ├── main.py           # FastAPI entry point
│   ├── database.py       # DB setup
│   ├── models.py         # Database tables
│   ├── auth.py           # Password hashing + JWT
│   ├── dependencies.py   # Role-based access guards
│   └── routers/
│       ├── auth_router.py    # Login / logout
│       ├── public.py         # Home page + graph API
│       ├── doctor.py         # Doctor dashboard
│       ├── admin.py          # Admin dashboard
│       └── statistician.py   # Statistician + CSV export
├── static/css/style.css      # Dark-mode stylesheet
├── static/js/charts.js       # Chart.js graphs
├── create_admin.py           # Run once to create admin
├── requirements.txt
└── .env                      # SECRET — do not commit!
```

## User Roles

| Role | URL | What they can do |
|------|-----|-----------------|
| Public | / | View graphs and info |
| Doctor | /doctor/ | Add patients, record diseases |
| Admin | /admin/ | Manage accounts and form questions |
| Statistician | /statistician/ | Download anonymous CSV data |

## URLs

- **Home / graphs**: http://localhost:8000/
- **Staff login**: http://localhost:8000/auth/login
- **Doctor dashboard**: http://localhost:8000/doctor/
- **Admin dashboard**: http://localhost:8000/admin/
- **Statistician**: http://localhost:8000/statistician/
- **API docs**: http://localhost:8000/api/docs

## Important Notes

- **Never commit `.env` to GitHub** — it contains the secret key
- Run `python create_admin.py` only once
- Do NOT use with real patient data until HTTPS is set up (Stage 3)
- Change `SECRET_KEY` in `.env` to a long random string before deployment
