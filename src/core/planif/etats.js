// KOTONOHA 2.0 · core/planif/etats — machine d'états du planificateur v3 d'Anki (nouvelle, apprentissage, révision,
// réapprentissage), avec SM-2 (FSRS désactivé) ou FSRS. Domaine pur.
// Transcription ligne à ligne de Anki rslib/src/scheduler/states/{normal,learning,relearning,review}.rs
// (branche main, lue le 30/11/2026). Les noms internes suivent ceux d'Anki pour faciliter la relecture croisée.
//
// États internes (forme Anki) :
//   { k: 'new' }
//   { k: 'learn', remaining, scheduledSecs, memory }
//   { k: 'review', scheduledDays, elapsedDays, ease, lapses, leeched, memory }
//   { k: 'relearn', learning: <learn>, review: <review> }
// `ctx` : voir `contexte()` dans index.js (fuzzFactor, fsrs (états suivants ou null), étapes, multiplicateurs…).

import { avecFuzz, minimumFuzz, arrondiU32 } from './fuzz.js';

const F = Math.fround;
export const FACILITE_MIN = 1.3, DELTA_OUBLI = -0.2, DELTA_DIFFICILE = -0.15, DELTA_FACILE = 0.15;

const bornes = (ctx, minimum) => { const max = Math.max(ctx.maxIvl, 1); return [Math.min(Math.max(minimum, 1), max), max]; };
const fuzz = (ctx, ivl, min, max) => avecFuzz(ctx.fuzzFactor, ivl, min, max);
const mem = (ctx, g) => (ctx.fsrs ? ctx.fsrs[g].memoire : null);
const courtTermePermis = (ctx, etapes, ivl) => ctx.courtTermeAutorise && (ctx.courtTermeAvecEtapes || etapes.vide) && ivl < 0.5;
const secs = (joursF) => Math.max(0, Math.trunc(F(F(joursF) * 86400)));
const review = (o) => ({ k: 'review', scheduledDays: 0, elapsedDays: 0, ease: 2.5, lapses: 0, leeched: false, memory: null, ...o });

/** Nouvelle carte : comme une carte en apprentissage au début de ses étapes. */
export function suivantsNouvelle(ctx) {
  return suivantsApprentissage({ k: 'learn', remaining: ctx.steps.restantesApresOubli(), scheduledSecs: 0, memory: null }, ctx);
}

// ——— apprentissage (learning.rs) ———
function graduerOuCourt(self, ctx, g, repli) {
  const [min, max] = bornes(ctx, 1);
  let ivl, court = false;
  if (ctx.fsrs) { ivl = ctx.fsrs[g].intervalle; court = courtTermePermis(ctx, ctx.steps, ivl); }
  else ivl = repli;
  if (court) return { ...self, k: 'learn', scheduledSecs: secs(ivl), memory: mem(ctx, g) };
  return review({ scheduledDays: fuzz(ctx, Math.max(Math.round(F(ivl)), 1), min, max), ease: ctx.initialEase, memory: mem(ctx, g) });
}

export function suivantsApprentissage(self, ctx) {
  const st = ctx.steps;
  // À revoir
  let again;
  const dOubli = st.delaiOubli();
  if (dOubli !== null) again = { k: 'learn', remaining: st.restantesApresOubli(), scheduledSecs: dOubli, memory: mem(ctx, 1) };
  else again = graduerOuCourt({ ...self, remaining: st.restantesApresOubli() }, ctx, 1, ctx.gradGood);
  // Difficile
  let hard;
  const dDiff = st.delaiDifficile(self.remaining);
  if (dDiff !== null) hard = { ...self, scheduledSecs: dDiff, memory: mem(ctx, 2) };
  else hard = graduerOuCourt(self, ctx, 2, ctx.gradGood);
  // Correct
  let good;
  const dCorr = st.delaiCorrect(self.remaining);
  if (dCorr !== null) good = { k: 'learn', remaining: st.restantesApresCorrect(self.remaining), scheduledSecs: dCorr, memory: mem(ctx, 3) };
  else good = graduerOuCourt(self, ctx, 3, ctx.gradGood);
  // Facile : toujours la graduation
  let [min, max] = bornes(ctx, 1), ivlFacile;
  if (ctx.fsrs) {
    const g3 = fuzz(ctx, ctx.fsrs[3].intervalle, min, max);
    min = g3 + 1;
    ivlFacile = Math.max(Math.round(F(ctx.fsrs[4].intervalle)), 1);
  } else ivlFacile = ctx.gradEasy;
  const easy = review({ scheduledDays: fuzz(ctx, ivlFacile, min, max), ease: ctx.initialEase, memory: mem(ctx, 4) });
  return { 1: again, 2: hard, 3: good, 4: easy };
}

