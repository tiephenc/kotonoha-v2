// KOTONOHA 2 · la carte peinte du Japon : contours réels (latitude, longitude) projetés, mer lavée à l'indigo, îles en aplat avec liséré
// d'encre, vagues, montagnes, itinéraire de Tokyo à Sapporo, pastilles numérotées des 14 destinations, lanterne du voyageur.
// Reprend le dessin 2D stylisé de la V1 (silhouette des îles, itinéraire, repères) en le calant sur la géographie réelle. Aucune image,
// aucun style en ligne : tout est SVG créé par nœuds, couleurs par classes (voyage.css), jour et nuit.
import { s, depuisMarkup } from './svg-aide.js';
import { ILES, LIAISONS } from './voyage-donnees.js';
import { REPERES, REPERE_DE } from './voyage-souvenirs.js';

export const LON0 = 129.0, LAT0 = 45.9, SX = 60, SY = 74, MARGE = 20;
export const LARGEUR = 1040, HAUTEUR = 1140;
/** Projection [latitude, longitude] -> [x, y] de la carte. */
export const projeter = (lat, lon) => [Number(((lon - LON0) * SX + MARGE).toFixed(1)), Number(((LAT0 - lat) * SY + MARGE).toFixed(1))];

/**
 * Écarte des pastilles pour qu'aucune ne chevauche sa voisine (centres à `min` au moins), en les rappelant doucement vers leur point réel.
 * Déterministe. @param {[number, number][]} pts @returns {[number, number][]}
 */
export function ecarter(pts, { min = 54, tours = 120, rappel = 0.04, bornes = [40, 40, LARGEUR - 40, HAUTEUR - 40] } = {}) {
  const p = pts.map(([x, y]) => [x, y]);
  for (let t = 0; t < tours; t++) {
    for (let i = 0; i < p.length; i++) {
      for (let j = i + 1; j < p.length; j++) {
        let dx = p[j][0] - p[i][0], dy = p[j][1] - p[i][1], d = Math.hypot(dx, dy);
        if (d >= min) continue;
        if (d < 0.01) { dx = Math.cos(i * 2.4 + j); dy = Math.sin(i * 2.4 + j); d = 1; }
        const m = (min - d) / 2, ux = dx / d, uy = dy / d;
        p[i][0] -= ux * m; p[i][1] -= uy * m; p[j][0] += ux * m; p[j][1] += uy * m;
      }
    }
    for (let i = 0; i < p.length; i++) {
      p[i][0] += (pts[i][0] - p[i][0]) * rappel; p[i][1] += (pts[i][1] - p[i][1]) * rappel;
      p[i][0] = Math.min(bornes[2], Math.max(bornes[0], p[i][0])); p[i][1] = Math.min(bornes[3], Math.max(bornes[1], p[i][1]));
    }
  }
  return p.map(([x, y]) => [Number(x.toFixed(1)), Number(y.toFixed(1))]);
}

const contour = (poly) => `M${poly.map(([a, b]) => projeter(a, b).join(' ')).join(' L')} Z`;
const dansPoly = (x, y, poly) => { let dedans = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i], [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans; } return dedans; };
const polysXY = Object.values(ILES).map((poly) => poly.map(([a, b]) => projeter(a, b)));
const surTerre = (x, y, marge = 0) => polysXY.some((p) => dansPoly(x, y, p) || (marge && [[marge, 0], [-marge, 0], [0, marge], [0, -marge]].some(([a, b]) => dansPoly(x + a, y + b, p))));

