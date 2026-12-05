// KOTONOHA 2 · cadrage jusqu'au JLPT (domaine pur) : à partir des leçons qui restent jusqu'au niveau visé, des jours d'étude
// d'ici l'examen (jours de repos hebdomadaires exclus) et de la part de séance réservée aux révisions, un temps quotidien
// recommandé et un rythme de leçons par semaine. C'est un repère, jamais une obligation : aucun retard n'est compté, et un
// rythme trop soutenu est dit franchement, avec la session suivante comme alternative.
import { MINUTES_LECON, DUREES, CHARGES, estRepos } from './seance.js';

/** Dernière ligne droite : jours réservés aux examens blancs et aux révisions, sans nouvelle leçon. [Hyp] */
export const JOURS_LIGNE_DROITE = 14;
/** Au-delà de ce temps quotidien, le rythme est dit soutenu ; au-delà du double, peu tenable. [Hyp] */
export const MINUTES_SOUTENU = 60;

/**
 * @param {{aujourdhui: number, examen: number|null, restantes: number, reposSemaine: number[], charge: string, duree: number}} o
 * `restantes` : leçons non terminées jusqu'au niveau visé ; `duree` : séance visée actuelle (minutes).
 * @returns {{etat: 'sans-date'|'passe'|'fini'|'ligne-droite'|'plan', jours?: number, joursEtude?: number, joursLecons?: number,
 *   leconsParSemaine?: number, minutes?: number, conseillee?: number|null, niveau?: 'confortable'|'a-ajuster'|'soutenu'|'intenable'}}
 */
export function cadrageJlpt({ aujourdhui, examen, restantes, reposSemaine, charge, duree }) {
  if (examen === null || examen === undefined) return { etat: 'sans-date' };
  if (examen <= aujourdhui) return { etat: 'passe' };
  let joursEtude = 0, joursLecons = 0;
  const finLecons = examen - JOURS_LIGNE_DROITE;
  for (let j = aujourdhui; j < examen; j++) if (!estRepos(j, reposSemaine)) { joursEtude++; if (j < finLecons) joursLecons++; }
  const jours = examen - aujourdhui;
  if (restantes <= 0) return { etat: 'fini', jours, joursEtude };
  if (joursLecons <= 0) return { etat: 'ligne-droite', jours, joursEtude };
  // Temps des leçons par jour d'étude, puis la part des révisions (réglage « charge ») : leçons = (1 − part) de la séance.
  const leconsParJour = restantes / joursLecons;
  const part = (CHARGES[charge] ?? CHARGES.normale).part;
  const minutes = Math.max(10, Math.ceil((leconsParJour * MINUTES_LECON) / (1 - part) / 5) * 5);
  const joursParSemaine = 7 - reposSemaine.length;
  const leconsParSemaine = Math.max(1, Math.ceil(leconsParJour * joursParSemaine));
  const conseillee = DUREES.find((d) => d >= minutes) ?? null;
  const niveau = minutes <= duree ? 'confortable' : minutes <= MINUTES_SOUTENU ? 'a-ajuster' : minutes <= MINUTES_SOUTENU * 2 ? 'soutenu' : 'intenable';
  return { etat: 'plan', jours, joursEtude, joursLecons, leconsParSemaine, minutes, conseillee, niveau };
}

/** « 1 h 25 », « 45 min ». */
export const texteDuree = (min) => (min < 60 ? `${min} min` : `${Math.floor(min / 60)} h${min % 60 ? ` ${String(min % 60).padStart(2, '0')}` : ''}`);

/**
 * Compétence à renforcer : la plus faible des compétences assez travaillées (au moins `min` questions) sous 70 % de réussite.
 * @param {Record<string, {travaillees: number, reussies: number}>} parCompetence
 */
export function competenceARenforcer(parCompetence, min = 5) {
  const c = Object.entries(parCompetence ?? {}).filter(([, v]) => v.travaillees >= min && v.reussies / v.travaillees < 0.7)
    .sort((a, b) => a[1].reussies / a[1].travaillees - b[1].reussies / b[1].travaillees);
  return c.length ? { nom: c[0][0], ...c[0][1] } : null;
}
