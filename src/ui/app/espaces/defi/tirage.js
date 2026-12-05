// KOTONOHA 2 · espace Défi du jour : tirage déterministe de la série quotidienne (domaine pur, aucun accès au DOM ni à l'horloge).
// Le tirage ne dépend que de la graine (jour civil + identifiant de l'apprenant) et du contenu des candidats, jamais de leur ordre
// d'arrivée : la même personne retrouve la même série toute la journée, et une autre série le lendemain.
import { rng } from '../../../../core/melange.js';

export const CATEGORIES = Object.freeze(['grammaire', 'vocabulaire', 'kanji', 'lecture']);
export const LIBELLE_CATEGORIE = Object.freeze({ grammaire: 'Grammaire', vocabulaire: 'Vocabulaire', kanji: 'Kanji', lecture: 'Lecture' });
/** Répartition de base d'une série de 8 questions. */
export const QUOTAS = Object.freeze({ grammaire: 3, vocabulaire: 2, kanji: 1, lecture: 2 });
export const TAILLE_MIN = 5, TAILLE_MAX = 10;

/** Catégorie du défi d'une question (null : non retenue, par exemple l'écoute qui demande une voix). */
export function categorieDe(item) {
  switch (item.source) {
    case 'quiz': case 'grammaire': return 'grammaire';
    case 'vocabulaire': return 'vocabulaire';
    case 'kanji': return 'kanji';
    case 'lecture': return 'lecture';
    default: return null;
  }
}

/** Graine du jour. @param {{jour: number, apprenant: string}} o */
export const graineDefi = ({ jour, apprenant }) => `defi|${apprenant}|${jour}`;

/** Catégorie à accentuer : la compétence la plus fragile (au moins 3 questions travaillées), d'après `parCompetence` de core/suivi. */
export function accentDepuis(parCompetence) {
  const lien = { 'Grammaire et vocabulaire': 'grammaire', Kanji: 'kanji', 'Compréhension écrite': 'lecture' };
  let pire = null;
  for (const [nom, s] of Object.entries(parCompetence ?? {})) {
    if (!lien[nom] || s.travaillees < 3) continue;
    const taux = s.reussies / s.travaillees;
    if (taux < 0.8 && (!pire || taux < pire.taux)) pire = { taux, cat: lien[nom], nom };
  }
  return pire;
}

/** Questions travaillées minimum, par compétence, pour désigner la plus fragile (la V1 le faisait sur très peu de données). */
export const MIN_FRAGILE = 10;
const LIEN_COMPETENCE = Object.freeze({ 'Grammaire et vocabulaire': 'grammaire', Kanji: 'kanji', 'Compréhension écrite': 'lecture' });
/**
 * Compétence la plus fragile, d'après `parCompetence` de core/suivi (questions dont la dernière réponse est connue : une question
 * jamais répondue n'est comptée ni juste ni fausse). Il faut au moins deux compétences comparables, chacune avec `min` questions travaillées.
 * @returns {{statut: 'insuffisant', comparables: number, min: number} | {statut: 'aucune'} | {statut: 'ok', cat: string, nom: string, taux: number, travaillees: number}}
 */
export function competenceFragile(parCompetence, { min = MIN_FRAGILE } = {}) {
  const comparables = Object.entries(parCompetence ?? {}).filter(([nom, s]) => LIEN_COMPETENCE[nom] && s.travaillees >= min);
  if (comparables.length < 2) return { statut: 'insuffisant', comparables: comparables.length, min };
  let pire = null;
  for (const [nom, s] of comparables) { const taux = s.reussies / s.travaillees; if (taux < 0.8 && (!pire || taux < pire.taux)) pire = { statut: 'ok', cat: LIEN_COMPETENCE[nom], nom, taux, travaillees: s.travaillees }; }
  return pire ?? { statut: 'aucune' };
}

function melanger(liste, graine) {
  const a = [...liste], r = rng(graine);
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

/** Prend `k` items d'une catégorie en variant les leçons (une leçon déjà servie passe après les autres). */
function prendre(items, k, graine) {
  const m = melanger(items, graine), pris = [], leconsVues = new Set();
  for (const passe of [true, false]) {
    for (const it of m) {
      if (pris.length >= k) break;
      if (pris.includes(it)) continue;
      if (passe && leconsVues.has(it.lecon)) continue;
      pris.push(it); leconsVues.add(it.lecon);
    }
  }
  return pris;
}

/**
 * Tire la série du jour.
 * @param {{id: string, source: string, lecon?: number}[]} pool questions candidates
 * @param {{graine: string, n?: number, quotas?: Record<string, number>, accent?: string|null}} o
 *   `accent` : une catégorie à renforcer (une question de plus, la série restant dans 5 à 10 questions).
 * @returns {{items: any[], manques: string[]}} `manques` : catégories qui n'ont pas pu fournir leur quota
 */
export function tirerDefi(pool, { graine, n = 8, quotas = QUOTAS, accent = null }) {
  const vus = new Set(), parCat = Object.fromEntries(CATEGORIES.map((c) => [c, []]));
  for (const it of [...pool].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) {
    const c = categorieDe(it);
    if (!c || vus.has(it.id)) continue;
    vus.add(it.id); parCat[c].push(it);
  }
  const visees = { ...quotas };
  const cible = Math.max(1, Math.min(TAILLE_MAX, n + (accent && visees[accent] !== undefined ? 1 : 0)));
  if (accent && visees[accent] !== undefined) visees[accent]++;
  const choisis = {}, manques = [];
  let reste = 0;
  for (const c of CATEGORIES) {
    const k = visees[c] ?? 0, p = prendre(parCat[c], k, `${graine}|${c}`);
    choisis[c] = p;
    if (p.length < k) { manques.push(c); reste += k - p.length; }
  }
  // quotas non remplis : les autres catégories complètent, dans l'ordre fixe des catégories
  for (const c of CATEGORIES) {
    if (reste <= 0) break;
    const deja = new Set(choisis[c]), libres = parCat[c].filter((x) => !deja.has(x));
    const plus = prendre(libres, reste, `${graine}|${c}|complement`);
    choisis[c] = [...choisis[c], ...plus]; reste -= plus.length;
  }
  const tous = CATEGORIES.flatMap((c) => choisis[c]);
  const items = melanger(tous, `${graine}|ordre`).slice(0, cible);
  return { items, manques };
}

/** Identifiants des questions déjà répondues, d'après les opérations d'un jour civil. `jourDe(t)` : jour civil d'un instant. */
export function reponsesDuJour(ops, ids, jour, jourDe) {
  const voulus = new Set(ids.map((i) => `kc:${i}`)), dernier = new Map();
  for (const o of ops) {
    if (o.type !== 'answer' || !voulus.has(o.payload?.item) || jourDe(o.t) !== jour) continue;
    const prec = dernier.get(o.payload.item);
    if (!prec || o.t >= prec.t) dernier.set(o.payload.item, { t: o.t, ok: o.payload.ok === true });
  }
  return new Map([...dernier].map(([k, v]) => [k.slice(3), v]));
}
