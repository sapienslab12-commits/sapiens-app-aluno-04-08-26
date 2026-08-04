import { useEffect, useState } from "react";
import Nav from "../components/Nav";
import { api } from "../lib/api";
import { toast } from "sonner";
import {
  Upload,
  Activity,
  Users,
  ChevronDown,
  ChevronRight,
  Loader2,
  RefreshCw,
} from "lucide-react";

const SAMPLE = `{
  "schema_version": "1.0",
  "event_id": "evt-0001",
  "attempt_id": "att-0001",
  "student_id": "aluno_123",
  "item_id": "ENEM-2021-MAT-140-AMARELO",
  "item_schema_version": "1.4",
  "item_hash": "sha256:...",
  "timestamp": "2026-08-04T12:00:00Z",
  "contexto": { "tipo": "simulado", "prova_id": "enem2021", "origem": "web" },
  "resposta": { "alternativa_escolhida": "C", "acertou": false },
  "desempenho": { "tempo_resposta_segundos": 95, "numero_tentativas": 1, "mudou_resposta": true },
  "status": "finalizado",
  "metadados": { "dispositivo": "desktop", "versao_aplicacao": "1.0" }
}`;

function StudentRow({ student }) {
  const [open, setOpen] = useState(false);
  const [events, setEvents] = useState(null);
  const [loading, setLoading] = useState(false);

  async function toggle() {
    const next = !open;
    setOpen(next);
    if (next && events === null) {
      setLoading(true);
      try {
        const { data } = await api.get(`/admin/behavior/students/${encodeURIComponent(student.student_id)}`);
        setEvents(data.events || []);
      } catch {
        setEvents([]);
        toast.error("Erro ao carregar o behavior.");
      } finally {
        setLoading(false);
      }
    }
  }

  return (
    <div className="bg-white border border-zinc-200 rounded-2xl" data-testid={`student-row-${student.student_id}`}>
      <button onClick={toggle} className="w-full p-4 flex items-center gap-4 text-left">
        {open ? <ChevronDown className="w-4 h-4 text-zinc-400" /> : <ChevronRight className="w-4 h-4 text-zinc-400" />}
        <div className="w-9 h-9 rounded-full bg-emerald-50 grid place-items-center">
          <Users className="w-4 h-4 text-emerald-600" />
        </div>
        <div className="flex-1 min-w-0">
          <div className="font-medium text-zinc-900 truncate">{student.student_id}</div>
          {student.updated_at && (
            <div className="text-xs text-zinc-400">atualizado {new Date(student.updated_at).toLocaleString("pt-BR")}</div>
          )}
        </div>
        <span className="inline-flex items-center rounded-full bg-zinc-100 text-zinc-600 text-xs font-medium px-3 py-1">
          {student.events} evento{student.events === 1 ? "" : "s"}
        </span>
      </button>
      {open && (
        <div className="px-4 pb-4">
          {loading ? (
            <div className="flex items-center gap-2 text-sm text-zinc-400 py-4">
              <Loader2 className="w-4 h-4 animate-spin" /> Carregando…
            </div>
          ) : events && events.length > 0 ? (
            <pre className="bg-zinc-950 text-zinc-100 text-xs rounded-xl p-4 overflow-auto max-h-96">
              {JSON.stringify(events, null, 2)}
            </pre>
          ) : (
            <div className="text-sm text-zinc-400 py-2">Sem eventos.</div>
          )}
        </div>
      )}
    </div>
  );
}

export default function AdminBehavior() {
  const [raw, setRaw] = useState("");
  const [importing, setImporting] = useState(false);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);

  async function loadStudents() {
    setLoading(true);
    try {
      const { data } = await api.get("/admin/behavior/students");
      setStudents(data.students || []);
    } catch {
      toast.error("Erro ao carregar estudantes do Firestore.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { loadStudents(); }, []);

  async function doImport() {
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch {
      toast.error("JSON inválido. Verifique o formato.");
      return;
    }
    setImporting(true);
    try {
      const { data } = await api.post("/admin/behavior/import", { items: parsed });
      if (data.errors?.length) {
        toast.warning(`${data.imported} importado(s), ${data.errors.length} com erro.`);
      } else {
        toast.success(`${data.imported} evento(s) importado(s) para o Firestore.`);
      }
      setRaw("");
      loadStudents();
    } catch (e) {
      toast.error(e?.response?.data?.detail || "Falha ao importar.");
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50">
      <Nav />
      <div className="max-w-4xl mx-auto px-6 md:px-10 py-10">
        <div className="font-mono-alt text-xs uppercase tracking-[0.25em] text-zinc-500 flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-500" /> Comportamento
        </div>
        <h1 className="mt-2 font-display text-4xl font-extrabold tracking-tighter text-zinc-950" data-testid="behavior-title">
          Behavior dos estudantes
        </h1>
        <p className="mt-2 text-zinc-500 max-w-2xl">
          Importe eventos de comportamento (JSON único ou lista). Cada evento é gravado no Firestore em
          <code className="mx-1 px-1.5 py-0.5 rounded bg-zinc-100 text-zinc-700 text-xs">estudantes/&#123;student_id&#125;/behavior/&#123;event_id&#125;</code>
          para futura análise e match questão↔comportamento.
        </p>

        {/* Import panel */}
        <div className="mt-8 bg-white border border-zinc-200 rounded-2xl p-6">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="font-display font-bold text-lg tracking-tight text-zinc-950">Importar behavior</div>
            <button
              onClick={() => setRaw(SAMPLE)}
              className="text-sm text-zinc-500 hover:text-zinc-900"
              data-testid="behavior-sample"
            >
              Usar exemplo
            </button>
          </div>
          <textarea
            value={raw}
            onChange={(e) => setRaw(e.target.value)}
            placeholder={SAMPLE}
            rows={12}
            className="mt-3 w-full font-mono text-xs rounded-xl border border-zinc-200 p-4 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            data-testid="behavior-textarea"
          />
          <div className="mt-3 flex items-center gap-3">
            <button
              onClick={doImport}
              disabled={importing || !raw.trim()}
              className="pill inline-flex items-center gap-2 bg-zinc-950 hover:bg-zinc-800 text-white text-sm font-medium px-5 py-2.5 rounded-full disabled:opacity-40"
              data-testid="behavior-import-btn"
            >
              {importing ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
              Importar para o Firestore
            </button>
            <span className="text-xs text-zinc-400">Aceita um objeto ou um array de eventos.</span>
          </div>
        </div>

        {/* Students list */}
        <div className="mt-10 flex items-center justify-between">
          <h2 className="font-display font-bold text-xl tracking-tight text-zinc-950">Estudantes ({students.length})</h2>
          <button onClick={loadStudents} className="text-sm text-zinc-500 hover:text-zinc-900 inline-flex items-center gap-1" data-testid="behavior-refresh">
            <RefreshCw className="w-4 h-4" /> Atualizar
          </button>
        </div>
        <div className="mt-4 space-y-3">
          {loading ? (
            <div className="flex items-center gap-2 text-zinc-400 py-6">
              <Loader2 className="w-5 h-5 animate-spin" /> Carregando…
            </div>
          ) : students.length === 0 ? (
            <div className="bg-white border border-zinc-200 rounded-2xl p-8 text-center text-zinc-500">
              Nenhum estudante no Firestore ainda. Importe um behavior acima.
            </div>
          ) : (
            students.map((s) => <StudentRow key={s.student_id} student={s} />)
          )}
        </div>
      </div>
    </div>
  );
}
