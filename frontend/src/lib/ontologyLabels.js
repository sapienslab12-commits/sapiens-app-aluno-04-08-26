// Isolated resolver for ontology IDs (DOM-*, COMP-*, PROC-*, HAB-*).
// For now it just returns the ID. Later, fill LABELS (or fetch a catalog) to
// show human-readable names without touching the charts/pages.
const LABELS = {};

export function getLabel(id) {
  if (!id) return "";
  return LABELS[id] || id;
}
