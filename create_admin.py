"""
create_admin.py — Run this ONCE to create the first admin account.

Usage:
    python create_admin.py

It will prompt you for a username and password, then create the admin.
"""
import sys
import os
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from app.database import SessionLocal, engine
from app import models
from app.auth import hash_password

# Make sure tables exist
models.Base.metadata.create_all(bind=engine)

def main():
    username = input("Enter admin username: ").strip()
    password = input("Enter admin password: ").strip()

    if len(password) < 8:
        print("❌ Password must be at least 8 characters.")
        return

    db = SessionLocal()
    existing = db.query(models.User).filter(models.User.username == username).first()
    if existing:
        print(f"❌ Username '{username}' already exists.")
        db.close()
        return

    admin = models.User(
        username=username,
        hashed_password=hash_password(password),
        role=models.RoleEnum.admin,
        is_active=True,
    )
    db.add(admin)
    db.commit()
    db.close()
    print(f"✅ Admin account '{username}' created successfully!")
    print("   You can now log in at http://localhost:8000/auth/login")

if __name__ == "__main__":
    main()
