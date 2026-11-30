// KOTONOHA 2 · espaces de suivi et de personnalisation (Profil, Progrès, Maîtrise, Calendrier, Carnet) : calculs purs.
// Aucune dépendance au DOM ni à l'horloge : tout reçoit ses entrées (opérations du journal, états de consolidation, documents)
// et rend des valeurs simples, testées dans tests/unit/esp-profil-calculs.test.mjs. La logique d'apprentissage existante est
// RÉUTILISÉE (core/suivi, core/consolidation, core/parcours, core/revision), jamais recopiée.
import { ORDER, facetSubject, FACETS, scheduled } from '../../../../core/consolidation.js';
import { etatQuestion, suiviApprentissage, leconVerifiee, SEUIL_VERIFIEE, MIN_VERIFIEE } from '../../../../core/suivi.js';
import { jourLocal } from '../../../../core/revision.js';

export const DAY = 864e5;
const ISO = /^\d{4}-\d{2}-\d{2}$/;
const mod = (a, b) => ((a % b) + b) % b;

// ───────────────────────────── jours civils ─────────────────────────────

/** Jour AAAA-MM-JJ d'un numéro de jour civil. @param {number} n */
export const isoDe = (n) => new Date(n * DAY).toISOString().slice(0, 10);
/** Numéro de jour civil d'un jour AAAA-MM-JJ, ou null s'il n'existe pas. @param {string} iso */
export function numeroDe(iso) {
  if (typeof iso !== 'string' || !ISO.test(iso)) return null;
  const n = Math.round(Date.parse(`${iso}T00:00:00Z`) / DAY);
  return Number.isFinite(n) && isoDe(n) === iso ? n : null;
}
/** Lundi de la semaine d'un jour (le 1er janvier 1970, jour 0, était un jeudi). */
export const lundiDe = (n) => n - mod(n + 3, 7);
export const joursDuMois = (annee, mois) => new Date(Date.UTC(annee, mois + 1, 0)).getUTCDate();
/** @param {number} n */
export function decomposer(n) { const d = new Date(n * DAY); return { annee: d.getUTCFullYear(), mois: d.getUTCMonth(), jour: d.getUTCDate() }; }
/** Les semaines (lundi d'abord, sept jours) qui couvrent un mois. */
export function grilleMois(annee, mois) {
  const premier = numeroDe(`${String(annee).padStart(4, '0')}-${String(mois + 1).padStart(2, '0')}-01`);
  const dernier = premier + joursDuMois(annee, mois) - 1;
  const debut = lundiDe(premier), nb = Math.ceil((dernier - debut + 1) / 7);
  return Array.from({ length: nb }, (_, s) => Array.from({ length: 7 }, (_, j) => debut + s * 7 + j));
}
export const semaineDe = (n) => Array.from({ length: 7 }, (_, j) => lundiDe(n) + j);
/** Premier jour du mois précédent ou suivant. */
export function moisDecale(annee, mois, delta) { const d = new Date(Date.UTC(annee, mois + delta, 1)); return { annee: d.getUTCFullYear(), mois: d.getUTCMonth() }; }

// ───────────────────────────── mesures du journal ─────────────────────────────

/**
 * Séances (opérations `session`) et réponses (`answer`) mesurées. Seules les opérations d'origine `v2` à horloge sûre mesurent
 * l'apprentissage : un import V1 ou Anki porte des dates reconstituées (08 §12), jamais une mesure. `revision` : la réponse porte
 * sur une facette déjà répondue auparavant.
 * @param {any[]} ops @param {(t: number) => number} [dayOf]
 */
export function mesures(ops, dayOf = jourLocal) {
  const sessions = [], reponses = [];
  for (const o of ops) {
    if (o.tu || (o.origin && o.origin !== 'v2')) continue;
    if (o.type === 'session') sessions.push({ id: o.subject, start: o.payload.start, end: o.payload.end, active: o.payload.active, jour: dayOf(o.payload.start) });
    else if (o.type === 'answer') reponses.push({ t: o.t, jour: dayOf(o.t), sujet: o.subject, ok: o.payload.ok === true, ctx: o.payload.ctx ?? 'pratique', revision: false });
  }
  sessions.sort((a, b) => b.start - a.start);
  reponses.sort((a, b) => a.t - b.t);
  const vus = new Set();
  for (const r of reponses) { r.revision = vus.has(r.sujet); vus.add(r.sujet); }
  return { sessions, reponses };
}

