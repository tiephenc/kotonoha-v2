// KOTONOHA 2 · ce qui donne de la profondeur aux escales, pour toutes à la fois : la brume de l'horizon, les branches de la saison
// qui cadrent l'image (cerisier, érable, pin, branche chargée de neige), la guirlande de lanternes des lieux de fête, une allée
// (dalles, marches de pierre, pas japonais, chemin de terre, traces dans le sable ou la neige), la bordure du sol (haie,
// garde-corps, parapet, hautes herbes, congères) et des promeneurs qui passent lentement. Dessins originaux, sans clignotement.
import { W } from './geometrie.js';
import { mix, hash, bruit, trame, motif } from './rendu.js';
import { R, halo, nuitOuSoir, FEUILLAGE, houppier, horizon } from './decor.js';

const SOL_Y = 152;
/** Le milieu de l'allée : vers le monument. */
const CENTRE = { kamakura: 226, hakone: 150, miyajima: 192, kanazawa: 220 };
const ALLEE = { kamakura: 'dalles', nikko: 'dalles', kyoto: 'marches', nara: 'terre', osaka: 'dalles', kanazawa: 'pas', kumano: 'marches', hiroshima: 'terre', miyajima: 'traces', hakodate: 'terre', sapporo: 'traces' };
const BORD = { kamakura: 'haie', hakone: 'garde', nikko: 'parapet', kyoto: 'haie', nara: 'herbes', osaka: 'parapet', kanazawa: 'herbes', kumano: 'herbes', hiroshima: 'parapet', matsushima: 'garde', hakodate: 'garde', sapporo: 'neige' };
/** Les lieux de fête, où une guirlande de lanternes traverse le ciel. */
const FETE = new Set(['kamakura', 'kyoto', 'osaka', 'nara', 'kanazawa', 'hiroshima', 'sapporo']);
/** Les lieux où une branche ne peut pas entrer par la gauche (elle cacherait le monument). */
const SANS_GAUCHE = new Set(['sapporo']);

/** Les lanternes de la guirlande : [x, y]. */
export function guirlande(lieu) {
  if (!FETE.has(lieu)) return [];
  const out = [];
  for (let x = 92; x <= 292; x += 20) { const u = (x - 82) / 220; out.push([x, Math.round(8 + Math.sin(u * Math.PI) * 10)]); }
  return out;
}

/** Couche fixe, par-dessus le paysage : brume, branches, guirlande. */
export function atmosphere(gg, lieu, m, sa) {
  const nuit = nuitOuSoir(m), hz = horizon(m);
  // la brume de l'horizon, qui sépare le lointain du sol
  const brume = mix(hz, '#FFFFFF', nuit ? 0 : 0.45);
  for (let y = 112; y < SOL_Y; y++) { const u = (y - 112) / 40; gg.globalAlpha = (nuit ? 0.12 : 0.22) * u * u; R(gg, 0, y, W, 1, brume); }
  gg.globalAlpha = 1;
  // les branches de la saison, au premier plan
  const tons = sa === 'ete' ? FEUILLAGE.ete : FEUILLAGE[sa], tronc = nuit ? '#1A1418' : '#3A2A1E';
  const branche = (cote) => {
    const X = (x) => (cote < 0 ? x : W - 1 - x);
    for (let i = 0; i < 78; i++) { const y = 4 + i * 0.32 + Math.sin(i * 0.15) * 2, e = Math.max(1, 4 - i / 22); R(gg, X(i) - (cote < 0 ? 0 : 1), y, 1, e, tronc); }
    for (let i = 0; i < 30; i++) R(gg, X(30 + i * 0.6), 13 + i * 0.7, 1, 1.5, tronc);
    for (const [x, y, rx, ry, gr] of [[10, 4, 18, 8, 1], [40, 14, 16, 7, 7], [66, 26, 13, 6, 13], [44, 34, 9, 5, 19]]) houppier(gg, X(x), y, rx, ry, sa === 'hiver' ? ['#FFFFFF', '#E8EEF4', '#5E6E5A', '#2F4A32'] : tons, gr + (cote > 0 ? 40 : 0), 6);
    if (sa === 'printemps' || sa === 'automne') for (let k = 0; k < 6; k++) R(gg, X(20 + bruit(k + (cote > 0 ? 9 : 0)) * 60), 30 + bruit(k + 4) * 24, 2, 1, tons[1]);
  };
  if (!SANS_GAUCHE.has(lieu)) branche(-1);
  branche(1);
  // la guirlande de lanternes, d'un poteau à l'autre
  const G = guirlande(lieu);
  if (G.length) {
    for (let x = 82; x <= 302; x++) { const u = (x - 82) / 220; R(gg, x, 6 + Math.sin(u * Math.PI) * 10, 1, 1, nuit ? '#2A2430' : '#4A4040'); }
    G.forEach(([x, y], k) => {
      const c = k % 2 ? '#F4F0E8' : '#D9482E';
      R(gg, x, y, 1, 3, '#2A2430'); R(gg, x - 3, y + 3, 7, 1, '#2A2430'); R(gg, x - 4, y + 4, 9, 9, nuit ? mix(c, '#FFD98A', 0.45) : c); R(gg, x - 3, y + 4, 7, 9, nuit ? mix(c, '#FFF0C0', 0.5) : c);
      R(gg, x - 4, y + 7, 9, 1, nuit ? '#A85A2A' : '#2A2430'); R(gg, x - 4, y + 10, 9, 1, nuit ? '#A85A2A' : '#2A2430'); R(gg, x - 3, y + 13, 7, 1, '#2A2430');
    });
  }
}

