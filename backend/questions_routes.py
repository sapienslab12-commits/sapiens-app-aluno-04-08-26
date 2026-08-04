"""Public question & answer endpoints backed by the Firestore dataset.

The site is login-free, so these routes are public. Answer keys and
explanations are never sent up front — the correct answer/explanation is only
revealed by POSTing the student's choice.
"""
from __future__ import annotations

import logging

from fastapi import APIRouter, HTTPException, Query
from pydantic import BaseModel

import firestore_service

logger = logging.getLogger("sapiens.questions")

router = APIRouter(prefix="/questions", tags=["questions"])


class AnswerRequest(BaseModel):
    letra: str
    student_id: str | None = None
    tempo_resposta_segundos: float | None = None
    mudou_resposta: bool | None = None
    quantidade_tentativas: int | None = None
    pulou_questao: bool | None = None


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

    # Automatic behavior logging — one event per answer, written ONLY to
    # estudantes/{student_id}/behavior/{event_id}. Best-effort: never blocks
    # the student's feedback if the write fails.
    student_id = payload.student_id or "anonimo"
    try:
        event = await firestore_service.record_answer_event(
            student_id=student_id,
            item_id=question_id,
            alternativa_escolhida=payload.letra,
            acertou=result["correct"],
            tempo_resposta_segundos=payload.tempo_resposta_segundos,
            mudou_resposta=bool(payload.mudou_resposta),
            quantidade_tentativas=payload.quantidade_tentativas or 1,
            pulou_questao=bool(payload.pulou_questao),
        )
        result["event_id"] = event["event_id"]
    except Exception as e:  # noqa: BLE001
        logger.error("Falha ao registrar behavior do aluno %s: %s", student_id, e)

    return result
