"""Public question & answer endpoints backed by the Firestore dataset.

The site is login-free, so these routes are public. Answer keys and
explanations are never sent up front — the correct answer/explanation is only
revealed by POSTing the student's choice.
"""
from __future__ import annotations

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

import firestore_service

router = APIRouter(prefix="/questions", tags=["questions"])


class AnswerRequest(BaseModel):
    letra: str


@router.get("")
async def list_questions(
    banca: str | None = Query(default=None),
    disciplina: str | None = Query(default=None),
):
    try:
        items = await firestore_service.list_questions(banca=banca, disciplina=disciplina)
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=f"Firestore indisponível: {e}")
    return {"items": items, "total": len(items)}


@router.get("/facets")
async def get_facets():
    try:
        return await firestore_service.facets()
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=f"Firestore indisponível: {e}")


@router.post("/{question_id}/answer")
async def answer_question(question_id: str, payload: AnswerRequest):
    try:
        result = await firestore_service.check_answer(question_id, payload.letra)
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=f"Firestore indisponível: {e}")
    if result is None:
        raise HTTPException(status_code=404, detail="Questão não encontrada")
    return result