/** Le sol de l'escale : l'allée et la bordure. Peint dans le fond, une fois. */
export function decorSol(g, lieu, m, sa) {
  const nuit = nuitOuSoir(m), cx = CENTRE[lieu] ?? 192, a = ALLEE[lieu];
  const bord = (u) => 18 + u * 64;
  const milieu = (u) => cx + (192 - cx) * u * 0.4;
  if (a === 'dalles' || a === 'marches' || a === 'terre') {
    motif(g, 0, SOL_Y + 2, W, 216 - SOL_Y - 2, (px, py) => {
      const u = (py - SOL_Y) / 64, l = bord(u) + (a === 'terre' ? Math.sin(py * 0.7) * 2 : 0), dx = px - milieu(u);
      if (Math.abs(dx) > l) return null;
      if (Math.abs(dx) > l - 1.5) return a === 'terre' ? null : '#6E6A64';
      if (a === 'terre') return trame(['#C8AA80', '#B89A70', '#A88A60'], u, px, py);
      const v = Math.sqrt(u) * (a === 'marches' ? 9 : 13), f = v - Math.floor(v), row = Math.floor(v);
      if (a === 'marches') return f < 0.22 ? '#6E6A64' : hash(px >> 2, row) > 0.86 ? '#6E8E4A' : trame(['#B8B2A6', '#A8A49A'], f, px, py);
      const c = (dx / l + 1) * 3 + (row % 2) * 0.5, fc = c - Math.floor(c);
      if (f < 0.1 || fc < 0.06) return '#7A766E';
      return hash(Math.floor(c), row) > 0.5 ? '#B8B2A6' : '#ABA597';
    });
  } else if (a === 'pas') {
    for (let k = 0; k < 6; k++) { const u = (k + 0.5) / 6, y = SOL_Y + u * u * 60 + 4, x = milieu(u) + (k % 2 ? 12 : -12) * (0.5 + u), rx = 6 + u * 14, ry = 2 + u * 5; g.fillStyle = '#6E6A64'; g.beginPath(); g.ellipse(x, y + 1, rx, ry, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = '#A8A49A'; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); R(g, x - rx * 0.4, y - ry * 0.4, rx * 0.5, 1, '#C9C2B5'); }
  } else if (a === 'traces') {
    for (let k = 0; k < 14; k++) { const u = k / 14, y = SOL_Y + 4 + u * u * 58, x = milieu(u) + (k % 2 ? 4 : -4) * (1 + u * 2), s = 1 + u * 2; R(g, x, y, s * 2, s, lieu === 'sapporo' ? '#B8C4D4' : '#C8B48C'); R(g, x + s * 0.4, y - s, s, s * 0.7, lieu === 'sapporo' ? '#C9D4E0' : '#D4C09A'); }
  }
  // la bordure, là où le sol rejoint le paysage
  const b = BORD[lieu];
  if (b === 'haie') for (let x = 60; x < W; x += 13) { if (Math.abs(x - cx) < 30) continue; houppier(g, x, SOL_Y - 2, 8, 4, sa === 'hiver' ? ['#FFFFFF', '#DDE6EE', '#4B6E2E', '#2F4A22'] : FEUILLAGE.ete, x, 4); }
  if (b === 'garde' || b === 'parapet') {
    const bois = b === 'garde', c1 = bois ? '#8A5A36' : '#A8A49A', c2 = bois ? '#5C3A24' : '#7A766E';
    R(g, 58, SOL_Y - 14, W - 58, 2, c1); R(g, 58, SOL_Y - 12, W - 58, 1, c2); if (bois) { R(g, 58, SOL_Y - 7, W - 58, 2, c1); }
    for (let x = 64; x < W; x += bois ? 24 : 32) { R(g, x, SOL_Y - 18, bois ? 3 : 5, 18, c1); R(g, x + (bois ? 2 : 4), SOL_Y - 18, 1, 18, c2); if (!bois) R(g, x - 1, SOL_Y - 20, 7, 2, '#C9C2B5'); }
  }
  if (b === 'herbes') for (let x = 58; x < W; x += 3) { const h = 3 + hash(x, 3) * 8, c = sa === 'automne' ? (hash(x, 5) > 0.5 ? '#C8A86A' : '#A88A50') : sa === 'hiver' ? '#C9C2B5' : (hash(x, 5) > 0.5 ? '#6E9440' : '#4B6E2E'); R(g, x, SOL_Y + 1 - h, 1, h, c); if (sa === 'automne' && hash(x, 7) > 0.85) R(g, x - 1, SOL_Y - h - 2, 3, 3, '#E8DCC0'); if (sa === 'ete' && hash(x, 9) > 0.93) R(g, x, SOL_Y - h - 1, 2, 2, '#F2B2C3'); }
  if (b === 'neige') for (let x = 56; x < W; x += 2) { const h = 3 + Math.sin(x * 0.09) * 2 + hash(x, 2) * 2; R(g, x, SOL_Y + 1 - h, 2, h, '#FFFFFF'); R(g, x, SOL_Y, 2, 1, '#C9D4E0'); }
  void nuit;
}