/** Vagues : petits arcs semés sur la mer à pas régulier, sans toucher la terre ni les cartouches. Calculé une fois. */
const VAGUES = (() => {
  const out = [];
  for (let y = 80, r = 0; y < HAUTEUR - 60; y += 58, r++) {
    for (let x = 60 + (r % 2) * 36; x < LARGEUR - 60; x += 72) {
      const jx = x + ((r * 37 + x) % 23) - 11, jy = y + ((x * 13 + r * 7) % 17) - 8;
      if (surTerre(jx, jy, 34)) continue;
      if (jx < 330 && jy < 290) continue;            // cartouche du titre
      if (jx > 770 && jy > 960) continue;            // rose des vents
      out.push([jx, jy]);
    }
  }
  return out;
})();
/** Montagnes : [lat, lon, taille]. Alpes japonaises, épine dorsale du Tōhoku, Fuji au centre. */
const MONTS = [[36.4, 137.7, 1], [36.0, 137.9, 1], [35.7, 137.6, 0.9], [36.9, 137.6, 0.9], [37.5, 139.6, 0.8], [38.6, 140.2, 0.8], [39.7, 140.9, 0.8], [40.5, 140.8, 0.7], [43.5, 142.9, 0.9], [43.0, 143.3, 0.8], [33.0, 131.1, 0.7], [32.3, 130.9, 0.7], [34.6, 133.4, 0.5], [35.4, 134.0, 0.6]];
const FUJI = [35.36, 138.73];

const trajet = (a, b) => LIAISONS.find((r) => (r.a === a && r.b === b) || (r.a === b && r.b === a));
/** Tracé d'une étape à la suivante : liaison réelle quand elle existe, sinon courbe d'encre légèrement arquée. */
function cheminEntre(A, B) {
  const p1 = projeter(A.lat, A.lon), p2 = projeter(B.lat, B.lon);
  const r = trajet(A.id, B.id);
  if (r) {
    let pts = r.seg.flatMap(([, ps]) => ps).map(([la, lo]) => projeter(la, lo));
    if (r.a === B.id) pts = pts.reverse();
    const uniques = pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
    return { d: `M${uniques.map((p) => p.join(' ')).join(' L')}`, reel: true, mode: r.seg[0][0], texte: r.t };
  }
  const mx = (p1[0] + p2[0]) / 2, my = (p1[1] + p2[1]) / 2, dx = p2[0] - p1[0], dy = p2[1] - p1[1], n = Math.hypot(dx, dy) || 1;
  const bomb = Math.min(60, n * 0.18);
  return { d: `M${p1.join(' ')} Q${(mx - (dy / n) * bomb).toFixed(1)} ${(my + (dx / n) * bomb).toFixed(1)} ${p2.join(' ')}`, reel: false, mode: 'train', texte: '' };
}
export const liaisonEntre = (A, B) => { const c = cheminEntre(A, B); return { reel: c.reel, mode: c.mode, texte: c.texte }; };

/**
 * @param {{etapes: ReturnType<import('./voyage-progression.js').etapes>, ici: string|null, selection: string|null, surChoix: (id: string) => void}} o
 * @returns {{element: SVGElement, placerLanterne: (id: string, anime?: boolean) => void}}
 */
