// KOTONOHA 2.0 · core/planif — moteur de planification de répétition espacée « niveau Anki ». Domaine pur :
// aucun DOM, aucune horloge (l'instant `maintenant` est toujours fourni), aucun Math.random (fuzz à graine
// dérivée de l'identifiant de la carte et de son nombre de révisions, comme Anki : deux appareils calculent
// la même échéance). L'état est DÉRIVÉ : `rejouer(historique)` le reconstruit depuis le journal.
//
// Référence : Anki, rslib/src/scheduler (states/*, answering/*, timing.rs, timespan.rs) et fsrs-rs 6.6.2,
// branche main lue le 30/11/2026 ; vérifié contre anki 26.09.4 (PyPI) — voir tests/unit/planif-*.test.mjs.
//
// Forme de l'état (objet JSON simple, sérialisable) :
//   { v: 1, id, type: 'nouvelle'|'apprentissage'|'revision'|'reapprentissage',
//     etapesRestantes, intervalle (jours), facilite (facteur SM-2, ex. 2.5), repetitions, oublis,
//     echeance (ms, instant où la carte redevient due), echeanceJour (jour absolu, cf. jour.js),
//     derniereRevision (ms|null), memoire ({stabilite, difficulte}|null), position (nouvelles), sangsue }

import { contexteJour, jourCreation } from './jour.js';
import { etapes as creerEtapes } from './etapes.js';
import { creerFsrs } from './fsrs.js';
import { suivants } from './etats.js';
import { facteurFuzz, entierDansIntervalle, graineCarte } from './aleatoire.js';

export { contexteJour, jourDe, jourCreation } from './jour.js';
export { creerFsrs, PARAMETRES_FSRS6, PARAMETRES_FSRS5, PARAMETRES_FSRS45 } from './fsrs.js';
export { facteurFuzz, graineCarte } from './aleatoire.js';
export { bornesFuzzContraintes, avecFuzz } from './fuzz.js';

const F = Math.fround;
export const NOTES = Object.freeze({ OUBLI: 1, DIFFICILE: 2, CORRECT: 3, FACILE: 4 });
const TYPES = ['nouvelle', 'apprentissage', 'revision', 'reapprentissage'];

/** Options par défaut : celles d'un préréglage Anki neuf (DeckConfig::default, rslib/src/deckconfig/mod.rs). */
export const OPTIONS_PAR_DEFAUT = Object.freeze({
  planificateur: 'sm2', // 'sm2' (FSRS désactivé) ou 'fsrs'
  fsrs: Object.freeze({ parametres: Object.freeze([]), formules: 'anki', retention: 0.9, retentionHistorique: 0.9, courtTermeAvecEtapes: false }),
  etapes: Object.freeze([1, 10]), etapesReapprentissage: Object.freeze([10]),
  intervalleGraduation: 1, intervalleFacile: 4,
  faciliteInitiale: 2.5, multiplicateurDifficile: 1.2, bonusFacile: 1.3, modificateurIntervalle: 1.0, nouvelIntervalleApresOubli: 0.0,
  intervalleMinimal: 1, intervalleMax: 36500, seuilSangsue: 8,
  fuzz: true, paquetFiltre: false,
  jour: Object.freeze({ heureDebut: 4, decalageMinutes: 0 }),
});

// `ensure_deck_config_values_valid` d'Anki : une valeur hors bornes reprend la valeur par défaut (pas de bornage).
const valide = (v, def, min, max) => (typeof v === 'number' && Number.isFinite(v) && v >= min && v <= max ? v : def);
const listeMinutes = (l, def) => (Array.isArray(l) ? l.filter((x) => typeof x === 'number' && Number.isFinite(x) && x > 0) : [...def]);

