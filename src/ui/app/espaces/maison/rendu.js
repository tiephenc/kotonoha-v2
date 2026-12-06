// KOTONOHA 2 · outils de rendu du pixel art de la maison : couleurs (ombres teintées vers le violet, lumières vers le jaune),
// tramage ordonné (matrice de Bayer 4 × 4) pour les dégradés, textures peintes pixel par pixel (bois, tatami, enduit, papier,
// béton, gravier), nuages et relief automatique des sprites (lumière par le haut, ombre en bas, contour sélectif).
// Tout ce qui est coûteux est calculé une fois et mis en cache dans un canvas.

const RGB = new Map();
/** '#rrggbb' → [r, g, b] (mis en cache). */
export function rgb(c) {
  let v = RGB.get(c);
  if (!v) { const n = parseInt(c.slice(1, 7), 16); v = [(n >> 16) & 255, (n >> 8) & 255, n & 255]; RGB.set(c, v); }
  return v;
}
const octet = (v) => Math.max(0, Math.min(255, Math.round(v)));
export const hexa = (r, g, b) => `#${((1 << 24) | (octet(r) << 16) | (octet(g) << 8) | octet(b)).toString(16).slice(1)}`;
const MIX = new Map();
/** Mélange de deux couleurs (t = 0 : a ; t = 1 : b). */
export function mix(a, b, t) {
  const k = `${a}${b}${t}`;
  let v = MIX.get(k);
  if (!v) { const x = rgb(a), y = rgb(b); v = hexa(x[0] + (y[0] - x[0]) * t, x[1] + (y[1] - x[1]) * t, x[2] + (y[2] - x[2]) * t); if (MIX.size < 20000) MIX.set(k, v); }
  return v;
}
/** Ombre teintée (vers un violet d'encre), comme en peinture : l'ombre n'est jamais un simple gris. */
export const ombre = (c, k) => mix(c, '#1C1430', k);
/** Lumière chaude. */
export const clair = (c, k) => mix(c, '#FFF4CF', k);
/** Rampe de n tons, du plus clair au plus sombre, autour d'une couleur. */
export const rampe = (c, n = 4, ec = 0.2) => Array.from({ length: n }, (_, i) => { const k = (i - (n - 1) / 2) * ec; return k < 0 ? clair(c, -k) : ombre(c, k); });

const B4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);
/** Seuil de la trame ordonnée au pixel (x, y), dans ]0, 1[. */
export const bayer = (x, y) => B4[((y & 3) << 2) | (x & 3)];
/** Bruit déterministe dans [0, 1[. */
export const bruit = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
export const hash = (x, y) => bruit(x * 12.9898 + y * 78.233);
/** Couleur tramée d'un dégradé à plusieurs arrêts (t dans [0, 1]) : entre deux tons, la trame dose l'un et l'autre. */
export function trame(tons, t, x, y) {
  const u = Math.max(0, Math.min(0.9999, t)) * (tons.length - 1), i = Math.floor(u);
  return u - i > bayer(x, y) ? tons[Math.min(tons.length - 1, i + 1)] : tons[i];
}

let TMP = null;
/**
 * Peint un rectangle pixel par pixel : f(x, y) rend une couleur '#rrggbb' ou null (transparent). Le résultat se compose
 * normalement (découpe et mode de composition du contexte respectés).
 */
export function motif(g, x0, y0, w, h, f) {
  x0 = Math.round(x0); y0 = Math.round(y0); w = Math.round(w); h = Math.round(h);
  if (w <= 0 || h <= 0 || typeof document === 'undefined') return;
  if (!TMP) TMP = document.createElement('canvas');
  if (TMP.width < w || TMP.height < h) { TMP.width = Math.max(TMP.width, w); TMP.height = Math.max(TMP.height, h); }
  const t = TMP.getContext('2d');
  if (!t) return;
  const im = t.createImageData(w, h), d = im.data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = f(x0 + x, y0 + y, x, y);
    if (!c) continue;
    const v = rgb(c), i = (y * w + x) * 4;
    d[i] = v[0]; d[i + 1] = v[1]; d[i + 2] = v[2]; d[i + 3] = 255;
  }
  t.putImageData(im, 0, 0);
  g.drawImage(TMP, 0, 0, w, h, x0, y0, w, h);
}

