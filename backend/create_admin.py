from app.database import SessionLocal
from app.models.user import User

email = input("Enter your registered email: ").strip().lower()

db = SessionLocal()

try:
    user = db.query(User).filter(User.email == email).first()

    if not user:
        print("Account not found. Check your email.")
    else:
        user.role = "admin"
        user.is_active = True
        db.commit()
        print("SUCCESS! Your account is now an administrator.")

finally:
    db.close()
