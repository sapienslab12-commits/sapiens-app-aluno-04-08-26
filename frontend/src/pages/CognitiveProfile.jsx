import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import Nav from "../components/Nav";
import { getLabel } from "../lib/ontologyLabels";
import { Brain, Loader2, Network, Layers, Cpu, Target, ArrowRight, TrendingUp } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell,
  LineChart, Line, Legend, CartesianGrid,
} from "recharts";

const PARAM = { dominios: "dominio", competencias: "competencia", processos: "processo" };
const LINE_COLORS = ["#10b981", "#6366f1", "#f59e0b", "#ec4899", "#06b6d4", "#84cc16", "#f43f5e"];

function barColor(score) {
  if (score >= 66) return "#10b981";
  if (score >= 40) return "#f59e0b";
  return "#f43f5e";
}

function toRows(map) {
  return Object.entries(map || {})
    .map(([id, v]) => ({
      id,
      label: getLabel(id),
      score: Number(v?.score ?? 0),
      total: Number(v?.total ?? 0),
      acertos: Number(v?.acertos ?? 0),
    }))
    .sort((a, b) => b.score - a.score);
}

function ScoreChart({ title, icon: Icon, kind, rows }) {
  const nav = useNavigate();
  if (!rows.length) return null;
  const height = Math.max(220, rows.length * 46);
  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5" data-testid={`cog-chart-${kind}`}>
      <div className="flex items-center gap-2 mb-4">
        <Icon className="w-4 h-4 text-emerald-500" />
        <h3 className="font-display font-bold text-lg tracking-tight text-zinc-950">{title}</h3>
        <span className="text-xs text-zinc-400">clique numa barra para praticar</span>
      </div>
      <ResponsiveContainer width="100%" height={height}>
        <BarChart data={rows} layout="vertical" margin={{ left: 8, right: 24, top: 4, bottom: 4 }}>
          <XAxis type="number" domain={[0, 100]} tick={{ fontSize: 12, fill: "#a1a1aa" }} />
          <YAxis type="category" dataKey="label" width={168} tick={{ fontSize: 12, fill: "#3f3f46" }} />
          <Tooltip
            cursor={{ fill: "rgba(0,0,0,0.03)" }}
            formatter={(value, _n, p) => [`${value} / 100`, `acertos ${p.payload.acertos}/${p.payload.total}`]}
          />
          <Bar
            dataKey="score"
            radius={[0, 6, 6, 0]}
            cursor="pointer"
            onClick={(d) => {
              const id = d?.id || d?.payload?.id;
              if (id) nav(`/questoes?${PARAM[kind]}=${encodeURIComponent(id)}`);
            }}
          >
            {rows.map((r) => (<Cell key={r.id} fill={barColor(r.score)} />))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

function Recommendation({ dominios }) {
  const nav = useNavigate();
  if (!dominios.length) return null;
  const weakest = dominios.reduce((a, b) => (b.score < a.score ? b : a), dominios[0]);
  return (
    <div className="bg-zinc-950 text-white rounded-2xl p-6 flex items-center gap-5 flex-wrap" data-testid="cog-recommendation">
      <div className="w-12 h-12 rounded-full bg-emerald-500/20 grid place-items-center shrink-0">
        <Target className="w-6 h-6 text-emerald-400" />
      </div>
      <div className="flex-1 min-w-0">
        <div className="font-mono-alt text-[10px] uppercase tracking-[0.3em] text-zinc-400">Recomendado para você</div>
        <div className="mt-1 font-display text-xl font-bold tracking-tight">
          Foque em <span className="text-emerald-400">{weakest.label}</span>
        </div>
        <div className="text-sm text-zinc-400">
          Seu menor escore: {weakest.score}/100 · {weakest.acertos}/{weakest.total} acertos
        </div>
      </div>
      <button
        onClick={() => nav(`/questoes?dominio=${encodeURIComponent(weakest.id)}`)}
        className="pill inline-flex items-center gap-2 bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-medium px-5 py-3 rounded-full"
        data-testid="cog-reco-cta"
      >
        Praticar agora <ArrowRight className="w-4 h-4" />
      </button>
    </div>
  );
}

function Evolution({ historico }) {
  if (!historico || historico.length < 2) return null;
  // union of domain ids across snapshots
  const domIds = Array.from(
    historico.reduce((set, h) => {
      Object.keys(h.dominios || {}).forEach((k) => set.add(k));
      return set;
    }, new Set())
  );
  const data = historico.map((h, i) => ({ idx: i + 1, ...(h.dominios || {}) }));
  return (
    <div className="bg-white border border-zinc-200 rounded-2xl p-5" data-testid="cog-evolution">
      <div className="flex items-center gap-2 mb-4">
        <TrendingUp className="w-4 h-4 text-emerald-500" />
        <h3 className="font-display font-bold text-lg tracking-tight text-zinc-950">Evolução no tempo</h3>
        <span className="text-xs text-zinc-400">escore por domínio ao longo das respostas</span>
      </div>
      <ResponsiveContainer width="100%" height={300}>
        <LineChart data={data} margin={{ left: 0, right: 16, top: 8, bottom: 4 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#f4f4f5" />
          <XAxis dataKey="idx" tick={{ fontSize: 12, fill: "#a1a1aa" }} label={{ value: "respostas", position: "insideBottom", offset: -2, fontSize: 11, fill: "#a1a1aa" }} />
          <YAxis domain={[0, 100]} tick={{ fontSize: 12, fill: "#a1a1aa" }} />
          <Tooltip />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          {domIds.map((id, i) => (
            <Line
              key={id}
              type="monotone"
              dataKey={id}
              name={getLabel(id)}
              stroke={LINE_COLORS[i % LINE_COLORS.length]}
              strokeWidth={2}
              dot={false}
              connectNulls
            />
          ))}
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

export default function CognitiveProfile() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/students/me/cognitivo")
      .then(({ data }) => setData(data))
      .catch(() => setData({ dominios: {}, competencias: {}, processos: {}, historico: [] }))
      .finally(() => setLoading(false));
  }, []);

  const dominios = toRows(data?.dominios);
  const competencias = toRows(data?.competencias);
  const processos = toRows(data?.processos);
  const historico = data?.historico || [];
  const isEmpty = !loading && !dominios.length && !competencias.length && !processos.length;

  return (
    <div className="min-h-screen bg-zinc-50">
      <Nav />
      <div className="max-w-5xl mx-auto px-6 md:px-10 py-10">
        <div className="font-mono-alt text-xs uppercase tracking-[0.35em] text-zinc-500 mb-3 flex items-center gap-2">
          <Brain className="w-4 h-4 text-emerald-500" /> Perfil cognitivo
        </div>
        <h1 className="font-display text-4xl md:text-5xl font-extrabold tracking-tighter text-zinc-950" data-testid="cog-title">
          Seu escore cognitivo
        </h1>
        <p className="mt-3 text-zinc-500 max-w-xl">
          Escore de 0 a 100 por domínio, competência e processo — atualizado a cada questão respondida
          (+10 acerto, −10 erro). Clique numa barra para praticar questões daquele item.
        </p>

        {loading ? (
          <div className="flex items-center gap-2 text-zinc-400 py-24 justify-center">
            <Loader2 className="w-6 h-6 animate-spin" />
          </div>
        ) : isEmpty ? (
          <div className="mt-10 bg-white border border-zinc-200 rounded-2xl p-10 text-center text-zinc-500" data-testid="cog-empty">
            Você ainda não tem escore. Responda algumas questões em <b>Questões</b> para gerar seu perfil.
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-6">
            <Recommendation dominios={dominios} />
            <Evolution historico={historico} />
            <ScoreChart title="Domínios" icon={Network} kind="dominios" rows={dominios} />
            <ScoreChart title="Competências" icon={Layers} kind="competencias" rows={competencias} />
            <ScoreChart title="Processos cognitivos" icon={Cpu} kind="processos" rows={processos} />
          </div>
        )}
      </div>
    </div>
  );
}
