// KOTONOHA 2 · espace Fiches : graphiques sobres en SVG. Le dessin ne porte que des formes (rectangles, ligne de base), construites
// nœud par nœud (createElementNS, aucun balisage de donnée) et colorées par classes (la politique de sécurité interdit `style`).
// Chaque graphique est décrit par un texte (aria-label du SVG) et doublé d'un tableau des valeurs : la couleur n'est jamais seule.
import { h, NB } from '../../dom.js';

const NS = 'http://www.w3.org/2000/svg';
const fmt = (n) => new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }).format(n);
const el = (tag, attrs = {}) => { const e = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, String(v)); return e; };

/**
 * Histogramme à barres (empilées si `series` en compte plusieurs).
 * @param {{id: string, titre: string, resume: string, series: {cle: string, nom: string}[], points: {etiquette: string, valeurs: Record<string, number>}[],
 *   debut?: string, fin?: string, enTete?: string}} o
 */
export function barres({ id, titre, resume, series, points, debut = null, fin = null, enTete = 'Période' }) {
  const L = 600, H = 160, n = Math.max(1, points.length), pas = L / n, large = Math.max(1, pas * 0.72);
  const total = (p) => series.reduce((s, x) => s + (p.valeurs[x.cle] || 0), 0);
  const max = Math.max(1, ...points.map(total)), vide = points.every((p) => !total(p));
  const svg = el('svg', { viewBox: `0 0 ${L} ${H}`, preserveAspectRatio: 'none', class: 'fi-svg', role: 'img', 'aria-label': `${titre}. ${resume}`, focusable: 'false' });
  for (const f of [0.5, 1]) svg.append(el('line', { x1: 0, x2: L, y1: H - (H - 4) * f, y2: H - (H - 4) * f, class: 'fi-svg-grille', 'vector-effect': 'non-scaling-stroke' }));
  points.forEach((p, i) => {
    let y = H;
    for (const s of series) {
      const v = p.valeurs[s.cle] || 0;
      if (!v) continue;
      const hauteur = ((H - 4) * v) / max;
      y -= hauteur;
      svg.append(el('rect', { x: i * pas + (pas - large) / 2, y, width: large, height: hauteur, class: `fi-svg-barre fi-serie-${s.cle}` }));
    }
  });
  svg.append(el('line', { x1: 0, x2: L, y1: H - 0.5, y2: H - 0.5, class: 'fi-svg-base', 'vector-effect': 'non-scaling-stroke' }));
  const legende = series.length > 1 ? h('ul', { class: 'fi-legende' }, ...series.map((s) => h('li', {}, h('span', { class: `fi-cle fi-serie-${s.cle}`, 'aria-hidden': 'true' }), s.nom))) : null;
  const table = h('table', { class: 'fi-table' },
    h('caption', { class: 'fi-sr' }, titre),
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, enTete), ...(series.length > 1 ? series.map((s) => h('th', { scope: 'col' }, s.nom)) : []), h('th', { scope: 'col' }, series.length > 1 ? 'Total' : series[0].nom))),
    h('tbody', {}, ...points.map((p) => h('tr', {}, h('th', { scope: 'row' }, p.etiquette), ...(series.length > 1 ? series.map((s) => h('td', {}, fmt(p.valeurs[s.cle] || 0))) : []), h('td', {}, fmt(total(p)))))));
  return h('figure', { class: 'fi-graphique', id },
    h('figcaption', {}, h('span', { class: 'fi-graphique-titre' }, titre), h('span', { class: 'fi-graphique-resume' }, resume)),
    // Rien à dessiner : le résumé suffit (un cadre vide ne dit rien de plus).
    vide ? null : h('div', { class: 'fi-graphique-cadre' }, h('span', { class: 'fi-axe-max', 'aria-hidden': 'true' }, fmt(max)), svg),
    !vide && (debut || fin) ? h('div', { class: 'fi-axe', 'aria-hidden': 'true' }, h('span', {}, debut ?? ''), h('span', {}, fin ?? '')) : null,
    vide ? null : legende,
    h('details', { class: 'fi-valeurs' }, h('summary', {}, `Valeurs${NB}: tableau`), h('div', { class: 'fi-table-cadre' }, table)));
}

/** Frise horizontale (répartition d'un total), avec sa liste chiffrée. @param {{id: string, titre: string, parts: {cle: string, nom: string, n: number}[]}} o */
export function frise({ id, titre, parts }) {
  const total = parts.reduce((s, p) => s + p.n, 0), L = 600, H = 22;
  const resume = parts.map((p) => `${p.nom} ${fmt(p.n)}`).join(', ');
  const svg = el('svg', { viewBox: `0 0 ${L} ${H}`, preserveAspectRatio: 'none', class: 'fi-svg fi-svg-frise', role: 'img', 'aria-label': `${titre} : ${resume}.`, focusable: 'false' });
  let x = 0;
  for (const p of parts) { if (!p.n || !total) continue; const w = (L * p.n) / total; svg.append(el('rect', { x, y: 0, width: w, height: H, class: `fi-svg-barre fi-serie-${p.cle}` })); x += w; }
  if (!total) svg.append(el('rect', { x: 0, y: 0, width: L, height: H, class: 'fi-svg-vide' }));
  return h('figure', { class: 'fi-graphique', id }, h('figcaption', {}, h('span', { class: 'fi-graphique-titre' }, titre)), svg,
    h('ul', { class: 'fi-legende fi-legende-chiffree' }, ...parts.map((p) => h('li', {}, h('span', { class: `fi-cle fi-serie-${p.cle}`, 'aria-hidden': 'true' }), `${p.nom}${NB}: `, h('strong', {}, fmt(p.n))))));
}