export function carteJapon({ etapes, ici, selection, surChoix }) {
  const lieux = etapes.map((e) => e.lieu);
  const vrais = lieux.map((l) => projeter(l.lat, l.lon));
  const bulles = ecarter(vrais);
  const svg = s('svg', { viewBox: `0 0 ${LARGEUR} ${HAUTEUR}`, class: 'carte-japon', role: 'img', focusable: 'false',
    'aria-label': 'Carte peinte du Japon : itinéraire de Tokyo à Sapporo en quatorze étapes. La liste des étapes se trouve dans le carnet de route.' });
  const defs = s('defs', {},
    s('filter', { id: 'cj-pinceau', x: '-3%', y: '-3%', width: '106%', height: '106%' },
      s('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.035', numOctaves: '2', seed: '7', result: 'b' }),
      s('feDisplacementMap', { in: 'SourceGraphic', in2: 'b', scale: '7', xChannelSelector: 'R', yChannelSelector: 'G' })),
    s('filter', { id: 'cj-lavis', x: '-5%', y: '-5%', width: '110%', height: '110%' },
      s('feTurbulence', { type: 'fractalNoise', baseFrequency: '0.012 0.02', numOctaves: '3', seed: '3', result: 'n' }),
      s('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 .5 -.12', result: 'a' }),
      s('feComposite', { in: 'a', in2: 'SourceGraphic', operator: 'in' })));
  svg.append(defs);

  // Mer : lavis d'indigo sur le washi, double cadre.
  svg.append(s('rect', { class: 'cj-mer', x: 0, y: 0, width: LARGEUR, height: HAUTEUR, rx: 6 }),
    s('rect', { class: 'cj-lavis', x: 0, y: 0, width: LARGEUR, height: HAUTEUR, rx: 6, filter: 'url(#cj-lavis)' }),
    s('rect', { class: 'cj-cadre', x: 10, y: 10, width: LARGEUR - 20, height: HAUTEUR - 20, rx: 3 }),
    s('rect', { class: 'cj-cadre cj-cadre-fin', x: 17, y: 17, width: LARGEUR - 34, height: HAUTEUR - 34, rx: 2 }));
  svg.append(s('g', { class: 'cj-vagues' }, VAGUES.map(([x, y]) => s('path', { d: `M${x - 14} ${y} q7 -9 14 0 t14 0` }))));

  // Terre : ombre portée décalée, aplat, liséré d'encre au pinceau.
  const iles = Object.values(ILES).map(contour);
  svg.append(s('g', { class: 'cj-terre-ombre', transform: 'translate(7 9)' }, iles.map((d) => s('path', { d }))),
    s('g', { class: 'cj-terre', filter: 'url(#cj-pinceau)' }, iles.map((d) => s('path', { d }))),
    s('g', { class: 'cj-lavis-terre' }, iles.map((d) => s('path', { d }))));

  // Reliefs.
  const monts = s('g', { class: 'cj-monts' });
  for (const [la, lo, t] of MONTS) { const [x, y] = projeter(la, lo), w = 22 * t, h = 17 * t; monts.append(s('path', { d: `M${x - w} ${y + h / 2} L${x - w * 0.2} ${y - h} L${x + w * 0.1} ${y - h * 0.3} L${x + w * 0.4} ${y - h * 0.7} L${x + w} ${y + h / 2}` })); }
  const [fx, fy] = projeter(...FUJI);
  monts.append(s('path', { class: 'cj-fuji', d: `M${fx - 34} ${fy + 12} L${fx - 8} ${fy - 26} Q${fx} ${fy - 31} ${fx + 8} ${fy - 26} L${fx + 34} ${fy + 12} Z` }), s('path', { class: 'cj-neige', d: `M${fx - 12} ${fy - 18} L${fx - 8} ${fy - 26} Q${fx} ${fy - 31} ${fx + 8} ${fy - 26} L${fx + 12} ${fy - 18} L${fx + 6} ${fy - 21} L${fx} ${fy - 16} L${fx - 6} ${fy - 21} Z` }));
  svg.append(monts);

  // Itinéraire : chaque étape vers la suivante. Parcouru = encre garance pleine ; en cours = pointillé garance ; à venir = tireté pâle.
  const chemins = s('g', { class: 'cj-chemin' });
  for (let i = 0; i < lieux.length - 1; i++) {
    const c = cheminEntre(lieux[i], lieux[i + 1]);
    const etat = etapes[i + 1].atteinte ? 'fait' : etapes[i].atteinte ? 'en-cours' : 'loin';
    chemins.append(s('path', { class: `cj-leg cj-leg-${etat} cj-mode-${c.mode}`, d: c.d, fill: 'none' }));
  }
  svg.append(chemins);

  // Repères de monuments, discrets, à côté de chaque destination atteinte.
  const reperes = s('g', { class: 'cj-reperes' });
  lieux.forEach((l, i) => { if (!etapes[i].atteinte || !REPERE_DE[l.id]) return; const [x, y] = vrais[i]; const g = s('g', { transform: `translate(${(x + 26).toFixed(0)} ${(y - 6).toFixed(0)}) scale(1.5)` }); g.append(depuisMarkup(REPERES[REPERE_DE[l.id]])); reperes.append(g); });
  svg.append(reperes);

  // Pastilles : point réel, filet, pastille numérotée (écartée de ses voisines).
  const pastilles = s('g', { class: 'cj-pastilles' });
  etapes.forEach((e, i) => {
    const [vx, vy] = vrais[i], [bx, by] = bulles[i], sel = selection === e.lieu.id;
    const g = s('g', { class: `cj-pastille cj-${e.etat}${sel ? ' cj-sel' : ''}`, 'data-id': e.lieu.id, on: { click: () => surChoix(e.lieu.id) } });
    if (Math.hypot(bx - vx, by - vy) > 6) g.append(s('line', { class: 'cj-filet', x1: vx, y1: vy, x2: bx, y2: by }));
    if (e.etat === 'suivante') g.append(s('circle', { class: 'cj-anneau', cx: bx, cy: by, r: 35 }));
    g.append(s('circle', { class: 'cj-vrai', cx: vx, cy: vy, r: 5 }),
      s('circle', { class: 'cj-disque', cx: bx, cy: by, r: sel ? 27 : 24 }),
      s('text', { class: 'cj-num', x: bx, y: by + 8, 'text-anchor': 'middle' }, String(i + 1)));
    if (sel) g.append(s('text', { class: 'cj-nom', x: bx, y: by - 36, 'text-anchor': 'middle' }, e.lieu.name));
    pastilles.append(g);
  });
  svg.append(pastilles);

  // Cartouche du titre (plaque de bois) et rose des vents.
  svg.append(s('g', { class: 'cj-cartouche', transform: 'translate(46 46)' },
    s('rect', { class: 'cj-plaque', width: 270, height: 196, rx: 4 }),
    s('rect', { class: 'cj-plaque-filet', x: 8, y: 8, width: 254, height: 180, rx: 2 }),
    s('text', { class: 'cj-titre', x: 135, y: 88, 'text-anchor': 'middle', lang: 'ja' }, '旅の地図'),
    s('text', { class: 'cj-sous-titre', x: 135, y: 128, 'text-anchor': 'middle' }, 'Carnet de route'),
    s('text', { class: 'cj-sous-titre cj-petit', x: 135, y: 158, 'text-anchor': 'middle' }, 'de Tokyo à Sapporo')));
  svg.append(s('g', { class: 'cj-rose', transform: 'translate(890 1040)' },
    s('circle', { r: 62, class: 'cj-rose-cercle' }),
    s('path', { d: 'M0 -56 L10 -10 L56 0 L10 10 L0 56 L-10 10 L-56 0 L-10 -10 Z' }),
    s('path', { class: 'cj-rose-nord', d: 'M0 -56 L10 -10 L-10 -10 Z' }),
    s('text', { class: 'cj-rose-n', x: 0, y: -70, 'text-anchor': 'middle' }, 'N')));

  // Lanterne du voyageur.
  const lanterne = s('g', { class: 'cj-lanterne' },
    s('ellipse', { class: 'cj-halo', cx: 0, cy: -10, rx: 24, ry: 28 }),
    s('path', { class: 'cj-l-cap', d: 'M-7 -30 h14 v4 h-14 Z M-7 -2 h14 v4 h-14 Z' }),
    s('rect', { class: 'cj-l-corps', x: -9, y: -27, width: 18, height: 26, rx: 8 }),
    s('path', { class: 'cj-l-trait', d: 'M-8 -20 h16 M-8 -8 h16' }));
  svg.append(lanterne);
  const placerLanterne = (id, anime = false) => {
    const i = lieux.findIndex((l) => l.id === id); if (i < 0) return;
    const [bx, by] = bulles[i];
    lanterne.classList.toggle('cj-lanterne-anime', anime);
    lanterne.style.setProperty('transform', `translate(${bx}px, ${by - 30}px)`);
  };
  if (ici) placerLanterne(ici, false);
  return { element: svg, placerLanterne };
}
