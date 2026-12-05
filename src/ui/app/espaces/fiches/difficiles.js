// KOTONOHA 2 · espace Fiches : les fiches difficiles (V1 : file « Cartes difficiles », #revision-difficiles, leeches()). Domaine pur.
// Aucune file ni planificateur à part : c'est une recherche (syntaxe d'Anki, core/fiches/recherche.js) sur les cartes unifiées, et la
// séance qui suit est la séance personnalisée existante, dont les réponses déplacent normalement les échéances.
import { chercher } from '../../../../core/fiches/index.js';

/** Oubliée au moins 4 fois (seuil de la V1 et des « sangsues » d'Anki, à 8 par défaut chez Anki), facilité SM-2 au plus 150 %,
 * ou difficulté FSRS d'au moins 0,8 sur une fiche déjà oubliée ; jamais une fiche suspendue. */
export const REQUETE_DIFFICILES = '(prop:lapses>=4 or prop:ease<=1.5 or (prop:d>=0.8 prop:lapses>=1)) -is:suspended';

/** Fiches difficiles, les plus souvent oubliées d'abord, puis les moins faciles. @param {any[]} cartes @param {{maintenant: number, jour?: any}} o */
export function fichesDifficiles(cartes, o) {
  const dif = (c) => (c.etat.memoire ? (c.etat.memoire.difficulte - 1) / 9 : 0);
  return chercher(cartes, REQUETE_DIFFICILES, o).sort((a, b) => b.etat.oublis - a.etat.oublis || (a.etat.facilite || 9) - (b.etat.facilite || 9) || dif(b) - dif(a) || (a.sujet < b.sujet ? -1 : 1));
}