// ——— réapprentissage (relearning.rs) ———
export function suivantsReapprentissage(self, ctx) {
  const st = ctx.relearnSteps;
  const variante = (g, learning, base) => {
    const [min, max] = bornes(ctx, 1);
    const ivl = ctx.fsrs[g].intervalle;
    const rev = { ...base, scheduledDays: fuzz(ctx, Math.max(Math.round(F(ivl)), 1), min, max), memory: mem(ctx, g) };
    const rel = { k: 'relearn', learning: { ...learning, scheduledSecs: secs(ivl), memory: mem(ctx, g) }, review: rev };
    return courtTermePermis(ctx, st, ivl) ? rel : rev;
  };
  // À revoir
  let again;
  const [jours, memA] = intervalleEchec(self.review, ctx);
  const dOubli = st.delaiOubli();
  if (dOubli !== null) {
    again = { k: 'relearn', learning: { k: 'learn', remaining: st.restantesApresOubli(), scheduledSecs: dOubli, memory: memA },
      review: { ...self.review, scheduledDays: Math.max(Math.round(F(jours)), 1), elapsedDays: 0, memory: memA } };
  } else if (ctx.fsrs) again = variante(1, { k: 'learn', remaining: st.restantesApresOubli(), scheduledSecs: 0 }, self.review);
  else again = self.review;
  // Difficile
  let hard;
  const dDiff = st.delaiDifficile(self.learning.remaining);
  if (dDiff !== null) hard = { k: 'relearn', learning: { ...self.learning, scheduledSecs: dDiff, memory: mem(ctx, 2) }, review: { ...self.review, elapsedDays: 0, memory: mem(ctx, 2) } };
  else if (ctx.fsrs) hard = variante(2, self.learning, self.review);
  else hard = self.review;
  // Correct
  let good;
  const dCorr = st.delaiCorrect(self.learning.remaining);
  if (dCorr !== null) {
    good = { k: 'relearn', learning: { k: 'learn', scheduledSecs: dCorr, remaining: st.restantesApresCorrect(self.learning.remaining), memory: mem(ctx, 3) },
      review: { ...self.review, elapsedDays: 0, memory: mem(ctx, 3) } };
  } else if (ctx.fsrs) good = variante(3, { ...self.learning, remaining: st.restantesApresCorrect(self.learning.remaining) }, self.review);
  else good = self.review;
  // Facile
  let jf;
  if (ctx.fsrs) {
    let [min, max] = bornes(ctx, 1);
    const g3 = fuzz(ctx, ctx.fsrs[3].intervalle, min, max);
    min = g3 + 1;
    jf = fuzz(ctx, Math.max(Math.round(F(ctx.fsrs[4].intervalle)), 1), min, max);
  } else jf = self.review.scheduledDays + 1;
  const easy = { ...self.review, scheduledDays: jf, elapsedDays: 0, memory: mem(ctx, 4) };
  return { 1: again, 2: hard, 3: good, 4: easy };
}

// ——— révision (review.rs) ———
const joursRetard = (r) => r.elapsedDays - r.scheduledDays;

/** `failing_review_interval` : [jours (flottant), mémoire]. */
function intervalleEchec(r, ctx) {
  if (ctx.fsrs) return [ctx.fsrs[1].intervalle, ctx.fsrs[1].memoire];
  const [min, max] = bornes(ctx, ctx.minLapse);
  return [fuzz(ctx, F(F(Math.max(r.scheduledDays, 1)) * ctx.lapseMult), min, max), null];
}

function sangsue(oublis, seuil) {
  if (!(seuil > 0)) return false;
  const moitie = Math.max(Math.ceil(seuil / 2), 1);
  return oublis >= seuil && (oublis - seuil) % moitie === 0;
}