/** Dégradé vertical tramé (ciel, mur dans l'ombre…). */
export const degrade = (g, x, y, w, h, tons) => motif(g, x, y, w, h, (px, py, _, ly) => trame(tons, ly / Math.max(1, h - 1), px, py));

// ——— Textures ———
/** Planches de bois horizontales (plancher, plafond) : veinage, nœuds, joints décalés, arête claire, joint sombre. */
export function bois(g, x, y, w, h, base, { lame = 8, longueur = 72, decale = 0 } = {}) {
  const [c0, c1, c2, c3] = [clair(base, 0.16), base, ombre(base, 0.16), ombre(base, 0.42)];
  motif(g, x, y, w, h, (px, py) => {
    const r = Math.floor((py - y) / lame), ly = (py - y) % lame, o = Math.floor(bruit(r + decale) * longueur), lx = (px - x + o) % longueur, n = Math.floor((px - x + o) / longueur);
    if (ly === lame - 1 || lx === 0) return c3;
    if (ly === 0) return c0;
    const s = hash(n, r), veine = Math.sin((px + s * 90) * (0.05 + s * 0.05) + Math.sin(ly * 0.9 + s * 6) * 1.6);
    if (s > 0.86 && Math.abs(lx - longueur * s * 0.9) < 2 && Math.abs(ly - lame / 2) < 1.5) return c3;
    const k = veine * 0.5 + 0.5 + (s - 0.5) * 0.35;
    return k > 0.82 ? c2 : k < 0.12 && ly < lame / 2 ? c0 : c1;
  });
}
/** Poteau ou montant vertical : fil du bois, arête éclairée à gauche, ombre à droite. */
export function poteau(g, x, y, w, h, base) {
  const [c0, c1, c2, c3] = [clair(base, 0.22), base, ombre(base, 0.2), ombre(base, 0.45)];
  motif(g, x, y, w, h, (px, py) => {
    const lx = px - x;
    if (lx === 0) return c0;
    if (lx === w - 1) return c3;
    if (lx === w - 2 && w > 3) return c2;
    return Math.sin(py * 0.11 + lx * 2.1 + Math.sin(py * 0.031) * 3) > 0.75 ? c2 : c1;
  });
}
/** Enduit (shikkui) : grain fin, plus sombre vers le plafond et les angles (occlusion ambiante tramée). */
export function enduit(g, x, y, w, h, base, { haut = 0.18, cotes = 0.12, largeurCote = 24 } = {}) {
  const tons = [base, ombre(base, 0.07), ombre(base, 0.14), ombre(base, 0.22)];
  motif(g, x, y, w, h, (px, py) => {
    const v = py - y, d = Math.min(px - x, x + w - 1 - px);
    let k = Math.max(0, 1 - v / 30) * haut + Math.max(0, 1 - d / largeurCote) * cotes;
    const n = hash(px, py);
    if (n > 0.965) k += 0.07; else if (n < 0.02) k -= 0.05;
    return trame(tons, k / 0.26, px, py);
  });
}
/** Tatamis : natte tressée (rangs alternés, fibres), bordures de tissu (heri) à motif. */
export function tatami(g, x, y, w, h, { base = '#C9B878', heri = '#3E4A2C', largeur = 96, rang = 34 } = {}) {
  const t = [clair(base, 0.12), base, ombre(base, 0.08), ombre(base, 0.2)], hc = [heri, clair(heri, 0.3), ombre(heri, 0.3)];
  motif(g, x, y, w, h, (px, py) => {
    const lx = (px - x) % largeur, ly = (py - y) % rang;
    if (ly < 3) return ly === 2 ? hc[2] : (px % 6 === 0 && ly === 1 ? hc[1] : hc[0]);
    if (lx < 3) return lx === 2 ? hc[2] : (py % 6 === 0 && lx === 1 ? hc[1] : hc[0]);
    const n = hash(px >> 1, py);
    if (ly % 2) return n > 0.9 ? t[3] : t[2];
    return n > 0.94 ? t[0] : n < 0.05 ? t[2] : t[1];
  });
}
/** Papier de shōji, avec ses fibres. */
export function papier(g, x, y, w, h, base = '#F6EFD8') {
  const t = [base, ombre(base, 0.05), ombre(base, 0.1)];
  motif(g, x, y, w, h, (px, py) => { const n = hash(px, py * 3); return n > 0.97 ? t[2] : n > 0.9 ? t[1] : t[0]; });
}
/** Treillis de bois (kumiko) d'un shōji. */
export function kumiko(g, x, y, w, h, bois = '#8A5A36', cols = 2, rangs = 4) {
  g.fillStyle = bois;
  for (let i = 1; i < cols; i++) g.fillRect(Math.round(x + (w * i) / cols), y, 1, h);
  for (let j = 1; j < rangs; j++) g.fillRect(x, Math.round(y + (h * j) / rangs), w, 1);
  g.fillStyle = ombre(bois, 0.3); g.fillRect(x, y, w, 1); g.fillRect(x, y + h - 1, w, 1); g.fillRect(x, y, 1, h); g.fillRect(x + w - 1, y, 1, h);
}
/** Béton : grain, taches, fissures fines, joints de dalle. */
export function beton(g, x, y, w, h, base = '#8A8F99', { dalle = 24 } = {}) {
  const t = [clair(base, 0.08), base, ombre(base, 0.1), ombre(base, 0.25)];
  motif(g, x, y, w, h, (px, py) => {
    if ((px - x) % dalle === 0 || (py - y) % 12 === 0) return t[2];
    const n = hash(px, py), m = hash(px >> 3, py >> 2);
    if (m > 0.9 && n > 0.5) return t[2];
    return n > 0.93 ? t[0] : n < 0.04 ? t[3] : t[1];
  });
}

