"""Read-only access to the Sapiens Firestore dataset (collection `itens`).

The upstream annotation pipeline stores every question inside a nested
`pipeline` object. This module reads those documents, normalizes them into a
clean shape for the quiz UI, and caches them in memory. The Firestore
service-account credential lives only on the backend and is never exposed.
"""
from __future__ import annotations

import logging
import os
import time
import uuid
from datetime import datetime, timezone

import firebase_admin
from fastapi.concurrency import run_in_threadpool
from firebase_admin import credentials, firestore

logger = logging.getLogger("sapiens.firestore")

COLLECTION = "itens"
CACHE_TTL = 300  # seconds

_client = None
_cache = {"items": None, "by_id": {}, "ts": 0.0}


def _get_client():
    global _client
    if _client is None:
        try:
            app = firebase_admin.get_app()
        except ValueError:
            key_path = os.environ.get("FIRESTORE_KEY_PATH", "/app/backend/firestore_key.json")
            cred = credentials.Certificate(key_path)
            app = firebase_admin.initialize_app(cred)
        _client = firestore.client(app)
    return _client


def _transform(doc_id: str, data: dict) -> dict:
    """Flatten a raw Firestore `itens` document into the quiz shape."""
    pipeline = data.get("pipeline") or {}
    questao = pipeline.get("questao") or {}
    fonte = pipeline.get("fonte") or {}
    pedagogia = pipeline.get("pedagogia") or {}
    qualidade = pipeline.get("qualidade") or {}
    distratores = pipeline.get("distratores") or []
    estrutura = pipeline.get("estrutura_cognitiva") or {}
    alternativas = questao.get("alternativas") or []

    def _onto_ids(key):
        return [x.get("id") for x in (estrutura.get(key) or []) if isinstance(x, dict) and x.get("id")]

    correct = next((a.get("letra") for a in alternativas if a.get("correta")), None)
    if not correct:
        correct = data.get("resposta_correta")

    # explanation per WRONG alternative, keyed by its letter
    explicacoes = {}
    for d in distratores:
        letra = d.get("alternativa")
        if letra and d.get("explicacao"):
            explicacoes[letra] = d.get("explicacao")

    return {
        "id": doc_id,
        "banca": fonte.get("banca") or data.get("banca"),
        "ano": fonte.get("ano") or data.get("ano"),
        "disciplina": fonte.get("disciplina") or data.get("disciplina"),
        "conteudo": fonte.get("conteudo"),
        "tema": fonte.get("tema") or data.get("tema"),
        "prova": fonte.get("prova"),
        "numero": fonte.get("numero") or data.get("question_number"),
        "enunciado": questao.get("enunciado"),
        "alternativas": [
            {"letra": a.get("letra"), "texto": a.get("texto")}
            for a in alternativas
            if a.get("letra")
        ],
        "resposta_correta": correct,
        "explicacoes": explicacoes,
        "resolucao": {
            "estrategia": pedagogia.get("estrategia"),
            "passos": pedagogia.get("passos") or [],
            "dicas": pedagogia.get("dicas") or [],
            "erros_comuns": pedagogia.get("erros_comuns") or [],
        },
        "observacoes": qualidade.get("observacoes"),
        "ontologia": {
            "dominios": _onto_ids("dominios"),
            "competencias": _onto_ids("competencias"),
            "processos": _onto_ids("processos"),
        },
    }


def _load_sync():
    client = _get_client()
    items, by_id = [], {}
    for snap in client.collection(COLLECTION).stream():
        t = _transform(snap.id, snap.to_dict() or {})
        if t["enunciado"] and len(t["alternativas"]) >= 2:
            items.append(t)
            by_id[t["id"]] = t
    # stable order: by discipline then question number
    items.sort(key=lambda x: (str(x.get("disciplina") or ""), str(x.get("numero") or "")))
    return items, by_id


async def _ensure_loaded(force: bool = False):
    now = time.time()
    if not force and _cache["items"] is not None and now - _cache["ts"] < CACHE_TTL:
        return
    items, by_id = await run_in_threadpool(_load_sync)
    _cache.update(items=items, by_id=by_id, ts=now)
    logger.info("Firestore: loaded %d questions from '%s'.", len(items), COLLECTION)


