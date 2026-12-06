// KOTONOHA 2 · points de voyage et déblocage des destinations, DÉRIVÉS du journal (aucun compteur stocké à part).
//
// Règle de la V1 (app/voyage.js) : des « points de voyage » sont calculés à partir de l'activité réelle ; une destination s'ouvre quand
// on en a assez. Transposition V2, sur les données du journal :
//   - réponses enregistrées (opérations `answer`)            → 1 point chacune   (V1 : cartes révisées)
//   - étapes de leçon marquées (`etude.l<n>.<section>`)      → 5 points         (V1 : étapes d'unité faites)
//   - leçons marquées étudiées (`etude.l<n>`)                → 25 points        (V1 : unités comprises)
//   - facettes consolidées, état M4 ou plus (consolidation)  → 3 points         (V1 : unités maîtrisées, plus fin)
//   - minutes d'étude actives (opérations `session`)         → 1 point par minute
//   - textes écrits à l'atelier (documents `production`)     → 10 points        (V1 : textes écrits)
//   - textes personnels lus (documents `texte`)              → 5 points         (V1 : lectures personnelles)
// Les « conversations » de la V1 n'ont pas d'équivalent dans la V2 et ne sont donc pas comptées.
// Tout est recalculé à chaque affichage : le résultat suit donc la synchronisation, la restauration et l'import d'une sauvegarde.
// Ces points NE mesurent PAS le niveau de japonais, ne baissent jamais (le journal ne fait que s'allonger, sauf effacement voulu)
// et ne bloquent aucune fonctionnalité pédagogique.
import { jourLocal } from '../../../../core/revision.js';
import { ORDER, FACETS } from '../../../../core/consolidation.js';
import { MODULES_PARCOURS } from './voyage-parcours.js';
import { leconsPourEtape } from '../../../../core/jeu.js';

export const BAREME = Object.freeze({ reponses: 1, sections: 5, lecons: 25, facettes: 3, minutes: 1, textes: 10, lectures: 5 });
/** Libellés des lignes du détail des points. */
export const LIBELLES_POINTS = Object.freeze({
  reponses: 'Réponses enregistrées', sections: 'Étapes de leçon marquées', lecons: 'Leçons marquées comme étudiées', facettes: 'Facettes consolidées (état M4 ou plus)',
  minutes: 'Minutes d’étude actives', textes: 'Textes écrits à l’atelier', lectures: 'Textes personnels',
});
/** Durée d'activité (ms) à partir de laquelle une séance seule fait un « jour d'étude » (V1 : 10 minutes). */
export const SEUIL_JOUR_SEANCE_MS = 600000;
const RANG_M4 = ORDER.indexOf('M4');

/** Sujets de préférence de la progression d'étude : `etude.l<n>` (leçon) et `etude.l<n>.<section>` (étape). */
const RE_ETUDE = /^etude\.l(\d{1,3})(?:\.([a-z]+))?$/;

/**
 * Bilan d'activité à partir de données du journal. Fonction pure.
 * @param {{ops?: any[], prefs?: Record<string, {v: any}>, facets?: Record<string, {state: string, facet: string}>, textes?: number, lectures?: number}} e
 *   `ops` : opérations actives (non neutralisées) ; `prefs` : `journal.view.prefs` ; `facets` : `consolidate(...).facets`.
 */
export function bilanDepuis({ ops = [], prefs = {}, facets = {}, textes = 0, lectures = 0 } = {}) {
  let reponses = 0, ms = 0, anki = 0, evaluations = 0;
  const jours = new Set();
  for (const o of ops) {
    if (o.type === 'answer') {
      reponses++; jours.add(jourLocal(o.t));
      if (typeof o.subject === 'string' && o.subject.includes('anki:')) anki++;
      if (o.payload && (o.payload.ctx === 'evaluation' || o.payload.ctx === 'simulation')) evaluations++;
    } else if (o.type === 'session' && o.payload && o.payload.active > 0) {
      ms += o.payload.active;
      if (o.payload.active >= SEUIL_JOUR_SEANCE_MS) jours.add(jourLocal(o.t));
    }
  }
  const leconsMarquees = new Set();
  let sections = 0;
  for (const [sujet, p] of Object.entries(prefs)) {
    if (!p || p.v !== true) continue;
    const m = RE_ETUDE.exec(sujet);
    if (!m) continue;
    if (m[2]) sections++; else leconsMarquees.add(Number(m[1]));
  }
  let facettesM4 = 0, motsM4 = 0;
  for (const r of Object.values(facets)) {
    if (!r || ORDER.indexOf(r.state) < RANG_M4) continue;
    facettesM4++;
    if (FACETS[r.facet]?.kind === 'mot') motsM4++;
  }
  return { reponses, sections, leconsMarquees, facettesM4, motsM4, minutes: Math.floor(ms / 60000), textes, lectures, joursEtude: jours.size, anki, evaluations };
}

