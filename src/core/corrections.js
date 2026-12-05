// KOTONOHA 2.0 · surcouche de corrections de contenu (registre docs/developpement/REGISTRE-CORRECTIONS-CONTENUS.md).
// Ajout seul : le corpus V1, les suppléments N5 et N1 et leurs extractions (v2/donnees/catalogue-*/) ne sont jamais réécrits.
// Une correction ne s'applique que si elle porte une autorisation explicite et si le texte actuel est, à l'octet près, celui
// qu'elle attend (« avant ») ; sinon l'application échoue, sans rien corriger en partie. L'élément corrigé garde son localisateur
// et son fondement, porte la liste `corrections` et perd ses résultats de contrôle : son nouveau texte est à recontrôler.
// Origine : un élément de la V1 (`v1:`, « repris ») corrigé devient « adapté » (adapté de la V1) ; un élément rédigé pour
// KOTONOHA 2 (`v2:`, « produit ») reste « produit » : il n'est adapté de rien, la liste `corrections` dit qu'il a été corrigé.
//
// Deux formes de correction :
// - texte : { id, loc, chemin, avant, apres, … } remplace le texte au chemin donné ;
// - rattachement : { id, loc: <exemple>, rattacher: { avant: <id de grammaire>, apres: <id de grammaire> }, … } range un exemple
//   sous une autre grammaire de la même leçon (appliqué par appliquerCorrections, core/catalogue.js). Son texte ne change pas.

const ID = /^C-\d{4}$/;
const LOC = /^v[12]:/;
const ID_GRAMMAIRE = /^[A-Za-z0-9_-]+$/;
/** Une correction de rattachement (et non de texte). */
export const estRattachement = (c) => c.rattacher !== undefined;

/**
 * Vérifie et indexe une surcouche { corrections: [...] }.
 * @param {{ corrections: { id: string, loc: string, chemin?: (string|number)[], avant?: string, apres?: string,
 *   rattacher?: { avant: string, apres: string }, autorisation: { date: string, citation: string } }[] }} surcouche
 * @returns {Map<string, any[]>} loc → corrections, dans l'ordre du fichier
 */
export function tableCorrections(surcouche) {
  const parLoc = new Map(); const ids = new Set();
  for (const c of surcouche?.corrections ?? []) {
    if (!ID.test(c?.id ?? '')) throw new Error(`correction : identifiant invalide « ${c?.id} »`);
    if (ids.has(c.id)) throw new Error(`correction ${c.id} : en double`);
    if (typeof c.loc !== 'string' || !LOC.test(c.loc)) throw new Error(`correction ${c.id} : localisateur invalide`);
    if (estRattachement(c)) {
      if (!/^v[12]:exemple:/.test(c.loc)) throw new Error(`correction ${c.id} : seul un exemple se rattache à une grammaire`);
      if (c.chemin !== undefined || c.avant !== undefined || c.apres !== undefined) throw new Error(`correction ${c.id} : un rattachement ne remplace aucun texte`);
      const r = c.rattacher;
      if (!ID_GRAMMAIRE.test(r?.avant ?? '') || !ID_GRAMMAIRE.test(r?.apres ?? '') || r.avant === r.apres) throw new Error(`correction ${c.id} : rattachement avant et après requis et différents`);
    } else {
      if (!Array.isArray(c.chemin) || !c.chemin.length || !c.chemin.every((k) => typeof k === 'string' || Number.isInteger(k))) throw new Error(`correction ${c.id} : chemin invalide`);
      if (['loc', 'fondement', 'origine', 'droits', 'corrections'].includes(c.chemin[0])) throw new Error(`correction ${c.id} : champ de provenance non corrigeable`);
      if (typeof c.avant !== 'string' || typeof c.apres !== 'string' || c.avant === c.apres) throw new Error(`correction ${c.id} : avant et après requis et différents`);
    }
    if (!c.autorisation?.date || !c.autorisation?.citation?.trim()) throw new Error(`correction ${c.id} : autorisation explicite absente`);
    ids.add(c.id);
    if (!parLoc.has(c.loc)) parLoc.set(c.loc, []);
    parLoc.get(c.loc).push(Object.freeze(estRattachement(c) ? { ...c, rattacher: Object.freeze({ ...c.rattacher }) } : { ...c, chemin: Object.freeze([...c.chemin]) }));
  }
  return parLoc;
}

/**
 * Applique à un élément du catalogue les corrections de texte qui le visent. Rend l'élément inchangé (même objet) s'il n'en a
 * aucune ; sinon une copie corrigée, avec la liste des corrections qui le visent (rattachements compris : ils sont appliqués par
 * appliquerCorrections), marquée « adapté » si elle vient de la V1 (`v1:`) ; un élément rédigé pour KOTONOHA 2 garde son origine.
 * @param {any} el élément (gelé ou non) tel que rendu par `elementsDeLecon` @param {Map<string, any[]>} table
 */
export function corrigerElement(el, table) {
  const liste = table.get(el.loc);
  if (!liste) return el;
  const copie = structuredClone(el);
  for (const c of liste) {
    if (estRattachement(c)) continue;
    let parent = copie;
    for (const k of c.chemin.slice(0, -1)) {
      parent = parent?.[k];
      if (parent === null || typeof parent !== 'object') throw new Error(`correction ${c.id} : chemin introuvable dans ${el.loc}`);
    }
    const fin = c.chemin[c.chemin.length - 1];
    if (parent[fin] !== c.avant) throw new Error(`correction ${c.id} : le texte actuel de ${el.loc} n'est pas celui attendu ; rien n'est corrigé`);
    parent[fin] = c.apres;
  }
  if (el.loc.startsWith('v1:')) copie.origine = 'adapté';
  copie.corrections = liste.map((c) => c.id);
  return deepFreeze(copie);
}

/** Localisateurs visés qui n'existent pas dans les éléments fournis : une correction orpheline est une erreur. */
export function correctionsOrphelines(table, locsConnus) {
  return [...table.keys()].filter((loc) => !locsConnus.has(loc));
}

function deepFreeze(o) {
  for (const v of Object.values(o)) if (v && typeof v === 'object' && !Object.isFrozen(v)) deepFreeze(v);
  return Object.freeze(o);
}
