// KOTONOHA 2 · salle lofi : les quatre pièces (illustrations SVG originales, créées par nœuds ; les couleurs viennent de variables
// CSS `--sd-*` définies dans detente.css pour le jour et la nuit). Décor seulement : aria-hidden, aucune information portée ici.
const NS = 'http://www.w3.org/2000/svg';
export function s(tag, attrs = {}, ...enfants) {
  const el = document.createElementNS(NS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) el.setAttribute(k, String(v));
  for (const c of enfants.flat()) if (c) el.append(c);
  return el;
}
const rect = (x, y, w, h, cl, extra = {}) => s('rect', { x, y, width: w, height: h, class: cl, ...extra });

/** Fenêtre shoji : ciel, pluie facultative, papier translucide et treillis de bois. */
function shoji(x, y, w, h, { pluie = true, id, ouverte = false } = {}) {
  const clip = s('clipPath', { id: `cl-${id}` }, rect(x, y, w, h));
  const traits = [];
  for (let i = 0; i < 26; i++) { const px = x + 6 + ((i * 53) % Math.max(10, w - 12)), py = y + ((i * 37) % h) - h * 0.3; traits.push(s('line', { x1: px, y1: py, x2: px - 3, y2: py + 16, class: 'sd-goutte', 'data-d': i % 5 })); }
  const gouttes = [];
  if (pluie) for (let i = 0; i < 7; i++) gouttes.push(s('ellipse', { cx: x + 14 + ((i * 41) % (w - 28)), cy: y + 18 + ((i * 29) % (h - 40)), rx: 2, ry: 3.4, class: 'sd-perle' }));
  const treillis = [];
  const cols = ouverte ? 4 : 3, lignes = 4;
  for (let i = 1; i < cols; i++) treillis.push(rect(x + (w / cols) * i - 1.5, y, 3, h, 'sd-bois'));
  for (let j = 1; j < lignes; j++) treillis.push(rect(x, y + (h / lignes) * j - 1.5, w, 3, 'sd-bois'));
  return s('g', { class: 'sd-shoji' },
    s('defs', {}, clip),
    rect(x, y, w, h, 'sd-ciel'),
    s('g', { 'clip-path': `url(#cl-${id})`, class: 'sd-pluie' }, ...traits),
    rect(x, y, w, h, 'sd-papier-fen'),
    ...gouttes,
    ...treillis,
    rect(x - 5, y - 5, w + 10, 7, 'sd-bois-fort'), rect(x - 5, y + h - 2, w + 10, 7, 'sd-bois-fort'), rect(x - 5, y - 5, 7, h + 10, 'sd-bois-fort'), rect(x + w - 2, y - 5, 7, h + 10, 'sd-bois-fort'));
}

/** Lanterne chōchin : halo, corps nervuré, calottes de laque. `echelle` agrandit l'ensemble. */
function lanterne(cx, cy, echelle = 1, fil = 40) {
  const w = 34 * echelle, h = 46 * echelle;
  const nervures = [];
  for (let i = 1; i < 6; i++) nervures.push(s('ellipse', { cx, cy, rx: (w / 2) * Math.sin((i * Math.PI) / 6) * 1, ry: h / 2, class: 'sd-nerv', fill: 'none' }));
  return s('g', { class: 'sd-lanterne' },
    s('line', { x1: cx, y1: cy - h / 2 - fil, x2: cx, y2: cy - h / 2, class: 'sd-fil' }),
    s('circle', { cx, cy, r: h * 1.5, class: 'sd-halo' }),
    s('ellipse', { cx, cy, rx: w / 2, ry: h / 2, class: 'sd-corps' }),
    ...nervures,
    rect(cx - w * 0.3, cy - h / 2 - 3 * echelle, w * 0.6, 6 * echelle, 'sd-laque'), rect(cx - w * 0.3, cy + h / 2 - 3 * echelle, w * 0.6, 6 * echelle, 'sd-laque'),
    s('ellipse', { cx, cy, rx: w * 0.1, ry: h * 0.28, class: 'sd-flamme' }));
}

