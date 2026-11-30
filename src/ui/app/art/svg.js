// KOTONOHA 2 · art partagé : transforme un balisage SVG écrit dans ce dossier (jamais une donnée de l'apprenant) en nœud DOM.
// La politique de sécurité du contenu interdit les attributs `style` : les couleurs passent par des classes et des variables CSS.
const NS = 'http://www.w3.org/2000/svg';

/**
 * Nœud SVG décoratif (aria-hidden, non focalisable) à partir d'un balisage interne.
 * @param {string} interieur balisage des éléments enfants
 * @param {{viewBox: string, classe?: string, ratio?: string, titre?: string}} o
 */
export function svg(interieur, { viewBox, classe = '', ratio = 'xMidYMid meet', titre = '' }) {
  const balisage = `<svg xmlns="${NS}" viewBox="${viewBox}" preserveAspectRatio="${ratio}" class="${classe}" focusable="false"${titre ? ' role="img"' : ' aria-hidden="true"'}>${interieur}</svg>`;
  const doc = new DOMParser().parseFromString(balisage, 'image/svg+xml');
  const racine = document.importNode(doc.documentElement, true);
  if (titre) racine.setAttribute('aria-label', titre);
  return racine;
}

/** Générateur pseudo-aléatoire stable (une graine = toujours le même paysage). */
export function alea(graine = 1) {
  let s = graine >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 10000) / 10000; };
}
