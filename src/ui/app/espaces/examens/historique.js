// KOTONOHA 2 · espace Examens : reconstitution de l'historique des résultats depuis le journal (domaine pur, aucun accès au DOM).
// Un examen d'entraînement écrit ses réponses comme n'importe quel exercice : il n'a pas de marque propre dans le journal. On
// reconstitue donc des « séries longues » : réponses consécutives sur un même niveau, espacées de moins de 15 minutes, au moins 20.
// C'est une reconstitution (une très longue séance d'exercices en fait partie), jamais une note : l'interface le dit.
// Les réponses du positionnement portent, elles, le contexte « evaluation » : elles forment leurs propres séries.

export const ECART_MAX_MS = 15 * 60 * 1000;
export const MIN_SERIE_EXAMEN = 20;
export const MIN_SERIE_POSITIONNEMENT = 3;
export const MAX_RESULTATS = 12;

/**
 * @param {{type: string, t: number, payload?: any}[]} ops
 * @param {(itemRef: string) => string|null} niveauDe niveau d'un item (`kc:…`), ou null s'il est inconnu
 * @returns {Record<string, {niveau: string, debut: number, fin: number, n: number, justes: number, taux: number}[]>} par niveau, du plus ancien au plus récent
 */
export function seriesExamens(ops, niveauDe, { ecart = ECART_MAX_MS, min = MIN_SERIE_EXAMEN } = {}) {
  const reps = ops.filter((o) => o.type === 'answer' && o.payload?.ctx !== 'evaluation').sort((a, b) => a.t - b.t || (a.op < b.op ? -1 : 1));
  const out = {};
  let cour = null;
  const clore = () => { if (cour && cour.n >= min) (out[cour.niveau] ??= []).push({ ...cour, taux: cour.justes / cour.n }); cour = null; };
  for (const o of reps) {
    const niveau = niveauDe(o.payload?.item);
    if (!niveau) continue;
    if (!cour || cour.niveau !== niveau || o.t - cour.fin > ecart) { clore(); cour = { niveau, debut: o.t, fin: o.t, n: 0, justes: 0 }; }
    cour.n++; cour.fin = o.t; if (o.payload.ok === true) cour.justes++;
  }
  clore();
  for (const k of Object.keys(out)) out[k] = out[k].slice(-MAX_RESULTATS);
  return out;
}

/** Séries du positionnement (réponses de contexte `evaluation`). */
export function seriesPositionnement(ops, { ecart = ECART_MAX_MS, min = MIN_SERIE_POSITIONNEMENT } = {}) {
  const reps = ops.filter((o) => o.type === 'answer' && o.payload?.ctx === 'evaluation').sort((a, b) => a.t - b.t);
  const out = [];
  let cour = null;
  const clore = () => { if (cour && cour.n >= min) out.push({ ...cour, taux: cour.justes / cour.n }); cour = null; };
  for (const o of reps) {
    if (!cour || o.t - cour.fin > ecart) { clore(); cour = { debut: o.t, fin: o.t, n: 0, justes: 0 }; }
    cour.n++; cour.fin = o.t; if (o.payload.ok === true) cour.justes++;
  }
  clore();
  return out.slice(-MAX_RESULTATS);
}

/** Évolution entre la première et la dernière série, en points de pourcentage (null s'il y a moins de deux séries). */
export const evolution = (series) => (series.length < 2 ? null : Math.round((series.at(-1).taux - series[0].taux) * 100));
