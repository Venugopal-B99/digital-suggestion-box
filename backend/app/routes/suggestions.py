from fastapi import APIRouter, Depends, HTTPException
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from sqlalchemy.orm import Session
from jose import jwt, JWTError
from typing import Optional

from app.database import get_db
from app.models.user import User
from app.models.suggestion import Suggestion
from app.models.category import Category
from app.models.vote import Vote
from app.schemas.suggestion import (
    SuggestionCreate,
    SuggestionResponse,
    CategoryResponse,
)
from app.auth_utils import SECRET_KEY, ALGORITHM
from app.routes.auth import get_current_user

router = APIRouter(prefix="/api/suggestions", tags=["Suggestions"])

optional_security = HTTPBearer(auto_error=False)


# Optional authentication
def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(optional_security),
    db: Session = Depends(get_db),
):
    if credentials is None:
        return None

    try:
        payload = jwt.decode(
            credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM]
        )
        user_id = int(payload.get("sub"))
        user = db.query(User).filter(User.id == user_id).first()

        if not user or not user.is_active:
            raise HTTPException(status_code=401, detail="Inactive user")

        return user

    except (JWTError, ValueError, TypeError):
        raise HTTPException(status_code=401, detail="Invalid token")


# Get all active categories
@router.get("/categories", response_model=list[CategoryResponse])
def get_categories(db: Session = Depends(get_db)):
    return (
        db.query(Category)
        .filter(Category.is_active == True)
        .order_by(Category.name)
        .all()
    )


# Submit a suggestion
@router.post("/", response_model=SuggestionResponse, status_code=201)
def create_suggestion(
    suggestion_data: SuggestionCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    category = (
        db.query(Category)
        .filter(Category.id == suggestion_data.category_id, Category.is_active == True)
        .first()
    )

    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    new_suggestion = Suggestion(
        title=suggestion_data.title,
        description=suggestion_data.description,
        category_id=suggestion_data.category_id,
        user_id=current_user.id if current_user else None,
        is_anonymous=suggestion_data.is_anonymous,
        status="pending",
    )

    db.add(new_suggestion)
    db.commit()
    db.refresh(new_suggestion)

    return new_suggestion


# View all suggestions (public identity is never returned)
@router.get("/", response_model=list[SuggestionResponse])
def get_suggestions(db: Session = Depends(get_db)):
    return db.query(Suggestion).order_by(Suggestion.created_at.desc()).all()


# View suggestions submitted by the logged-in user
@router.get("/my", response_model=list[SuggestionResponse])
def get_my_suggestions(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    return (
        db.query(Suggestion)
        .filter(Suggestion.user_id == current_user.id)
        .order_by(Suggestion.created_at.desc())
        .all()
    )


# Upvote a suggestion
@router.post("/{suggestion_id}/vote")
def vote_suggestion(
    suggestion_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    suggestion = db.query(Suggestion).filter(Suggestion.id == suggestion_id).first()

    if not suggestion:
        raise HTTPException(status_code=404, detail="Suggestion not found")

    existing_vote = (
        db.query(Vote)
        .filter(Vote.user_id == current_user.id, Vote.suggestion_id == suggestion_id)
        .first()
    )

    if existing_vote:
        raise HTTPException(status_code=409, detail="You already voted")

    new_vote = Vote(user_id=current_user.id, suggestion_id=suggestion_id)

    db.add(new_vote)
    db.commit()

    total_votes = db.query(Vote).filter(Vote.suggestion_id == suggestion_id).count()

    return {
        "message": "Vote submitted successfully",
        "suggestion_id": suggestion_id,
        "total_votes": total_votes,
    }


# Get vote count for a suggestion
@router.get("/{suggestion_id}/votes")
def get_vote_count(suggestion_id: int, db: Session = Depends(get_db)):
    suggestion = db.query(Suggestion).filter(Suggestion.id == suggestion_id).first()

    if not suggestion:
        raise HTTPException(status_code=404, detail="Suggestion not found")

    total_votes = db.query(Vote).filter(Vote.suggestion_id == suggestion_id).count()

    return {"suggestion_id": suggestion_id, "total_votes": total_votes}
