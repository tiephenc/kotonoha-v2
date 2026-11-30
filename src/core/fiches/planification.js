// KOTONOHA 2 · fiches — état de planification DÉRIVÉ du journal (lot B+D1). Domaine pur : aucune horloge (l'instant et le fuseau
// sont toujours fournis), aucun hasard, aucun accès au DOM ni au stockage. Rien n'est stocké : réglages, gestion (suspension,
// enfouissement, drapeau, remise à neuf) et état du moteur (core/planif) se recalculent à partir des opérations, à l'identique sur
// deux appareils qui détiennent les mêmes opérations.
//
// - Fiche native (`kf:<élément>#<FACETTE>`) : TOUTES les réponses du journal à ce sujet, leçons et espaces compris, rejouées dans le
//   moteur avec les options KOTONOHA (FSRS-6, paramètres par défaut, rétention 0,9, étapes 1 et 10 min, jour à 4 h), réglables.
// - Carte Anki importée : voir core/anki.js (`etatCarte`) : état d'Anki, puis réponses KOTONOHA postérieures.
// Note d'une réponse : `g` (1 à 4) si présent (schéma 3), sinon ok → Correct (3), ko → À revoir (1).
import { normaliserOptions, prevoir, etatInitial } from '../planif/index.js';

/** Réglages KOTONOHA par défaut (portée `fiches`) : ceux d'un préréglage Anki neuf, sauf FSRS (activé) et l'enfouissement des sœurs. */
export const REGLAGES_DEFAUT = Object.freeze({
  nouvellesJour: 20, revisionsJour: 200, retention: 90, etapes: Object.freeze([1, 10]), etapesReapprentissage: Object.freeze([10]),
  intervalleMax: 36500, heureDebut: 4, apprendreEnAvance: 20, enfouirSoeurs: true, melange: 'mele',
});
/** Familles de fiches natives (paquets « fiches.<famille> »). Une facette appartient à UNE famille (sa lettre : V, K, G), quelle que
 * soit la fiche qui la présente (une fiche « en contexte » exerce la facette V-SEN ou G-COMP de son mot ou de sa grammaire). */
export const FAMILLES = Object.freeze({ vocabulaire: 'Vocabulaire', kanji: 'Kanji', grammaire: 'Grammaire' });
/** Famille d'une facette (`V-SEN` → vocabulaire), ou null (kana, pragmatique, phonétique : portée `fiches` seule). */
export const familleDeFacette = (facette) => ({ V: 'vocabulaire', K: 'kanji', G: 'grammaire' })[String(facette)[0]] ?? null;

/** Fuseau de l'appareil (minutes à l'est de UTC, à l'instant donné). Fourni par l'appelant au domaine, jamais lu par lui. */
export const fuseauLocal = (ms) => -new Date(ms).getTimezoneOffset();
const valeurFuseau = (f, ms) => (typeof f === 'function' ? f(ms) : f ?? 0);

/** Note (1 à 4) d'une réponse : `g` si présent, sinon ok → 3, ko → 1. @param {{g?: number, ok?: boolean}} p */
export const noteDe = (p) => ([1, 2, 3, 4].includes(p?.g) ? p.g : p?.ok ? 3 : 1);

const actives = (d) => { const off = new Set(d?.neutralized || []); return (d?.sorted || []).filter((o) => !off.has(o.op)); };

/**
 * Réglages explicitement choisis par l'apprenant (`fiches.opt`), par portée : la dernière opération de l'ordre total l'emporte ;
 * `null` retire le réglage. @param {{sorted: any[], neutralized?: string[]}} d @returns {Record<string, Record<string, any>>}
 */
export function reglagesDepuisJournal(d) {
  const r = {};
  for (const o of actives(d)) {
    if (o.type !== 'fiches.opt') continue;
    const p = r[o.subject] || (r[o.subject] = {});
    if (o.payload.v === null) delete p[o.payload.k]; else p[o.payload.k] = o.payload.v;
  }
  return r;
}

/** Réglages effectifs d'une suite de portées (de la plus générale à la plus précise), sur les valeurs par défaut. */
export function reglagesEffectifs(reglages, portees = ['fiches']) {
  const out = { ...REGLAGES_DEFAUT };
  for (const p of portees) Object.assign(out, reglages?.[p] || {});
  return out;
}

/** Réglages généraux de la file (portée `fiches`) : début du jour, apprentissage en avance, enfouissement des sœurs, mélange. */
export function reglagesGeneraux(reglages, fuseau = 0) {
  const r = reglagesEffectifs(reglages);
  return { jour: { heureDebut: r.heureDebut, decalageMinutes: fuseau }, apprendreEnAvance: r.apprendreEnAvance, enfouirSoeurs: r.enfouirSoeurs, melange: r.melange };
}

/**
 * Options du moteur pour une fiche native de la famille `famille` : FSRS-6 (paramètres par défaut), réglages de l'apprenant.
 * @param {Record<string, any>} reglages @param {string|null} famille @param {number|((ms: number) => number)} fuseau
 */
export function optionsNatives(reglages, famille, fuseau = 0) {
  const r = reglagesEffectifs(reglages, famille ? ['fiches', `fiches.${famille}`] : ['fiches']);
  return normaliserOptions({
    planificateur: 'fsrs', fsrs: { parametres: [], retention: r.retention / 100 },
    etapes: [...r.etapes], etapesReapprentissage: [...r.etapesReapprentissage], intervalleMax: r.intervalleMax,
    jour: { heureDebut: r.heureDebut, decalageMinutes: fuseau },
  });
}

