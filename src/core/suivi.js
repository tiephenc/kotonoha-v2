// KOTONOHA 2.0 · core/suivi — suivi des acquis et des difficultés (F-A02, F-C04, F-M01), à partir des seules données réelles :
// l'état de consolidation de chaque question répondue (core/consolidation) et la banque des questions du parcours.
// Domaine pur : aucune horloge, aucun stockage. Rien n'est estimé : une question jamais répondue n'est ni acquise ni
// en difficulté, elle est « non travaillée ».
//
// Définitions (affichées telles quelles à l'apprenant) :
//  - « réussie » : la dernière réponse est juste et la question est entrée dans les révisions (état M2 ou plus) ;
//  - « à revoir » : la dernière réponse est fausse (premier passage manqué ou oubli en révision) ;
//  - une leçon est « vérifiée » quand au moins SEUIL_VERIFIEE de ses questions travaillées sont réussies, sur au moins
//    MIN_VERIFIEE questions : c'est la vérification de fin de leçon (F-C04), distincte de la case « étudiée ».
import { ORDER, facetSubject } from './consolidation.js';

export const SEUIL_VERIFIEE = 0.8;
export const MIN_VERIFIEE = 5;
const RANG_M2 = ORDER.indexOf('M2');
const SUCCES = new Set(['entree', 'reussite']);

/** Compétence affichée pour une question, d'après sa source dans le catalogue. */
export const COMPETENCES = Object.freeze({
  quiz: 'Grammaire et vocabulaire', grammaire: 'Grammaire et vocabulaire', vocabulaire: 'Grammaire et vocabulaire', kanji: 'Kanji',
  ordonner: 'Construction de phrases', lecture: 'Compréhension écrite', ecoute: 'Compréhension orale',
});
export const competenceDe = (item) => COMPETENCES[item.source] ?? 'Autres exercices';

/** État d'une facette : 'reussie', 'a-revoir' ou null (jamais répondue). @param {any} r */
export function etatQuestion(r) {
  if (!r || !r.history?.length) return null;
  // succès : « entree » (première réussite, entrée en révision) ou « reussite » ; échec : « echec-avant » (avant M2) ou « echec »
  const dernier = [...r.history].reverse().find((e) => SUCCES.has(e.ev) || e.ev === 'echec' || e.ev === 'echec-avant');
  if (!dernier) return null;
  if (!SUCCES.has(dernier.ev)) return 'a-revoir';
  return ORDER.indexOf(r.state) >= RANG_M2 ? 'reussie' : 'a-revoir';
}

const vide = () => ({ total: 0, travaillees: 0, reussies: 0, aRevoir: 0 });
const compter = (acc, etat) => { acc.total++; if (etat) { acc.travaillees++; if (etat === 'reussie') acc.reussies++; else acc.aRevoir++; } };

/** Une leçon est vérifiée quand assez de questions travaillées sont réussies. @param {{travaillees: number, reussies: number}} s */
export const leconVerifiee = (s) => s.travaillees >= MIN_VERIFIEE && s.reussies / s.travaillees >= SEUIL_VERIFIEE;

/**
 * @param {Record<string, any>} facets résultat de `consolidate(...).facets`
 * @param {any[]} banque questions du parcours, rattachées (`rattacherPerso`) : `element`, `facette`, `lecon`, `niveau`, `source`
 * @returns {{parLecon: Map<number, any>, parNiveau: Record<string, any>, parCompetence: Record<string, any>, erreurs: any[]}}
 */
export function suiviApprentissage(facets, banque) {
  const parLecon = new Map(), parNiveau = {}, parCompetence = {}, erreurs = [];
  for (const item of banque) {
    if (!item.element || !item.facette) continue;
    const r = facets[facetSubject(`kc:${item.element}`, item.facette)];
    const etat = etatQuestion(r);
    if (!parLecon.has(item.lecon)) parLecon.set(item.lecon, vide());
    compter(parLecon.get(item.lecon), etat);
    compter(parNiveau[item.niveau] ??= vide(), etat);
    compter(parCompetence[competenceDe(item)] ??= vide(), etat);
    if (etat === 'a-revoir') {
      const dernier = r.history.at(-1);
      erreurs.push({ item, lecon: item.lecon, niveau: item.niveau, competence: competenceDe(item), jour: dernier?.day ?? 0, echecs: r.fails ?? 0, difficile: !!r.remediate });
    }
  }
  erreurs.sort((a, b) => b.jour - a.jour || b.echecs - a.echecs || a.lecon - b.lecon);
  return { parLecon, parNiveau, parCompetence, erreurs };
}
