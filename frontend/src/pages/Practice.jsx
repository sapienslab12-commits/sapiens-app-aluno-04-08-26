import { useEffect, useMemo, useRef, useState } from "react";
import Nav from "../components/Nav";
import { useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import { getStudentId } from "../lib/student";
import { getLabel } from "../lib/ontologyLabels";
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  XCircle,
  Lightbulb,
  ChevronDown,
  ChevronRight,
  Loader2,
  BookOpen,
  Filter,
  X,
} from "lucide-react";

const LETTER_COLORS = {
  idle: "border-zinc-200 hover:border-zinc-300 bg-white",
  correct: "border-emerald-400 bg-emerald-50",
  wrong: "border-rose-400 bg-rose-50",
  dim: "border-zinc-200 bg-white opacity-60",
};

export default function Practice() {
  const [searchParams, setSearchParams] = useSearchParams();
  const dominio = searchParams.get("dominio") || "";
  const competencia = searchParams.get("competencia") || "";
  const processo = searchParams.get("processo") || "";

  const [questions, setQuestions] = useState([]);
  const [facets, setFacets] = useState({ total: 0, disciplinas: [] });
  const [disciplina, setDisciplina] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState(null);
  const [result, setResult] = useState(null);
  const [checking, setChecking] = useState(false);
  const [showResolucao, setShowResolucao] = useState(false);

  // when the current question became visible (for tempo_resposta_segundos)
  const shownAtRef = useRef(Date.now());

  // active ontology filter coming from the Cognitivo tab (URL param)
  const ontoFilter = dominio
    ? { tipo: "Domínio", id: dominio }
    : competencia
    ? { tipo: "Competência", id: competencia }
    : processo
    ? { tipo: "Processo", id: processo }
    : null;

  useEffect(() => {
    api.get("/questions/facets").then(({ data }) => setFacets(data)).catch(() => {});
  }, []);

  useEffect(() => {
    setLoading(true);
    setError(null);
    const params = {};
    if (disciplina) params.disciplina = disciplina;
    if (dominio) params.dominio = dominio;
    if (competencia) params.competencia = competencia;
    if (processo) params.processo = processo;
    api
      .get("/questions", { params })
      .then(({ data }) => {
        setQuestions(data.items || []);
        setIndex(0);
        resetQuestionState();
      })
      .catch((e) => setError(e?.response?.data?.detail || "Não foi possível carregar as questões."))
      .finally(() => setLoading(false));
  }, [disciplina, dominio, competencia, processo]);

  function clearOntoFilter() {
    const next = new URLSearchParams(searchParams);
    next.delete("dominio");
    next.delete("competencia");
    next.delete("processo");
    setSearchParams(next);
  }

  const current = questions[index];

  function resetQuestionState() {
    setSelected(null);
    setResult(null);
    setShowResolucao(false);
    setChecking(false);
    shownAtRef.current = Date.now();
  }

  async function pick(letra) {
    if (result || checking || !current) return;
    setSelected(letra);
    setChecking(true);
    const tempo = Math.max(0, (Date.now() - shownAtRef.current) / 1000);
    try {
      const { data } = await api.post(`/questions/${current.id}/answer`, {
        letra,
        student_id: getStudentId(),
        tempo_resposta_segundos: tempo,
        mudou_resposta: false,
        quantidade_tentativas: 1,
        pulou_questao: false,
      });
      setResult(data);
    } catch (e) {
      setError("Erro ao verificar a resposta.");
      setSelected(null);
    } finally {
      setChecking(false);
    }
  }

  function go(delta) {
    const next = index + delta;
    if (next < 0 || next >= questions.length) return;
    setIndex(next);
    resetQuestionState();
  }

  const hasResolucao = useMemo(() => {
    const r = result?.resolucao;
    return r && (r.estrategia || (r.passos && r.passos.length));
  }, [result]);

  function altState(letra) {
    if (!result) return selected === letra ? "correct" : "idle";
    if (letra === result.resposta_correta) return "correct";
    if (letra === selected) return "wrong";
    return "dim";
  }

  return (
    <div className="min-h-screen bg-zinc-50">
      <Nav />
      <div className="max-w-3xl mx-auto px-6 md:px-10 py-10">
        {/* Header */}
        <div className="flex items-end justify-between gap-4 flex-wrap">
          <div>
            <div className="font-mono-alt text-xs uppercase tracking-[0.25em] text-zinc-500 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-emerald-500" /> Questões
            </div>
            <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tighter text-zinc-950">
              Pratique e descubra o porquê
            </h1>
            <p className="mt-2 text-zinc-500">
              Responda. Se errar, mostramos a explicação por trás do erro.
            </p>
          </div>
          {facets.disciplinas?.length > 0 && (
            <select
              value={disciplina}
              onChange={(e) => setDisciplina(e.target.value)}
              className="rounded-full border border-zinc-200 bg-white px-4 py-2 text-sm text-zinc-700 focus:outline-none focus:ring-2 focus:ring-emerald-200"
              data-testid="practice-disciplina-filter"
            >
              <option value="">Todas as disciplinas</option>
              {facets.disciplinas.map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          )}
        </div>

        {/* Active ontology filter (came from the Cognitivo tab) */}
        {ontoFilter && (
          <div className="mt-5 flex items-center gap-3 rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3" data-testid="practice-onto-filter">
            <Filter className="w-4 h-4 text-emerald-600" />
            <span className="text-sm text-emerald-900">
              Filtrando por <b>{ontoFilter.tipo}</b>: <span className="font-mono-alt">{getLabel(ontoFilter.id)}</span>
            </span>
            <button
              onClick={clearOntoFilter}
              className="ml-auto inline-flex items-center gap-1 text-sm text-emerald-700 hover:text-emerald-900"
              data-testid="practice-clear-filter"
            >
              <X className="w-4 h-4" /> Limpar
            </button>
          </div>
        )}

        {/* Body */}
        <div className="mt-8">
          {loading ? (
            <div className="flex items-center justify-center py-24 text-zinc-400">
              <Loader2 className="w-6 h-6 animate-spin" />
            </div>
          ) : error ? (
            <div className="bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl p-6" data-testid="practice-error">
              {error}
            </div>
          ) : !current ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-10 text-center text-zinc-500">
              Nenhuma questão disponível.
            </div>
          ) : (
            <>
              {/* progress */}
              <div className="flex items-center justify-between text-sm text-zinc-500 mb-3">
                <span data-testid="practice-counter">Questão {index + 1} de {questions.length}</span>
                <div className="flex flex-wrap items-center gap-2">
                  {current.banca && <Chip>{current.banca}</Chip>}
                  {current.ano && <Chip>{current.ano}</Chip>}
                  {current.disciplina && <Chip>{current.disciplina}</Chip>}
                  {current.numero && <Chip>Nº {current.numero}</Chip>}
                </div>
              </div>

              {/* question card */}
              <div className="bg-white border border-zinc-200 rounded-2xl p-6 md:p-8" data-testid="practice-card">
                {current.tema && (
                  <div className="text-xs font-mono-alt uppercase tracking-[0.2em] text-emerald-600 mb-3">
                    {current.tema}
                  </div>
                )}
                <p className="text-zinc-900 leading-relaxed whitespace-pre-line" data-testid="practice-enunciado">
                  {current.enunciado}
                </p>

                <div className="mt-6 space-y-3">
                  {current.alternativas.map((alt) => {
                    const st = altState(alt.letra);
                    return (
                      <button
                        key={alt.letra}
                        onClick={() => pick(alt.letra)}
                        disabled={!!result || checking}
                        className={`w-full text-left flex items-start gap-3 rounded-2xl border px-4 py-3 transition ${LETTER_COLORS[st]} ${!result && !checking ? "cursor-pointer" : "cursor-default"}`}
                        data-testid={`practice-alt-${alt.letra}`}
                      >
                        <span className={`shrink-0 w-7 h-7 rounded-full grid place-items-center text-sm font-bold ${
                          st === "correct" ? "bg-emerald-500 text-white"
                          : st === "wrong" ? "bg-rose-500 text-white"
                          : "bg-zinc-100 text-zinc-700"
                        }`}>
                          {alt.letra}
                        </span>
                        <span className="text-zinc-800 leading-relaxed">{alt.texto}</span>
                        {result && alt.letra === result.resposta_correta && (
                          <CheckCircle2 className="w-5 h-5 text-emerald-500 ml-auto shrink-0" />
                        )}
                        {result && alt.letra === selected && !result.correct && (
                          <XCircle className="w-5 h-5 text-rose-500 ml-auto shrink-0" />
                        )}
                      </button>
                    );
                  })}
                </div>

                {checking && (
                  <div className="mt-4 flex items-center gap-2 text-sm text-zinc-400">
                    <Loader2 className="w-4 h-4 animate-spin" /> Verificando…
                  </div>
                )}

                {/* feedback */}
                {result && (
                  <div className="mt-6" data-testid="practice-feedback">
                    {result.correct ? (
                      <div className="flex items-center gap-2 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 font-medium">
                        <CheckCircle2 className="w-5 h-5" /> Correto! Resposta {result.resposta_correta}.
                      </div>
                    ) : (
                      <div className="rounded-2xl bg-rose-50 border border-rose-200 px-4 py-4">
                        <div className="flex items-center gap-2 text-rose-800 font-medium">
                          <XCircle className="w-5 h-5" /> Incorreto. A resposta certa é {result.resposta_correta}.
                        </div>
                        <div className="mt-3 flex items-start gap-2 text-rose-900/90">
                          <Lightbulb className="w-5 h-5 shrink-0 text-amber-500 mt-0.5" />
                          <p className="leading-relaxed" data-testid="practice-explicacao">
                            {result.explicacao
                              ? result.explicacao
                              : "Não há uma explicação específica para essa alternativa no dataset."}
                          </p>
                        </div>
                      </div>
                    )}

                    {hasResolucao && (
                      <div className="mt-4">
                        <button
                          onClick={() => setShowResolucao((s) => !s)}
                          className="flex items-center gap-1 text-sm text-zinc-600 hover:text-zinc-900"
                          data-testid="practice-toggle-resolucao"
                        >
                          {showResolucao ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                          Ver resolução passo a passo
                        </button>
                        {showResolucao && (
                          <div className="mt-3 rounded-2xl bg-zinc-50 border border-zinc-200 p-4 text-sm text-zinc-700">
                            {result.resolucao.estrategia && (
                              <p className="text-zinc-900 font-medium mb-2">{result.resolucao.estrategia}</p>
                            )}
                            {result.resolucao.passos?.length > 0 && (
                              <ol className="list-decimal list-inside space-y-1">
                                {result.resolucao.passos.map((p, i) => (
                                  <li key={i} className="leading-relaxed">{p}</li>
                                ))}
                              </ol>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* nav */}
              <div className="mt-6 flex items-center justify-between">
                <button
                  onClick={() => go(-1)}
                  disabled={index === 0}
                  className="pill inline-flex items-center gap-2 text-sm font-medium border border-zinc-200 bg-white text-zinc-700 px-4 py-2 rounded-full disabled:opacity-40"
                  data-testid="practice-prev"
                >
                  <ArrowLeft className="w-4 h-4" /> Anterior
                </button>
                <button
                  onClick={() => go(1)}
                  disabled={index >= questions.length - 1}
                  className="pill inline-flex items-center gap-2 text-sm font-medium bg-zinc-950 hover:bg-zinc-800 text-white px-5 py-2 rounded-full disabled:opacity-40"
                  data-testid="practice-next"
                >
                  Próxima <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

function Chip({ children }) {
  return (
    <span className="inline-flex items-center rounded-full bg-zinc-100 text-zinc-600 text-xs font-medium px-2.5 py-1">
      {children}
    </span>
  );
}
