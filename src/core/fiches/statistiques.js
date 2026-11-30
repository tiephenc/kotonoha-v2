// KOTONOHA 2 · fiches — statistiques comme celles d'Anki, sur les cartes unifiées (core/fiches/cartes.js). Domaine pur, sans
// horloge. L'historique d'une carte réunit son revlog Anki d'origine et les réponses KOTONOHA rejouées par le moteur.
//
// - Rétention réelle (« True Retention » d'Anki) : révisions (revlog type 1) de la période ; jeunes = intervalle précédent < 21 j,
//   mûres ≥ 21 j ; réussie = note > 1. L'apprentissage et le réapprentissage n'y entrent pas.
// - Révisions par jour (et par type), temps passé (`ms` des réponses, `time` du revlog), prévision des échéances, répartition des
//   intervalles, de la difficulté et de la stabilité (FSRS), cartes par état.
import { contexteJour } from '../planif/index.js';

export const MURE_JOURS = 21;
const jourDe = (t, jour) => contexteJour(t, jour).jour;
const taux = (r, e) => (r + e ? r / (r + e) : null);

/** Histogramme : `bornes` croissantes, tranche i = [bornes[i], bornes[i+1]) ; la dernière est ouverte. */
function histogramme(valeurs, bornes) {
  const h = bornes.map((min, i) => ({ min, max: i + 1 < bornes.length ? bornes[i + 1] : null, n: 0 }));
  for (const v of valeurs) { let i = bornes.length - 1; while (i > 0 && v < bornes[i]) i--; h[i].n++; }
  return h;
}
const moyenne = (l) => (l.length ? l.reduce((a, b) => a + b, 0) / l.length : null);
const mediane = (l) => { if (!l.length) return null; const s = [...l].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

/**
 * @param {any[]} cartes @param {{maintenant: number, jour?: any, periode?: number, prevision?: number}} o
 *   `periode` : nombre de jours (aujourd'hui compris) des statistiques d'historique ; `prevision` : jours de prévision.
 */
export function statistiquesFiches(cartes, { maintenant, jour = { heureDebut: 4, decalageMinutes: 0 }, periode = 30, prevision = 30 } = {}) {
  if (!Number.isFinite(maintenant)) throw new Error('statistiquesFiches : instant manquant');
  const aujourdhui = jourDe(maintenant, jour), depuis = aujourdhui - periode + 1;

  // Cartes par état
  const etats = { total: cartes.length, nouvelles: 0, apprentissage: 0, reapprentissage: 0, jeunes: 0, mures: 0, suspendues: 0, enfouies: 0 };
  for (const c of cartes) {
    if (c.suspendue) { etats.suspendues++; continue; }
    if (c.enfouieJour === aujourdhui) etats.enfouies++;
    const t = c.etat.type;
    if (t === 'nouvelle') etats.nouvelles++;
    else if (t === 'apprentissage') etats.apprentissage++;
    else if (t === 'reapprentissage') etats.reapprentissage++;
    else if (c.etat.intervalle >= MURE_JOURS) etats.mures++; else etats.jeunes++;
  }

  // Historique de la période
  const parJour = new Map();
  for (let j = depuis; j <= aujourdhui; j++) parJour.set(j, { jour: j, n: 0, apprentissage: 0, revision: 0, reapprentissage: 0, avance: 0, ms: 0 });
  const vr = { jeunes: { reussies: 0, echouees: 0 }, mures: { reussies: 0, echouees: 0 } };
  let msTotal = 0, nTotal = 0, msConnus = 0;
  for (const c of cartes) for (const h of c.historique) {
    const j = jourDe(h.t, jour);
    if (j < depuis || j > aujourdhui) continue;
    const d = parJour.get(j);
    d.n++; nTotal++;
    d[{ 0: 'apprentissage', 1: 'revision', 2: 'reapprentissage', 3: 'avance' }[h.type] ?? 'revision']++;
    if (Number.isFinite(h.ms)) { d.ms += h.ms; msTotal += h.ms; msConnus++; }
    if (h.type === 1) { const b = (h.lastIvl ?? 0) >= MURE_JOURS ? vr.mures : vr.jeunes; if (h.g > 1) b.reussies++; else b.echouees++; }
  }
  const tot = { reussies: vr.jeunes.reussies + vr.mures.reussies, echouees: vr.jeunes.echouees + vr.mures.echouees };
  const vraieRetention = {
    periode, jeunes: { ...vr.jeunes, taux: taux(vr.jeunes.reussies, vr.jeunes.echouees) }, mures: { ...vr.mures, taux: taux(vr.mures.reussies, vr.mures.echouees) },
    total: { ...tot, taux: taux(tot.reussies, tot.echouees) },
  };

  // Prévision : cartes à revoir chaque jour (les cartes en retard comptent aujourd'hui), hors suspendues et nouvelles.
  const prev = Array.from({ length: prevision }, (_, i) => ({ jour: aujourdhui + i, n: 0 }));
  for (const c of cartes) {
    if (c.suspendue || c.genre === 'nouvelle' || c.echeanceJour === null) continue;
    const i = Math.max(0, c.echeanceJour - aujourdhui);
    if (i < prevision) prev[i].n++;
  }

  // Répartitions (cartes en révision, réapprentissage compris ; mémoire FSRS quand le moteur en tient une)
  const ivls = [], diffs = [], stabs = [];
  for (const c of cartes) {
    if (c.suspendue) continue;
    if (c.etat.type === 'revision' || c.etat.type === 'reapprentissage') ivls.push(c.etat.intervalle);
    if (c.etat.memoire) { diffs.push((c.etat.memoire.difficulte - 1) / 9); stabs.push(c.etat.memoire.stabilite); }
  }
  return {
    jour: aujourdhui, cartesParEtat: etats, vraieRetention,
    revisionsParJour: [...parJour.values()],
    prevision: prev,
    intervalles: { histogramme: histogramme(ivls, [0, 1, 2, 4, 8, 16, 21, 31, 61, 91, 181, 366]), moyenne: moyenne(ivls), mediane: mediane(ivls), n: ivls.length },
    difficulte: { histogramme: histogramme(diffs.map((d) => Math.min(0.999, Math.max(0, d))), [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]), moyenne: moyenne(diffs), n: diffs.length },
    stabilite: { histogramme: histogramme(stabs, [0, 1, 7, 30, 90, 365]), moyenne: moyenne(stabs), mediane: mediane(stabs), n: stabs.length },
    temps: { totalMs: msTotal, revisions: nTotal, avecDuree: msConnus, moyenneParRevisionMs: msConnus ? msTotal / msConnus : null },
  };
}
