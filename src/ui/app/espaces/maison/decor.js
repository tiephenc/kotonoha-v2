// KOTONOHA 2 · outils de peinture communs aux lieux de la maison et du quartier : rectangles, halos, caches, ciels tramés,
// astres, nuages, reliefs, oiseaux, pétales ou neige qui tombent, houppiers, rayons de soleil ; teintes de lumière et ambiances.
import { peindre } from './pixel.js';
import { couvert } from './meteo.js';
import { MOMENTS, SAISONS_SCENE } from '../detente/scene-pixel.js';
import { mix, ombre, clair, bruit, hash, trame, motif, degrade, nuage } from './rendu.js';

export const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
export const img = (g, im, x, y, e = 1) => im && peindre(g, im, x, y, { e });
export const halo = (g, x, y, r, c, a) => {
  if (a <= 0) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
};
export const bayer2 = (x, y) => [0, 0.5, 0.75, 0.25][((y & 1) << 1) | (x & 1)];
export const normal = (s) => ({
  moment: MOMENTS.includes(s.moment) ? s.moment : 'jour',
  saison: SAISONS_SCENE.includes(s.saison) ? s.saison : 'ete',
});
export const nuitOuSoir = (m) => m === 'nuit' || m === 'soir';
/** Une pièce est-elle ouverte (sa clé achetée) ? Sans liste, tout est ouvert. */
export const ouverte = (s, piece) => !s.ouvertes || s.ouvertes.includes(piece);

// ——— Caches ———
export const CACHES = new Map();
/** Canvas w × h peint une fois par clé. */
export function enCache(cle, w, h, peintre) {
  let c = CACHES.get(cle);
  if (c) return c;
  if (typeof document === 'undefined') return null;
  if (CACHES.size > 48) CACHES.clear();
  c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  if (g) peintre(g);
  CACHES.set(cle, c);
  return c;
}

// ——— Lumières (couleurs 0–1) ———
export const CHAUD = [1.0, 0.7, 0.4], BOUGIE = [1.0, 0.6, 0.3], LUNE = [0.5, 0.6, 0.95], TELE = [0.5, 0.75, 1.0];
export const ROSE = [1.0, 0.28, 0.6], BLANC = [0.85, 0.95, 1.0];
export const AMBIANT_DEDANS = { matin: [0.94, 0.85, 0.8], jour: [0.97, 0.95, 0.91], soir: [0.6, 0.44, 0.46], nuit: [0.17, 0.19, 0.34] };
export const AMBIANT_DEHORS = { matin: [1.0, 0.92, 0.86], jour: [1, 1, 1], soir: [0.88, 0.64, 0.6], nuit: [0.3, 0.32, 0.52] };
export const SOLEIL = {
  matin: { dx: 0.9, c: [1.0, 0.82, 0.6], i: 0.42 }, jour: { dx: 0.28, c: [1.0, 0.96, 0.84], i: 0.36 },
  soir: { dx: -0.85, c: [1.0, 0.55, 0.3], i: 0.45 }, nuit: { dx: 0.35, c: LUNE, i: 0.2 },
};
/** Scintillement d'une flamme, en paliers (la lumière n'est recalculée que quelques fois par seconde). */
export const flamme = (t, graine) => { const q = Math.floor(t * 6); return { q, f: 1 + (bruit(q * 3.1 + graine) - 0.5) * 0.14 }; };