function tatamis(y, h) {
  const g = [rect(0, y, 800, h, 'sd-tatami')];
  for (let i = 0; i < 5; i++) g.push(rect(i * 190 - 12, y, 6, h, 'sd-lisiere'));
  g.push(rect(0, y, 800, 4, 'sd-plinthe'));
  for (let i = 0; i < 30; i++) g.push(s('line', { x1: 0, y1: y + 10 + i * (h / 30), x2: 800, y2: y + 10 + i * (h / 30), class: 'sd-natte' }));
  return s('g', { class: 'sd-sol' }, ...g);
}
function tasse(x, y, vapeur = true) {
  return s('g', { class: 'sd-tasse' },
    s('ellipse', { cx: x, cy: y + 10, rx: 16, ry: 4, class: 'sd-ombre' }),
    s('path', { d: `M${x - 12} ${y - 8} h24 v6 a12 14 0 0 1 -24 0 z`, class: 'sd-faience' }),
    s('ellipse', { cx: x, cy: y - 8, rx: 12, ry: 3, class: 'sd-the' }),
    vapeur ? s('path', { d: `M${x - 4} ${y - 14} q-5 -9 0 -16 q5 -7 0 -14`, class: 'sd-vapeur', fill: 'none' }) : null,
    vapeur ? s('path', { d: `M${x + 5} ${y - 14} q-5 -9 0 -16 q5 -7 0 -14`, class: 'sd-vapeur v2', fill: 'none' }) : null);
}
function tableBasse(x, y, w) {
  return s('g', { class: 'sd-table' },
    s('ellipse', { cx: x + w / 2, cy: y + 30, rx: w * 0.55, ry: 9, class: 'sd-ombre' }),
    rect(x, y, w, 10, 'sd-bois-fort', { rx: 2 }), rect(x + 10, y + 10, 8, 24, 'sd-bois'), rect(x + w - 18, y + 10, 8, 24, 'sd-bois'));
}
function coussin(x, y, w) { return s('g', { class: 'sd-coussin' }, s('ellipse', { cx: x, cy: y + 4, rx: w / 2, ry: 8, class: 'sd-ombre' }), s('ellipse', { cx: x, cy: y, rx: w / 2, ry: 11, class: 'sd-tissu' }), s('ellipse', { cx: x, cy: y - 2, rx: w / 4, ry: 4, class: 'sd-tissu-2' })); }
function lucioles() { const l = []; for (let i = 0; i < 11; i++) l.push(s('circle', { cx: 60 + ((i * 71) % 690), cy: 40 + ((i * 47) % 190), r: 2.2, class: 'sd-luciole', 'data-d': i % 4 })); return s('g', {}, ...l); }
function noren(x, w) {
  const g = [rect(x - 4, 0, w + 8, 8, 'sd-bois-fort')];
  for (let i = 0; i < 3; i++) g.push(rect(x + (w / 3) * i + 2, 8, w / 3 - 4, 70, 'sd-noren'));
  return s('g', {}, ...g);
}

/** Construit l'illustration d'une pièce. */
export function creerScene(nom) {
  const svg = s('svg', { class: `sd-svg sd-svg-${nom}`, viewBox: '0 0 800 300', preserveAspectRatio: 'xMidYMid slice', 'aria-hidden': 'true', focusable: 'false' });
  svg.append(rect(0, 0, 800, 300, 'sd-mur'));
  if (nom === 'soir') {
    svg.append(shoji(70, 40, 210, 150, { id: 'so', pluie: true }), noren(540, 130), lanterne(430, 95, 1.1, 60), tatamis(210, 90), tableBasse(300, 214, 150), tasse(360, 212), coussin(250, 252, 70), coussin(520, 262, 80));
  } else if (nom === 'fenetre') {
    svg.append(shoji(180, 24, 440, 190, { id: 'fe', pluie: true, ouverte: true }), s('g', {}, rect(150, 214, 500, 14, 'sd-bois-fort')), lanterne(110, 100, 0.8, 70), tatamis(228, 72), tasse(560, 214, true), s('path', { d: 'M690 228 q-12 -40 -26 -56 q18 6 26 56 z M700 228 q8 -44 28 -62 q-8 28 -28 62 z', class: 'sd-feuille' }));
  } else if (nom === 'lanterne') {
    svg.append(noren(60, 160), noren(600, 140), lanterne(400, 140, 2.4, 100), tatamis(250, 50), lucioles());
  } else {
    svg.append(shoji(560, 30, 170, 120, { id: 'ta', pluie: false }), tatamis(120, 180), tableBasse(260, 170, 260), tasse(340, 168), tasse(430, 172), coussin(200, 230, 90), coussin(600, 236, 90), lanterne(130, 70, 0.9, 50));
  }
  return svg;
}
