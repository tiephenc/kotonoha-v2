// KOTONOHA 2 · la forêt (domaine pur) : carte mentale des leçons terminées, et d'elles seules. Un arbre par niveau, une branche
// par module, un rameau par leçon terminée. Les liens entre leçons ne retiennent que des faits vérifiables dans le catalogue :
// des kanji présentés dans les deux leçons, ou des mots de vocabulaire communs. Les liens « de sens et d'usage » ne sont jamais
// devinés : ils viennent d'une table rédigée et relue (donnees/liens-lecons/liens.json), et ne paraissent que lorsque les deux
// leçons sont terminées. La forêt ne fait que pousser : rien ne s'y retire quand on fait une pause.
import { etatLecon } from './parcours.js';

/** Liens gardés au plus par leçon (les plus forts), pour que la carte reste lisible. */
export const LIENS_PAR_LECON = 3;
/** Poids d'un kanji commun face à un mot commun : un kanji relie plusieurs mots. [Hyp] */
const POIDS_KANJI = 2;

/**
 * @param {any[]} lecons leçons des niveaux ouverts @param {any} prefs @param {string[]} niveaux ordre des niveaux
 * @param {any[][]} [modules] lignes [de, a, nom, niveau] des tables V1
 * @param {{a: number, b: number, type: string, raison: string}[]} [table] liens de sens et d'usage (table relue)
 * @returns {{arbres: {niveau: string, total: number, branches: {module: number, nom: string, total: number, lecons: any[]}[]}[],
 *   liens: {a: number, b: number, kanji: string[], mots: string[], poids: number}[],
 *   sens: {a: number, b: number, type: string, raison: string}[], terminees: any[]}}
 */
export function foretDe(lecons, prefs, niveaux, modules = [], table = []) {
  const terminees = lecons.filter((l) => niveaux.includes(l.niveau) && etatLecon(l, prefs).etat === 'terminee')
    .sort((x, y) => niveaux.indexOf(x.niveau) - niveaux.indexOf(y.niveau) || x.numero - y.numero);
  const arbres = [];
  for (const n of niveaux) {
    const du = terminees.filter((l) => l.niveau === n);
    if (!du.length) continue;
    const parModule = new Map();
    for (const l of du) {
      if (!parModule.has(l.module)) parModule.set(l.module, { module: l.module, nom: modules[l.module]?.[2] ?? `Module ${l.module + 1}`,
        total: lecons.filter((x) => x.module === l.module && x.niveau === n).length, lecons: [] });
      parModule.get(l.module).lecons.push(l);
    }
    arbres.push({ niveau: n, total: lecons.filter((l) => l.niveau === n).length, branches: [...parModule.values()].sort((a, b) => a.module - b.module) });
  }
  const faites = new Set(terminees.map((l) => l.numero));
  const sens = (Array.isArray(table) ? table : []).filter((x) => x && faites.has(x.a) && faites.has(x.b) && x.a !== x.b);
  return { arbres, liens: liensEntre(terminees), sens, terminees };
}

/** Liens entre leçons terminées : kanji et mots communs ; chaque leçon garde ses LIENS_PAR_LECON liens les plus forts. */
export function liensEntre(lecons) {
  const ens = lecons.map((l) => ({ l, k: new Set((l.kanji ?? []).map((x) => x.caractere).filter(Boolean)), m: new Set((l.vocabulaire ?? []).map((x) => x.mot).filter(Boolean)) }));
  const tous = [];
  for (let i = 0; i < ens.length; i++) for (let j = i + 1; j < ens.length; j++) {
    const a = ens[i], b = ens[j];
    const kanji = [...a.k].filter((c) => b.k.has(c)), mots = [...a.m].filter((c) => b.m.has(c));
    const poids = kanji.length * POIDS_KANJI + mots.length;
    if (poids > 0) tous.push({ a: a.l.numero, b: b.l.numero, kanji, mots, poids });
  }
  tous.sort((x, y) => y.poids - x.poids || x.a - y.a || x.b - y.b);
  const gardes = new Set(), compte = new Map();
  for (const lien of tous) {
    const ca = compte.get(lien.a) ?? 0, cb = compte.get(lien.b) ?? 0;
    if (ca >= LIENS_PAR_LECON && cb >= LIENS_PAR_LECON) continue;
    gardes.add(lien); compte.set(lien.a, ca + 1); compte.set(lien.b, cb + 1);
  }
  return tous.filter((x) => gardes.has(x));
}

/** Liens d'une leçon, l'autre leçon en tête. */
export const liensDe = (numero, liens) => liens.filter((x) => x.a === numero || x.b === numero).map((x) => ({ ...x, autre: x.a === numero ? x.b : x.a }));

/** Liens de sens d'une leçon, l'autre leçon en tête. */
export const liensSensDe = (numero, sens) => sens.filter((x) => x.a === numero || x.b === numero).map((x) => ({ ...x, autre: x.a === numero ? x.b : x.a }));

/** Libellés des types de liens de sens. */
export const TYPES_SENS = Object.freeze({ 'meme-fonction': 'Même fonction', prolongement: 'Prolongement', nuance: 'Nuance à distinguer', registre: 'Registre' });

/** Totaux de ce qui a été appris : leçons, points de grammaire, mots, kanji (sans doublon). */
export function bilanForet(terminees) {
  const mots = new Set(), kanji = new Set();
  let grammaire = 0;
  for (const l of terminees) { grammaire += (l.grammaire ?? []).length; for (const v of l.vocabulaire ?? []) mots.add(v.mot); for (const k of l.kanji ?? []) kanji.add(k.caractere); }
  return { lecons: terminees.length, grammaire, mots: mots.size, kanji: kanji.size };
}
