// KOTONOHA 2 · lecture du journal pour Voyage et Kamon : bilan d'activité (dérivé à chaque appel), préférences de voyage.
// Rien n'est stocké ici : les seuls états écrits sont des préférences d'interface (`voyage.ici`, `voyage.poi.<ville>.<n>`, `kamon.vu.<id>`),
// jamais un compteur de points ni un « kamon obtenu » (ceux-là se recalculent).
import { consolidate } from '../../../../core/consolidation.js';
import { jourLocal } from '../../../../core/revision.js';
import { lirePref, reglerPref } from '../../../../app/etude.js';
import { bilanDuJournal, pointsVoyage, etapes, ordonner } from './voyage-progression.js';
import { LIEUX } from './voyage-donnees.js';
import { leconsCursus } from '../../jeu.js';

export const ORDRE = ordonner(LIEUX);
export const LIEU = Object.fromEntries(LIEUX.map((l) => [l.id, l]));
const docs = new WeakMap(); // journal -> { textes, lectures }

/** Bilan courant (synchrone) ; les compteurs de documents viennent de la dernière lecture asynchrone. */
export function bilan(ctx) {
  const c = docs.get(ctx.journal) || { textes: 0, lectures: 0 };
  return bilanDuJournal(ctx.journal, { ...c, consolider: (d) => consolidate(d, { dayOf: jourLocal }) });
}
/** Relit les documents personnels (textes écrits, textes lus). Retourne vrai si un compteur a changé. */
export async function relireDocuments(ctx) {
  let textes = 0, lectures = 0;
  try { textes = (await ctx.docs.lister('production')).length; } catch { /* atelier indisponible : 0 */ }
  try { lectures = (await ctx.docs.lister('texte')).length; } catch { /* idem */ }
  const a = docs.get(ctx.journal);
  docs.set(ctx.journal, { textes, lectures });
  return !a || a.textes !== textes || a.lectures !== lectures;
}
/** Points, étapes et état complet du voyage, dérivés du journal. */
export function etatVoyage(ctx) {
  const b = bilan(ctx), p = pointsVoyage(b), lecons = leconsCursus(ctx), et = etapes(ORDRE, p.total, lecons);
  const atteintes = et.filter((e) => e.atteinte);
  return { b, p, lecons, et, atteintes, complet: atteintes.length === et.length, suivante: et.find((e) => e.suivante) || null };
}
/** Destination où se trouve la lanterne : celle choisie si elle est atteinte, sinon la dernière atteinte. */
export function iciDe(ctx, et) {
  const choisie = lirePref(ctx.journal, 'voyage.ici', null);
  const ok = et.find((e) => e.lieu.id === choisie && e.atteinte);
  return ok ? ok.lieu.id : et.filter((e) => e.atteinte).pop().lieu.id;
}
export const sujetPoi = (id, k) => `voyage.poi.${id}.${k}`;
export const poiArrete = (journal, id, k) => lirePref(journal, sujetPoi(id, k), false) === true;
export { lirePref, reglerPref };
