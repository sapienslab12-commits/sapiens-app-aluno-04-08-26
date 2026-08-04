"""Student-scoped endpoints. The student is ALWAYS resolved from the
authenticated user (require_user) — never from a URL/query param — so a student
can only ever read their own data.
"""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from auth import require_user
from models import User
import firestore_service

router = APIRouter(prefix="/students", tags=["students"])


@router.get("/me/cognitivo")
async def my_cognitivo(user: User = Depends(require_user)):
    """Return the pre-computed cognitive score document for the logged-in
    student (estudantes/{user_id}/cognitivo_scores/atual). No extra processing.
    """
    try:
        return await firestore_service.get_cognitivo(user.user_id)
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=f"Firestore indisponível: {e}")
