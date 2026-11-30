// KOTONOHA 2.0 · core/planif/fuzz — fuzz des intervalles de révision, transcrit de
// Anki rslib/src/scheduler/states/fuzz.rs (branche main, lue le 30/11/2026). Domaine pur.
// Anki calcule en f32 : chaque opération est arrondie en simple précision (Math.fround) pour retrouver ses bornes.
// Le répartiteur de charge (« load balancer ») d'Anki n'est pas reproduit : il dépend des autres cartes ;
// il choisit de toute façon un intervalle DANS les bornes ci-dessous.

const F = Math.fround;
/** Arrondi de Rust `f32::round` (demi loin de zéro) puis conversion `as u32` (saturante, ≥ 0). */
export const arrondiU32 = (x) => (x > 0 ? Math.min(4294967295, Math.round(x)) : 0); // Math.round = demi vers le haut, identique pour x ≥ 0
const clampU = (v, a, b) => Math.min(Math.max(v, a), b);

const PLAGES = [
  { debut: 2.5, fin: 7.0, facteur: F(0.15) },
  { debut: 7.0, fin: 20.0, facteur: F(0.1) },
  { debut: 20.0, fin: 3.4028234663852886e38, facteur: F(0.05) },
];

/** Demi-largeur de la plage de fuzz (jours). */
export function deltaFuzz(intervalle) {
  const x = F(intervalle);
  if (x < 2.5) return 0;
  let delta = F(1.0);
  for (const p of PLAGES) {
    delta = F(delta + F(p.facteur * Math.max(F(Math.min(x, p.fin) - p.debut), 0)));
  }
  return delta;
}

/** `fuzz_bounds` : bornes non contraintes. */
export function bornesFuzz(intervalle) {
  const x = F(intervalle), d = deltaFuzz(x);
  return [arrondiU32(F(x - d)), arrondiU32(F(x + d))];
}

/** `constrained_fuzz_bounds` : bornes ramenées dans [minimum, maximum]. */
export function bornesFuzzContraintes(intervalle, minimum, maximum) {
  minimum = Math.min(minimum, maximum);
  const x = F(clampU(F(intervalle), minimum, maximum));
  let [bas, haut] = bornesFuzz(x);
  bas = clampU(bas, minimum, maximum); haut = clampU(haut, minimum, maximum);
  if (haut === bas && haut > 2 && haut < maximum) haut = bas + 1;
  return [bas, haut];
}

/**
 * `with_review_fuzz` : intervalle final en jours. `facteur` null : pas de fuzz (arrondi puis bornage).
 * @param {number|null} facteur dans [0, 1) @param {number} intervalle @param {number} minimum @param {number} maximum
 */
export function avecFuzz(facteur, intervalle, minimum, maximum) {
  if (facteur === null || facteur === undefined) return clampU(arrondiU32(F(intervalle)), minimum, maximum);
  const [bas, haut] = bornesFuzzContraintes(intervalle, minimum, maximum);
  return Math.floor(F(F(bas) + F(F(facteur) * F(1 + haut - bas))));
}

/** `minimum_review_fuzz_interval` (FSRS : intervalle minimal pour ne pas raccourcir à tort). */
export function minimumFuzz(intervalle, precedent, maximum) {
  const arrondi = arrondiU32(F(intervalle));
  const [, haut] = bornesFuzzContraintes(intervalle, 1, maximum);
  if (arrondi > precedent) return precedent + 1;
  if (precedent <= haut) return precedent;
  return 0;
}