// ——— Nuages ———
const NUAGES = new Map();
/** Nuage en pixel art (cumulus) : boules qui se chevauchent, dessus éclairé, dessous ombré, en cache. */
export function nuage(graine, w, tons) {
  const k = `${graine}|${w}|${tons.join()}`;
  let c = NUAGES.get(k);
  if (c || typeof document === 'undefined') return c ?? null;
  const h = Math.round(w * 0.42);
  c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  const boules = Array.from({ length: 5 }, (_, i) => { const r = (0.2 + bruit(graine + i) * 0.16) * w; return { x: w * (0.18 + i * 0.16), y: h - r * 0.9 - (i % 2) * h * 0.1, r }; });
  if (g) motif(g, 0, 0, w, h, (x, y) => {
    let dedans = y > h - 3 && x > w * 0.08 && x < w * 0.92, haut = 0;
    for (const b of boules) { const d = ((x - b.x) ** 2 + (y - b.y) ** 2) / (b.r * b.r); if (d < 1) { dedans = true; haut = Math.max(haut, (b.y - y) / b.r); } }
    if (!dedans) return null;
    const t = y > h - 3 ? 1 : 0.62 - haut * 0.7 + (y / h) * 0.35;
    return trame(tons, t, x, y);
  });
  NUAGES.set(k, c);
  return c;
}

// ——— Relief des sprites ———
/**
 * Couleurs d'un sprite avec du relief : pixel exposé au-dessus éclairé, pixel exposé en dessous ou à droite ombré, et contour
 * sélectif (une version sombre de la couleur voisine) sur les pixels transparents à gauche, à droite et au-dessus.
 * @param {string[][]} grille couleurs '#rrggbb' ou null @returns {{c: string, a: number}[][]}
 */
export function relief(grille) {
  const h = grille.length, w = Math.max(0, ...grille.map((l) => l.length));
  const at = (x, y) => (y >= 0 && y < h && x >= 0 && x < w ? grille[y][x] ?? null : null);
  const out = Array.from({ length: h }, () => Array(w).fill(null));
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const c = at(x, y);
    if (c) {
      const hautVide = !at(x, y - 1), basVide = !at(x, y + 1), droiteVide = !at(x + 1, y);
      out[y][x] = { c: hautVide ? clair(c, 0.2) : basVide || droiteVide ? ombre(c, 0.2) : c, a: 1 };
      continue;
    }
    const v = at(x - 1, y) ?? at(x + 1, y) ?? at(x, y + 1);
    if (v) out[y][x] = { c: ombre(v, 0.62), a: at(x, y + 1) && !at(x - 1, y) && !at(x + 1, y) ? 0.55 : 0.9 };
  }
  return out;
}