/** Options complètes et vérifiées. @param {any} [o] */
export function normaliserOptions(o = {}) {
  const d = OPTIONS_PAR_DEFAUT, f = { ...d.fsrs, ...(o.fsrs || {}) };
  if (!['sm2', 'fsrs'].includes(o.planificateur ?? d.planificateur)) throw new Error(`planificateur inconnu : ${o.planificateur}`);
  const p = Array.from(f.parametres ?? []);
  if (![0, 17, 19, 21].includes(p.length)) throw new Error(`paramètres FSRS invalides : ${p.length} valeurs`);
  return {
    planificateur: o.planificateur ?? d.planificateur,
    fsrs: { parametres: p, formules: f.formules === 'version' ? 'version' : 'anki', retention: valide(f.retention, 0.9, 0.7, 0.99), retentionHistorique: valide(f.retentionHistorique, 0.9, 0.7, 0.97), courtTermeAvecEtapes: !!f.courtTermeAvecEtapes },
    etapes: listeMinutes(o.etapes, d.etapes), etapesReapprentissage: listeMinutes(o.etapesReapprentissage, d.etapesReapprentissage),
    intervalleGraduation: valide(o.intervalleGraduation, 1, 1, 36500), intervalleFacile: valide(o.intervalleFacile, 4, 1, 36500),
    faciliteInitiale: valide(o.faciliteInitiale, 2.5, 1.31, 5.0), multiplicateurDifficile: valide(o.multiplicateurDifficile, 1.2, 0.5, 1.3),
    bonusFacile: valide(o.bonusFacile, 1.3, 1.0, 5.0), modificateurIntervalle: valide(o.modificateurIntervalle, 1.0, 0.5, 2.0),
    nouvelIntervalleApresOubli: valide(o.nouvelIntervalleApresOubli, 0.0, 0.0, 1.0),
    intervalleMinimal: valide(o.intervalleMinimal, 1, 1, 36500), intervalleMax: valide(o.intervalleMax, 36500, 1, 36500),
    seuilSangsue: valide(o.seuilSangsue, 8, 1, 9999),
    fuzz: o.fuzz ?? true, paquetFiltre: !!o.paquetFiltre,
    jour: { heureDebut: o.jour?.heureDebut ?? 4, decalageMinutes: o.jour?.decalageMinutes ?? 0 },
  };
}

/**
 * Options du moteur depuis la forme que rend l'import (lot C : `options.presets[]` de lecture-anki.js).
 * Une valeur inconnue (`null`) prend la valeur par défaut d'Anki ; une liste d'étapes vide reste vide (comme Anki).
 * @param {any} preset @param {{jourDebutHeure?: number|null, fsrsActif?: boolean|null, decalageMinutes?: any, retentionPaquet?: number|null, courtTermeAvecEtapes?: boolean, formules?: 'anki'|'version'}} [col]
 */
export function optionsDepuisPresetAnki(preset, col = {}) {
  const p = preset || {}, n = (x) => (x === null || x === undefined ? undefined : x);
  return normaliserOptions({
    planificateur: col.fsrsActif ? 'fsrs' : 'sm2',
    fsrs: { parametres: p.fsrs?.valeurs ?? [], formules: col.formules, retention: n(col.retentionPaquet) ?? n(p.retentionVisee), retentionHistorique: n(p.retentionHistorique), courtTermeAvecEtapes: !!col.courtTermeAvecEtapes },
    etapes: p.etapesApprentissage ?? undefined, etapesReapprentissage: p.etapesReapprentissage ?? undefined,
    intervalleGraduation: n(p.intervalleGraduation), intervalleFacile: n(p.intervalleFacile),
    faciliteInitiale: n(p.faciliteInitiale), multiplicateurDifficile: n(p.intervalleDifficile), bonusFacile: n(p.bonusFacile),
    modificateurIntervalle: n(p.modificateurIntervalle), nouvelIntervalleApresOubli: n(p.nouvelIntervalleApresOubli),
    intervalleMinimal: n(p.intervalleMinimal), intervalleMax: n(p.intervalleMax), seuilSangsue: n(p.seuilSangsue),
    jour: { heureDebut: n(col.jourDebutHeure) ?? 4, decalageMinutes: col.decalageMinutes ?? 0 },
  });
}

