// KOTONOHA 2.0 · séance quotidienne (domaine pur) : durée visée, part réservée aux révisions (charge) et jours de repos,
// réglés par l'apprenant. La séance du jour se compose de blocs (révisions, puis leçon suivante) dont la durée totale ne
// dépasse pas la durée visée ; chaque bloc dit pourquoi il est proposé. Un jour de repos, rien n'est proposé ; ce qui était
// dû attend le jour d'étude suivant, sans retard compté (les échéances ne sont pas avancées ni pénalisées).

export const DUREES = Object.freeze([10, 15, 20, 30, 45, 60]);
export const DUREE_DEFAUT = 15; // = 900 s, budget historique de la séance de révision
export const CHARGES = Object.freeze({
  legere: { part: 0.3, libelle: 'Légère : 30 % de la séance au plus pour les révisions' },
  normale: { part: 0.4, libelle: 'Normale : 40 % de la séance au plus pour les révisions' },
  soutenue: { part: 0.6, libelle: 'Soutenue : 60 % de la séance au plus pour les révisions' },
});
export const CHARGE_DEFAUT = 'normale';
export const JOURS = Object.freeze(['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']);
/** Durée estimée d'une nouvelle leçon (lecture des explications et série d'exercices). [Hyp] provisoire. */
export const MINUTES_LECON = 20;
/** En dessous de ce temps restant, aucune nouvelle leçon n'est proposée. [Hyp] */
export const MINUTES_LECON_MIN = 5;

/** Préférences de séance lues (valeurs invalides ramenées au défaut). `lire(sujet, defaut)` : lecture des préférences. */
export function reglagesSeance(lire) {
  const d = Number(lire('seance.duree', DUREE_DEFAUT)), c = lire('seance.charge', CHARGE_DEFAUT), r = String(lire('seance.repos', '') ?? '');
  const repos = [...new Set([...r].filter((x) => /^[0-6]$/.test(x)).map(Number))].sort();
  return { duree: DUREES.includes(d) ? d : DUREE_DEFAUT, charge: CHARGES[c] ? c : CHARGE_DEFAUT, repos: repos.length === 7 ? [] : repos };
}
/** Codage d'un ensemble de jours de repos (préférence scalaire). @param {number[]} jours */
export const codeRepos = (jours) => [...new Set(jours)].filter((j) => j >= 0 && j <= 6).sort().join('');

/** Jour de la semaine (0 = dimanche) d'un jour civil local (`jourLocal`). @param {number} jour */
export const jourSemaine = (jour) => new Date(jour * 864e5).getUTCDay();
export const estRepos = (jour, repos) => repos.includes(jourSemaine(jour));

/** Paramètres du moteur de révision pour ces réglages : budget en secondes et part maximale. */
export const budgetRevision = (r) => ({ budgetSec: r.duree * 60, share: CHARGES[r.charge].part });

/**
 * Séance du jour.
 * @param {{reglages: {duree: number, charge: string, repos: number[]}, jour: number, revision: {etat: string, minutes: number, file: any[], chargeElevee?: boolean}|null, lecon: any|null}} o
 * @returns {{repos: boolean, blocs: {type: 'revision'|'lecon', minutes: number, raison: string}[], total: number, duree: number, sansNouveaute: string|null}}
 */
export function seanceDuJour({ reglages, jour, revision, lecon }) {
  const duree = reglages.duree;
  if (estRepos(jour, reglages.repos)) return { repos: true, blocs: [], total: 0, duree, sansNouveaute: null };
  const blocs = [];
  if (revision?.etat === 'a-reviser') blocs.push({ type: 'revision', minutes: Math.min(revision.minutes, duree), raison: 'Revoir au bon moment ce que vous avez déjà travaillé : c’est ce qui fait tenir les acquis.' });
  const reste = duree - blocs.reduce((s, b) => s + b.minutes, 0);
  let sansNouveaute = null;
  if (lecon) {
    if (revision?.chargeElevee) sansNouveaute = 'Beaucoup de révisions sont prévues cette semaine : la séance s’en tient aux révisions pour ne pas accumuler de retard.';
    else if (reste < MINUTES_LECON_MIN) sansNouveaute = `Les révisions occupent la séance de ${duree} min : la leçon suivante attendra la prochaine séance.`;
    else blocs.push({ type: 'lecon', minutes: Math.min(MINUTES_LECON, reste), raison: reste < MINUTES_LECON ? 'Avancer dans le parcours : commencez la leçon, vous la reprendrez où vous l’aurez laissée.' : 'Avancer dans le parcours : une nouvelle leçon, puis sa série d’exercices.' });
  }
  return { repos: false, blocs, total: blocs.reduce((s, b) => s + b.minutes, 0), duree, sansNouveaute };
}