def _public_view(item: dict) -> dict:
    """Question fields safe to send before the student answers (no answer key)."""
    return {
        "id": item["id"],
        "banca": item["banca"],
        "ano": item["ano"],
        "disciplina": item["disciplina"],
        "conteudo": item["conteudo"],
        "tema": item["tema"],
        "prova": item["prova"],
        "numero": item["numero"],
        "enunciado": item["enunciado"],
        "alternativas": item["alternativas"],
    }


async def list_questions(
    banca: str | None = None,
    disciplina: str | None = None,
    dominio: str | None = None,
    competencia: str | None = None,
    processo: str | None = None,
) -> list[dict]:
    await _ensure_loaded()
    items = _cache["items"] or []
    if banca:
        items = [i for i in items if (i.get("banca") or "").lower() == banca.lower()]
    if disciplina:
        items = [i for i in items if (i.get("disciplina") or "").lower() == disciplina.lower()]
    if dominio:
        items = [i for i in items if dominio in i.get("ontologia", {}).get("dominios", [])]
    if competencia:
        items = [i for i in items if competencia in i.get("ontologia", {}).get("competencias", [])]
    if processo:
        items = [i for i in items if processo in i.get("ontologia", {}).get("processos", [])]
    return [_public_view(i) for i in items]


async def get_item_ontologia(question_id: str) -> dict:
    await _ensure_loaded()
    item = (_cache["by_id"] or {}).get(question_id)
    if not item:
        return {"dominios": [], "competencias": [], "processos": []}
    return item.get("ontologia") or {"dominios": [], "competencias": [], "processos": []}


async def check_answer(question_id: str, letra: str) -> dict | None:
    await _ensure_loaded()
    item = (_cache["by_id"] or {}).get(question_id)
    if not item:
        return None
    correct_letter = item.get("resposta_correta")
    is_correct = bool(letra) and letra == correct_letter
    explicacao = None
    if not is_correct:
        # per-alternative explanation from Firestore distratores, if present
        explicacao = item.get("explicacoes", {}).get(letra)
    return {
        "correct": is_correct,
        "resposta_correta": correct_letter,
        "explicacao": explicacao,
        "resolucao": item.get("resolucao"),
        "observacoes": item.get("observacoes"),
    }


async def facets() -> dict:
    await _ensure_loaded()
    items = _cache["items"] or []
    bancas = sorted({i.get("banca") for i in items if i.get("banca")})
    disciplinas = sorted({i.get("disciplina") for i in items if i.get("disciplina")})
    return {"total": len(items), "bancas": bancas, "disciplinas": disciplinas}


# ---------------------------------------------------------------------------
# Student behavior  ->  estudantes/{student_id}/behavior/{event_id}
# ---------------------------------------------------------------------------
STUDENTS_COLLECTION = "estudantes"
BEHAVIOR_SUBCOLLECTION = "behavior"


def _now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


def _ensure_student_sync(client, sid: str, nome: str | None = None):
    """Ensure `estudantes/{sid}` exists — this document is the student's
    identification file. Behavior events live in its `behavior` subcollection.
    """
    ref = client.collection(STUDENTS_COLLECTION).document(str(sid))
    now = _now_iso()
    snap = ref.get()
    if not snap.exists:
        ref.set({
            "student_id": str(sid),
            "nome": nome,
            "anonimo": str(sid).startswith("anon_") or str(sid) in ("anonimo", "guest"),
            "created_at": now,
            "updated_at": now,
        })
    else:
        update = {"updated_at": now}
        if nome:
            update["nome"] = nome
        ref.update(update)
    return ref