// ——— Les promeneurs ———
const MARCHEURS = [
  { v: 7, d: 1, y: 160, sorte: 'ombrelle', off: 40 },
  { v: 5, d: -1, y: 164, sorte: 'canne', off: 210 },
  { v: 9, d: 1, y: 168, sorte: 'enfant', off: 300 },
  { v: 6, d: -1, y: 158, sorte: 'couple', off: 120 },
];
/** Où sont les promeneurs à l'instant `t` (secondes). */
export function promeneurs(t) {
  return MARCHEURS.map((p) => {
    const course = W + 60, u = ((t || 0) * p.v + p.off) % course, x = p.d > 0 ? u - 30 : W + 30 - u;
    return { ...p, x, pas: Math.floor((t || 0) * 3 + p.off) % 2 };
  });
}
const HABITS = { printemps: ['#F2B2C3', '#5B3A6E', '#8EA0E0'], ete: ['#F4F0E8', '#2C4A7E', '#E9C46A'], automne: ['#A83A26', '#6E5A48', '#C8A86A'], hiver: ['#2A2E3A', '#6E2A22', '#4E5E7A'] };
function marcheur(g, p, sa, nuit) {
  const [c1, c2, c3] = HABITS[sa] ?? HABITS.ete, x = Math.round(p.x), b = p.y, j = p.pas;
  const corps = (dx, h, habit, peau = '#E2B48C', cheveux = '#2A2420') => {
    R(g, x + dx - 1 + j, b - 4, 1, 4, '#2A2430'); R(g, x + dx + 2 - j, b - 4, 1, 4, '#2A2430');
    R(g, x + dx - 2, b - h, 6, h - 4, habit); R(g, x + dx - 1, b - h - 4, 4, 4, peau); R(g, x + dx - 1, b - h - 5, 4, 2, cheveux);
  };
  if (p.sorte === 'ombrelle') { corps(0, 16, c1); R(g, x + 1, b - 10, 4, 1, '#E9C46A'); if (!nuit) { R(g, x - 6, b - 25, 14, 2, '#D9482E'); R(g, x - 4, b - 27, 10, 2, '#D9482E'); R(g, x + 1, b - 23, 1, 4, '#5C3A24'); } }
  if (p.sorte === 'canne') { corps(0, 15, c2, '#E2B48C', '#C8C4BC'); R(g, x + (p.d > 0 ? 5 : -3), b - 10, 1, 10, '#5C3A24'); }
  if (p.sorte === 'enfant') { corps(0, 11, c3); R(g, x + 4, b - 22, 5, 5, '#D9482E'); R(g, x + 6, b - 17, 1, 8, '#C9C2B5'); }
  if (p.sorte === 'couple') { corps(-3, 16, c2); corps(4, 15, c1, '#E2B48C', '#3A2A1E'); }
  if (nuit) { const lx = x + (p.d > 0 ? 6 : -5); R(g, lx, b - 12, 1, 3, '#2A2430'); R(g, lx - 1, b - 9, 3, 4, '#FFD98A'); }
}
/** Les promeneurs, sous l'éclairage de la scène. */
export function dessinerPromeneurs(g, lieu, m, sa, t) {
  const nuit = nuitOuSoir(m);
  for (const p of promeneurs(t)) { if (lieu === 'sapporo' && p.sorte === 'ombrelle') p.sorte = 'canne'; marcheur(g, p, lieu === 'sapporo' ? 'hiver' : sa, nuit); }
}
/** La lueur des lanternes (guirlande, lanternes des promeneurs), en lumière ajoutée. */
export function lueursEscale(g, lieu, m, t) {
  if (!nuitOuSoir(m)) return;
  for (const [x, y] of guirlande(lieu)) halo(g, x, y + 8, 9, '255,190,110', 0.45);
  for (const p of promeneurs(t)) halo(g, Math.round(p.x) + (p.d > 0 ? 6 : -5), p.y - 7, 7, '255,200,120', 0.4);
}
