"""Admin endpoints to import & inspect student behavior stored in Firestore.

Structure created in Firestore:
    estudantes/{student_id}/behavior/{event_id}

Each behavior event follows the agreed schema (schema_version, event_id,
attempt_id, student_id, item_id, timestamp, contexto, resposta, desempenho,
status, metadados). Extra fields are preserved verbatim.
"""
from __future__ import annotations

from typing import Any

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel

from auth import require_admin
from models import User
import firestore_service

router = APIRouter(prefix="/admin/behavior", tags=["behavior"])


class ImportBehaviorRequest(BaseModel):
    # Accepts either a single event object or a list of events.
    items: list[dict[str, Any]] | dict[str, Any]


@router.post("/import")
async def import_behavior(payload: ImportBehaviorRequest, admin: User = Depends(require_admin)):
    events = payload.items
    if isinstance(events, dict):
        events = [events]
    if not events:
        raise HTTPException(status_code=400, detail="Nenhum evento fornecido.")
    try:
        return await firestore_service.import_behavior(events)
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=f"Erro ao gravar no Firestore: {e}")


@router.get("/students")
async def list_students(admin: User = Depends(require_admin)):
    try:
        students = await firestore_service.list_students()
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=f"Firestore indisponível: {e}")
    return {"students": students, "total": len(students)}


@router.get("/students/{student_id}")
async def student_behavior(student_id: str, admin: User = Depends(require_admin)):
    try:
        events = await firestore_service.get_student_behavior(student_id)
    except Exception as e:  # noqa: BLE001
        raise HTTPException(status_code=502, detail=f"Firestore indisponível: {e}")
    return {"student_id": student_id, "events": events, "total": len(events)}