def _import_behavior_sync(events: list[dict]):
    client = _get_client()
    ok, errors = 0, []
    for i, ev in enumerate(events):
        if not isinstance(ev, dict):
            errors.append({"index": i, "error": "evento não é um objeto JSON"})
            continue
        sid = ev.get("student_id")
        if not sid:
            errors.append({"index": i, "error": "campo 'student_id' ausente"})
            continue
        eid = ev.get("event_id") or f"evt_{uuid.uuid4().hex[:12]}"
        payload = {**ev, "event_id": eid, "student_id": str(sid), "_imported_at": _now_iso()}
        student_ref = _ensure_student_sync(client, str(sid))
        student_ref.collection(BEHAVIOR_SUBCOLLECTION).document(str(eid)).set(payload)
        ok += 1
    return ok, errors


def _record_event_sync(sid: str, event: dict) -> str:
    """Write a single behavior event to estudantes/{sid}/behavior/{event_id}."""
    client = _get_client()
    ref = _ensure_student_sync(client, str(sid))
    eid = event["event_id"]
    ref.collection(BEHAVIOR_SUBCOLLECTION).document(str(eid)).set(event)
    return eid


def _list_students_sync():
    client = _get_client()
    out = []
    for doc in client.collection(STUDENTS_COLLECTION).stream():
        d = doc.to_dict() or {}
        count = 0
        for _ in doc.reference.collection(BEHAVIOR_SUBCOLLECTION).stream():
            count += 1
        out.append({
            "student_id": doc.id,
            "updated_at": d.get("updated_at"),
            "events": count,
        })
    out.sort(key=lambda x: str(x.get("student_id") or ""))
    return out


def _get_behavior_sync(student_id: str):
    client = _get_client()
    ref = client.collection(STUDENTS_COLLECTION).document(str(student_id))
    events = []
    for e in ref.collection(BEHAVIOR_SUBCOLLECTION).stream():
        events.append(e.to_dict() or {})
    events.sort(key=lambda x: str(x.get("timestamp") or ""))
    return events


async def import_behavior(events: list[dict]):
    ok, errors = await run_in_threadpool(_import_behavior_sync, events)
    logger.info("Firestore: imported %d behavior events (%d errors).", ok, len(errors))
    return {"imported": ok, "errors": errors}


async def list_students():
    return await run_in_threadpool(_list_students_sync)


async def get_student_behavior(student_id: str):
    return await run_in_threadpool(_get_behavior_sync, student_id)


async def record_answer_event(
    student_id: str,
    item_id: str,
    alternativa_escolhida: str,
    acertou: bool,
    tempo_resposta_segundos=None,
    mudou_resposta: bool = False,
    quantidade_tentativas: int = 1,
    pulou_questao: bool = False,
) -> dict:
    """Build one behavior event using the PRD schema and write it to
    estudantes/{student_id}/behavior/{event_id}. Returns the stored event.
    """
    tempo = None
    if tempo_resposta_segundos is not None:
        try:
            tempo = round(float(tempo_resposta_segundos), 2)
        except (TypeError, ValueError):
            tempo = None
    event = {
        "event_id": f"evt_{uuid.uuid4().hex[:16]}",
        "student_id": str(student_id),
        "item_id": item_id,
        "timestamp": _now_iso(),
        "resposta": {
            "alternativa_escolhida": alternativa_escolhida,
            "acertou": bool(acertou),
        },
        "desempenho": {
            "tempo_resposta_segundos": tempo,
        },
        "interacao": {
            "mudou_resposta": bool(mudou_resposta),
            "quantidade_tentativas": int(quantidade_tentativas or 1),
            "pulou_questao": bool(pulou_questao),
        },
    }
    await run_in_threadpool(_record_event_sync, str(student_id), event)
    logger.info("Firestore: recorded answer event %s for student %s.", event["event_id"], student_id)
    return event


# ---------------------------------------------------------------------------
# Cognitive score  ->  estudantes/{student_id}/cognitivo_scores/atual
# Incremental: +10 acerto / -10 erro, clamp 0..100, inicia em 50. Sem IA.
# ---------------------------------------------------------------------------
COG_SUBCOLLECTION = "cognitivo_scores"
COG_DOC = "atual"


def _clamp(v: int, lo: int = 0, hi: int = 100) -> int:
    return max(lo, min(hi, v))