/** Totaux : séances, temps actif (ms), réponses, réponses justes, révisions faites, jours d'activité. */
export function totaux(m) {
  const jours = new Set([...m.sessions.map((s) => s.jour), ...m.reponses.map((r) => r.jour)]);
  return {
    seances: m.sessions.length, activeMs: m.sessions.reduce((s, x) => s + x.active, 0),
    reponses: m.reponses.length, justes: m.reponses.filter((r) => r.ok).length,
    revisions: m.reponses.filter((r) => r.revision).length, joursActifs: jours.size,
  };
}
export const taux = (ok, n) => (n ? Math.round((ok / n) * 100) : null);

/** Évolution par semaine (lundi à dimanche) sur `nb` semaines se terminant par la semaine de `jourFin`. */
export function evolution(m, jourFin, nb = 12) {
  const dernier = lundiDe(jourFin);
  const sem = Array.from({ length: nb }, (_, i) => ({ debut: dernier - 7 * (nb - 1 - i), minutes: 0, seances: 0, reponses: 0, justes: 0, revisions: 0 }));
  const rang = (j) => { const k = (lundiDe(j) - sem[0].debut) / 7; return k >= 0 && k < nb ? k : -1; };
  for (const s of m.sessions) { const k = rang(s.jour); if (k >= 0) { sem[k].minutes += s.active / 60000; sem[k].seances++; } }
  for (const r of m.reponses) { const k = rang(r.jour); if (k >= 0) { sem[k].reponses++; if (r.ok) sem[k].justes++; if (r.revision) sem[k].revisions++; } }
  for (const s of sem) s.minutes = Math.round(s.minutes);
  return sem;
}

/** Activité d'un jour : séances, minutes actives, réponses, justes. */
export function activiteDuJour(m, jour) {
  const ss = m.sessions.filter((s) => s.jour === jour), rr = m.reponses.filter((r) => r.jour === jour);
  return { sessions: ss.slice().sort((a, b) => a.start - b.start), minutes: Math.round(ss.reduce((s, x) => s + x.active, 0) / 60000), reponses: rr.length, justes: rr.filter((r) => r.ok).length };
}
/** Jours (numéros) où il y a eu au moins une séance ou une réponse. */
export const joursActifs = (m) => new Set([...m.sessions.map((s) => s.jour), ...m.reponses.map((r) => r.jour)]);

// ───────────────────────────── compétences ─────────────────────────────

export const COMPETENCES = Object.freeze([
  ['grammaire', 'Grammaire'], ['vocabulaire', 'Vocabulaire'], ['kanji', 'Kanji'], ['lecture', 'Lecture'], ['ecoute', 'Écoute'], ['ecriture', 'Écriture'],
]);
const NOM_COMPETENCE = Object.fromEntries(COMPETENCES);
export const nomCompetence = (c) => NOM_COMPETENCE[c] ?? c;

