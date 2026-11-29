// KOTONOHA 2.0 · banque des questions du parcours et état des révisions, partagés par l'écran Révisions, l'accueil
// (séance du jour) et le suivi des acquis : ce que l'accueil annonce est exactement ce que l'écran Révisions servira.
import { preparerRevision } from '../../core/revision.js';
import { consolidate } from '../../core/consolidation.js';
import { jourLocal } from '../../core/revision.js';
import { suiviApprentissage } from '../../core/suivi.js';
import { poolComplet, rattacherPerso } from '../../core/exercices.js';
import { poolLexique } from '../../core/lexique.js';
import { lirePref, ETUDE_PERSO_DEFAUT } from '../../app/etude.js';
import { NIVEAUX_OUVERTS } from './routeur.js';
import { chargerDonneesEcriture } from './donnees-ecriture.js';
import { reglagesSeance, budgetRevision } from '../../core/seance.js';

export const etudePerso = (ctx) => lirePref(ctx.journal, 'etude.personnel', ETUDE_PERSO_DEFAUT) === true;

/** Toutes les questions du parcours (N5 à N1), rappel du vocabulaire et des kanji compris, rattachées à leur élément ; calculé une fois par catalogue. */
export function questionsDuParcours(ctx) {
  if (ctx._questions?.cat === ctx.cat) return ctx._questions.items;
  const items = ctx.cat.lecons().filter((x) => NIVEAUX_OUVERTS.includes(x.niveau)).flatMap((x) => [...poolComplet(x), ...poolLexique(x)]).map(rattacherPerso);
  ctx._questions = { cat: ctx.cat, items };
  return items;
}

const aDesReponsesEcriture = (ctx) => Object.keys(ctx.journal.view.learn ?? {}).some((k) => k.startsWith('kf:niv0:') && k.endsWith('#S-ECR'));

/**
 * Banque servie en révision : questions du parcours en étude personnelle (sinon, seuls les items vérifiés passent la
 * sélection Q-12), plus l'écriture des kana dès qu'une réponse d'écriture existe (données chargées seulement alors).
 */
export async function banqueRevision(ctx) {
  if (ctx.itemsRevision) return ctx.itemsRevision();
  const ecriture = aDesReponsesEcriture(ctx) ? await chargerDonneesEcriture().then((d) => d.items, () => []) : [];
  return [...(etudePerso(ctx) ? questionsDuParcours(ctx) : []), ...ecriture];
}

/** Réglages de la séance quotidienne (durée, charge, jours de repos). */
export const reglagesDe = (ctx) => reglagesSeance((s, d) => lirePref(ctx.journal, s, d));

/** État des révisions du jour (même calcul que l'écran Révisions, même budget). */
export async function etatRevision(ctx) {
  const banque = await banqueRevision(ctx);
  return preparerRevision({ derived: ctx.journal.derived, banque, personnel: etudePerso(ctx), maintenant: ctx.maintenant(), ...budgetRevision(reglagesDe(ctx)) });
}

/** Suivi des acquis et des difficultés sur tout le parcours. */
export function suivi(ctx) {
  const { facets } = consolidate(ctx.journal.derived, { dayOf: jourLocal });
  return suiviApprentissage(facets, questionsDuParcours(ctx));
}
