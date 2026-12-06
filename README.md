# SmokeStudy.lk — Smoking & Health Research Web Application

An anonymous clinical research web application for studying statistical associations between smoking duration and disease onset in Sri Lanka.

---

## Key Features

- **Public Research Portal (`/`)**
  - **3D WebGL Earth → Sri Lanka Zoom Loop:** Interactive Three.js globe that rotates in space, zooms into Sri Lanka's coastline, and displays classic iPhone-style health risk notifications (*Lung Cancer*, *Heart Attack*, *COPD Alert*, *Stroke Risk*).
  - **Portrait Awareness Video Showcase:** Auto-looping vertical video (`smoking_web_v1.mp4`) paired with key respiratory impact takeaways.
  - **Live Research Graphs:** Chart.js visualizations (auto-refreshing every 5 minutes) showing average age at cancer diagnosis by smoking duration and top 10 recorded diseases. Any group with fewer than 5 cases is automatically hidden for privacy.
  - **Direct WhatsApp Technical Support:** Floating WhatsApp icon button linking directly to `+94 76 809 8035` (`0768098035`).
- **Doctor Portal (`/doctor/`)**
  - Add new patient records with auto-generated random IDs (e.g. `PT-72ZFFSQM`), automatic age, years smoked, and BMI calculations, disease logging, and search by patient ID or name.
- **Admin Portal (`/admin/`)**
  - Create and block/unblock staff accounts (doctors, statisticians, admins) and manage dynamic extra form questions (`text`, `number`, `yes/no`).
- **Statistician Portal (`/statistician/`)**
  - Download fully anonymised CSV datasets (patients, diseases with calculated age at diagnosis and years smoked before diagnosis, and extra question answers) with zero names, full birthdays, or doctor identities.
- **Database & Performance**
  - SQLAlchemy ORM with SQLite (`WAL` mode + foreign keys enabled) for development, indexed columns for fast searching/aggregation, and seamless PostgreSQL support via `DATABASE_URL` in `.env`.

---

## Quick Start (Windows / PowerShell)

### 1. Create virtual environment and install packages
```powershell
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt
```

### 2. Create the first admin account
```powershell
python create_admin.py
```
Follow the prompts to set an admin username and password (minimum 8 characters).

### 3. Run the server
```powershell
uvicorn app.main:app --reload
```
Open your browser at: **http://localhost:8000**

---

## Project Structure

```text
smoking_websites/
├── app/
│   ├── main.py                     # FastAPI entry point
│   ├── database.py                 # SQLAlchemy engine, WAL pragmas, session dependency
│   ├── models.py                   # ORM models & performance indexes
│   ├── auth.py                     # Bcrypt password hashing + JWT cookies (8h expiry)
│   ├── dependencies.py             # Role-based access guards
│   ├── routers/
│   │   ├── auth_router.py          # Login / logout
│   │   ├── public.py               # Public home page + /api/stats/graphs
│   │   ├── doctor.py               # Doctor dashboard, patient & disease entry, search
│   │   ├── admin.py                # Admin dashboard, accounts, extra questions
│   │   └── statistician.py         # Statistician dashboard + anonymous CSV exports
│   └── templates/                  # Jinja2 HTML templates (base, public, auth, roles)
├── static/
│   ├── css/style.css               # Deep abyssal & aqua-glow design system
│   ├── js/
│   │   ├── charts.js               # Chart.js rendering + 5-min auto-refresh
│   │   ├── earth_srilanka_loop.js  # Three.js 3D Earth -> Sri Lanka -> iOS alerts loop
│   │   └── ui.js                   # Scroll reveals, counters, mobile drawer, card glow
│   └── videos/
│       └── smoking_web_v1.mp4      # Portrait awareness video
├── create_admin.py                 # One-time script to seed the first admin user
├── requirements.txt                # Python dependencies
└── .env                            # SECRET — do not commit to GitHub!
```

---

## User Roles & URLs

| Role | URL | Capabilities |
|------|-----|--------------|
| Public | `/` | View 3D awareness loop, portrait video, live graphs, FAQ |
| Staff Login | `/auth/login` | Role-based authentication (8-hour session) |
| Doctor | `/doctor/` | Add patients, record diseases, search own patients |
| Admin | `/admin/` | Manage staff accounts and dynamic extra form questions |
| Statistician | `/statistician/` | View totals and download anonymous CSV datasets |
| API Docs | `/api/docs` | Interactive FastAPI Swagger documentation |

---

## Important Security Notes

- **Never commit `.env` or `smoking_research.db` to GitHub.**
- Change `SECRET_KEY` in `.env` to a strong random string before production deployment.
- Do **not** enter real patient data until HTTPS, rate limiting, and PostgreSQL production backups are configured.

---

## Credits

- **Research by:** Chathuka Anujaya — *Undergraduate, MBBS, University of Colombo*
- **Website by:** Randil Binuwara — *Undergraduate, BSc (Hons) Electronics & Computer Science, University of Kelaniya*

&copy; 2026 SmokeStudy.lk — Smoking & Health Research Portal. All rights reserved.