// ——— Ciel ———
export const CIELS = {
  matin: ['#6F7FB8', '#A99CCB', '#E4B8B4', '#F8D2A6', '#FFE6BD'],
  jour: ['#4F8FD0', '#6FA7DC', '#93C0E6', '#BDD9EE', '#E3EEEC'],
  soir: ['#231C47', '#5A2F66', '#A8476A', '#E27E58', '#F5BF77'],
  nuit: ['#080718', '#10102C', '#191A40', '#24275A', '#33356B'],
};
export const TONS_NUAGE = {
  matin: ['#FFF4E8', '#F4D3C6', '#D7B0BF', '#A98FB0'], jour: ['#FFFFFF', '#EEF4F8', '#D0DCEA', '#AFC0D6'],
  soir: ['#FFDCA6', '#F2A07A', '#B8607A', '#6A3C6A'], nuit: ['#545584', '#3F3F6E', '#2E2E5A', '#23234A'],
};
export const horizon = (m) => CIELS[m][CIELS[m].length - 1];
/** Ciel tramé d'un cadre (en cache), avec les étoiles fixes la nuit. */
export function fondCiel(g, moment, x, y, w, h) {
  const c = enCache(`ciel|${moment}|${w}|${h}`, w, h, (gg) => {
    degrade(gg, 0, 0, w, h, CIELS[moment]);
    if (moment === 'nuit') for (let i = 0; i < w * h / 260; i++) { const sx = Math.floor(bruit(i + 3) * w), sy = Math.floor(bruit(i + 91) * h * 0.75); R(gg, sx, sy, 1, 1, bruit(i) > 0.8 ? '#FFFFFF' : '#8E8CC0'); }
  });
  if (c) g.drawImage(c, x, y);
}
/** Astres : soleil et son halo, soleil couchant, lune et ses mers, étoiles qui scintillent. */
export function astres(g, moment, x, y, w, h, t) {
  if (moment === 'nuit') {
    for (let i = 0; i < 14; i++) {
      if (Math.sin(t * 1.7 + i * 2.3) < 0.55) continue;
      const sx = x + Math.floor(bruit(i + 400) * w), sy = y + Math.floor(bruit(i + 500) * h * 0.6);
      R(g, sx, sy, 1, 1, '#FFFFFF'); R(g, sx - 1, sy, 3, 1, 'rgba(255,255,255,0.35)'); R(g, sx, sy - 1, 1, 3, 'rgba(255,255,255,0.35)');
    }
    const lx = Math.round(x + w * 0.78), ly = Math.round(y + 10);
    halo(g, lx + 4, ly + 4, 22, '200,210,255', 0.22);
    motif(g, lx - 1, ly - 1, 11, 11, (px, py) => { const dx = px - lx - 4, dy = py - ly - 4, d = dx * dx + dy * dy; if (d > 26) return null; if (d > 20) return '#C9C7A8'; return hash(px, py) > 0.8 || (dx > 0 && dy < -1 && dx < 3) ? '#D8D2AE' : '#FFF7D6'; });
  } else if (moment === 'soir') {
    const sx = Math.round(x + w * 0.66), sy = Math.round(y + h * 0.72);
    halo(g, sx, sy, 40, '255,180,90', 0.45);
    motif(g, sx - 7, sy - 7, 15, 15, (px, py) => ((px - sx) ** 2 + (py - sy) ** 2 < 49 ? (py > sy + 2 && (py & 1) ? '#F08A4B' : '#FFD27A') : null));
  } else {
    const sx = Math.round(x + w * (moment === 'matin' ? 0.18 : 0.82)), sy = Math.round(y + (moment === 'matin' ? h * 0.42 : 10));
    halo(g, sx, sy, 26, '255,250,220', 0.5);
    motif(g, sx - 6, sy - 6, 13, 13, (px, py) => ((px - sx) ** 2 + (py - sy) ** 2 < 30 ? '#FFFBEA' : null));
  }
}
/** Nuages qui dérivent dans un cadre. */
export function nuages(g, moment, x, y, w, h, t, n = 3, vitesse = 2.5, taille = 34) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = 0; i < n; i++) {
    const L = Math.round(taille * (0.7 + bruit(i + 3) * 0.8)), c = nuage(i * 7 + 1, L, TONS_NUAGE[moment]);
    if (!c) continue;
    const px = x + ((bruit(i) * (w + L) + t * vitesse * (0.6 + bruit(i + 9))) % (w + L)) - L, py = y + 2 + bruit(i + 7) * h * 0.45;
    g.drawImage(c, Math.round(px), Math.round(py));
  }
  g.restore();
}
/** Silhouette de relief (montagnes, collines) : crête bruitée, arête éclairée à gauche, bosquets sur la crête. */
export function relief(g, x, y, w, h, base, { hauteur, freq = 1, graine = 0, couleur, lueur = null, arbres = null }) {
  const cr = (px) => { const u = (px + graine * 37) * freq; return Math.round(hauteur * (0.55 + 0.25 * Math.sin(u / 23) + 0.15 * Math.sin(u / 9 + 1.3) + 0.05 * Math.sin(u / 3.1))); };
  const ec = clair(couleur, 0.18), so = ombre(couleur, 0.14);
  motif(g, x, y, w, h, (px, py) => {
    const lx = px - x, top = base - cr(lx);
    if (py < top) return null;
    if (py === top) return lueur ?? (cr(lx + 1) < cr(lx) ? so : ec);
    if (arbres && py < top + 6 && hash(lx >> 1, (py - top) >> 1) > 0.45) return arbres[(lx + py) & 1];
    return cr(lx + 1) < cr(lx) && hash(px, py) > 0.6 ? so : couleur;
  });
}
export function oiseaux(g, x, y, w, t, c = '#2F2A36') {
  const p = (t * 9) % (w + 60) - 30;
  for (let i = 0; i < 3; i++) {
    const bx = Math.round(x + p - i * 7), by = Math.round(y + i * 3 + Math.sin(t * 2 + i) * 2), aile = Math.sin(t * 10 + i) > 0 ? -1 : 0;
    if (bx < x || bx > x + w - 4) continue;
    R(g, bx, by + aile, 1, 1, c); R(g, bx + 1, by + 1, 1, 1, c); R(g, bx + 2, by + aile, 1, 1, c);
  }
}
/** Pétales, feuilles, neige (ou rien l'été) qui tombent dans un cadre. */
export function chute(g, saison, x, y, w, h, t, n = 14) {
  if (saison === 'ete') return;
  const c = { printemps: ['#F7C6D2', '#E89AAE'], automne: ['#D9762E', '#A8322A'], hiver: ['#FFFFFF', '#DCE4F0'] }[saison];
  for (let i = 0; i < n; i++) {
    const v = 6 + bruit(i) * 8, py = y + ((bruit(i + 20) * h + t * v) % h), px = x + ((bruit(i + 40) * w + Math.sin(t + i) * 6 + t * 3) % w + w) % w;
    const gros = saison !== 'hiver' ? i % 3 === 0 : i % 4 === 0;
    R(g, px, py, gros ? 2 : 1, gros && saison !== 'hiver' ? 2 : 1, c[i % 2]);
  }
}
export const FEUILLAGE = {
  printemps: ['#F9D3DC', '#F2B2C3', '#DE8BA2', '#A85F7E'], ete: ['#9DBB5E', '#6E9440', '#4B6E2E', '#2F4A22'],
  automne: ['#F0A040', '#D96A2A', '#A83A26', '#6E2A22'], hiver: ['#FFFFFF', '#DDE6EE', '#9FB0BE', '#5E6E7A'],
};
/** Houppier d'arbre en boules tramées, éclairé par le haut. */
export function houppier(g, cx, cy, rx, ry, tons, graine = 0, n = 7) {
  const boules = Array.from({ length: n }, (_, i) => ({ x: cx + (bruit(graine + i) - 0.5) * rx * 1.4, y: cy + (bruit(graine + i + 30) - 0.5) * ry, r: (0.35 + bruit(graine + i + 60) * 0.3) * Math.min(rx, ry * 1.4) }));
  motif(g, cx - rx - 4, cy - ry - 4, rx * 2 + 8, ry * 2 + 8, (px, py) => {
    let k = -1;
    for (const b of boules) { const d = ((px - b.x) ** 2 + (py - b.y) ** 2) / (b.r * b.r); if (d < 1) k = Math.max(k, ((b.y - py) / b.r) * 0.6 + (1 - d) * 0.3); }
    if (k < 0) return null;
    return trame(tons, 0.75 - k * 0.8 + (hash(px >> 1, py >> 1) - 0.5) * 0.2, px, py);
  });
}
/** Rayon de lumière qui tombe d'une fenêtre sur le sol, avec ses poussières. */
export function rayon(g, f, dx, a, t) {
  if (couvert()) return; // pas de soleil sous un ciel couvert
  const p = f.h * 0.55, bas = f.y + f.h + p + 52;
  g.save(); g.globalAlpha = a; g.fillStyle = '#FFF2C8';
  g.beginPath(); g.moveTo(f.x, f.y + f.h); g.lineTo(f.x + f.w, f.y + f.h); g.lineTo(f.x + f.w + p * dx, bas); g.lineTo(f.x + p * dx, bas); g.closePath(); g.fill(); g.restore();
  for (let i = 0; i < 10; i++) {
    const u = (bruit(i + 5) * 60 + t * 2.4) % 60, px = f.x + bruit(i) * f.w + u * dx * 0.6 + Math.sin(t * 0.5 + i) * 3, py = f.y + f.h + u;
    if (Math.sin(t * 1.3 + i * 2) > -0.2) R(g, px, py, 1, 1, 'rgba(255,248,220,0.55)');
  }
}