const parFacette = (kind, facette) => {
  if (facette === 'S-ECR' || facette === 'K-ECR' || facette === 'V-FOR') return 'ecriture';
  if (facette === 'S-LEC') return 'lecture';
  return kind === 'mot' ? 'vocabulaire' : kind === 'kanji' ? 'kanji' : kind === 'phonetique' ? 'ecoute' : kind === 'grammaire' || kind === 'pragmatique' ? 'grammaire' : null;
};
/** Compétence d'une question du parcours : sa source d'abord, sa facette pour les questionnaires mixtes. */
export function competenceItem(item) {
  switch (item.source) {
    case 'lecture': return 'lecture';
    case 'ecoute': return 'ecoute';
    case 'kanji': return 'kanji';
    case 'vocabulaire': return 'vocabulaire';
    case 'ordonner': case 'grammaire': return 'grammaire';
    default: return (item.facette && FACETS[item.facette] ? parFacette(FACETS[item.facette].kind, item.facette) : null) ?? 'grammaire';
  }
}
/** Élément et facette d'un sujet `kc:` ou `kf:` (null si autre). */
export function lireSujet(sujet) {
  const m = /^k([cf]):([^#]+)(?:#([A-Z]-[A-Z]{3,4}))?$/.exec(String(sujet));
  return m ? { forme: m[1], element: m[2], facette: m[3] ?? null } : null;
}
/** Compétence d'un sujet hors parcours (espaces Vocabulaire, Kanji, Lire, Écoute…). */
export function competenceSujet(sujet) {
  const s = lireSujet(sujet);
  if (!s) return null;
  if (s.element.startsWith('lire:')) return 'lecture';
  if (s.element.startsWith('ecoute:')) return 'ecoute';
  if (s.facette && FACETS[s.facette]) return parFacette(FACETS[s.facette].kind, s.facette);
  if (s.element.startsWith('vocab:')) return 'vocabulaire';
  if (s.element.startsWith('kanji:')) return 'kanji';
  return null;
}

const RANG_M3 = ORDER.indexOf('M3');
const stable = (r) => !!r && ORDER.indexOf(r.state) >= RANG_M3 && etatQuestion(r) === 'reussie';
const vide = () => ({ total: 0, travaillees: 0, reussies: 0, aRevoir: 0, stables: 0 });
const compter = (acc, etat, st) => { if (!etat) return; acc.travaillees++; if (etat === 'reussie') acc.reussies++; else acc.aRevoir++; if (st) acc.stables++; };

/**
 * Suivi complet : celui de core/suivi (par leçon, par niveau, erreurs) complété par les questions retenues dans la durée (état M3
 * ou plus) et par la répartition en six compétences, parcours et espaces libres confondus.
 * @param {Record<string, any>} facets @param {any[]} banque questions du parcours rattachées
 */
export function suiviComplet(facets, banque) {
  const base = suiviApprentissage(facets, banque);
  const stablesLecon = new Map(), stablesNiveau = {}, comp = Object.fromEntries(COMPETENCES.map(([c]) => [c, vide()])), index = new Map();
  for (const item of banque) {
    const c = competenceItem(item);
    comp[c].total++;
    if (!item.element || !item.facette) continue;
    const sujet = facetSubject(`kc:${item.element}`, item.facette);
    index.set(sujet, c);
    if (stable(facets[sujet])) { stablesLecon.set(item.lecon, (stablesLecon.get(item.lecon) ?? 0) + 1); stablesNiveau[item.niveau] = (stablesNiveau[item.niveau] ?? 0) + 1; }
  }
  for (const [sujet, r] of Object.entries(facets)) {
    const c = index.get(sujet) ?? competenceSujet(sujet);
    if (c) compter(comp[c], etatQuestion(r), stable(r));
  }
  for (const [n, s] of base.parLecon) s.stables = stablesLecon.get(n) ?? 0;
  for (const [niv, s] of Object.entries(base.parNiveau)) s.stables = stablesNiveau[niv] ?? 0;
  return { ...base, parCompetence: comp };
}

// ───────────────────────────── maîtrise ─────────────────────────────

/** Les quatre degrés, et la règle qui fait passer de l'un à l'autre : affichés tels quels à l'apprenant. */
export const DEGRES = Object.freeze([
  { cle: 'consulte', libelle: 'Consulté', regle: 'La leçon est commencée : au moins une de ses sections est marquée étudiée, ou au moins une réponse a été donnée à l’une de ses questions.' },
  { cle: 'etudie', libelle: 'Étudié', regle: 'Toutes les sections de la leçon sont marquées étudiées, ou la leçon est marquée terminée. C’est votre déclaration, pas un résultat.' },
  { cle: 'compris', libelle: 'Compris', regle: `Au moins ${MIN_VERIFIEE} questions travaillées, dont au moins ${SEUIL_VERIFIEE * 100} % réussies : la dernière réponse est juste et la question est entrée dans les révisions.` },
  { cle: 'maitrise', libelle: 'Maîtrisé', regle: `Compris, et au moins ${SEUIL_VERIFIEE * 100} % des questions travaillées sont retenues dans la durée : réussies à des jours différents, avec une mémoire stable d’au moins 7 jours (état M3 ou plus).` },
]);
export const libelleDegre = (cle) => DEGRES.find((d) => d.cle === cle)?.libelle ?? 'Pas encore vu';
export const rangDegre = (cle) => DEGRES.findIndex((d) => d.cle === cle) + 1;

/**
 * Degré d'une leçon : le plus haut dont la règle est remplie (un degré n'en suppose pas un autre : on peut avoir bien réussi les
 * exercices sans avoir coché la leçon). null : jamais abordée.
 * @param {'non-commencee'|'en-cours'|'terminee'} etat état de la leçon (core/parcours)
 * @param {{travaillees: number, reussies: number, stables?: number}|undefined} stats
 */
export function degreLecon(etat, stats) {
  if (stats && leconVerifiee(stats)) return (stats.stables ?? 0) / stats.travaillees >= SEUIL_VERIFIEE ? 'maitrise' : 'compris';
  if (etat === 'terminee') return 'etudie';
  if (etat === 'en-cours' || (stats?.travaillees ?? 0) > 0) return 'consulte';
  return null;
}

/** Décompte des degrés d'une liste de leçons : [{lecon, degre}] -> { consulte, etudie, compris, maitrise, aucun }. */
export function compterDegres(listes) {
  const r = { consulte: 0, etudie: 0, compris: 0, maitrise: 0, aucun: 0 };
  for (const x of listes) r[x.degre ?? 'aucun']++;
  return r;
}

const DECODE = /^kanji:u([0-9a-f]{4,6})$/i;
/** Caractère d'un identifiant `kanji:u98df` (point de code hexadécimal), ou null. */
export function kanjiDe(id) { const m = DECODE.exec(String(id)); if (!m) return null; const cp = parseInt(m[1], 16); return cp <= 0x10ffff ? String.fromCodePoint(cp) : null; }

/**
 * Éléments écrits par les espaces Vocabulaire et Kanji (sujets `vocab:` et `kanji:`), avec leur état.
 * Avec facette : l'état du moteur de consolidation. Sans facette : seul le compte de réponses existe ; l'élément est « à revoir »
 * quand moins de 60 % de ses réponses sont justes (au moins 2 réponses).
 * @param {Record<string, any>} facets @param {Record<string, {n: number, ok: number}>} learn @param {'vocab'|'kanji'} prefixe
 */
export function elementsLibres(facets, learn, prefixe) {
  const elements = new Map();
  const noeud = (id) => { let e = elements.get(id); if (!e) elements.set(id, e = { id, n: 0, ok: 0, etats: [], stable: true, facettes: 0 }); return e; };
  for (const [sujet, l] of Object.entries(learn ?? {})) {
    const s = lireSujet(sujet);
    if (!s || !s.element.startsWith(`${prefixe}:`)) continue;
    const e = noeud(s.element); e.n += l.n; e.ok += l.ok;
    if (!s.facette && s.forme === 'c' && l.n >= 2) e.etats.push(l.ok / l.n < 0.6 ? 'a-revoir' : 'reussie');
  }
  for (const [sujet, r] of Object.entries(facets ?? {})) {
    const s = lireSujet(sujet);
    if (!s || !s.element.startsWith(`${prefixe}:`)) continue;
    const e = noeud(s.element), etat = etatQuestion(r);
    e.facettes++; if (etat) e.etats.push(etat);
    if (!stable(r)) e.stable = false;
  }
  const out = [...elements.values()].map((e) => ({ id: e.id, n: e.n, ok: e.ok, etat: e.etats.includes('a-revoir') ? 'a-revoir' : e.etats.length ? 'reussie' : 'vu', maitrise: e.facettes > 0 && e.etats.length > 0 && e.stable && !e.etats.includes('a-revoir') }));
  const ordre = { 'a-revoir': 0, vu: 1, reussie: 2 };
  return out.sort((a, b) => ordre[a.etat] - ordre[b.etat] || b.n - a.n || (a.id < b.id ? -1 : 1));
}

// ───────────────────────────── calendrier ─────────────────────────────

/**
 * Périodes de travail et de pause. Une pause commence après `pause` jours consécutifs sans activité ; une période de travail va du
 * premier au dernier jour actif d'une suite que ces pauses ne coupent pas. Les pauses en bord de fenêtre ne comptent que si elles
 * durent au moins `pause` jours.
 * @param {Set<number>|number[]} actifs @param {{de: number, a: number, pause?: number}} o
 */
export function periodes(actifs, { de, a, pause = 3 }) {
  const jours = [...actifs].filter((j) => j >= de && j <= a).sort((x, y) => x - y);
  const out = [];
  const poser = (type, d, f, nb) => out.push({ type, de: d, a: f, jours: nb });
  if (!jours.length) { if (a - de + 1 >= pause) poser('pause', de, a, 0); return out; }
  if (jours[0] - de >= pause) poser('pause', de, jours[0] - 1, 0);
  let debut = jours[0], dernier = jours[0], nb = 1;
  for (const j of jours.slice(1)) {
    if (j - dernier - 1 >= pause) { poser('travail', debut, dernier, nb); poser('pause', dernier + 1, j - 1, 0); debut = j; nb = 0; }
    dernier = j; nb++;
  }
  poser('travail', debut, dernier, nb);
  if (a - dernier >= pause) poser('pause', dernier + 1, a, 0);
  return out;
}

/** Plus longue pause acceptée (jours) : au-delà, la plage est ignorée. */
export const PAUSE_MAX = 366;
/**
 * Index de planification à partir des documents `seance` et `repos`.
 *  - `seance` : `{jour: 'AAAA-MM-JJ', minutes?, depuis?}` ; `depuis` : jour d'origine d'une séance reportée à `jour`.
 *  - `repos` : `{jour, fin?, label?}` ; avec `fin`, c'est une pause (plage de jours) ; sans, un jour de repos.
 * @param {any[]} docsSeance @param {any[]} docsRepos
 */
export function indexerPlan(docsSeance, docsRepos) {
  const seances = new Map(), repos = new Map(), pauses = new Map(), reportees = new Map();
  for (const d of docsSeance) {
    const n = numeroDe(d.data?.jour);
    if (n === null) continue;
    seances.set(n, [...(seances.get(n) ?? []), d]);
    const o = numeroDe(d.data?.depuis);
    if (o !== null && o !== n) reportees.set(o, n);
  }
  for (const d of docsRepos) {
    const de = numeroDe(d.data?.jour);
    if (de === null) continue;
    const fin = d.data?.fin ? numeroDe(d.data.fin) : null;
    if (fin !== null && fin >= de && fin - de < PAUSE_MAX) { for (let j = de; j <= fin; j++) if (!pauses.has(j)) pauses.set(j, d); } else if (!repos.has(de)) repos.set(de, d);
  }
  return { seances, repos, pauses, reportees };
}

/** Ce que le plan prévoit un jour donné : séances (documents), jour de repos isolé et pause (documents, ou null). */
export function planDuJour(jour, plan) {
  return { seances: plan.seances.get(jour) ?? [], repos: plan.repos.get(jour) ?? null, pause: plan.pauses.get(jour) ?? null };
}

/** Jour de la semaine (0 = dimanche) d'un jour civil. */
export const jourDeSemaine = (n) => mod(n + 4, 7);

/** Seuil d'une journée « faite » : au moins 10 minutes actives ou 10 réponses. */
export const SEUIL_FAITE = Object.freeze({ minutes: 10, reponses: 10 });
export const estFaite = (a) => !!a && (a.minutes >= SEUIL_FAITE.minutes || a.reponses >= SEUIL_FAITE.reponses);

/** Libellés des états d'un jour, jamais culpabilisants. */
export const ETATS_JOUR = Object.freeze({
  faite: 'Séance faite', bonus: 'Séance en plus', prevue: 'Séance prévue', nonfaite: 'Non faite, sans conséquence',
  reportee: 'Séance reportée', repos: 'Repos', pause: 'Pause', libre: 'Libre',
});
/**
 * État d'un jour (huit états). Un jour déjà passé sans séance n'est « non fait » que depuis le début du suivi : un nouvel
 * apprenant ne voit jamais un calendrier de jours manqués. Jamais de retard : un jour non fait ne se rattrape pas.
 * `libre` : jour passé avant le début du suivi.
 * @param {number} jour @param {{plan: ReturnType<typeof indexerPlan>, reposSemaine: number[], activite: any, aujourdhui: number, depuis: number}} o
 * @returns {'faite'|'bonus'|'prevue'|'nonfaite'|'reportee'|'repos'|'pause'|'libre'}
 */
export function etatDuJour(jour, { plan, reposSemaine, activite, aujourdhui, depuis }) {
  const fait = estFaite(activite);
  if (plan.pauses.has(jour)) return fait ? 'faite' : 'pause';
  if (plan.repos.has(jour)) return fait ? 'faite' : 'repos';
  if (plan.reportees.has(jour)) return fait ? 'faite' : 'reportee';
  const prevue = plan.seances.has(jour) || !reposSemaine.includes(jourDeSemaine(jour));
  if (fait) return prevue ? 'faite' : 'bonus';
  if (prevue) return jour < aujourdhui ? (jour >= depuis ? 'nonfaite' : 'libre') : 'prevue';
  return 'repos';
}

/** Prochaines sessions habituelles du JLPT : premier dimanche de juillet et de décembre (à confirmer sur jlpt.jp). */
export function prochainesSessions(aujourdhui, nb = 3) {
  const { annee } = decomposer(aujourdhui), out = [];
  for (let a = annee; a <= annee + 2; a++) {
    for (const mois of [6, 11]) {
      const premier = numeroDe(`${a}-${String(mois + 1).padStart(2, '0')}-01`);
      const dim = premier + mod(7 - jourDeSemaine(premier), 7);
      if (dim > aujourdhui + 2 && out.length < nb) out.push({ jour: dim, iso: isoDe(dim), mois: mois === 6 ? 'juillet' : 'décembre', annee: a });
    }
  }
  return out;
}

/** Jours écoulés depuis la dernière activité (null : aucune). */
export function joursDepuisActivite(actifs, aujourdhui) {
  let dernier = null;
  for (const j of actifs) if (j <= aujourdhui && (dernier === null || j > dernier)) dernier = j;
  return dernier === null ? null : aujourdhui - dernier;
}

/** Révisions prévues sur `nb` jours à partir d'aujourd'hui : ce qui est dû plus tôt compte aujourd'hui, sans retard. */
export function revisionsPrevues(facets, aujourdhui, nb = 14) {
  const out = Array(nb).fill(0);
  for (const r of Object.values(facets)) {
    if (!scheduled(r) || r.due === null || r.due === undefined) continue;
    const k = Math.max(0, r.due - aujourdhui);
    if (k < nb) out[k]++;
  }
  return out;
}

/** Niveau d'activité d'un jour pour la carte des jours d'étude : 0 aucun, 1 léger, 2 moyen, 3 soutenu. */
export function intensite(a) {
  const m = a?.minutes ?? 0, r = a?.reponses ?? 0;
  if (!m && !r) return 0;
  return m >= 40 || r >= 60 ? 3 : m >= 15 || r >= 20 ? 2 : 1;
}
/** Carte des jours d'étude : `nb` semaines (lundi d'abord) jusqu'à la semaine de `jourFin`. */
export function carteJours(m, jourFin, nb = 17) {
  const premier = lundiDe(jourFin) - 7 * (nb - 1), par = new Map();
  const add = (j) => { if (!par.has(j)) par.set(j, { minutes: 0, reponses: 0 }); return par.get(j); };
  for (const s of m.sessions) add(s.jour).minutes += s.active / 60000;
  for (const r of m.reponses) add(r.jour).reponses++;
  const semaines = Array.from({ length: nb }, (_, w) => Array.from({ length: 7 }, (_, d) => { const j = premier + w * 7 + d; return { jour: j, niveau: j > jourFin ? -1 : intensite(par.get(j)) }; }));
  return { semaines, joursActifs: semaines.flat().filter((c) => c.niveau > 0).length };
}

/**
 * Rythme vers l'examen. Sans jugement : un nombre de jours, de semaines, de jours d'étude selon les repos choisis, et le rythme
 * des quatre dernières semaines.
 * @param {{aujourdhui: number, examen: number|null, reposSemaine: number[], repos: Set<number>, actifs: Set<number>}} o
 */
export function rythmeExamen({ aujourdhui, examen, reposSemaine, repos, actifs }) {
  const recents = [...actifs].filter((j) => j > aujourdhui - 28 && j <= aujourdhui).length;
  const parSemaine = Math.round((recents / 4) * 10) / 10;
  if (examen === null) return { defini: false, parSemaine };
  if (examen < aujourdhui) return { defini: true, passe: true, parSemaine };
  let etude = 0;
  for (let j = aujourdhui; j < examen; j++) if (!reposSemaine.includes(jourDeSemaine(j)) && !repos.has(j)) etude++;
  const jours = examen - aujourdhui;
  return { defini: true, passe: false, jours, semaines: Math.floor(jours / 7), joursEtude: etude, parSemaine };
}

// ───────────────────────────── carnet ─────────────────────────────

export const GENRES = Object.freeze([
  ['libre', 'Note libre'], ['question', 'Question'], ['nuance', 'Nuance grammaticale'], ['expression', 'Expression'],
  ['exemple', 'Exemple'], ['objectif', 'Objectif'], ['lecture', 'Observation de lecture'],
]);
export const nomGenre = (g) => GENRES.find(([c]) => c === g)?.[1] ?? 'Note libre';
export const LIMITES_NOTE = Object.freeze({ titre: 120, texte: 6000, etiquettes: 8, etiquette: 32 });

/** Étiquettes d'un texte saisi « grammaire, #questions nuance » : minuscules, sans doublon. */
export function lireEtiquettes(s) {
  const vues = [];
  for (const t of String(s ?? '').split(/[,;#\s]+/)) { const x = t.trim().toLowerCase().slice(0, LIMITES_NOTE.etiquette); if (x && !vues.includes(x)) vues.push(x); }
  return vues.slice(0, LIMITES_NOTE.etiquettes);
}
/** Note normalisée (types et longueurs bornés) à partir d'une saisie ou d'un document lu. */
export function normaliserNote(d = {}) {
  const e = Array.isArray(d.etiquettes) ? d.etiquettes.filter((x) => typeof x === 'string') : lireEtiquettes(d.etiquettes);
  return {
    titre: String(d.titre ?? '').trim().slice(0, LIMITES_NOTE.titre),
    texte: String(d.texte ?? '').slice(0, LIMITES_NOTE.texte),
    genre: GENRES.some(([c]) => c === d.genre) ? d.genre : 'libre',
    etiquettes: e.map((x) => x.toLowerCase().slice(0, LIMITES_NOTE.etiquette)).filter((x, i, a) => x && a.indexOf(x) === i).slice(0, LIMITES_NOTE.etiquettes),
  };
}
const plat = (s) => String(s ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
/** Filtre par texte (titre, texte, genre, étiquettes), par étiquette et par genre. */
export function filtrerNotes(notes, { q = '', etiquette = '', genre = '' } = {}) {
  const mots = plat(q).split(/\s+/).filter(Boolean);
  return notes.filter((n) => {
    const d = normaliserNote(n.data);
    if (etiquette && !d.etiquettes.includes(etiquette)) return false;
    if (genre && d.genre !== genre) return false;
    const foin = plat(`${d.titre} ${d.texte} ${nomGenre(d.genre)} ${d.etiquettes.join(' ')}`);
    return mots.every((m) => foin.includes(m));
  });
}
/** Étiquettes employées, avec leur nombre, de la plus employée à la moins employée. */
export function inventaireEtiquettes(notes) {
  const m = new Map();
  for (const n of notes) for (const e of normaliserNote(n.data).etiquettes) m.set(e, (m.get(e) ?? 0) + 1);
  return [...m].map(([nom, nb]) => ({ nom, nb })).sort((a, b) => b.nb - a.nb || (a.nom < b.nom ? -1 : 1));
}
/** Fusion de deux versions d'une note : rien n'est perdu, les deux textes sont conservés à la suite. */
export function fusionNotes(a, b) {
  const x = normaliserNote(a), y = normaliserNote(b);
  const titre = x.titre === y.titre ? x.titre : [x.titre, y.titre].filter(Boolean).join(' / ');
  const texte = x.texte === y.texte ? x.texte : `${x.texte}\n\n— autre version —\n\n${y.texte}`;
  return normaliserNote({ titre, texte, genre: x.genre, etiquettes: [...x.etiquettes, ...y.etiquettes] });
}
const jourIso = (t) => (Number.isFinite(t) && t > 0 ? new Date(t).toISOString().slice(0, 10) : '');
/** Export Markdown du carnet (notes passées dans l'ordre reçu). @param {any[]} notes @param {{exporte?: number}} [o] */
export function exporterMarkdown(notes, { exporte = 0 } = {}) {
  const out = ['# Carnet KOTONOHA', '', exporte ? `Exporté le ${jourIso(exporte)} · ${notes.length} note${notes.length > 1 ? 's' : ''}` : `${notes.length} note${notes.length > 1 ? 's' : ''}`, ''];
  for (const n of notes) {
    const d = normaliserNote(n.data);
    out.push(`## ${d.titre || 'Sans titre'}`, '', `*${nomGenre(d.genre)} · créée le ${jourIso(n.cree)}${n.t && n.t !== n.cree ? ` · modifiée le ${jourIso(n.t)}` : ''}*`, '');
    if (d.etiquettes.length) out.push(`Étiquettes : ${d.etiquettes.map((e) => `#${e}`).join(' ')}`, '');
    out.push(d.texte, '');
  }
  return out.join('\n');
}
/** Export JSON du carnet. */
export function exporterJson(notes, { exporte = 0 } = {}) {
  return JSON.stringify({
    format: 'kotonoha2-carnet', version: 1, exporte: exporte ? new Date(exporte).toISOString() : null,
    notes: notes.map((n) => ({ id: n.id, ...normaliserNote(n.data), cree: n.cree ? new Date(n.cree).toISOString() : null, modifie: n.t ? new Date(n.t).toISOString() : null, corbeille: !!n.corbeille })),
  }, null, 2);
}

// ───────────────────────────── objectifs et préférences du profil ─────────────────────────────

export const NIVEAUX_VISES = Object.freeze(['n5', 'n4', 'n3', 'n2', 'n1']);
export const niveauVise = (v) => (NIVEAUX_VISES.includes(v) ? v.toUpperCase() : null);
export const LIMITES_OBJECTIF = Object.freeze({ texte: 160 });
export function normaliserObjectif(d = {}) { return { texte: String(d.texte ?? '').trim().slice(0, LIMITES_OBJECTIF.texte), fait: d.fait === true }; }
/** Unités marquées terminées et sections cochées, d'après les préférences (aucun catalogue requis). */
export function avancementMarques(prefs) {
  let unites = 0, sections = 0;
  for (const [k, p] of Object.entries(prefs ?? {})) {
    if (p?.v !== true) continue;
    if (/^etude\.l\d+$/.test(k)) unites++; else if (/^etude\.l\d+\.[a-z]+$/.test(k)) sections++;
  }
  return { unites, sections };
}
