from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class SuggestionCreate(BaseModel):
    title: str = Field(min_length=5, max_length=200)
    description: str = Field(min_length=10, max_length=5000)
    category_id: int
    is_anonymous: bool = False


class SuggestionResponse(BaseModel):
    id: int
    title: str
    description: str
    category_id: int
    is_anonymous: bool
    status: str
    created_at: Optional[datetime] = None

    class Config:
        from_attributes = True


class CategoryResponse(BaseModel):
    id: int
    name: str
    description: Optional[str] = None

    class Config:
        from_attributes = True
