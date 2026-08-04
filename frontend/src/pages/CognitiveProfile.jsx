import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api } from "../lib/api";
import Nav from "../components/Nav";
import { getLabel } from "../lib/ontologyLabels";
import { Brain, Loader2, Network, Layers, Cpu } from "lucide-react";
import {
  BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, Cell,
} from "recharts";

// param name (singular) used by /questoes for each chart kind
const PARAM = { dominios: "dominio", competencias: "competencia", processos: "processo" };

function barColor(score) {
  if (score >= 66) return "#10b981"; // emerald
  if (score >= 40) return "#f59e0b"; // amber
  return "#f43f5e"; // rose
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
          <YAxis
            type="category"
            dataKey="label"
            width={120}
            tick={{ fontSize: 12, fill: "#3f3f46" }}
          />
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
            {rows.map((r) => (
              <Cell key={r.id} fill={barColor(r.score)} />
            ))}
          </Bar>
        </BarChart>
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
      .catch(() => setData({ dominios: {}, competencias: {}, processos: {} }))
      .finally(() => setLoading(false));
  }, []);

  const dominios = toRows(data?.dominios);
  const competencias = toRows(data?.competencias);
  const processos = toRows(data?.processos);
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
            <ScoreChart title="Domínios" icon={Network} kind="dominios" rows={dominios} />
            <ScoreChart title="Competências" icon={Layers} kind="competencias" rows={competencias} />
            <ScoreChart title="Processos cognitivos" icon={Cpu} kind="processos" rows={processos} />
          </div>
        )}
      </div>
    </div>
  );
}
