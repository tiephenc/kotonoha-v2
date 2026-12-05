// KOTONOHA 2 · espace Examens : entraînement par compétence (reprise de la V1 : test chronométré par compétence `runSprint`,
// séances ciblées `targetItems`, analyse des erreurs `analysisCard`, index.html:9677-9893). Domaine pur : ni DOM, ni horloge, ni stockage.
// Toutes les questions viennent de la banque du parcours (catalogue corrigé) ; les chiffres viennent des seules réponses du journal.
// Adaptations : une question non répondue à la fin du temps n'est pas comptée fausse (elle est dite « non abordée ») ; un taux
// n'est montré qu'à partir de MIN_TAUX réponses ; aucune note, aucun XP.
import { rng } from '../../../../core/melange.js';

export const COMPETENCES = Object.freeze(['grammaire', 'vocabulaire', 'kanji', 'ordre', 'lecture', 'ecoute']);
export const LIBELLES = Object.freeze({ grammaire: 'Grammaire', vocabulaire: 'Vocabulaire', kanji: 'Kanji', ordre: 'Construction de phrases', lecture: 'Lecture', ecoute: 'Écoute' });
/** Secondes par question au rythme de l'épreuve (repris de la V1 : ~30 s vocabulaire, 25 s kanji, 45 à 60 s grammaire, plus pour un texte). */
export const SECONDES = Object.freeze({ grammaire: 50, vocabulaire: 30, kanji: 25, ordre: 60, lecture: 90, ecoute: 90 });
export const MIN_TAUX = 5;            // réponses minimum pour afficher un taux
export const MIN_FAIBLE = 4;          // réponses minimum sur une leçon et une compétence pour la dire « fragile » (V1 : 2, jugé trop peu)
export const SEUIL_FAIBLE = 0.8;
export const RECENT_JOURS = 14;
const JOUR = 86_400_000;

/** Compétence d'entraînement d'une question du catalogue. */
export function competenceItem(it) {
  if (it.type === 'ordonner') return 'ordre';
  switch (it.source) {
    case 'lecture': return 'lecture';
    case 'ecoute': return 'ecoute';
    case 'kanji': return 'kanji';
    case 'vocabulaire': return 'vocabulaire';
    default: return 'grammaire'; // quiz des leçons, grammaire
  }
}

/** Questions de la banque qui répondent aux critères (compétence, niveau, plage de leçons ; un critère vide n'en est pas un). */
export function poolEntrainement(items, { competence = '', niveau = '', leconMin = null, leconMax = null } = {}) {
  return items.filter((it) => it.type !== 'trace' && (!competence || competenceItem(it) === competence) && (!niveau || it.niveau === niveau)
    && (leconMin === null || it.lecon >= leconMin) && (leconMax === null || it.lecon <= leconMax));
}

function melanger(liste, graine) {
  const a = [...liste], r = rng(graine);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Tire `n` questions distinctes, dans un ordre fixé par la graine. */
export const tirer = (pool, n, graine) => melanger([...new Map(pool.map((q) => [q.id, q])).values()].sort((a, b) => (a.id < b.id ? -1 : 1)), graine).slice(0, n);

/** Temps accordé à un test chronométré, en secondes (somme des temps par question). */
export const dureeSprint = (items) => items.reduce((t, it) => t + SECONDES[competenceItem(it)], 0);

const vide = () => ({ n: 0, justes: 0 });
const ajout = (acc, ok) => { acc.n++; if (ok) acc.justes++; };
export const taux = (s) => (s.n >= MIN_TAUX ? s.justes / s.n : null);

/**
 * Analyse des réponses réelles du journal (toutes les réponses `answer` rattachées à une question de la banque).
 * @param {{type: string, t: number, payload?: any}[]} ops @param {Map<string, any>} parRef `kc:<id>` → question
 * @param {{maintenant: number}} o
 */
export function analyserReponses(ops, parRef, { maintenant }) {
  const parComp = {}, parLeconComp = new Map(), parLecon = new Map();
  let total = 0;
  for (const o of ops) {
    if (o.type !== 'answer') continue;
    const q = parRef.get(o.payload?.item);
    if (!q) continue;
    const ok = o.payload.ok === true, c = competenceItem(q), recent = maintenant - o.t < RECENT_JOURS * JOUR;
    total++;
    const e = (parComp[c] ??= { tout: vide(), recent: vide(), avant: vide(), parNiveau: {} });
    ajout(e.tout, ok); ajout(recent ? e.recent : e.avant, ok); ajout(e.parNiveau[q.niveau] ??= vide(), ok);
    const k = `${q.lecon}|${c}`;
    if (!parLeconComp.has(k)) parLeconComp.set(k, { lecon: q.lecon, niveau: q.niveau, competence: c, ...vide() });
    ajout(parLeconComp.get(k), ok);
    if (!parLecon.has(q.lecon)) parLecon.set(q.lecon, { lecon: q.lecon, niveau: q.niveau, ...vide() });
    ajout(parLecon.get(q.lecon), ok);
  }
  const faibles = [...parLeconComp.values()].filter((x) => x.n >= MIN_FAIBLE && x.justes / x.n < SEUIL_FAIBLE)
    .map((x) => ({ ...x, taux: x.justes / x.n })).sort((a, b) => a.taux - b.taux || b.n - a.n || a.lecon - b.lecon);
  const leconsFragiles = [...parLecon.values()].filter((x) => x.n >= MIN_FAIBLE && x.justes / x.n < SEUIL_FAIBLE)
    .map((x) => ({ ...x, taux: x.justes / x.n })).sort((a, b) => a.taux - b.taux || b.n - a.n || a.lecon - b.lecon);
  return { total, parComp, faibles, leconsFragiles };
}

/**
 * Séance ciblée (V1 : un tiers du carnet d'erreurs, le reste des leçons et compétences les moins réussies), sans chronomètre.
 * @param {any[]} banque @param {{faibles: any[]}} analyse @param {any[]} erreurs questions du carnet d'erreurs (les plus récentes d'abord)
 * @param {{n?: number, graine: string, competence?: string}} o
 * @returns {any[]} vide s'il n'y a ni erreur ni point fragile : rien n'est inventé
 */
export function seanceCiblee(banque, analyse, erreurs, { n = 20, graine, competence = '' }) {
  const out = [], vus = new Set(), ajouter = (q) => { if (q && !vus.has(q.id) && q.type !== 'trace') { vus.add(q.id); out.push(q); } };
  const filtre = (q) => !competence || competenceItem(q) === competence;
  for (const q of erreurs.filter(filtre).slice(0, Math.ceil(n * 0.3))) ajouter(q);
  const faibles = analyse.faibles.filter((f) => !competence || f.competence === competence).slice(0, 8);
  const reserves = faibles.map((f, i) => melanger(banque.filter((q) => q.lecon === f.lecon && competenceItem(q) === f.competence).sort((a, b) => (a.id < b.id ? -1 : 1)), `${graine}|${i}`));
  for (let tour = 0; out.length < n && reserves.some((r) => r.length); tour++) for (const r of reserves) { if (out.length >= n) break; ajouter(r.shift()); }
  return out.slice(0, n);
}
