// KOTONOHA 2 · aides SVG de l'espace Voyage : création par nœuds (jamais de style en ligne : la politique de sécurité du contenu les refuse).
const NS = 'http://www.w3.org/2000/svg';

/** Crée un élément SVG. `props.class`, attributs, `on` (écouteurs) ; les enfants sont des nœuds ou des chaînes (texte). */
export function s(tag, props = {}, ...enfants) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(props || {})) {
    if (v === false || v == null) continue;
    if (k === 'on') for (const [ev, f] of Object.entries(v)) el.addEventListener(ev, f);
    else el.setAttribute(k, v === true ? '' : String(v));
  }
  for (const c of enfants.flat(Infinity)) { if (c == null || c === false) continue; el.append(typeof c === 'string' ? document.createTextNode(c) : c); }
  return el;
}

const analyseur = new DOMParser();
const memo = new Map();
/**
 * Contenu SVG d'une chaîne de balises (dessins de la V1, sans attribut style) -> fragment de nœuds, par l'analyseur XML (jamais innerHTML).
 * Le résultat d'une même chaîne est mis en cache, puis cloné.
 */
export function depuisMarkup(markup) {
  let doc = memo.get(markup);
  if (!doc) {
    doc = analyseur.parseFromString(`<svg xmlns="${NS}">${markup}</svg>`, 'image/svg+xml');
    if (doc.querySelector('parsererror')) throw new Error('SVG invalide');
    memo.set(markup, doc);
  }
  const f = document.createDocumentFragment();
  for (const n of doc.documentElement.childNodes) f.append(document.importNode(n, true));
  return f;
}

/** Dessin autonome (viewBox) : <svg> décoratif ou nommé. */
export function dessin(markup, { vb = '0 0 100 100', classe = '', titre = null } = {}) {
  const el = s('svg', { viewBox: vb, class: classe, focusable: 'false', ...(titre ? { role: 'img', 'aria-label': titre } : { 'aria-hidden': 'true' }) });
  el.append(depuisMarkup(markup));
  return el;
}
