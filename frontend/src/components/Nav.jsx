import { Link } from "react-router-dom";
import { Compass, History, Sparkles, Trash2, Zap, Brain, ShieldCheck, BookOpen } from "lucide-react";

export default function Nav() {
  return (
    <div className="glass sticky top-0 z-40">
      <div className="max-w-6xl mx-auto px-6 md:px-10 h-16 flex items-center justify-between">
        <Link to="/dashboard" className="font-display text-2xl font-extrabold tracking-tighter" data-testid="nav-brand">
          Sapiens<span className="text-emerald-500">.</span>
        </Link>
        <div className="flex items-center gap-1 md:gap-3">
          <Link to="/dashboard" className="hidden md:flex items-center gap-2 text-sm text-zinc-600 hover:text-zinc-900 px-3 py-2 rounded-full" data-testid="nav-dashboard">
            <Sparkles className="w-4 h-4" /> Painel
          </Link>
          <Link to="/history" className="hidden md:flex items-center gap-2 text-sm text-zinc-600 hover:text-zinc-900 px-3 py-2 rounded-full" data-testid="nav-history">
            <History className="w-4 h-4" /> Histórico
          </Link>
          <Link to="/trash" className="hidden md:flex items-center gap-2 text-sm text-zinc-600 hover:text-zinc-900 px-3 py-2 rounded-full" data-testid="nav-trash">
            <Trash2 className="w-4 h-4" /> Lixeira
          </Link>
          <Link to="/feed" className="hidden md:flex items-center gap-2 text-sm text-zinc-600 hover:text-zinc-900 px-3 py-2 rounded-full" data-testid="nav-feed">
            <Zap className="w-4 h-4" /> Feed
          </Link>
          <Link to="/cognitive-profile" className="hidden md:flex items-center gap-2 text-sm text-zinc-600 hover:text-zinc-900 px-3 py-2 rounded-full" data-testid="nav-cognitive">
            <Brain className="w-4 h-4" /> Cognitivo
          </Link>
          <Link to="/exams" className="hidden md:flex items-center gap-2 text-sm text-zinc-600 hover:text-zinc-900 px-3 py-2 rounded-full" data-testid="nav-exams">
            <Compass className="w-4 h-4" /> Provas
          </Link>
          <Link to="/questoes" className="hidden md:flex items-center gap-2 text-sm text-zinc-600 hover:text-zinc-900 px-3 py-2 rounded-full" data-testid="nav-questoes">
            <BookOpen className="w-4 h-4" /> Questões
          </Link>
          <Link to="/admin" className="pill inline-flex items-center gap-2 text-xs md:text-sm font-medium bg-emerald-500/10 text-emerald-700 border border-emerald-200 hover:bg-emerald-500/20 px-3 py-2 rounded-full" data-testid="nav-admin">
            <ShieldCheck className="w-4 h-4" /> Admin
          </Link>
        </div>
      </div>
    </div>
  );
}
