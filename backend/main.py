import os
from dotenv import load_dotenv

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database import Base, engine, SessionLocal
from app import models

from app.models.category import Category

from app.routes import auth
from app.routes import suggestions
from app.routes import admin

# Load environment variables
load_dotenv()

# Create database tables
Base.metadata.create_all(bind=engine)

# Add default suggestion categories
db = SessionLocal()

try:
    default_categories = [
        ("Academics", "Teaching, syllabus and examinations"),
        ("Infrastructure", "Classrooms, labs and campus facilities"),
        ("Technology", "Wi-Fi, software and digital services"),
        ("Events", "College events and activities"),
        ("Student Welfare", "Student support and facilities"),
        ("Other", "Other suggestions and feedback"),
    ]

    for name, description in default_categories:

        existing = db.query(Category).filter(Category.name == name).first()

        if not existing:
            new_category = Category(name=name, description=description)

            db.add(new_category)

    db.commit()

finally:
    db.close()

# Initialize FastAPI application
app = FastAPI(
    title=os.getenv("APP_NAME", "Digital Suggestion Box"),
    description="A digital platform for students to submit suggestions and feedback.",
    version=os.getenv("APP_VERSION", "1.0.0"),
)

# Configure CORS for React frontend
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register API routers
app.include_router(auth.router)
app.include_router(suggestions.router)
app.include_router(admin.router)


# Home endpoint
@app.get("/")
def home():
    return {"message": "Welcome to Digital Suggestion Box API", "status": "running"}


# Health check endpoint
@app.get("/api/health")
def health():
    return {"status": "healthy", "application": "Digital Suggestion Box"}


# Database health check endpoint
@app.get("/api/db-health")
def database_health():

    try:
        from sqlalchemy import text

        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))

        return {
            "status": "connected",
            "database": "SQLite",
            "message": "Database connection successful",
        }

    except Exception as error:

        return {"status": "error", "message": str(error)}