/**
 * Options d'une carte importée : paquet d'origine (`odid` si la carte est dans un paquet filtré), son préréglage, sinon le
 * préréglage 1, sinon les valeurs par défaut (`get_deck_config(…, fallback)` d'Anki) ; rétention propre au paquet prioritaire.
 * @param {{presets?: any[], paquets?: any[], jourDebutHeure?: number|null, fsrsActif?: boolean|null}} optionsImport `options` de lecture-anki.js
 * @param {{did: number, odid?: number}} carte @param {{decalageMinutes?: any, courtTermeAvecEtapes?: boolean, formules?: 'anki'|'version'}} [extra]
 */
export function optionsPourCarteAnki(optionsImport, carte, extra = {}) {
  const presets = optionsImport?.presets || [], paquets = optionsImport?.paquets || [];
  const paquet = paquets.find((p) => p.id === (carte.odid || carte.did));
  const preset = presets.find((p) => paquet && p.id === paquet.presetId) ?? presets.find((p) => p.id === 1) ?? null;
  return optionsDepuisPresetAnki(preset, { jourDebutHeure: optionsImport?.jourDebutHeure, fsrsActif: optionsImport?.fsrsActif, retentionPaquet: paquet?.retentionPaquet ?? null, ...extra });
}

/** État d'une carte neuve. @param {number|string} id @param {{position?: number}} [o] */
export function etatInitial(id, { position = 0 } = {}) {
  graineCarte(id, 0); // vérifie l'identifiant
  return { v: 1, id, type: 'nouvelle', etapesRestantes: 0, intervalle: 0, facilite: 0, repetitions: 0, oublis: 0, echeance: null, echeanceJour: null, derniereRevision: null, memoire: null, position, sangsue: false };
}

/**
 * État d'une carte Anki importée (forme de lecture-anki.js : type, queue, due, ivl, factor, reps, lapses, left, odue, odid, memoire).
 * @param {any} c @param {{crt: number, decalageCreationMinutes?: number, jour?: any}} col
 */
export function etatDepuisCarteAnki(c, col) {
  const type = TYPES[c.type];
  if (!type) throw new Error(`type de carte Anki inconnu : ${c.type}`);
  const due = c.odid && c.odue ? c.odue : c.due;
  const j0 = jourCreation(col.crt, col.decalageCreationMinutes ?? 0);
  const e = etatInitial(c.id, { position: type === 'nouvelle' ? Math.max(0, due) : 0 });
  e.type = type; e.intervalle = c.ivl | 0; e.facilite = c.factor > 0 ? c.factor / 1000 : 0; e.repetitions = c.reps | 0; e.oublis = c.lapses | 0;
  e.etapesRestantes = (c.left | 0) % 1000;
  if (type !== 'nouvelle') {
    if (due > 1_000_000_000) { e.echeance = due * 1000; e.echeanceJour = contexteJour(e.echeance, col.jour).jour; } // apprentissage en secondes
    else { e.echeanceJour = due + j0; e.echeance = debutDuJour(e.echeanceJour, col.jour); }
  }
  const m = c.memoire;
  if (m && Number.isFinite(m.stabilite) && Number.isFinite(m.difficulte)) e.memoire = { stabilite: m.stabilite, difficulte: m.difficulte };
  if (m && Number.isFinite(m.derniereRevision)) e.derniereRevision = m.derniereRevision * 1000;
  return e;
}

/** Début (ms) du jour absolu `n`, avec le décalage horaire de cet instant (approché à l'heure près en cas de changement d'heure). */
function debutDuJour(n, jour = {}) {
  const h = jour.heureDebut ?? 4;
  const approx = (n * 86400 + h * 3600) * 1000;
  const off = typeof jour.decalageMinutes === 'function' ? jour.decalageMinutes(approx) : jour.decalageMinutes ?? 0;
  return approx - off * 60000;
}

const moteurs = new Map();
function moteur(o) {
  const cle = o.fsrs.formules + ':' + o.fsrs.parametres.join(',');
  if (!moteurs.has(cle)) { if (moteurs.size > 64) moteurs.clear(); moteurs.set(cle, creerFsrs(o.fsrs.parametres, { formules: o.fsrs.formules })); }
  return moteurs.get(cle);
}

/** Paramètres FSRS qui autorisent le court terme (`fsrs_allow_short_term` d'answering/mod.rs). */
const courtTermeAutorise = (p) => (p.length >= 19 ? p[17] > 0 && p[18] > 0 : p.length === 0);

