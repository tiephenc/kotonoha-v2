// KOTONOHA 2 · atelier : données de comparaison tirées du catalogue CORRIGÉ (celui de la coquille, `ctx.cat`, ou à défaut le chargeur
// du catalogue servi). L'atelier ne lit jamais le JSON brut du corpus : les corrections autorisées (corrections/CORRECTIONS.json,
// appliquées par core/catalogue.js) sont donc visibles dans les modèles de comparaison et le dictionnaire de vérification.
import { chargerCatalogueServi } from '../../../../infra/catalogue-fetch.js';
import { chargerDico } from '../../lecture-dico.js';

let enAttente = null;
/** Catalogue corrigé : `ctx.cat` s'il est chargé, sinon une lecture (vérifiée, corrigée) partagée par toute la session. */
async function catalogueDe(ctx) {
  if (ctx?.cat) return ctx.cat;
  if (!enAttente) { enAttente = chargerCatalogueServi(); enAttente.catch(() => { enAttente = null; }); }
  return enAttente;
}

/**
 * Forme attendue par logique.js (unités, grammaire, exemples à plat) construite depuis les leçons du catalogue corrigé.
 * Les exemples sont rangés sous la grammaire que le catalogue leur donne (rattachements corrigés compris), dans son ordre.
 * @param {{lecons: () => any[]}} cat
 */
export function baseDepuisCatalogue(cat) {
  const unites = [], grammaire = [], exemples = [];
  for (const l of cat.lecons()) {
    unites.push({ unite: String(l.numero), niveau: l.niveau });
    l.grammaire.forEach((g, i) => {
      grammaire.push({ id: g.id, unite: String(l.numero), rang: i, pat: g.motif, form: g.forme, mean: g.sens, expl: g.explication });
      g.exemples.forEach((e, r) => exemples.push({ loc: e.loc, grammaire: g.id, rang: r, valeur: [e.jp, e.fr] }));
    });
  }
  return { unites, grammaire, exemples };
}

const bases = new WeakMap();
/** Unités, grammaire et exemples du catalogue corrigé. Une seule construction par catalogue. */
export async function chargerBase(ctx) {
  const cat = await catalogueDe(ctx);
  if (!bases.has(cat)) bases.set(cat, baseDepuisCatalogue(cat));
  return bases.get(cat);
}

const dicos = new WeakMap();
/**
 * Dictionnaire intégré pour la vérification des textes écrits : vocabulaire et kanji du catalogue corrigé + JMdict (mêmes fichiers
 * vérifiés que dans Lire). `chargerDico` n'a besoin que de `cat.lecons()` : le journal n'est pas fourni (pas de fiches Anki ici).
 */
export async function chargerDicoAtelier(ctx, f) {
  const cat = await catalogueDe(ctx);
  if (!dicos.has(cat)) {
    const p = chargerDico({ cat, journal: null, _dico: null }, f);
    dicos.set(cat, p);
    p.catch(() => dicos.delete(cat));
  }
  return dicos.get(cat);
}