function contraindre(ctx, ivl, minimum, avecF) {
  const x = ctx.fsrs ? ivl : F(ivl * ctx.ivlMult);
  const [min, max] = bornes(ctx, minimum);
  return avecF ? fuzz(ctx, x, min, max) : Math.min(Math.max(arrondiU32(x), min), max);
}

function intervallesReussite(r, ctx) {
  if (ctx.fsrs) {
    const fs = ctx.fsrs;
    const h = contraindre(ctx, fs[2].intervalle, Math.max(minimumFuzz(fs[2].intervalle, r.scheduledDays, ctx.maxIvl), 1), true);
    const g = contraindre(ctx, fs[3].intervalle, Math.max(minimumFuzz(fs[3].intervalle, r.scheduledDays, ctx.maxIvl), h + 1), true);
    const e = contraindre(ctx, fs[4].intervalle, Math.max(minimumFuzz(fs[4].intervalle, r.scheduledDays, ctx.maxIvl), g + 1), true);
    return [h, g, e];
  }
  if (joursRetard(r) < 0) {
    // révision anticipée (paquet filtré qui replanifie)
    const prevu = F(Math.max(r.scheduledDays, 1)), ecoule = r.elapsedDays;
    const h = contraindre(ctx, Math.max(F(ecoule * ctx.hardMult), F(prevu * F(ctx.hardMult / 2))), 0, false);
    const g = contraindre(ctx, Math.max(F(ecoule * r.ease), prevu), 0, false);
    const bonusReduit = F(ctx.easyMult - F(F(ctx.easyMult - 1) / 2));
    const e = contraindre(ctx, F(Math.max(F(ecoule * r.ease), prevu) * bonusReduit), 0, false);
    return [h, g, e];
  }
  const courant = F(Math.max(r.scheduledDays, 1)), retard = Math.max(joursRetard(r), 0);
  const hm = ctx.hardMult;
  const hMin = hm <= 1 ? 0 : r.scheduledDays + 1;
  const h = contraindre(ctx, F(courant * hm), hMin, true);
  const gMin = hm <= 1 ? r.scheduledDays + 1 : h + 1;
  const g = contraindre(ctx, F(F(courant + F(retard / 2)) * r.ease), gMin, true);
  const e = contraindre(ctx, F(F(F(courant + retard) * r.ease) * ctx.easyMult), g + 1, true);
  return [h, g, e];
}

export function suivantsRevision(self, ctx) {
  const [h, g, e] = intervallesReussite(self, ctx);
  // À revoir
  const lapses = self.lapses + 1;
  const [jours, memA] = intervalleEchec(self, ctx);
  const againReview = { ...self, scheduledDays: Math.max(Math.round(F(jours)), 1), elapsedDays: 0, ease: Math.max(F(self.ease + DELTA_OUBLI), FACILITE_MIN), lapses, leeched: sangsue(lapses, ctx.leechThreshold), memory: memA };
  const st = ctx.relearnSteps;
  let again;
  const dOubli = st.delaiOubli();
  if (dOubli !== null) again = { k: 'relearn', learning: { k: 'learn', remaining: st.restantesApresOubli(), scheduledSecs: dOubli, memory: memA }, review: againReview };
  else if (ctx.courtTermeAutorise && (ctx.courtTermeAvecEtapes || st.vide) && jours < 0.5) again = { k: 'relearn', learning: { k: 'learn', remaining: st.restantesApresOubli(), scheduledSecs: secs(jours), memory: memA }, review: againReview };
  else again = againReview;
  return {
    1: again,
    2: { ...self, scheduledDays: h, elapsedDays: 0, ease: Math.max(F(self.ease + DELTA_DIFFICILE), FACILITE_MIN), memory: mem(ctx, 2) },
    3: { ...self, scheduledDays: g, elapsedDays: 0, memory: mem(ctx, 3) },
    4: { ...self, scheduledDays: e, elapsedDays: 0, ease: F(self.ease + DELTA_FACILE), memory: mem(ctx, 4) },
  };
}

/** Les quatre états suivants d'un état interne. */
export function suivants(etat, ctx) {
  switch (etat.k) {
    case 'new': return suivantsNouvelle(ctx);
    case 'learn': return suivantsApprentissage(etat, ctx);
    case 'review': return suivantsRevision(etat, ctx);
    case 'relearn': return suivantsReapprentissage(etat, ctx);
    default: throw new Error(`état inconnu : ${etat.k}`);
  }
}