function verifierEtat(e) {
  if (!e || typeof e !== 'object' || !TYPES.includes(e.type)) throw new Error('état de planification invalide');
}

function contexte(etat, maintenant, o) {
  const cj = contexteJour(maintenant, o.jour);
  const graine = o.fuzz ? graineCarte(etat.id, etat.repetitions) : null;
  const steps = creerEtapes(o.etapes), relearnSteps = creerEtapes(o.etapesReapprentissage);
  const ctx = {
    cj, graine, fuzzFactor: graine === null ? null : facteurFuzz(graine), fsrs: null,
    courtTermeAvecEtapes: false, courtTermeAutorise: false, steps, relearnSteps,
    gradGood: o.intervalleGraduation, gradEasy: o.intervalleFacile, initialEase: F(o.faciliteInitiale),
    hardMult: F(o.multiplicateurDifficile), easyMult: F(o.bonusFacile), ivlMult: F(o.modificateurIntervalle), lapseMult: F(o.nouvelIntervalleApresOubli),
    maxIvl: o.intervalleMax, minLapse: o.intervalleMinimal, leechThreshold: o.seuilSangsue,
  };
  if (o.planificateur === 'fsrs') {
    const m = moteur(o);
    let memoire = etat.memoire ? { stabilite: F(etat.memoire.stabilite), difficulte: F(etat.memoire.difficulte) } : null;
    // Carte déjà étudiée sans état mémoire ni historique exploitable : Anki le déduit de l'état SM-2 (`set_memory_state`).
    if (!memoire && etat.type !== 'nouvelle' && etat.intervalle > 0) memoire = m.memoireDepuisSm2(F(etat.facilite || o.faciliteInitiale), etat.intervalle, F(o.fsrs.retentionHistorique));
    const delta = etat.derniereRevision === null || etat.derniereRevision === undefined ? 0
      : Math.floor(Math.max(0, cj.finDuJour / 1000 - Math.floor(etat.derniereRevision / 1000)) / 86400);
    ctx.fsrs = m.etatsSuivants(memoire, F(o.fsrs.retention), delta);
    ctx.joursEcoulesFsrs = delta;
    ctx.courtTermeAvecEtapes = o.fsrs.courtTermeAvecEtapes;
    ctx.courtTermeAutorise = courtTermeAutorise(o.fsrs.parametres);
  }
  return ctx;
}

/** État public → état interne (current.rs). */
function versInterne(e, ctx, o) {
  const ease = F((Math.round((e.facilite || 0) * 1000)) / 1000);
  const memory = e.memoire ? { stabilite: F(e.memoire.stabilite), difficulte: F(e.memoire.difficulte) } : null;
  const today = ctx.cj.jour;
  switch (e.type) {
    case 'nouvelle': return { k: 'new' };
    case 'apprentissage': return { k: 'learn', remaining: e.etapesRestantes, scheduledSecs: ctx.steps.delaiCourant(e.etapesRestantes), memory };
    case 'revision': {
      const due = e.echeanceJour ?? today, d = o.paquetFiltre ? due : Math.min(due, today);
      return { k: 'review', scheduledDays: e.intervalle, elapsedDays: Math.max(0, e.intervalle - (d - today)), ease, lapses: e.oublis, leeched: false, memory };
    }
    case 'reapprentissage': return {
      k: 'relearn',
      learning: { k: 'learn', remaining: e.etapesRestantes, scheduledSecs: ctx.relearnSteps.delaiCourant(e.etapesRestantes), memory },
      review: { k: 'review', scheduledDays: e.intervalle, elapsedDays: e.intervalle, ease, lapses: e.oublis, leeched: false, memory },
    };
    default: throw new Error('type inconnu');
  }
}

/** `IntervalKind::maybe_as_days`. */
function genre(interne, ctx) {
  const l = interne.k === 'learn' ? interne : interne.k === 'relearn' ? interne.learning : null;
  if (interne.k === 'new') return { secondes: 0 };
  if (!l) return { jours: interne.scheduledDays };
  const s = l.scheduledSecs, u = ctx.cj.secondesAvantBascule;
  return s >= u ? { jours: Math.floor((s - u) / 86400) + 1 } : { secondes: s };
}

