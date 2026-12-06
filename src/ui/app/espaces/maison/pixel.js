// KOTONOHA 2 · pixel art de la maison et des échoppes : une image est une liste de lignes de caractères, un caractère par pixel
// (« . » transparent). Une seule palette, celle de la maison lofi de Détente (orange, olive, sable, crème, vert forêt) et quelques
// teintes de complément. Rendu en SVG (rects fusionnés par plages, bords nets) ou sur un canvas. Aucun style en ligne.
const NS = 'http://www.w3.org/2000/svg';

/** Palette : caractère -> couleur. */
export const PALETTE = Object.freeze({
  K: '#283618', k: '#160C0A', R: '#BC6C25', r: '#8E4A16', O: '#DDA15E', C: '#FEFAE0', G: '#606C38', g: '#8A9A5B',
  W: '#FFFFFF', w: '#E9E2CF', B: '#2C4A7E', b: '#7FA7C9', Y: '#E9C46A', y: '#B8862B', P: '#E8A0A8', p: '#C46A78',
  N: '#6B4226', n: '#9C6B3F', S: '#8C8C8C', s: '#C9C2B5', L: '#2F2A26', V: '#5B3A6E', E: '#3E6B48', e: '#8DB36B',
  X: '#A3302A', x: '#D9584F', F: '#F2C9A0', f: '#C98E62', d: '#8D5A3B', T: '#4A3B30', t: '#7A6A5A', U: '#3B6E8C', u: '#A8D0DC',
  // toit de Tokyo : néons, nuit urbaine, béton
  h: '#E8467C', j: '#4FD8E8', m: '#7B5CD6', v: '#1E1A33', c: '#FFE8A3', o: '#3A3F4A', l: '#5E6470',
});

/** Largeur et hauteur d'une image. @param {string[]} img */
export const taille = (img) => ({ w: Math.max(0, ...img.map((l) => l.length)), h: img.length });

/**
 * Plages de couleur d'une image (une par suite de pixels identiques sur une ligne).
 * @param {string[]} img @param {Record<string, string>} [remplace] caractère -> autre caractère (teinte d'un modèle)
 * @returns {{x: number, y: number, w: number, c: string}[]}
 */
export function plages(img, remplace = {}) {
  const out = [];
  img.forEach((ligne, y) => {
    let x = 0;
    while (x < ligne.length) {
      const ch = remplace[ligne[x]] ?? ligne[x];
      let w = 1;
      while (x + w < ligne.length && (remplace[ligne[x + w]] ?? ligne[x + w]) === ch) w++;
      if (ch !== '.' && ch !== ' ' && PALETTE[ch]) out.push({ x, y, w, c: PALETTE[ch] });
      x += w;
    }
  });
  return out;
}

/** Superpose des calques de même taille (un « . » laisse voir le calque du dessous). @param {string[][]} calques */
export function superposer(...calques) {
  const cs = calques.filter(Boolean), h = Math.max(0, ...cs.map((c) => c.length)), w = Math.max(0, ...cs.map((c) => taille(c).w));
  return Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => {
    let ch = '.';
    for (const c of cs) { const v = c[y]?.[x]; if (v && v !== '.' && v !== ' ') ch = v; }
    return ch;
  }).join(''));
}

/** Remplace des caractères d'une image (teinte). @param {string[]} img @param {Record<string, string>} r */
export const teinter = (img, r) => img.map((l) => [...l].map((ch) => r[ch] ?? ch).join(''));

/**
 * Image en SVG, décorative par défaut (aria-hidden). `titre` en fait une image nommée.
 * @param {string[]} img @param {{classe?: string, titre?: string|null, remplace?: Record<string, string>}} [o]
 */
export function svgPixel(img, { classe = 'px-img', titre = null, remplace = {} } = {}) {
  const { w, h } = taille(img);
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('viewBox', `0 0 ${w} ${h}`);
  svg.setAttribute('class', classe);
  svg.setAttribute('shape-rendering', 'crispEdges');
  if (titre) { svg.setAttribute('role', 'img'); const t = document.createElementNS(NS, 'title'); t.textContent = titre; svg.append(t); }
  else svg.setAttribute('aria-hidden', 'true');
  for (const p of plages(img, remplace)) {
    const r = document.createElementNS(NS, 'rect');
    r.setAttribute('x', String(p.x)); r.setAttribute('y', String(p.y)); r.setAttribute('width', String(p.w)); r.setAttribute('height', '1'); r.setAttribute('fill', p.c);
    svg.append(r);
  }
  return svg;
}

/**
 * Dessine une image sur un canvas, à l'échelle `e` (pixels du canvas par pixel de l'image), avec un assombrissement facultatif.
 * @param {CanvasRenderingContext2D} g @param {string[]} img @param {number} x @param {number} y
 * @param {{e?: number, remplace?: Record<string, string>, teinte?: (c: string) => string}} [o]
 */
export function peindre(g, img, x, y, { e = 1, remplace = {}, teinte = (c) => c } = {}) {
  for (const p of plages(img, remplace)) { g.fillStyle = teinte(p.c); g.fillRect(Math.round(x + p.x * e), Math.round(y + p.y * e), p.w * e, e); }
}
