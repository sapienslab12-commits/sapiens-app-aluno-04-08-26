// Catálogo de rótulos legíveis para os IDs da ontologia.
// Domínios: nomes consolidados (CHC / matriz ENEM de Matemática).
// Competências e Processos: nomes derivados dos temas/justificativas do dataset
// (provisórios — troque aqui quando houver um catálogo oficial).
// Habilidades e IDs desconhecidos caem no fallback inteligente em getLabel().

const LABELS = {
  // ---- Domínios (Nível 1) ----
  "DOM-QUANT": "Raciocínio Quantitativo",
  "DOM-TEXTUAL": "Compreensão Textual",
  "DOM-SIMBOLICO": "Raciocínio Simbólico-Algébrico",
  "DOM-ESPACO": "Raciocínio Espacial",
  "DOM-INCERTEZA": "Raciocínio sob Incerteza",
  "DOM-MUDANCA": "Variação e Mudança",

  // ---- Competências (Nível 2) ----
  "COMP-01": "Números e Operações",
  "COMP-02": "Geometria e Medidas",
  "COMP-04": "Funções e Variação",
  "COMP-05": "Combinatória e Probabilidade",
  "COMP-08": "Modelagem Matemática",
  "COMP-09": "Resolução de Problemas",

  // ---- Processos Cognitivos (Nível 3) ----
  "PROC-QUANT-01": "Comparação de razões e proporções",
  "PROC-QUANT-02": "Cálculo de totais e taxas",
  "PROC-QUANT-04": "Análise dimensional de grandezas",
  "PROC-ESPACO-01": "Relações métricas em figuras",
  "PROC-ESPACO-02": "Cálculo de áreas",
  "PROC-SIMB-01": "Tradução geométrica → algébrica",
  "PROC-SIMB-02": "Decodificação de notação formal",
  "PROC-TEXT-01": "Extração de dados do enunciado",
  "PROC-TEXT-03": "Organização de múltiplos dados",
  "PROC-INC-04": "Raciocínio combinatório (contagem)",
  "PROC-MUD-01": "Análise de variação em funções",

  // ---- Habilidades Observáveis (Nível 4) ----
  "HAB-01": "Operações aritméticas básicas",
  "HAB-02": "Comparação de razões",
  "HAB-03": "Aplicação de proporcionalidade",
  "HAB-05": "Cálculo de porcentagens",
  "HAB-06": "Aproximação numérica",
  "HAB-08": "Conversão de unidades",
  "HAB-09": "Análise dimensional",
  "HAB-10": "Identificação de figuras planas",
  "HAB-11": "Decomposição de figuras",
  "HAB-12": "Cálculo de áreas",
  "HAB-13": "Cálculo de volumes",
  "HAB-18": "Interpretação de variação",
  "HAB-19": "Análise de funções por partes",
  "HAB-30": "Contagem e combinações",
  "HAB-38": "Modelagem algébrica",
  "HAB-39": "Representação gráfica",
  "HAB-41": "Decodificação de numerais",
  "HAB-42": "Leitura de definições técnicas",
  "HAB-47": "Integração de informações textuais",
  "HAB-48": "Integração de dados do enunciado",
};

// Fallback: gera algo legível para IDs ainda não catalogados.
const PROC_FAMILY = {
  QUANT: "Quantitativo",
  TEXT: "Textual",
  SIMB: "Simbólico",
  ESPACO: "Espacial",
  INC: "Incerteza",
  MUD: "Variação",
};

export function getLabel(id) {
  if (!id) return "";
  if (LABELS[id]) return LABELS[id];

  if (id.startsWith("PROC-")) {
    const parts = id.split("-"); // PROC, FAM, NN
    const fam = PROC_FAMILY[parts[1]] || parts[1] || "";
    const num = parts[2] ? ` ${parts[2]}` : "";
    return `Processo ${fam}${num}`.trim();
  }
  if (id.startsWith("COMP-")) return `Competência ${id.split("-")[1] || ""}`.trim();
  if (id.startsWith("HAB-")) return `Habilidade ${id.split("-")[1] || ""}`.trim();
  if (id.startsWith("DOM-")) {
    const suffix = id.slice(4).toLowerCase();
    return `Domínio ${suffix.charAt(0).toUpperCase()}${suffix.slice(1)}`;
  }
  return id;
}