def _update_cognitivo_sync(sid: str, ontologia: dict, acertou: bool) -> dict:
    client = _get_client()
    _ensure_student_sync(client, sid)  # keep the identification file fresh
    ref = (
        client.collection(STUDENTS_COLLECTION).document(str(sid))
        .collection(COG_SUBCOLLECTION).document(COG_DOC)
    )
    snap = ref.get()  # tiny aggregate doc — NOT the big itens doc
    data = snap.to_dict() or {}
    delta = 10 if acertou else -10
    for kind in ("dominios", "competencias", "processos"):
        bucket = data.get(kind) or {}
        for _id in ontologia.get(kind, []) or []:
            cur = bucket.get(_id) or {"score": 50, "total": 0, "acertos": 0}
            cur["score"] = _clamp(int(cur.get("score", 50)) + delta)
            cur["total"] = int(cur.get("total", 0)) + 1
            cur["acertos"] = int(cur.get("acertos", 0)) + (1 if acertou else 0)
            bucket[_id] = cur
        data[kind] = bucket
    # timeline snapshot: domain scores AFTER this answer (bounded to last 200)
    snap_dom = {k: int(v.get("score", 0)) for k, v in (data.get("dominios") or {}).items()}
    hist = data.get("historico") or []
    hist.append({"timestamp": _now_iso(), "dominios": snap_dom})
    data["historico"] = hist[-200:]
    data["student_id"] = str(sid)
    data["updated_at"] = _now_iso()
    ref.set(data)
    return data


def _get_cognitivo_sync(sid: str) -> dict:
    client = _get_client()
    ref = (
        client.collection(STUDENTS_COLLECTION).document(str(sid))
        .collection(COG_SUBCOLLECTION).document(COG_DOC)
    )
    data = ref.get().to_dict() or {}
    return {
        "student_id": str(sid),
        "dominios": data.get("dominios") or {},
        "competencias": data.get("competencias") or {},
        "processos": data.get("processos") or {},
        "historico": data.get("historico") or [],
        "updated_at": data.get("updated_at"),
    }


async def update_cognitivo_scores(sid: str, ontologia: dict, acertou: bool) -> dict:
    return await run_in_threadpool(_update_cognitivo_sync, sid, ontologia, acertou)


async def get_cognitivo(sid: str) -> dict:
    return await run_in_threadpool(_get_cognitivo_sync, sid)


# ---------------------------------------------------------------------------
# Metas por domínio  ->  estudantes/{student_id}/metas/atual
# O aluno define um escore-alvo (0..100) por domínio. Simples, definido por ele.
# ---------------------------------------------------------------------------
METAS_SUBCOLLECTION = "metas"
METAS_DOC = "atual"


def _metas_ref(client, sid: str):
    return (
        client.collection(STUDENTS_COLLECTION).document(str(sid))
        .collection(METAS_SUBCOLLECTION).document(METAS_DOC)
    )


def _get_metas_sync(sid: str) -> dict:
    client = _get_client()
    data = _metas_ref(client, sid).get().to_dict() or {}
    return {
        "student_id": str(sid),
        "dominios": data.get("dominios") or {},
        "updated_at": data.get("updated_at"),
    }


def _set_metas_sync(sid: str, dominios: dict) -> dict:
    client = _get_client()
    _ensure_student_sync(client, sid)
    ref = _metas_ref(client, sid)
    prev = (ref.get().to_dict() or {}).get("dominios") or {}
    now = _now_iso()
    novos = {}
    for dom_id, alvo in (dominios or {}).items():
        try:
            alvo = _clamp(int(alvo))
        except (TypeError, ValueError):
            continue
        criada = (prev.get(dom_id) or {}).get("criada_em") or now
        novos[dom_id] = {"alvo": alvo, "criada_em": criada}
    data = {"student_id": str(sid), "dominios": novos, "updated_at": now}
    ref.set(data)
    return {"student_id": str(sid), "dominios": novos, "updated_at": now}


async def get_metas(sid: str) -> dict:
    return await run_in_threadpool(_get_metas_sync, sid)


async def set_metas(sid: str, dominios: dict) -> dict:
    return await run_in_threadpool(_set_metas_sync, sid, dominios)