/** Réglages de l'apprenant appliqués aux options d'une carte Anki (portée du paquet) : seules les clés choisies remplacent l'import. */
export function appliquerReglagesPaquet(options, propres = {}) {
  const o = { ...options, fsrs: { ...options.fsrs }, jour: { ...options.jour } };
  if (propres.retention !== undefined) o.fsrs.retention = propres.retention / 100;
  if (propres.etapes !== undefined) o.etapes = [...propres.etapes];
  if (propres.etapesReapprentissage !== undefined) o.etapesReapprentissage = [...propres.etapesReapprentissage];
  if (propres.intervalleMax !== undefined) o.intervalleMax = propres.intervalleMax;
  return normaliserOptions(o);
}

/**
 * Gestion des fiches dérivée du journal (`card.*`), par sujet : `suspendue` (true, false, ou null sans opération : l'import décide),
 * `enfouieJour` (jour Anki d'enfouissement, ou null), `drapeau` (0 à 7, ou null sans opération : l'import décide), `oublis` (instants
 * des remises à neuf). @param {{sorted: any[], neutralized?: string[]}} d
 * @returns {Map<string, {suspendue: boolean|null, enfouieJour: number|null, drapeau: number|null, oublis: number[]}>}
 */
export function gestionDepuisJournal(d) {
  const m = new Map();
  const de = (s) => m.get(s) || m.set(s, { suspendue: null, enfouieJour: null, drapeau: null, oublis: [] }).get(s);
  for (const o of actives(d)) {
    switch (o.type) {
      case 'card.suspend': de(o.subject).suspendue = o.payload.on; break;
      case 'card.bury': { const g = de(o.subject); if (o.payload.on) g.enfouieJour = o.payload.j; else if (g.enfouieJour === o.payload.j) g.enfouieJour = null; break; }
      case 'card.flag': de(o.subject).drapeau = o.payload.f; break;
      case 'card.forget': de(o.subject).oublis.push(o.t); break;
      default: break;
    }
  }
  return m;
}

/**
 * Événements de planification par sujet, dans l'ordre total : réponses `{t, g, ok, ms, op}` et remises à neuf `{t, reinitialiser}`.
 * @param {{sorted: any[], neutralized?: string[]}} d @param {(s: string) => boolean} [garder]
 */
export function evenementsParSujet(d, garder = () => true) {
  const m = new Map();
  for (const o of actives(d)) {
    if ((o.type !== 'answer' && o.type !== 'card.forget') || !garder(o.subject)) continue;
    const l = m.get(o.subject) || m.set(o.subject, []).get(o.subject);
    l.push(o.type === 'card.forget' ? { t: o.t, reinitialiser: true, op: o.op } : { t: o.t, g: noteDe(o.payload), ok: o.payload.ok, ms: o.payload.ms ?? null, op: o.op, avecNote: o.payload.g !== undefined });
  }
  return m;
}

/**
 * Rejeu d'un historique dans le moteur, comme `rejouer` (core/planif), en gardant pour chaque réponse l'état d'AVANT (nouvelle,
 * apprentissage…), utile aux limites du jour et aux statistiques. Triés par instant, ordre d'origine à égalité.
 * @param {any[]} evenements @param {any} options options normalisées @param {any} depart état de départ
 * @returns {{etat: any, etapes: {t: number, g: number, ms: number|null, avant: string, intervalleAvant: number, revlog: any, echeance: number, source: 'kotonoha'}[]}}
 */
export function rejeu(evenements, options, depart) {
  const o = options.__normalise ? options : Object.assign(normaliserOptions(options), { __normalise: true });
  let etat = { ...depart };
  const etapes = [];
  const liste = evenements.map((x, i) => ({ x, i })).sort((a, b) => a.x.t - b.x.t || a.i - b.i).map((y) => y.x);
  for (const e of liste) {
    if (e.reinitialiser) { etat = { ...etatInitial(etat.id, { position: etat.position }), repetitions: etat.repetitions }; continue; }
    const r = prevoir(etat, e.t, o)[e.g];
    etapes.push({ t: e.t, g: e.g, ms: e.ms ?? null, avant: etat.type, intervalleAvant: etat.intervalle, revlog: r.revlog, echeance: r.echeance, source: 'kotonoha' });
    etat = r.etat;
  }
  return { etat, etapes };
}

/** État d'une fiche native : rejeu de tous ses événements depuis l'état neuf. @param {string} sujet */
export function etatNatif(sujet, evenements, options) {
  return rejeu(evenements || [], options, etatInitial(sujet));
}

/** Genre d'une carte pour la file : nouvelle, apprentissage (réapprentissage compris) ou révision. */
export const genreDe = (etat) => (etat.type === 'nouvelle' ? 'nouvelle' : etat.type === 'revision' ? 'revision' : 'apprentissage');

/** Une carte en apprentissage est-elle à l'échelle de la minute (file 1 d'Anki) plutôt que du jour (file 3) ? */
export function apprentissageIntrajour(etat, etapes, carteAnki = null) {
  if (etat.type !== 'apprentissage' && etat.type !== 'reapprentissage') return false;
  const der = etapes?.length ? etapes[etapes.length - 1] : null;
  if (der) return der.revlog.ivl < 0;
  return carteAnki ? carteAnki.queue === 1 || (carteAnki.due > 1_000_000_000) : true;
}

export { valeurFuseau };