/** `learning_ivl_with_fuzz` : jusqu'à +25 % (au plus 5 min) sur le délai d'une étape. */
function fuzzEtape(graine, s) {
  if (graine === null) return s;
  const haut = s + Math.floor(Math.min(F(F(s) * 0.25), 300));
  return s >= haut ? s : entierDansIntervalle(graine, s, haut);
}

/** Libellé français d'une durée en secondes, selon les unités d'Anki (timespan.rs, `answer_button_time`). */
export function libelleIntervalle(secondes, { anticipation = 0 } = {}) {
  if (secondes === 0) return 'fin';
  const s = Math.abs(secondes), MIN = 60, H = 3600, J = 86400, AN = 365 * J, MOIS = AN / 12;
  const [u, d, entier] = s < MIN ? ['s', 1, true] : s < H ? ['min', MIN, true] : s < J ? ['h', H, false] : s < MOIS ? ['j', J, true] : s < AN ? ['mois', MOIS, false] : ['an', AN, false];
  const v = entier ? Math.round(F(secondes / d)) : Math.round(F(secondes / d) * 10) / 10;
  const unite = u === 'an' && v >= 2 ? 'ans' : u;
  const t = `${String(v).replace('.', ',')} ${unite}`;
  return anticipation > 0 && secondes < anticipation ? `<${t}` : t;
}

/** Applique un état interne suivant à l'état public (answering/{learning,review,relearning}.rs). */
function versPublic(etat, interne, ctx, maintenant, o, courant) {
  const today = ctx.cj.jour;
  const g = genre(interne, ctx);
  const e = { ...etat, repetitions: etat.repetitions + 1, derniereRevision: maintenant, sangsue: false };
  const echeanceDeGenre = () => {
    if (g.jours !== undefined) { e.echeanceJour = today + g.jours; e.echeance = debutDuJour(e.echeanceJour, o.jour); }
    else { e.echeance = (ctx.cj.maintenantS + fuzzEtape(ctx.graine, g.secondes)) * 1000; e.echeanceJour = contexteJour(e.echeance, o.jour).jour; }
  };
  const fac = (x) => Math.round(F(x) * 1000) / 1000;
  if (interne.k === 'learn') {
    e.type = 'apprentissage'; e.etapesRestantes = interne.remaining; e.memoire = interne.memory; echeanceDeGenre();
  } else if (interne.k === 'review') {
    e.type = 'revision'; e.intervalle = interne.scheduledDays; e.etapesRestantes = 0; e.facilite = fac(interne.ease); e.oublis = interne.lapses;
    e.memoire = interne.memory; e.sangsue = interne.leeched; e.echeanceJour = today + interne.scheduledDays; e.echeance = debutDuJour(e.echeanceJour, o.jour);
  } else if (interne.k === 'relearn') {
    e.type = 'reapprentissage'; e.intervalle = interne.review.scheduledDays; e.etapesRestantes = interne.learning.remaining; e.facilite = fac(interne.review.ease);
    e.oublis = interne.review.lapses; e.memoire = interne.learning.memory; e.sangsue = interne.review.leeched; echeanceDeGenre();
  } else throw new Error('transition vers une carte neuve non prise en charge');
  // Anki range l'état mémoire arrondi dans cards.data (storage/card/data.rs : s à 4 décimales, d à 3), et repart de cette valeur.
  if (e.memoire) e.memoire = { stabilite: arrondiF32(e.memoire.stabilite, 4), difficulte: arrondiF32(e.memoire.difficulte, 3) };
  // Entrée équivalente au revlog d'Anki (revlog.rs) : ivl en jours (> 0) ou en secondes (< 0).
  const gc = genre(courant, ctx);
  const ivl = g.jours !== undefined ? g.jours : -g.secondes, lastIvl = gc.jours !== undefined ? gc.jours : -gc.secondes;
  const typeRevlog = courant.k === 'review' ? (joursRetardInterne(courant) < 0 ? 3 : 1) : courant.k === 'relearn' ? 2 : 0;
  const memoire = interne.k === 'relearn' ? interne.learning.memory : interne.memory;
  const easeSuiv = interne.k === 'review' ? interne.ease : interne.k === 'relearn' ? interne.review.ease : 0;
  const facteur = memoire ? Math.round(F(F(F(F(memoire.difficulte - 1) / 9) + F(0.1)) * 1000)) : Math.round(F(easeSuiv) * 1000);
  const secondes = g.jours !== undefined ? g.jours * 86400 : g.secondes;
  return {
    etat: e,
    echeance: e.echeance,
    intervalle: { ...g, secondes, libelle: libelleIntervalle(secondes) },
    revlog: { ivl, lastIvl, factor: facteur, type: typeRevlog },
  };
}
const arrondiF32 = (v, n) => { const f = F(10 ** n); return F(Math.round(F(F(v) * f)) / f); };
const joursRetardInterne = (r) => r.elapsedDays - r.scheduledDays;

