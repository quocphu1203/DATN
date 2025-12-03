"""
Pydantic models cho API
"""
from pydantic import BaseModel
from typing import List


class ReviewRequest(BaseModel):
    """Request model cho single review prediction"""
    review: str


class ReviewsRequest(BaseModel):
    """Request model cho batch reviews prediction"""
    reviews: List[str]


class ReviewResponse(BaseModel):
    """Response model cho single review prediction"""
    review: str
    score: float
    sentiment: str  # positive hoặc negative


class ReviewsResponse(BaseModel):
    """Response model cho batch reviews prediction"""
    results: List[ReviewResponse]

