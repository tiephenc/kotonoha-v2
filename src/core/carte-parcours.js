// KOTONOHA 2 · carte du parcours (V1 app/carte.js) : prérequis et liens d'une leçon, calculés sur les leçons du catalogue.
// Domaine pur. « Avant » et « après » suivent l'ordre du parcours dans le niveau ; les kanji partagés viennent des fiches de kanji
// de chaque leçon. Ces liens guident, ils ne verrouillent rien : l'apprenant entre où il veut. Les contrastes de nuance de la V1
// (calcul textuel sur les notes de grammaire) ne sont pas repris : trop fragiles pour être présentés comme des faits.

import { LEVELS } from './statut-niveau.js';

const rangNiveau = (n) => { const i = LEVELS.indexOf(n); return i < 0 ? LEVELS.length : i; };
/**
 * Ordre du parcours entre niveaux : N5 d'abord, puis N4… N1 ; dans un niveau, le numéro de leçon. Le numéro seul ne suffit pas :
 * les leçons N5 (rédigées pour la version 2) portent les numéros 211 à 225, après tout le corpus N4-N2 de la V1.
 */
export const ordreParcours = (a, b) => rangNiveau(a.niveau) - rangNiveau(b.niveau) || a.numero - b.numero;

/** Leçons du niveau, dans l'ordre du parcours. */
export const leconsDuNiveau = (lecons, niveau) => lecons.filter((l) => l.niveau === niveau).sort((a, b) => a.numero - b.numero);

/**
 * @param {number} numero @param {any[]} lecons toutes les leçons ouvertes du catalogue
 * @returns {{avant: any|null, apres: any|null, partages: {lecon: any, kanji: string[]}[]}|null}
 */
export function relationsLecon(numero, lecons) {
  const l = lecons.find((x) => x.numero === numero);
  if (!l) return null;
  const rang = leconsDuNiveau(lecons, l.niveau), i = rang.findIndex((x) => x.numero === numero);
  const mes = new Set((l.kanji ?? []).map((k) => k.caractere));
  const partages = [];
  if (mes.size) {
    for (const m of lecons) {
      if (m.numero === numero) continue;
      const communs = (m.kanji ?? []).map((k) => k.caractere).filter((c) => mes.has(c));
      if (communs.length) partages.push({ lecon: m, kanji: [...new Set(communs)] });
    }
    partages.sort((a, b) => b.kanji.length - a.kanji.length || a.lecon.numero - b.lecon.numero);
  }
  return { avant: i > 0 ? rang[i - 1] : null, apres: i >= 0 && i < rang.length - 1 ? rang[i + 1] : null, partages: partages.slice(0, 6) };
}
