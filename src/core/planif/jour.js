// KOTONOHA 2.0 · core/planif/jour — le « jour Anki » : un jour commence à l'heure de début choisie
// (« next day starts at », 4 h par défaut), dans le fuseau LOCAL fourni par l'appelant. Domaine pur, aucune horloge.
// Transcrit de Anki rslib/src/scheduler/timing.rs (`sched_timing_today_v2_new`, branche main, lue le 30/11/2026) :
//   - le décalage horaire est celui de l'instant considéré (offset fixe, comme `current_utc_offset`) ;
//   - « aujourd'hui » = date locale de l'instant, moins un jour si l'heure de début n'est pas encore passée ;
//   - `next_day_at` = prochaine heure de début du jour.
// Les jours sont numérotés depuis le 1ᵉʳ janvier 1970 (date locale) : seules leurs différences comptent.
// Le numéro de jour d'Anki (`cards.due` des révisions) = jour absolu − jour de création de la collection.

const J = 86400;

/** Décalage en minutes À L'EST de UTC (Paris : +60 l'hiver, +120 l'été). Nombre, ou fonction (ms) → minutes. */
function decalage(opt, ms) {
  const d = typeof opt === 'function' ? opt(ms) : opt ?? 0;
  if (!Number.isFinite(d) || Math.abs(d) > 23 * 60) throw new Error(`décalage horaire invalide : ${d}`);
  return Math.trunc(d);
}

/**
 * @param {number} maintenant ms Unix @param {{heureDebut?: number, decalageMinutes?: number|((ms: number) => number)}} [jour]
 * @returns {{jour: number, finDuJour: number, maintenantS: number, secondesAvantBascule: number}}
 *   `jour` absolu ; `finDuJour` (ms) = début du jour suivant (`next_day_at`) ; secondes jusqu'à cette bascule.
 */
export function contexteJour(maintenant, jour = {}) {
  if (!Number.isFinite(maintenant)) throw new Error('instant invalide');
  const h = jour.heureDebut ?? 4;
  if (!Number.isInteger(h) || h < 0 || h > 23) throw new Error(`heure de début du jour invalide : ${h}`);
  const s = Math.floor(maintenant / 1000), off = decalage(jour.decalageMinutes, maintenant) * 60;
  const n = Math.floor((s + off - h * 3600) / J);
  const finDuJourS = (n + 1) * J + h * 3600 - off;
  return { jour: n, finDuJour: finDuJourS * 1000, maintenantS: s, secondesAvantBascule: finDuJourS - s };
}

/** Jour absolu d'un instant. */
export const jourDe = (ms, jour) => contexteJour(ms, jour).jour;

/** Jour de création d'une collection Anki (date calendaire de `col.crt`, décalage de création en minutes à l'est). */
export function jourCreation(crtSecondes, decalageCreationMinutes = 0) {
  return Math.floor((crtSecondes + decalage(decalageCreationMinutes, crtSecondes * 1000) * 60) / J);
}