/** Points de voyage : total et détail par source. @param {ReturnType<typeof bilanDepuis>} b */
export function pointsVoyage(b) {
  const n = { reponses: b.reponses, sections: b.sections, lecons: b.leconsMarquees.size, facettes: b.facettesM4, minutes: b.minutes, textes: b.textes, lectures: b.lectures };
  const parts = Object.keys(BAREME).map((cle) => ({ cle, libelle: LIBELLES_POINTS[cle], n: n[cle], poids: BAREME[cle], pts: n[cle] * BAREME[cle] }));
  return { total: parts.reduce((s, p) => s + p.pts, 0), parts };
}

/** Destinations dans l'ordre de l'itinéraire (seuil de points croissant, ordre de la V1 en cas d'égalité). */
export const ordonner = (lieux) => lieux.map((l, i) => [l, i]).sort((a, b) => a[0].pts - b[0].pts || a[1] - b[1]).map((x) => x[0]);

/**
 * État dérivé de chaque étape : `atteinte` quand les points suffisent ET que sa part du cursus (N5 à N2) est terminée : la première
 * ne demande aucune leçon, la dernière les 225 (le voyage s'achève avec le cursus). Les deux seuils croissent : le chemin est continu.
 * `suivante` pour la première non atteinte. `reste` : points manquants ; `leconsManquantes` : leçons du cursus à terminer.
 * @param {{id: string, pts: number}[]} lieux dans l'ordre de l'itinéraire @param {number} total points
 * @param {number} [lecons] leçons du cursus terminées (sans elles, seuls les points comptent)
 */
export function etapes(lieux, total, lecons = Infinity) {
  let suivanteVue = false;
  return lieux.map((lieu, rang) => {
    const leconsExigees = leconsPourEtape(rang, lieux.length);
    const reste = Math.max(0, lieu.pts - total), leconsManquantes = Math.max(0, leconsExigees - lecons);
    const atteinte = !reste && !leconsManquantes;
    const suivante = !atteinte && !suivanteVue; if (suivante) suivanteVue = true;
    return { lieu, rang, atteinte, suivante, etat: atteinte ? 'atteinte' : suivante ? 'suivante' : 'lointaine', reste, leconsExigees, leconsManquantes };
  });
}

/** Ce que représentent `reste` points, en actions concrètes (arrondi au-dessus), pour dire « ce qu'il reste » sans pression. */
export function equivalences(reste) {
  if (!(reste > 0)) return [];
  return [
    { cle: 'reponses', n: Math.ceil(reste / BAREME.reponses), texte: (n) => `${n} réponse${n > 1 ? 's' : ''}` },
    { cle: 'sections', n: Math.ceil(reste / BAREME.sections), texte: (n) => `${n} étape${n > 1 ? 's' : ''} de leçon marquée${n > 1 ? 's' : ''}` },
    { cle: 'minutes', n: Math.ceil(reste / BAREME.minutes), texte: (n) => `${n} minute${n > 1 ? 's' : ''} d’étude` },
  ].map((e) => ({ cle: e.cle, n: e.n, texte: e.texte(e.n) }));
}

/* ——— Modules du parcours : base des kamon de modules et de niveaux ——— */
const modulesAvecBilan = MODULES_PARCOURS.filter((m) => m[4] === 1);
/** Un module est terminé quand toutes ses leçons sont marquées comme étudiées. @param {Set<number>} lecons */
export const moduleTermine = (m, lecons) => { for (let n = m[0]; n <= m[1]; n++) if (!lecons.has(n)) return false; return true; };
/** Nombre de modules (avec bilan) terminés. */
export const modulesTermines = (lecons) => modulesAvecBilan.filter((m) => moduleTermine(m, lecons)).length;
export const NB_MODULES = modulesAvecBilan.length;
/** Tous les modules (avec bilan) d'un niveau sont-ils terminés ? Faux si le niveau n'a aucun module. */
export const niveauTermine = (niveau, lecons) => { const l = modulesAvecBilan.filter((m) => m[3] === niveau); return l.length > 0 && l.every((m) => moduleTermine(m, lecons)); };
/** Progression dans un niveau : { fait, total } en modules avec bilan. */
export const niveauAvancement = (niveau, lecons) => { const l = modulesAvecBilan.filter((m) => m[3] === niveau); return { fait: l.filter((m) => moduleTermine(m, lecons)).length, total: l.length }; };

/**
 * Lit le journal de l'application : opérations actives, préférences, facettes consolidées. Les documents (textes, productions)
 * sont donnés par l'appelant, car leur lecture est asynchrone.
 * @param {any} journal @param {{textes?: number, lectures?: number, consolider?: ((d: any) => any)|null}} [o]
 */
export function bilanDuJournal(journal, { textes = 0, lectures = 0, consolider = null } = {}) {
  const d = journal.derived;
  const neutres = new Set(d.neutralized || []);
  const ops = (d.sorted || journal.ops || []).filter((o) => !neutres.has(o.op));
  let facets = {};
  if (consolider) { try { facets = consolider(d).facets || {}; } catch { facets = {}; } }
  return bilanDepuis({ ops, prefs: journal.view.prefs || {}, facets, textes, lectures });
}
