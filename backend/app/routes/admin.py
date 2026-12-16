from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import func
from pydantic import BaseModel
from typing import Literal

from app.database import get_db
from app.models.user import User
from app.models.suggestion import Suggestion
from app.models.category import Category
from app.models.vote import Vote
from app.routes.auth import get_admin_user

router = APIRouter(prefix="/api/admin", tags=["Admin"])


# Request schema for updating suggestion status
class StatusUpdate(BaseModel):
    status: Literal["pending", "approved", "rejected"]


# Admin dashboard statistics
@router.get("/dashboard")
def admin_dashboard(
    current_admin: User = Depends(get_admin_user), db: Session = Depends(get_db)
):
    total_suggestions = db.query(Suggestion).count()

    pending = db.query(Suggestion).filter(Suggestion.status == "pending").count()

    approved = db.query(Suggestion).filter(Suggestion.status == "approved").count()

    rejected = db.query(Suggestion).filter(Suggestion.status == "rejected").count()

    total_students = db.query(User).filter(User.role == "student").count()

    total_votes = db.query(Vote).count()

    return {
        "total_suggestions": total_suggestions,
        "pending_suggestions": pending,
        "approved_suggestions": approved,
        "rejected_suggestions": rejected,
        "total_students": total_students,
        "total_votes": total_votes,
    }


# View all suggestions
@router.get("/suggestions")
def admin_get_suggestions(
    current_admin: User = Depends(get_admin_user), db: Session = Depends(get_db)
):
    suggestions = db.query(Suggestion).order_by(Suggestion.created_at.desc()).all()

    results = []

    for suggestion in suggestions:
        category = (
            db.query(Category).filter(Category.id == suggestion.category_id).first()
        )

        vote_count = db.query(Vote).filter(Vote.suggestion_id == suggestion.id).count()

        results.append(
            {
                "id": suggestion.id,
                "title": suggestion.title,
                "description": suggestion.description,
                "category_id": suggestion.category_id,
                "category_name": category.name if category else "Unknown",
                "is_anonymous": suggestion.is_anonymous,
                "status": suggestion.status,
                "created_at": suggestion.created_at,
                "total_votes": vote_count,
            }
        )

    return results


# Update suggestion status
@router.put("/suggestions/{suggestion_id}/status")
def update_suggestion_status(
    suggestion_id: int,
    status_data: StatusUpdate,
    current_admin: User = Depends(get_admin_user),
    db: Session = Depends(get_db),
):
    suggestion = db.query(Suggestion).filter(Suggestion.id == suggestion_id).first()

    if not suggestion:
        raise HTTPException(status_code=404, detail="Suggestion not found")

    suggestion.status = status_data.status

    db.commit()
    db.refresh(suggestion)

    return {
        "message": "Suggestion status updated successfully",
        "suggestion_id": suggestion.id,
        "status": suggestion.status,
    }