/**
 * Les quatre issues possibles d'une révision à l'instant `maintenant`.
 * @param {any} etat @param {number} maintenant ms @param {any} [options]
 * @returns {Record<1|2|3|4, {etat: any, echeance: number, intervalle: {jours?: number, secondes: number, libelle: string}, revlog: {ivl: number, lastIvl: number, factor: number, type: number}}>}
 */
export function prevoir(etat, maintenant, options) {
  verifierEtat(etat);
  const o = options && options.__normalise ? options : normaliserOptions(options);
  const ctx = contexte(etat, maintenant, o);
  const courant = versInterne(etat, ctx, o);
  const s = suivants(courant, ctx);
  const out = {};
  for (const g of [1, 2, 3, 4]) out[g] = versPublic(etat, s[g], ctx, maintenant, o, courant);
  return out;
}

/** Applique la note (1 à 4) : nouvel état, échéance, intervalle et entrée de type revlog. */
export function appliquer(etat, note, maintenant, options) {
  if (![1, 2, 3, 4].includes(note)) throw new Error(`note invalide : ${note}`);
  return prevoir(etat, maintenant, options)[note];
}

/** Charge utile de l'op `answer` → note : `note` 1 à 4 si présente, sinon `ok` → Correct (3), ko → À revoir (1). */
export function noteDepuisReponse(r) {
  if (r && [1, 2, 3, 4].includes(r.note)) return r.note;
  if (r && typeof r.ok === 'boolean') return r.ok ? 3 : 1;
  throw new Error('réponse sans note ni ok');
}

/**
 * Rejoue un historique horodaté et rend l'état dérivé. Les entrées sont triées par instant (ordre d'origine à égalité).
 * Une entrée `{t, reinitialiser: true}` remet la carte à l'état neuf (« Oublier » d'Anki).
 * @param {{t: number, note?: number, ok?: boolean, reinitialiser?: boolean}[]} historique
 * @param {any} [options] @param {{id?: number|string, etat?: any}} [depart] identifiant de la carte, ou état de départ
 * @returns {{etat: any, etapes: {t: number, note: number, intervalle: any, revlog: any, echeance: number}[]}}
 */
export function rejouer(historique, options, depart = {}) {
  const o = normaliserOptions(options); o.__normalise = true;
  let etat = depart.etat ? { ...depart.etat } : etatInitial(depart.id ?? 0);
  const liste = (historique || []).map((x, i) => ({ x, i })).sort((a, b) => a.x.t - b.x.t || a.i - b.i).map((y) => y.x);
  const etapesJ = [];
  for (const h of liste) {
    if (!Number.isFinite(h.t)) throw new Error('entrée d’historique sans instant');
    if (h.reinitialiser) { etat = { ...etatInitial(etat.id, { position: etat.position }), repetitions: etat.repetitions }; continue; }
    const note = noteDepuisReponse(h);
    const r = prevoir(etat, h.t, o)[note];
    etat = r.etat;
    etapesJ.push({ t: h.t, note, intervalle: r.intervalle, revlog: r.revlog, echeance: r.echeance });
  }
  return { etat, etapes: etapesJ };
}
