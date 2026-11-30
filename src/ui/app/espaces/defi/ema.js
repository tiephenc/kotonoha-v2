// KOTONOHA 2 · espace Défi du jour : la tablette votive (ema) du jour. Illustration originale en SVG, construite par nœuds
// (couleurs et traits dans defi.css, aucun style en ligne). Les petits ronds du bas comptent les questions faites ; le texte
// de la légende dit la même chose (rien n'est porté par la forme seule).
import { h } from '../../dom.js';

const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}, ...enfants) => {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
  for (const c of enfants.flat()) if (c != null) el.append(c);
  return el;
};

/** @param {{date: string, faites: number, total: number}} o @returns {HTMLElement} figure */
export function emaTablette({ date, faites, total }) {
  const rond = Math.min(total, 10);
  const pas = rond > 1 ? 120 / (rond - 1) : 0;
  const ronds = Array.from({ length: rond }, (_, i) => s('circle', { cx: rond > 1 ? 40 + i * pas : 100, cy: 176, r: 5, class: i < faites ? 'em-rond em-rond-plein' : 'em-rond' }));
  const svg = s('svg', { viewBox: '0 0 200 210', class: 'em-svg', 'aria-hidden': 'true', focusable: 'false' },
    s('path', { d: 'M100 8 C80 8 60 16 60 30', class: 'em-corde' }), s('path', { d: 'M100 8 C120 8 140 16 140 30', class: 'em-corde' }),
    s('circle', { cx: 100, cy: 8, r: 4, class: 'em-noeud' }),
    s('path', { d: 'M100 24 L184 52 L184 198 L16 198 L16 52 Z', class: 'em-bois' }),
    s('path', { d: 'M100 24 L184 52 L184 198 L16 198 L16 52 Z', class: 'em-bord' }),
    s('line', { x1: 30, y1: 70, x2: 170, y2: 70, class: 'em-veine' }), s('line', { x1: 30, y1: 190, x2: 170, y2: 190, class: 'em-veine' }),
    s('text', { x: 100, y: 134, 'text-anchor': 'middle', class: 'em-kanji', lang: 'ja' }, '今日'),
    s('line', { x1: 50, y1: 148, x2: 150, y2: 148, class: 'em-trait' }),
    ...ronds);
  return h('figure', { class: 'em-figure' }, svg, h('figcaption', {}, h('span', { class: 'em-date' }, date), h('span', { class: 'em-compte' }, total ? `${faites} sur ${total} faites` : 'Pas encore de série')));
}
