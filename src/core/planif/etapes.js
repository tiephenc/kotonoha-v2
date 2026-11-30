// KOTONOHA 2.0 · core/planif/etapes — étapes d'apprentissage et de réapprentissage (minutes), transcrit de
// Anki rslib/src/scheduler/states/steps.rs (branche main, lue le 30/11/2026). Domaine pur.
// `restantes` est le `remaining_steps` d'Anki (cards.left) : nombre d'étapes restantes, l'étape courante comprise.

const JOUR = 86400;
const F = Math.fround;
/** `(v * 60.0) as u32` en f32 (troncature). */
const enSecondes = (minutes) => Math.max(0, Math.trunc(F(F(minutes) * 60)));
/** `maybe_round_in_days` : au-delà d'un jour, arrondi à un nombre entier de jours. */
const arrondirEnJours = (s) => (s > JOUR ? Math.round(F(s / JOUR)) * JOUR : s);

/** @param {number[]} minutes */
export function etapes(minutes) {
  const liste = Array.isArray(minutes) ? minutes : [];
  const n = liste.length;
  const index = (restantes) => Math.min(Math.max(0, n - ((restantes >>> 0) % 1000)), Math.max(0, n - 1));
  const a = (i) => (i >= 0 && i < n ? enSecondes(liste[i]) : null);
  const difficilePremiere = (deOubli) => {
    const suivante = a(1);
    if (suivante !== null) return arrondirEnJours(Math.floor((deOubli + suivante) / 2));
    return arrondirEnJours(Math.min(Math.floor((deOubli * 3) / 2), deOubli + JOUR));
  };
  return Object.freeze({
    vide: n === 0,
    nombre: n,
    /** Délai après « À revoir » (première étape), null sans étapes. */
    delaiOubli: () => a(0),
    /** Délai après « Difficile » : moyenne des deux premières à la première étape, sinon l'étape courante. */
    delaiDifficile(restantes) {
      const i = index(restantes);
      const courant = a(i) ?? a(0);
      if (courant === null) return null;
      return i === 0 ? difficilePremiere(courant) : courant;
    },
    /** Délai après « Correct » : étape suivante, null si c'était la dernière (graduation). */
    delaiCorrect: (restantes) => a(index(restantes) + 1),
    delaiCourant: (restantes) => a(index(restantes)) ?? 0,
    restantesApresCorrect: (restantes) => Math.max(0, n - (index(restantes) + 1)),
    restantesApresOubli: () => n,
  });
}
