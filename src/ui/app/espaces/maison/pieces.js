// KOTONOHA 2 · les quatre pièces de la maison, peintes en pixel art sur un canvas 384 × 216. Chaque pièce a cinq faces :
//  - `ciel(g, s, t)` : ce que l'on voit au loin (fenêtres, ciel, montagnes, ville), animé, peint en premier ;
//  - `fond(g, s)` : la pièce elle-même, fixe, mise en cache ; les fenêtres et les portes ouvertes y restent transparentes ;
//  - `sol(g, s, t)` : ce qui bouge dans la pièce, derrière l'avatar (eau, carpes, ventilateurs, disque) ;
//  - `eclairage(s, t)` : la lumière de la pièce (ambiance du moment, lampes, flaques de soleil ou de lune), voir lumiere.js ;
//  - `reflets(g, s, t)` : ce qui brille par-dessus la lumière (rayons, reflets des vitres, lucioles, néons), en mode « lighter ».
// `s` : {moment, saison, livres, carnets, souvenirs, musique, lanterne, ondes, ouvertes}. `t` : secondes (0 en mouvement réduit).
// Dessins originaux. Textures et tramages : rendu.js.
import { peindre } from './pixel.js';
import { MOMENTS, SAISONS_SCENE } from '../detente/scene-pixel.js';
import { GENERIQUES } from './images.js';
import { MEUBLES } from './images-maison.js';
import { W, H } from './geometrie.js';
import { mix, ombre, clair, bruit, hash, trame, motif, degrade, bois, poteau, enduit, tatami, papier, kumiko, beton, nuage } from './rendu.js';

const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
const img = (g, im, x, y, e = 1) => im && peindre(g, im, x, y, { e });
const halo = (g, x, y, r, c, a) => {
  if (a <= 0) return;
  const gr = g.createRadialGradient(x, y, 0, x, y, r);
  gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
};
const bayer2 = (x, y) => [0, 0.5, 0.75, 0.25][((y & 1) << 1) | (x & 1)];
export const normal = (s) => ({
  moment: MOMENTS.includes(s.moment) ? s.moment : 'jour',
  saison: SAISONS_SCENE.includes(s.saison) ? s.saison : 'ete',
});
const nuitOuSoir = (m) => m === 'nuit' || m === 'soir';
/** Une pièce est-elle ouverte (sa clé achetée) ? Sans liste, tout est ouvert. */
export const ouverte = (s, piece) => !s.ouvertes || s.ouvertes.includes(piece);

// ——— Caches ———
const CACHES = new Map();
/** Canvas w × h peint une fois par clé. */
function enCache(cle, w, h, peintre) {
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
const CHAUD = [1.0, 0.7, 0.4], BOUGIE = [1.0, 0.6, 0.3], LUNE = [0.5, 0.6, 0.95], TELE = [0.5, 0.75, 1.0];
const ROSE = [1.0, 0.28, 0.6], BLANC = [0.85, 0.95, 1.0];
const AMBIANT_DEDANS = { matin: [0.94, 0.85, 0.8], jour: [0.97, 0.95, 0.91], soir: [0.6, 0.44, 0.46], nuit: [0.17, 0.19, 0.34] };
const AMBIANT_DEHORS = { matin: [1.0, 0.92, 0.86], jour: [1, 1, 1], soir: [0.88, 0.64, 0.6], nuit: [0.3, 0.32, 0.52] };
const SOLEIL = {
  matin: { dx: 0.9, c: [1.0, 0.82, 0.6], i: 0.42 }, jour: { dx: 0.28, c: [1.0, 0.96, 0.84], i: 0.36 },
  soir: { dx: -0.85, c: [1.0, 0.55, 0.3], i: 0.45 }, nuit: { dx: 0.35, c: LUNE, i: 0.2 },
};
/** Scintillement d'une flamme, en paliers (la lumière n'est recalculée que quelques fois par seconde). */
const flamme = (t, graine) => { const q = Math.floor(t * 6); return { q, f: 1 + (bruit(q * 3.1 + graine) - 0.5) * 0.14 }; };

// ——— Ciel ———
const CIELS = {
  matin: ['#6F7FB8', '#A99CCB', '#E4B8B4', '#F8D2A6', '#FFE6BD'],
  jour: ['#4F8FD0', '#6FA7DC', '#93C0E6', '#BDD9EE', '#E3EEEC'],
  soir: ['#231C47', '#5A2F66', '#A8476A', '#E27E58', '#F5BF77'],
  nuit: ['#080718', '#10102C', '#191A40', '#24275A', '#33356B'],
};
const TONS_NUAGE = {
  matin: ['#FFF4E8', '#F4D3C6', '#D7B0BF', '#A98FB0'], jour: ['#FFFFFF', '#EEF4F8', '#D0DCEA', '#AFC0D6'],
  soir: ['#FFDCA6', '#F2A07A', '#B8607A', '#6A3C6A'], nuit: ['#545584', '#3F3F6E', '#2E2E5A', '#23234A'],
};
const horizon = (m) => CIELS[m][CIELS[m].length - 1];
/** Ciel tramé d'un cadre (en cache), avec les étoiles fixes la nuit. */
function fondCiel(g, moment, x, y, w, h) {
  const c = enCache(`ciel|${moment}|${w}|${h}`, w, h, (gg) => {
    degrade(gg, 0, 0, w, h, CIELS[moment]);
    if (moment === 'nuit') for (let i = 0; i < w * h / 260; i++) { const sx = Math.floor(bruit(i + 3) * w), sy = Math.floor(bruit(i + 91) * h * 0.75); R(gg, sx, sy, 1, 1, bruit(i) > 0.8 ? '#FFFFFF' : '#8E8CC0'); }
  });
  if (c) g.drawImage(c, x, y);
}
/** Astres : soleil et son halo, soleil couchant, lune et ses mers, étoiles qui scintillent. */
function astres(g, moment, x, y, w, h, t) {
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
function nuages(g, moment, x, y, w, h, t, n = 3, vitesse = 2.5, taille = 34) {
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
function relief(g, x, y, w, h, base, { hauteur, freq = 1, graine = 0, couleur, lueur = null, arbres = null }) {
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
function oiseaux(g, x, y, w, t, c = '#2F2A36') {
  const p = (t * 9) % (w + 60) - 30;
  for (let i = 0; i < 3; i++) {
    const bx = Math.round(x + p - i * 7), by = Math.round(y + i * 3 + Math.sin(t * 2 + i) * 2), aile = Math.sin(t * 10 + i) > 0 ? -1 : 0;
    if (bx < x || bx > x + w - 4) continue;
    R(g, bx, by + aile, 1, 1, c); R(g, bx + 1, by + 1, 1, 1, c); R(g, bx + 2, by + aile, 1, 1, c);
  }
}
/** Pétales, feuilles, neige (ou rien l'été) qui tombent dans un cadre. */
function chute(g, saison, x, y, w, h, t, n = 14) {
  if (saison === 'ete') return;
  const c = { printemps: ['#F7C6D2', '#E89AAE'], automne: ['#D9762E', '#A8322A'], hiver: ['#FFFFFF', '#DCE4F0'] }[saison];
  for (let i = 0; i < n; i++) {
    const v = 6 + bruit(i) * 8, py = y + ((bruit(i + 20) * h + t * v) % h), px = x + ((bruit(i + 40) * w + Math.sin(t + i) * 6 + t * 3) % w + w) % w;
    const gros = saison !== 'hiver' ? i % 3 === 0 : i % 4 === 0;
    R(g, px, py, gros ? 2 : 1, gros && saison !== 'hiver' ? 2 : 1, c[i % 2]);
  }
}
const FEUILLAGE = {
  printemps: ['#F9D3DC', '#F2B2C3', '#DE8BA2', '#A85F7E'], ete: ['#9DBB5E', '#6E9440', '#4B6E2E', '#2F4A22'],
  automne: ['#F0A040', '#D96A2A', '#A83A26', '#6E2A22'], hiver: ['#FFFFFF', '#DDE6EE', '#9FB0BE', '#5E6E7A'],
};
/** Houppier d'arbre en boules tramées, éclairé par le haut. */
function houppier(g, cx, cy, rx, ry, tons, graine = 0, n = 7) {
  const boules = Array.from({ length: n }, (_, i) => ({ x: cx + (bruit(graine + i) - 0.5) * rx * 1.4, y: cy + (bruit(graine + i + 30) - 0.5) * ry, r: (0.35 + bruit(graine + i + 60) * 0.3) * Math.min(rx, ry * 1.4) }));
  motif(g, cx - rx - 4, cy - ry - 4, rx * 2 + 8, ry * 2 + 8, (px, py) => {
    let k = -1;
    for (const b of boules) { const d = ((px - b.x) ** 2 + (py - b.y) ** 2) / (b.r * b.r); if (d < 1) k = Math.max(k, ((b.y - py) / b.r) * 0.6 + (1 - d) * 0.3); }
    if (k < 0) return null;
    return trame(tons, 0.75 - k * 0.8 + (hash(px >> 1, py >> 1) - 0.5) * 0.2, px, py);
  });
}
/** Rayon de lumière qui tombe d'une fenêtre sur le sol, avec ses poussières. */
function rayon(g, f, dx, a, t) {
  const p = f.h * 0.55, bas = f.y + f.h + p + 52;
  g.save(); g.globalAlpha = a; g.fillStyle = '#FFF2C8';
  g.beginPath(); g.moveTo(f.x, f.y + f.h); g.lineTo(f.x + f.w, f.y + f.h); g.lineTo(f.x + f.w + p * dx, bas); g.lineTo(f.x + p * dx, bas); g.closePath(); g.fill(); g.restore();
  for (let i = 0; i < 10; i++) {
    const u = (bruit(i + 5) * 60 + t * 2.4) % 60, px = f.x + bruit(i) * f.w + u * dx * 0.6 + Math.sin(t * 0.5 + i) * 3, py = f.y + f.h + u;
    if (Math.sin(t * 1.3 + i * 2) > -0.2) R(g, px, py, 1, 1, 'rgba(255,248,220,0.55)');
  }
}

// ═════════════════════════════════════════════ Salon ═════════════════════════════════════════════
const FEN = { x: 168, y: 22, w: 76, h: 76 };
const PJ = { x: 346, y: 28, w: 30, h: 118 }; // porte du jardin
const DOS = ['#A3302A', '#2C4A7E', '#606C38', '#B8862B', '#5B3A6E', '#3B6E8C', '#BC6C25', '#E9C46A'];
const BOIS = '#8A5A36', BOIS_F = '#5C3A24', BOIS_C = '#B07A4A', ENDUIT = '#EDE3CC';
const BRANCHE = { printemps: ['#F7C6D2', '#E89AAE'], ete: ['#6E9440', '#9DBB5E'], automne: ['#D96A2A', '#A8322A'], hiver: ['#FFFFFF', '#E89AAE'] };

/** Le jardin vu par la porte du salon : ciel, bambous, palissade, gravier. */
function vueJardin(g, moment, saison, x, y, w, h, t) {
  fondCiel(g, moment, x, y, w, h);
  const hiver = saison === 'hiver';
  const c = enCache(`vj|${moment}|${saison}|${w}|${h}`, w, h, (gg) => {
    for (let i = 0; i < 9; i++) { const bx = i * 4 + Math.round(bruit(i) * 3); R(gg, bx, 8 + (i % 3) * 4, 2, h * 0.6, i % 2 ? '#5E7A36' : '#7F9C4A'); R(gg, bx - 2, 14 + (i % 4) * 9, 4, 2, hiver ? '#FFFFFF' : '#9DBB5E'); }
    motif(gg, 0, Math.round(h * 0.5), w, Math.round(h * 0.18), (px, py) => (px % 4 === 3 ? '#9C8A55' : hash(px, py) > 0.8 ? '#D6C78C' : '#C9B97A'));
    motif(gg, 0, Math.round(h * 0.68), w, h - Math.round(h * 0.68), (px, py) => (hiver ? (hash(px, py) > 0.8 ? '#DDE4EC' : '#F4F6F8') : hash(px, py) > 0.75 ? '#B9AE96' : (py & 3) === 0 ? '#C8BDA5' : '#D8D0BC'));
    R(gg, 4, h - 12, 14, 5, '#8C8C8C'); R(gg, 6, h - 12, 10, 2, '#C9C2B5');
  });
  if (c) g.drawImage(c, x, y);
  chute(g, saison, x, y, w, h, t, 4);
}

const salon = {
  ciel(g, s, t) {
    const { moment, saison } = normal(s), f = FEN;
    fondCiel(g, moment, f.x, f.y, f.w, f.h); astres(g, moment, f.x, f.y, f.w, f.h, t); nuages(g, moment, f.x, f.y, f.w, 34, t, 2, 2, 30);
    const c = enCache(`salon-vue|${moment}|${saison}`, f.w, f.h, (gg) => {
      const hz = horizon(moment), nuit = moment === 'nuit', lointain = mix('#5A6E9A', hz, 0.55), moyen = mix(FEUILLAGE[saison === 'hiver' ? 'hiver' : 'ete'][2], hz, 0.3), proche = FEUILLAGE[saison][2];
      relief(gg, 0, 0, f.w, f.h, f.h - 22, { hauteur: 26, freq: 1.4, graine: 2, couleur: lointain, lueur: saison === 'hiver' || nuit ? mix('#FFFFFF', hz, 0.3) : null });
      relief(gg, 0, 0, f.w, f.h, f.h - 8, { hauteur: 20, freq: 2.2, graine: 5, couleur: nuit ? ombre(moyen, 0.5) : moyen, arbres: [ombre(moyen, 0.18), clair(moyen, 0.12)] });
      relief(gg, 0, 0, f.w, f.h, f.h + 2, { hauteur: 10, freq: 4, graine: 9, couleur: nuit ? ombre(proche, 0.55) : proche, arbres: [ombre(proche, 0.2), clair(proche, 0.15)] });
      if (nuit) for (let i = 0; i < 5; i++) R(gg, 8 + i * 14 + Math.round(bruit(i) * 6), f.h - 14 + (i % 2) * 3, 1, 1, '#FFD98A');
    });
    if (c) g.drawImage(c, f.x, f.y);
    if (moment !== 'nuit') oiseaux(g, f.x, f.y + 14, f.w, t);
    chute(g, saison, f.x, f.y, f.w, f.h, t, 8);
    if (ouverte(s, 'jardin')) vueJardin(g, moment, saison, PJ.x, PJ.y, PJ.w, PJ.h, t);
  },
  fond(g, s) {
    const { saison } = normal(s);
    // plafond, poutre, mur, plinthe
    bois(g, 0, 0, W, 10, '#5A3A26', { lame: 5, longueur: 60 });
    R(g, 0, 10, W, 4, '#3A2418'); R(g, 0, 10, W, 1, '#6E4A30');
    enduit(g, 0, 14, W, 128, ENDUIT, { haut: 0.2, cotes: 0.1 });
    bois(g, 0, 142, W, 8, BOIS_F, { lame: 8, longueur: 120 });
    // cage d'escalier (mur dans l'ombre) et escalier-coffre (kaidan-dansu) qui monte à la chambre
    enduit(g, 6, 14, 92, 128, ombre(ENDUIT, 0.22), { haut: 0.3, cotes: 0 });
    motif(g, 6, 0, 52, 14, (px, py) => trame(['#3A2418', '#22140E', '#140C08'], 1 - py / 14 + (px - 6) / 120, px, py));
    R(g, 6, 12, 52, 2, '#6E4A30');
    for (let k = 0; k < 6; k++) {
      const x0 = 83 - 15 * k, top = 128 - 22 * k;
      bois(g, x0, top + 3, 15, 150 - top - 3, BOIS_F, { lame: 22, longueur: 15, decale: k });
      for (let j = 0; j <= k; j++) {
        const dy = 150 - (j + 1) * 22 + 3;
        R(g, x0 + 2, dy + 2, 11, 16, ombre(BOIS_F, 0.08)); R(g, x0 + 2, dy + 2, 11, 1, clair(BOIS_F, 0.2)); R(g, x0 + 2, dy + 17, 11, 1, ombre(BOIS_F, 0.4));
        R(g, x0 + 6, dy + 8, 3, 1, '#2A2420'); R(g, x0 + 5, dy + 9, 1, 2, '#2A2420'); R(g, x0 + 9, dy + 9, 1, 2, '#2A2420'); R(g, x0 + 6, dy + 11, 3, 1, '#4A4038');
      }
      R(g, x0 - 1, top, 17, 3, BOIS_C); R(g, x0 - 1, top, 17, 1, clair(BOIS_C, 0.3)); R(g, x0 - 1, top + 3, 17, 1, ombre(BOIS_F, 0.5));
    }
    // poteaux
    for (const x of [0, 98, 160, 250, 338, 378]) poteau(g, x, 10, 6, 140, BOIS);
    // étagère aux souvenirs
    const e = { x: 106, y: 28, w: 52, h: 122 };
    motif(g, e.x + 3, e.y + 4, e.w - 6, e.h - 4, (px, py) => ((px - e.x) % 9 === 0 ? '#22140E' : hash(px, py) > 0.9 ? '#3E2618' : '#2E1C12'));
    poteau(g, e.x, e.y, 3, e.h, BOIS_F); poteau(g, e.x + e.w - 3, e.y, 3, e.h, BOIS_F);
    bois(g, e.x, e.y, e.w, 4, BOIS_C, { lame: 4, longueur: 52 });
    for (let r = 0; r < 5; r++) {
      const by = 50 + r * 23;
      R(g, e.x + 3, by + 3, e.w - 6, 2, '#1A0E0A');
      R(g, e.x + 1, by, e.w - 2, 3, BOIS); R(g, e.x + 1, by, e.w - 2, 1, clair(BOIS, 0.3)); R(g, e.x + 1, by + 2, e.w - 2, 1, ombre(BOIS, 0.35));
    }
    (s.souvenirs ?? []).slice(0, 15).forEach((im, i) => img(g, im, e.x + 3 + (i % 3) * 16, 50 + Math.floor(i / 3) * 23 - 16));
    // fenêtre : cadre épais, appui, croisillon
    const f = FEN;
    g.clearRect(f.x, f.y, f.w, f.h);
    poteau(g, f.x - 4, f.y - 4, 4, f.h + 8, BOIS); poteau(g, f.x + f.w, f.y - 4, 4, f.h + 8, BOIS);
    bois(g, f.x - 4, f.y - 4, f.w + 8, 4, BOIS, { lame: 4, longueur: f.w + 8 });
    bois(g, f.x - 6, f.y + f.h, f.w + 12, 5, BOIS_C, { lame: 5, longueur: f.w + 12 }); R(g, f.x - 6, f.y + f.h + 5, f.w + 12, 1, ombre(ENDUIT, 0.35));
    R(g, f.x + f.w / 2 - 1, f.y, 2, f.h, BOIS_F); R(g, f.x + f.w / 2 - 1, f.y, 1, f.h, BOIS); R(g, f.x, f.y + 38, f.w, 1, BOIS_F);
    // tokonoma : alcôve, pilier naturel, estrade, vase et branche de saison
    motif(g, 258, 18, 46, 112, (px, py) => trame([mix(ENDUIT, '#B8A888', 0.4), ombre(ENDUIT, 0.2), ombre(ENDUIT, 0.32)], ((py - 18) / 112) * 0.6 + ((px - 258) / 46) * 0.25 + 0.15, px, py));
    bois(g, 256, 14, 50, 6, BOIS_F, { lame: 6, longueur: 50 });
    motif(g, 256, 14, 5, 128, (px, py) => { const lx = px - 256; return lx === 0 ? '#C9A27A' : lx === 4 ? '#5C3A24' : Math.sin(py * 0.4 + lx) > 0.6 ? '#9C6B3F' : '#B48656'; });
    bois(g, 261, 128, 43, 14, '#4A2A1A', { lame: 14, longueur: 43 }); R(g, 261, 128, 43, 1, '#9C6B3F'); R(g, 261, 129, 43, 1, '#6E4A30');
    motif(g, 276, 112, 9, 16, (px, py) => { const lx = px - 280.5, ly = py - 112, r = ly < 4 ? 2 : 2 + Math.sin(((ly - 4) / 12) * Math.PI) * 2.5; if (Math.abs(lx) > r) return null; return lx > 1 ? '#2C3E4E' : lx < -1 ? '#7FA0B8' : '#4E6E88'; });
    for (const [bx, by, l, dx] of [[280, 112, 22, -0.5], [280, 112, 26, 0.35], [281, 100, 10, -1.2]]) for (let i = 0; i < l; i++) R(g, bx + i * dx, by - i, 1, 1, '#3A2418');
    const [b1, b2] = BRANCHE[saison];
    for (let i = 0; i < 14; i++) { const k = bruit(i + 3), bx = 280 + (i % 2 ? 1 : -1) * (2 + k * 10), by = 86 + bruit(i + 9) * 22; R(g, bx, by, 2, 2, i % 3 ? b1 : b2); }
    // bibliothèque
    const b = { x: 306, y: 36, w: 32, h: 114 };
    motif(g, b.x + 2, b.y + 2, b.w - 4, b.h - 2, (px, py) => (hash(px, py) > 0.9 ? '#3E2618' : '#2A1A12'));
    poteau(g, b.x, b.y, 2, b.h, BOIS); poteau(g, b.x + b.w - 2, b.y, 2, b.h, BOIS); R(g, b.x, b.y, b.w, 2, BOIS);
    for (let r = 0; r < 4; r++) { const sy = b.y + 27 + r * 27; R(g, b.x, sy, b.w, 2, BOIS); R(g, b.x, sy, b.w, 1, clair(BOIS, 0.25)); }
    for (let i = 0; i < Math.min(s.livres ?? 0, 24); i++) {
      const r = Math.floor(i / 6), c = i % 6, h2 = 18 + Math.round(bruit(i) * 5), dos = DOS[i % DOS.length], bx = b.x + 3 + c * 4.3, by = b.y + 27 + r * 27 - h2;
      R(g, bx, by, 4, h2, dos); R(g, bx, by, 1, h2, clair(dos, 0.25)); R(g, bx + 3, by, 1, h2, ombre(dos, 0.3)); R(g, bx + 1, by + 3, 2, 1, '#E9C46A');
    }
    // porte du jardin : ouverte (le jardin se voit) ou fermée à clé (shōji tirés, verrou)
    bois(g, PJ.x - 2, 22, PJ.w + 4, 6, BOIS_F, { lame: 6, longueur: 40 });
    if (ouverte(s, 'jardin')) g.clearRect(PJ.x, PJ.y, PJ.w, PJ.h);
    else {
      papier(g, PJ.x, PJ.y, PJ.w, PJ.h); kumiko(g, PJ.x, PJ.y, PJ.w / 2, PJ.h, BOIS, 2, 6); kumiko(g, PJ.x + PJ.w / 2, PJ.y, PJ.w / 2, PJ.h, BOIS, 2, 6);
      R(g, PJ.x + PJ.w / 2 - 2, 96, 4, 6, '#B8862B'); R(g, PJ.x + PJ.w / 2 - 1, 97, 2, 2, '#2A2420');
    }
    R(g, PJ.x - 2, 146, PJ.w + 4, 4, BOIS_F); R(g, PJ.x - 2, 146, PJ.w + 4, 1, BOIS_C);
    // tatamis
    tatami(g, 0, 150, W, 66, { largeur: 96, rang: 33 });
    // télévision et carnets
    img(g, GENERIQUES.tele, 302, 162, 2);
    for (let i = 0; i < Math.min(s.carnets ?? 0, 6); i++) { const d = DOS[(i + 2) % DOS.length]; R(g, 302 + i * 6, 196, 5, 3, d); R(g, 302 + i * 6, 196, 5, 1, clair(d, 0.3)); }
    // coffre aux trésors : planches, ferrures, serrure
    const c = { x: 18, y: 164, w: 44, h: 36 };
    bois(g, c.x, c.y + 10, c.w, c.h - 10, '#8E4A16', { lame: 9, longueur: 44 });
    bois(g, c.x - 1, c.y, c.w + 2, 10, '#BC6C25', { lame: 5, longueur: 46 }); R(g, c.x - 1, c.y, c.w + 2, 1, clair('#BC6C25', 0.3));
    R(g, c.x, c.y + 10, c.w, 2, '#3A2418');
    for (const fx of [c.x + 3, c.x + c.w - 7]) { R(g, fx, c.y, 4, c.h, '#3A3A40'); R(g, fx, c.y, 1, c.h, '#6E6E78'); for (let k = 4; k < c.h; k += 9) R(g, fx + 1, c.y + k, 2, 2, '#8C8C96'); }
    R(g, c.x + c.w / 2 - 4, c.y + 8, 8, 9, '#B8862B'); R(g, c.x + c.w / 2 - 4, c.y + 8, 8, 1, '#E9C46A'); R(g, c.x + c.w / 2 - 1, c.y + 12, 2, 3, '#2A2420');
    // lampe de papier suspendue
    R(g, 284, 14, 1, 20, '#2A2420');
    motif(g, 276, 33, 17, 15, (px, py) => { const dx = (px - 284) / 8.2, dy = (py - 40.5) / 7.2; if (dx * dx + dy * dy > 1) return null; if (py === 33 || py === 47) return '#3A2A22'; return (py - 33) % 3 === 0 ? '#D9CBA8' : dx > 0.45 ? '#E6DABB' : '#F7EEDA'; });
    R(g, 281, 32, 7, 2, '#3A2A22'); R(g, 281, 47, 7, 2, '#3A2A22');
  },
  sol(g, s, t) {
    if ((s.carnets ?? 0) > 0) { const k = Math.floor(t * 1.5) % 4; R(g, 308, 176, 12, 6, ['#7FA7C9', '#A8D0DC', '#8A9A5B', '#E9C46A'][k]); R(g, 310 + (k % 3) * 3, 178, 3, 2, '#FEFAE0'); }
  },
  eclairage(s, t) {
    const { moment } = normal(s), nuit = nuitOuSoir(moment), so = SOLEIL[moment], lampes = [];
    if (nuit) {
      lampes.push({ x: 284, y: 41, r: 190, ry: 0.85, c: CHAUD, i: moment === 'nuit' ? 1.05 : 0.7 });
      lampes.push({ x: 30, y: 4, r: 46, c: CHAUD, i: 0.45 });
    }
    const tele = (s.carnets ?? 0) > 0 && nuit, q = tele ? Math.floor(t * 1.5) % 4 : 0;
    if (tele) lampes.push({ x: 314, y: 179, r: 54, c: TELE, i: 0.5 + q * 0.05 });
    if (ouverte(s, 'jardin')) lampes.push({ x: 361, y: 150, r: 40, ry: 0.5, c: moment === 'nuit' ? LUNE : [1, 0.95, 0.85], i: moment === 'nuit' ? 0.3 : 0.2 });
    const flaques = [{ ...FEN, sol: 150, k: 0.55, dx: so.dx, c: so.c, i: so.i, meneaux: { v: [FEN.x + FEN.w / 2 - 1, FEN.x + FEN.w / 2], h: [FEN.y + 38] } }];
    return { cle: `salon|${moment}|${q}|${tele}|${ouverte(s, 'jardin')}`, def: { ambiant: AMBIANT_DEDANS[moment], ao: { haut: 0.18, cotes: 0.16, sol: 150 }, lampes, flaques } };
  },
  reflets(g, s, t) {
    const { moment } = normal(s), f = FEN;
    g.save(); g.beginPath(); g.rect(f.x, f.y, f.w, f.h); g.clip(); g.fillStyle = 'rgba(255,255,255,0.07)';
    for (const o of [12, 40]) { g.beginPath(); g.moveTo(f.x + o, f.y); g.lineTo(f.x + o + 8, f.y); g.lineTo(f.x + o - 30, f.y + f.h); g.lineTo(f.x + o - 38, f.y + f.h); g.fill(); }
    g.restore();
    if (moment === 'jour' || moment === 'matin') rayon(g, f, SOLEIL[moment].dx, moment === 'matin' ? 0.1 : 0.07, t);
  },
};

// ═════════════════════════════════════════════ Chambre du Fuji ═════════════════════════════════════════════
const FJ = { x: 28, y: 20, w: 220, h: 104 };
const SOMMET = { x: 126, y: 18 }, LAC = 80;
const pente = (y) => { const d = y - SOMMET.y; return 5 + d * 0.95 + d * d * 0.014; };
/** Le Fuji et sa vallée, en cache (le reflet dans le lac est animé à part). */
function paysageFuji(moment, saison) {
  return enCache(`fuji|${moment}|${saison}`, FJ.w, FJ.h, (g) => {
    const hz = horizon(moment), nuit = moment === 'nuit';
    const roche = mix(mix('#4E5D8A', hz, 0.25), '#0E0B22', nuit ? 0.45 : 0), roche2 = ombre(roche, 0.22);
    const neigeL = nuit ? '#B8C0E0' : moment === 'soir' ? '#FFD8C0' : '#FFFFFF', neigeO = nuit ? '#7E88B8' : moment === 'soir' ? '#B89AB8' : '#BCD0EA';
    const coiffe = { hiver: 32, printemps: 22, automne: 13, ete: 6 }[saison];
    relief(g, 0, 0, FJ.w, FJ.h, LAC - 2, { hauteur: 16, freq: 1.6, graine: 11, couleur: mix(roche, hz, 0.55) });
    motif(g, 0, SOMMET.y, FJ.w, LAC - SOMMET.y, (px, py) => {
      const dx = px - SOMMET.x, l = pente(py);
      if (Math.abs(dx) > l) return null;
      const u = py - SOMMET.y, ravine = Math.sin(dx * 0.55 + Math.sin(u * 0.2) * 2) > 0.7, droite = dx > l * 0.18 - 2;
      const bordNeige = coiffe + Math.round(Math.sin(dx * 0.7) * 3 + (ravine ? 4 : 0));
      if (u < bordNeige) return droite || (ravine && u > 4) ? neigeO : neigeL;
      const k = (u - coiffe) / (LAC - SOMMET.y - coiffe);
      return trame([droite ? roche2 : roche, droite ? ombre(roche2, 0.15) : roche2, mix(roche2, hz, 0.25)], (ravine ? 0.45 : 0.1) + k * 0.5, px, py);
    });
    // brume au pied du Fuji
    motif(g, 0, LAC - 16, FJ.w, 10, (px, py) => (bayer2(px, py) < ((py - (LAC - 16)) / 14) * 0.5 ? mix(hz, '#FFFFFF', nuit ? 0 : 0.2) : null));
    // pagode à cinq toits et collines de gauche
    const colline = (x) => 26 + Math.round(9 * Math.sin((x + 10) / 16));
    const vert = FEUILLAGE[saison === 'hiver' ? 'hiver' : saison === 'automne' ? 'automne' : 'ete'], ton = nuit ? ombre(vert[2], 0.55) : vert[2];
    const pg = { x: 46, y: LAC - colline(53) - 34 }, rouge = nuit ? '#5E2420' : '#B8322A', toitP = nuit ? '#1E1A28' : '#2F2A36';
    R(g, pg.x + 7, pg.y - 7, 1, 7, '#4A3B30'); for (let k = 0; k < 4; k++) R(g, pg.x + 6, pg.y - 6 + k * 2, 3, 1, '#B8862B');
    for (let k = 0; k < 5; k++) {
      const y = pg.y + k * 7, l = 8 + k * 2;
      R(g, pg.x + 4 - k, y + 2, 8 + k * 2, 5, rouge); R(g, pg.x + 4 - k, y + 2, 2, 5, clair(rouge, 0.2)); R(g, pg.x + 10 + k, y + 2, 2, 5, ombre(rouge, 0.3));
      R(g, pg.x + 8 - l, y, l * 2, 2, toitP); R(g, pg.x + 7 - l, y - 1, 2, 1, toitP); R(g, pg.x + 7 + l, y - 1, 2, 1, toitP); R(g, pg.x + 8 - l, y, l * 2, 1, clair(toitP, 0.2));
    }
    motif(g, 0, LAC - 36, 92, 36, (px, py) => { const top = LAC - colline(px); if (py < top) return null; return py === top ? clair(ton, 0.2) : hash(px >> 1, py >> 1) > 0.7 ? ombre(ton, 0.2) : ton; });
    for (let i = 0; i < 8; i++) { const x = 4 + i * 11, y = LAC - 16 - (i % 2) * 4; houppier(g, x + 5, y + 2, 6, 5, nuit ? vert.map((c) => ombre(c, 0.5)) : vert, i * 13, 4); R(g, x + 4, y + 6, 2, 5, '#3A2A22'); }
    motif(g, 0, LAC - 3, FJ.w, 3, (px, py) => (hash(px, py) > 0.5 ? ombre(ton, 0.3) : ombre(ton, 0.45)));
  });
}
function fuji(g, s, t) {
  const { moment, saison } = normal(s), f = FJ, nuit = moment === 'nuit';
  fondCiel(g, moment, f.x, f.y, f.w, f.h); astres(g, moment, f.x, f.y, f.w, 60, t); nuages(g, moment, f.x, f.y, f.w, 46, t, 4, 2, 40);
  const p = paysageFuji(moment, saison);
  if (!p) return;
  g.drawImage(p, 0, 0, f.w, LAC, f.x, f.y, f.w, LAC);
  // lac couleur du ciel, et le reflet du Fuji à l'envers (逆さ富士), qui ondule rang par rang
  const eau = mix('#2E5A7A', horizon(moment), nuit ? 0.15 : 0.4), y0 = f.y + LAC;
  degrade(g, f.x, y0, f.w, f.h - LAC, [mix(eau, horizon(moment), 0.3), eau, ombre(eau, 0.25)]);
  g.save(); g.globalAlpha = 0.5;
  for (let y = 0; y < f.h - LAC; y++) {
    const src = LAC - 1 - y * 2; if (src < SOMMET.y - 2) break;
    const ond = t ? Math.round(Math.sin(t * 1.6 + y * 0.9) * 1.5) : 0;
    g.drawImage(p, 0, src, f.w, 1, f.x + ond, y0 + y, f.w, 1);
  }
  g.restore();
  for (let i = 0; i < 7; i++) { const y = y0 + 3 + i * 3, x = f.x + ((bruit(i) * f.w + t * 6 * (i % 2 ? 1 : -1)) % f.w + f.w) % f.w; R(g, x, y, 6 + (i % 3) * 3, 1, nuit ? 'rgba(200,210,255,0.3)' : 'rgba(255,255,255,0.4)'); }
  if (nuit) for (let i = 0; i < 6; i++) R(g, f.x + f.w * 0.78 + 2 + Math.sin(t * 2 + i) * 2, y0 + 2 + i * 3, 3, 1, 'rgba(255,247,214,0.5)');
  if (!nuit) oiseaux(g, f.x, f.y + 26, f.w, t * 0.8);
  chute(g, saison, f.x, f.y, f.w, f.h, t, 16);
}
const ECH = { x: 352, w: 24 }; // échelle du toit
const chambre = {
  ciel(g, s, t) {
    fuji(g, s, t);
    if (ouverte(s, 'toit')) fondCiel(g, normal(s).moment, ECH.x + 2, 0, 20, 6);
  },
  fond(g, s) {
    bois(g, 0, 0, W, 6, '#5A3A26', { lame: 3, longueur: 50 });
    enduit(g, 0, 6, W, 140, '#F1E8D2', { haut: 0.16, cotes: 0.12 });
    bois(g, 0, 146, W, 6, BOIS_F, { lame: 6, longueur: 140 });
    // trappe du plafond : ouverte sur le ciel, ou fermée à clé
    R(g, ECH.x, 0, ECH.w, 7, '#3A2418');
    if (ouverte(s, 'toit')) g.clearRect(ECH.x + 2, 0, 20, 6);
    else { bois(g, ECH.x + 2, 0, 20, 6, '#6E4A30', { lame: 6, longueur: 20 }); R(g, ECH.x + 10, 3, 4, 3, '#B8862B'); }
    bois(g, 0, 152, W, 64, '#B98A55', { lame: 8, longueur: 84 });
    // grande fenêtre
    const f = FJ;
    g.clearRect(f.x, f.y, f.w, f.h);
    poteau(g, f.x - 5, f.y - 5, 5, f.h + 10, BOIS); poteau(g, f.x + f.w, f.y - 5, 5, f.h + 10, BOIS);
    bois(g, f.x - 5, f.y - 5, f.w + 10, 5, BOIS, { lame: 5, longueur: f.w + 10 });
    bois(g, f.x - 7, f.y + f.h, f.w + 14, 6, BOIS_C, { lame: 6, longueur: f.w + 14 }); R(g, f.x - 7, f.y + f.h + 6, f.w + 14, 1, ombre('#F1E8D2', 0.3));
    R(g, f.x + f.w / 2 - 1, f.y, 3, f.h, BOIS_F); R(g, f.x + f.w / 2 - 1, f.y, 1, f.h, BOIS);
    for (const x of [0, 252, 346, 378]) poteau(g, x, 6, 6, 140, BOIS);
    // meuble bas et platine
    bois(g, 20, 140, 48, 24, BOIS_F, { lame: 12, longueur: 48 }); R(g, 22, 142, 44, 9, '#3A2418'); R(g, 22, 153, 44, 9, '#3A2418'); R(g, 22, 142, 44, 1, '#6E4A30'); R(g, 22, 153, 44, 1, '#6E4A30');
    R(g, 42, 146, 4, 1, '#E9C46A'); R(g, 42, 157, 4, 1, '#E9C46A');
    R(g, 23, 131, 42, 9, '#2F2A26'); R(g, 23, 131, 42, 1, '#5E6470'); R(g, 25, 133, 26, 1, '#14100E');
    R(g, 58, 127, 2, 7, '#C9C2B5'); R(g, 53, 127, 6, 1, '#C9C2B5'); R(g, 61, 136, 2, 2, '#A3302A');
    // escalier qui descend au salon : ouverture dans le plancher, marches, rampe
    motif(g, 258, 148, 38, 14, (px, py) => trame(['#7A5232', '#4A2A1A', '#2A1810', '#140A06'], (py - 148) / 14 + (px - 258) / 60, px, py));
    for (let k = 0; k < 4; k++) R(g, 260 + k * 9, 150 + k * 3, 8, 1, '#9C6B3F');
    poteau(g, 256, 118, 3, 44, BOIS); poteau(g, 295, 118, 3, 44, BOIS);
    R(g, 255, 118, 45, 3, BOIS_C); R(g, 255, 118, 45, 1, clair(BOIS_C, 0.3)); R(g, 255, 121, 45, 1, ombre(BOIS_F, 0.4));
    for (let x = 263; x < 295; x += 8) { R(g, x, 121, 2, 27, BOIS); R(g, x + 1, 121, 1, 27, ombre(BOIS, 0.3)); }
    // échelle du toit
    for (const x of [ECH.x + 2, ECH.x + ECH.w - 5]) { R(g, x, 0, 3, 162, '#9C6B3F'); R(g, x, 0, 1, 162, '#C9A27A'); R(g, x + 2, 0, 1, 162, '#5C3A24'); }
    for (let y = 10; y < 160; y += 12) { R(g, ECH.x + 5, y, ECH.w - 10, 2, '#B07A4A'); R(g, ECH.x + 5, y + 2, ECH.w - 10, 1, '#5C3A24'); }
    // commode (tansu)
    img(g, MEUBLES.tansu, 298, 106, 3);
    // lampe andon près de l'escalier
    R(g, 236, 160, 12, 2, '#3A2418'); R(g, 237, 140, 1, 20, '#3A2418'); R(g, 246, 140, 1, 20, '#3A2418');
    papier(g, 238, 140, 8, 19, '#F4E8C8'); R(g, 238, 149, 8, 1, '#9C6B3F'); R(g, 236, 138, 12, 2, '#3A2418');
    // futon : matelas, couette à motif, oreiller
    R(g, 266, 182, 108, 20, '#ECE4D0'); R(g, 266, 200, 108, 3, '#B8AE98'); R(g, 266, 182, 108, 1, '#FFFFFF');
    motif(g, 290, 177, 84, 23, (px, py) => { const lx = px - 290, ly = py - 177; if (ly === 0) return '#5E8CB0'; if (ly === 22) return '#1E3450'; const m = ((lx >> 2) + (ly >> 2)) % 4 === 0 && (lx & 3) && (ly & 3); return m ? '#E9E2CF' : ly > 15 ? '#2C4A6E' : '#3B6290'; });
    R(g, 268, 179, 21, 10, '#FEFAE0'); R(g, 268, 188, 21, 2, '#C9C2B5'); R(g, 268, 179, 21, 1, '#FFFFFF');
  },
  sol(g, s, t) {
    R(g, 27, 130, 26, 2, '#160C0A');
    if (s.musique) { const k = Math.floor(t * 8) % 4; R(g, 29 + k * 5, 130, 3, 1, '#8C8C8C'); R(g, 39, 130, 2, 1, '#A3302A'); }
  },
  eclairage(s, t) {
    const { moment } = normal(s), nuit = nuitOuSoir(moment), so = SOLEIL[moment], lampes = [], fl = flamme(t, 7);
    if (nuit) lampes.push({ x: 242, y: 148, r: 120, ry: 0.8, c: BOUGIE, i: (moment === 'nuit' ? 1.0 : 0.7) * fl.f });
    if (s.musique) lampes.push({ x: 44, y: 134, r: 34, c: [1, 0.8, 0.45], i: 0.35 });
    if (ouverte(s, 'toit')) lampes.push({ x: 364, y: 4, r: 60, ry: 2.2, c: moment === 'nuit' ? LUNE : [1, 0.96, 0.86], i: moment === 'nuit' ? 0.3 : 0.25, bas: true });
    const flaques = [{ ...FJ, sol: 152, k: 0.5, dx: so.dx, c: so.c, i: so.i, meneaux: { v: [FJ.x + FJ.w / 2 - 1, FJ.x + FJ.w / 2, FJ.x + FJ.w / 2 + 1], h: [] } }];
    return { cle: `chambre|${moment}|${nuit ? fl.q : 0}|${!!s.musique}|${ouverte(s, 'toit')}`, def: { ambiant: AMBIANT_DEDANS[moment], ao: { haut: 0.16, cotes: 0.16, sol: 152 }, lampes, flaques } };
  },
  reflets(g, s, t) {
    const { moment } = normal(s);
    if (moment === 'jour' || moment === 'matin') rayon(g, { x: FJ.x, y: FJ.y + 40, w: FJ.w, h: FJ.h - 40 }, SOLEIL[moment].dx, 0.06, t);
    if (s.musique) for (let i = 0; i < 3; i++) { const d = (t * 0.5 + i / 3) % 1; R(g, 40 + Math.sin(t * 2 + i) * 6 + i * 6, 124 - d * 26, 2, 2, `rgba(255,236,170,${0.6 * (1 - d)})`); }
  },
};

// ═════════════════════════════════════════════ Jardin ═════════════════════════════════════════════
const KOI = [{ c: '#F0A050', d: '#FFFFFF', r: 0.0 }, { c: '#FFFFFF', d: '#C0342A', r: 2.1 }, { c: '#D96A2A', d: '#160C0A', r: 4.2 }];
const PS = { x: 306, y: 34, w: 36, h: 82 }; // porte du salon (shōji ouvert)
const jardin = {
  ciel(g, s, t) {
    const { moment, saison } = normal(s);
    fondCiel(g, moment, 0, 0, W, 130); astres(g, moment, 0, 0, W, 90, t); nuages(g, moment, 0, 0, W, 50, t, 5, 2.5, 44);
    const c = enCache(`jardin-loin|${moment}|${saison}`, W, 120, (gg) => {
      const hz = horizon(moment), nuit = moment === 'nuit';
      relief(gg, 0, 0, W, 120, 84, { hauteur: 44, freq: 0.8, graine: 4, couleur: mix(nuit ? '#1E2040' : '#5A6E9A', hz, 0.55), lueur: saison === 'hiver' ? mix('#FFFFFF', hz, 0.2) : null });
      relief(gg, 0, 0, W, 120, 98, { hauteur: 30, freq: 1.5, graine: 8, couleur: mix(nuit ? '#1A2A22' : FEUILLAGE[saison === 'hiver' ? 'hiver' : 'ete'][2], hz, 0.35) });
    });
    if (c) g.drawImage(c, 0, 0);
    if (moment !== 'nuit') oiseaux(g, 0, 18, W, t);
  },
  fond(g, s) {
    const { saison, moment } = normal(s), hiver = saison === 'hiver';
    g.clearRect(0, 0, W, H);
    // bambouseraie derrière la palissade
    const vb = ['#A8C46A', '#7F9C4A', '#5E7A36', '#3E5426'];
    for (let i = 0; i < 30; i++) {
      const x = 2 + i * 9 + Math.round(bruit(i) * 6), plan = i % 3, top = 12 + plan * 8 + Math.round(bruit(i + 2) * 8);
      if (x > 256) break;
      motif(g, x, top, 4, 92 - top, (px, py) => { const lx = px - x; if ((py - top) % 14 === 0) return vb[3]; return lx === 0 ? vb[plan === 2 ? 1 : 0] : lx === 3 ? vb[3] : vb[plan === 2 ? 2 : 1]; });
      for (let k = 0; k < 4; k++) { const fy = top + 6 + k * 15 + Math.round(bruit(i + k) * 6), d = (i + k) % 2 ? 1 : -1; for (let j = 0; j < 6; j++) R(g, x + 2 + d * (2 + j), fy + Math.round(j * 0.5), 2, 1, hiver && j < 2 ? '#FFFFFF' : vb[(j + k) % 2 ? 0 : 2]); }
    }
    // palissade de bambou (takegaki) et ses liens noirs
    motif(g, 0, 68, 262, 46, (px, py) => { const k = px % 5; if (k === 4) return '#8A7A48'; if (py === 68 || py === 113) return '#6E5A30'; const nd = (py - 68 + (px % 10 < 5 ? 0 : 7)) % 15 === 0; return nd ? '#A8965E' : k === 0 ? '#E0D29A' : hash(px >> 2, py >> 3) > 0.85 ? '#B8A66E' : '#CCBC82'; });
    for (const y of [78, 104]) { R(g, 0, y, 262, 3, '#6B4226'); R(g, 0, y, 262, 1, '#9C6B3F'); for (let x = 8; x < 262; x += 24) { R(g, x, y - 1, 4, 5, '#1E1A18'); R(g, x + 1, y - 1, 1, 1, '#4A4038'); } }
    R(g, 0, 66, 262, 3, '#9C6B3F'); R(g, 0, 66, 262, 1, '#C9A27A');
    // arbustes taillés (karikomi) au pied de la palissade
    const ab = hiver ? FEUILLAGE.hiver : saison === 'printemps' ? ['#F2A2C0', '#D9708E', '#9E4A6A', '#5E2A40'] : FEUILLAGE.ete;
    for (const [cx, rx] of [[150, 20], [186, 14], [232, 18]]) houppier(g, cx, 118, rx, 9, ab, cx, 6);
    // maison : toit, shōji (l'un ouvert sur le salon), engawa
    R(g, 258, 20, 126, 4, '#2A2420'); R(g, 262, 24, 122, 6, '#3A3440'); R(g, 262, 24, 122, 1, '#5E5868');
    for (const x of [262, 302, 342, 380]) poteau(g, x, 30, 4, 90, BOIS);
    for (const x of [266, 346]) { papier(g, x, 34, 36, 82); kumiko(g, x, 34, 36, 82, BOIS, 2, 5); }
    g.clearRect(PS.x, PS.y, PS.w, PS.h);
    bois(g, 262, 116, 122, 8, '#A87A4A', { lame: 4, longueur: 40 }); R(g, 262, 116, 122, 1, '#D8B080');
    R(g, 262, 124, 122, 4, '#4A2A1A');
    motif(g, 262, 128, 122, 20, (px, py) => trame(['#3A3440', '#2A2430', '#1C1820'], (py - 128) / 20, px, py));
    for (const x of [270, 330, 376]) poteau(g, x, 128, 4, 22, '#4A3B30');
    // pierre de marche (kutsunugi-ishi)
    motif(g, 300, 146, 44, 10, (px, py) => { const dx = (px - 322) / 22, dy = (py - 151) / 5; if (dx * dx + dy * dy > 1) return null; return dy < -0.4 ? (hiver ? '#FFFFFF' : '#D8D2C8') : hash(px, py) > 0.8 ? '#8C8A86' : '#A8A49C'; });
    // mousse
    motif(g, 0, 114, 262, 20, (px, py) => trame(hiver ? ['#FFFFFF', '#E6ECF0', '#C8D2DA'] : ['#9AAE5A', '#7A8E44', '#5A6E34'], 0.3 + (py - 114) / 40 + (hash(px >> 1, py >> 1) - 0.5) * 0.5, px, py));
    // gravier ratissé en cercles autour du bassin, en lignes ailleurs
    const gv = hiver ? ['#FFFFFF', '#F0F3F6', '#DCE2EA'] : ['#E6DEC8', '#D4CAB0', '#B8AC90'];
    motif(g, 0, 132, W, 84, (px, py) => {
      const d = Math.hypot((px - 112) / 2.6, py - 172), sillon = d < 54 ? Math.round(d) % 4 === 0 : (py - 132) % 4 === 0, n = hash(px, py);
      return sillon ? gv[2] : n > 0.85 ? gv[0] : n < 0.12 ? gv[2] : gv[1];
    });
    motif(g, 0, 132, 262, 4, (px, py) => trame(hiver ? ['#E6ECF0', '#C8D2DA'] : ['#6E8A3A', '#4E6A2C'], (py - 132) / 4, px, py));
    // pas japonais vers l'engawa
    for (const [x, y, w] of [[212, 196, 18], [238, 184, 16], [262, 172, 16], [286, 161, 16]]) motif(g, x, y, w, 7, (px, py) => { const dx = (px - x - w / 2) / (w / 2), dy = (py - y - 3.5) / 3.5; if (dx * dx + dy * dy > 1) return null; return dy < -0.3 ? (hiver ? '#FFFFFF' : '#C9C4BA') : dy > 0.5 ? '#6E6A64' : '#8E8A82'; });
    // bassin : margelle de pierres (l'eau est animée)
    for (let i = 0; i < 18; i++) { const a = (i / 18) * Math.PI * 2, x = 112 + Math.cos(a) * 67, y = 172 + Math.sin(a) * 24, w = 9 + (i % 3) * 2; motif(g, x - w / 2, y - 3, w, 7, (px, py) => { const dx = (px - x) / (w / 2), dy = (py - y) / 3.5; if (dx * dx + dy * dy > 1) return null; return dy < -0.3 ? (hiver ? '#FFFFFF' : '#C9C4BA') : dy > 0.4 ? '#5E5A56' : '#8E8A82'; }); }
    g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(112, 172, 62, 20, 0, 0, Math.PI * 2); g.fill(); g.restore();
    // lanterne de pierre (tōrō)
    const L = { x: 196, y: 102 }, pi = ['#C9C4BA', '#A8A49C', '#7E7A74', '#5A5652'];
    const bloc = (x, y, w, h) => motif(g, x, y, w, h, (px, py) => (px === x ? pi[0] : px >= x + w - 2 ? pi[2] : py === y ? pi[0] : hash(px, py) > 0.85 ? pi[3] : pi[1]));
    bloc(L.x + 7, L.y + 40, 10, 8); bloc(L.x + 10, L.y + 22, 4, 18); bloc(L.x + 3, L.y + 18, 18, 4); bloc(L.x + 6, L.y + 9, 12, 9); bloc(L.x - 1, L.y + 5, 26, 4); bloc(L.x + 6, L.y + 1, 12, 4); bloc(L.x + 10, L.y - 2, 4, 3);
    R(g, L.x + 9, L.y + 11, 6, 5, nuitOuSoir(moment) && s.lanterne !== false ? '#FFD98A' : '#2A2420');
    if (hiver) { R(g, L.x - 1, L.y + 3, 26, 2, '#FFFFFF'); R(g, L.x + 3, L.y + 16, 18, 2, '#FFFFFF'); R(g, L.x + 6, L.y - 1, 12, 2, '#FFFFFF'); }
    // arbre de saison à gauche
    motif(g, 14, 30, 14, 104, (px, py) => { const lx = px - 14, ax = 5 + Math.round(Math.sin(py * 0.05) * 2); if (Math.abs(lx - ax) > 3 + (py > 120 ? (py - 120) / 4 : 0)) return null; return lx < ax - 1 ? '#7A5A40' : lx > ax + 1 ? '#2E1E16' : '#4A3426'; });
    for (const [x, y, l, d] of [[20, 58, 18, 1], [16, 72, 16, -1], [20, 46, 12, 1]]) for (let i = 0; i < l; i++) R(g, x + i * d, y - Math.round(i * 0.45), 2, 2, '#3A2A1E');
    if (!hiver) { houppier(g, 26, 44, 30, 20, FEUILLAGE[saison], 3, 9); houppier(g, 44, 62, 16, 10, FEUILLAGE[saison], 17, 5); }
    else for (const [x, y, l] of [[22, 44, 14], [4, 56, 12], [22, 68, 10], [18, 36, 10]]) R(g, x, y - 2, l, 2, '#FFFFFF');
  },
  sol(g, s, t) {
    const { saison, moment } = normal(s), hiver = saison === 'hiver';
    // le salon, par la porte ouverte : sombre le jour, chaud le soir
    motif(g, PS.x, PS.y, PS.w, PS.h, (px, py) => trame(nuitOuSoir(moment) ? ['#8E6440', '#6E4A30', '#4A2A1A'] : ['#4A3426', '#2E1E16', '#1A100C'], ((py - PS.y) / PS.h) * 0.6 + Math.abs(px - PS.x - PS.w / 2) / PS.w, px, py));
    R(g, PS.x + 4, PS.y + PS.h - 6, PS.w - 8, 6, '#9C8A55'); R(g, PS.x + 4, PS.y + PS.h - 6, PS.w - 8, 1, '#C9B97A');
    // eau, reflets, ondes, carpes
    g.save(); g.beginPath(); g.ellipse(112, 172, 62, 20, 0, 0, Math.PI * 2); g.clip();
    degrade(g, 50, 152, 124, 40, hiver ? ['#C8DCE8', '#A8C4D6', '#8AAAC0'] : ['#4E8AA8', '#2E6A8A', '#1E4A66']);
    for (let i = 0; i < 9; i++) R(g, 54 + ((bruit(i) * 116 + t * 5) % 116), 155 + i * 4, 6 + (i % 3) * 3, 1, 'rgba(200,230,240,0.55)');
    for (const o of s.ondes ?? []) {
      const r = (t - o.t) * 18; if (r < 0 || r > 40) continue;
      g.strokeStyle = `rgba(254,250,224,${(1 - r / 40) * 0.8})`; g.lineWidth = 1; g.beginPath(); g.ellipse(o.x, o.y, r, r * 0.35, 0, 0, Math.PI * 2); g.stroke();
    }
    const onde = (s.ondes ?? []).filter((o) => t - o.t < 4).pop();
    KOI.forEach((k, i) => {
      const a = t * (0.35 + i * 0.07) + k.r;
      let x = 112 + Math.cos(a) * (40 - i * 8), y = 172 + Math.sin(a) * (12 - i * 2);
      if (onde) { const p = Math.min(1, (t - onde.t) / 1.5); x += (onde.x + (i - 1) * 6 - x) * p; y += (onde.y + (i - 1) * 2 - y) * p; }
      const dir = onde ? 1 : -Math.sin(a) >= 0 ? 1 : -1, ox = Math.round(x), oy = Math.round(y), q = Math.sin(t * 8 + i) > 0 ? 1 : 0;
      R(g, ox - 4, oy + 2, 9, 1, 'rgba(10,30,40,0.35)');
      R(g, ox - 4, oy, 9, 3, k.c); R(g, ox - 3, oy, 7, 1, clair(k.c, 0.3)); R(g, ox - 2 * dir, oy, 3, 2, k.d);
      R(g, ox + (dir > 0 ? -6 : 5), oy - q, 2, 3 + q, k.c); R(g, ox + (dir > 0 ? 3 : -4), oy, 1, 1, '#160C0A');
    });
    if (hiver) { g.globalAlpha = 0.3; R(g, 50, 152, 124, 40, '#FFFFFF'); g.globalAlpha = 1; }
    g.restore();
    // shishi-odoshi : le bambou se remplit, bascule, claque
    const cycle = t ? (t % 6) / 6 : 0, bascule = cycle > 0.85 ? -0.5 : cycle * 0.25;
    R(g, 178, 146, 3, 14, '#6B4226'); R(g, 192, 146, 3, 14, '#6B4226'); R(g, 178, 146, 1, 14, '#9C6B3F');
    g.save(); g.translate(186, 148); g.rotate(bascule); R(g, -14, -2, 28, 4, '#8A9A5B'); R(g, -14, -2, 28, 1, '#B8C878'); R(g, -14, -2, 2, 4, '#4E5E30'); g.restore();
    R(g, 168, 158, 10, 5, '#8E8A82'); R(g, 168, 158, 10, 1, '#C9C4BA');
    if (cycle > 0.85) for (let i = 0; i < 4; i++) R(g, 172 + i * 2, 150 + ((t * 40 + i * 3) % 10), 1, 2, '#A8D0DC');
    chute(g, saison, 0, 0, W, 210, t, hiver ? 44 : 20);
  },
  eclairage(s, t) {
    const { moment, saison } = normal(s), nuit = nuitOuSoir(moment), lampes = [], fl = flamme(t, 3), allumee = s.lanterne !== false;
    if (nuit && allumee) lampes.push({ x: 208, y: 116, r: 76, ry: 0.7, c: BOUGIE, i: (moment === 'nuit' ? 1.05 : 0.6) * fl.f });
    if (nuit) {
      for (const x of [284, 364]) lampes.push({ x, y: 80, r: 60, ry: 1.3, c: CHAUD, i: moment === 'nuit' ? 0.55 : 0.35 });
      lampes.push({ x: 324, y: 100, r: 70, ry: 1.2, c: CHAUD, i: moment === 'nuit' ? 0.75 : 0.45 });
    }
    if (moment === 'nuit') lampes.push({ x: 112, y: 172, r: 70, ry: 0.35, c: LUNE, i: 0.25 });
    return { cle: `jardin|${moment}|${saison}|${nuit && allumee ? fl.q : 0}|${allumee}`, def: { ambiant: AMBIANT_DEHORS[moment], lampes } };
  },
  reflets(g, s, t) {
    const { moment, saison } = normal(s);
    if (moment === 'nuit' && (saison === 'ete' || saison === 'printemps')) {
      for (let i = 0; i < 14; i++) {
        const x = 30 + bruit(i) * 320 + Math.sin(t * 0.7 + i) * 14, y = 100 + bruit(i + 30) * 90 + Math.cos(t * 0.9 + i * 2) * 8, a = Math.max(0, Math.sin(t * 2.2 + i * 1.7));
        halo(g, x, y, 6, '216,240,140', 0.5 * a); R(g, x, y, 1, 1, `rgba(232,255,170,${a})`);
      }
    }
    if (nuitOuSoir(moment) && s.lanterne !== false) halo(g, 208, 115, 14, '255,210,130', 0.35);
    if (moment === 'jour' || moment === 'matin') { g.save(); g.beginPath(); g.ellipse(112, 172, 62, 20, 0, 0, Math.PI * 2); g.clip(); for (let i = 0; i < 6; i++) R(g, 70 + ((bruit(i + 3) * 90 + t * 3) % 90), 160 + i * 4, 3, 1, 'rgba(255,255,240,0.35)'); g.restore(); }
  },
};

// ═════════════════════════════════════════════ Toit (Tokyo au loin) ═════════════════════════════════════════════
const CIEL_TOIT = {
  matin: ['#8E86C0', '#B9A6D6', '#E6B8B8', '#F6CFA6'], jour: ['#5C92CE', '#86B0DC', '#B4CCE6', '#D8DEEC'],
  soir: ['#2A1E52', '#5A2A6E', '#B03E78', '#F07A6A'], nuit: ['#06051A', '#0E0B2A', '#1E1446', '#3A1E5E'],
};
const IMMEUBLES = Array.from({ length: 40 }, (_, i) => ({ x: i * 10 - 6 + Math.round(bruit(i) * 6), w: 8 + Math.round(bruit(i + 1) * 9), h: 22 + Math.round(bruit(i + 2) * 48), plan: i % 3, toit: bruit(i + 5) }));
const GLYPHES = [ // ラーメン, en néon vertical (7 × 7)
  ['.#####.', '.......', '#######', '......#', '.....#.', '...##..', '.##....'],
  ['...#...', '...#...', '...#...', '...#...', '...#...', '...#...', '...#...'],
  ['.....#.', '.....#.', '.#..#..', '..##...', '..##...', '.#..#..', '#......'],
  ['.#.....', '..#...#', '......#', '.....#.', '....#..', '..##...', '##.....'],
];
/** La ville, en cache par moment : trois plans d'immeubles dans la brume, fenêtres le soir, tour de Tokyo, Skytree, Fuji. */
function ville(moment) {
  return enCache(`ville|${moment}`, W, 150, (g) => {
    const nuit = nuitOuSoir(moment), hz = CIEL_TOIT[moment][3];
    if (moment === 'matin' || moment === 'jour') motif(g, 140, 90, 90, 30, (px, py) => { const hm = 24 - Math.abs(px - 185) * 0.55; return 118 - py < hm ? (118 - py > hm - 4 ? '#F4F4FA' : mix('#9A94C8', hz, 0.45)) : null; });
    const T = { x: 118, y: 50 }, rouge = nuit ? '#E8743C' : '#D9584F';
    motif(g, T.x - 16, T.y - 12, 33, 100, (px, py) => {
      const y = py - T.y, l = 2 + y * 0.14, dx = px - T.x;
      if (y < 0) return dx === 0 ? '#C9C2B5' : null;
      if (Math.abs(dx) > l) return null;
      if ((y >= 30 && y < 33) || (y >= 56 && y < 59)) return rouge;
      const bande = Math.floor(y / 10) % 2 ? '#FEFAE0' : rouge, treillis = (Math.abs(dx) + y) % 4 === 0 || Math.abs(dx) > l - 1;
      return treillis ? ombre(bande, 0.2) : Math.abs(dx) < l * 0.3 && y > 60 ? null : bande;
    });
    const S = { x: 272, y: 16 };
    motif(g, S.x - 12, S.y - 8, 25, 136, (px, py) => { const y = py - S.y, dx = px - S.x, l = y < 40 ? 1 : 1 + (y - 40) * 0.07; if (y < 0) return dx === 0 ? '#C9C2B5' : null; if (Math.abs(dx) > l) return null; if ((y >= 36 && y < 39) || (y >= 54 && y < 58)) return nuit ? '#4FD8E8' : '#D8D2E0'; return dx > 0 ? (nuit ? '#6E90B0' : '#B8B4C8') : (nuit ? '#A8D0DC' : '#ECE8F0'); });
    for (const plan of [2, 1, 0]) {
      const base = ['#4A4E66', '#2E2A48', '#1A1630'][plan], ch = [0.6, 0.8, 1][plan], brume = [0.62, 0.38, 0.12][plan];
      for (const b of IMMEUBLES.filter((x) => x.plan === plan)) {
        const h = Math.round(b.h * ch) + plan * 4, y = 142 - h, x = b.x + plan * 4, c = nuit ? mix(base, hz, brume * 0.35) : mix(clair(base, 0.2), hz, brume);
        motif(g, x, y, b.w, h, (px, py) => { const lx = px - x; if (lx === 0) return clair(c, 0.12); if (lx === b.w - 1) return ombre(c, 0.2); if (!nuit && (py - y) % 4 === 2 && lx % 3 === 1) return mix(c, '#FFFFFF', 0.15); return c; });
        if (b.toit > 0.6) { R(g, x + 2, y - 3, b.w - 4, 3, ombre(c, 0.1)); R(g, x + 3, y - 5, 2, 2, ombre(c, 0.1)); }
        if (nuit) for (let wy = y + 3; wy < 140; wy += 4) for (let wx = x + 2; wx < x + b.w - 1; wx += 3) {
          const k = hash(wx * 7, wy * 13); if (k > (moment === 'soir' ? 0.62 : 0.5)) R(g, wx, wy, 1, 2, k > 0.95 ? '#9FE8F0' : k > 0.88 ? '#FFC48A' : '#FFE8A3');
        }
      }
    }
    if (nuit) { R(g, 196, 96, 22, 10, '#1E1446'); R(g, 197, 97, 20, 8, '#4FD8E8'); R(g, 199, 99, 6, 4, '#E8467C'); R(g, 207, 99, 8, 1, '#FEFAE0'); R(g, 207, 102, 6, 1, '#FEFAE0'); }
  });
}
const toit = {
  ciel(g, s, t) {
    const { moment } = normal(s), nuit = nuitOuSoir(moment);
    const c = enCache(`ciel-toit|${moment}`, W, 150, (gg) => {
      degrade(gg, 0, 0, W, 150, CIEL_TOIT[moment]);
      if (nuit) motif(gg, 0, 96, W, 54, (px, py) => (bayer2(px, py) < ((py - 96) / 54) * 0.6 ? '#7A2E6E' : null));
      if (moment === 'nuit') for (let i = 0; i < 40; i++) R(gg, Math.floor(bruit(i) * W), Math.floor(bruit(i + 9) * 60), 1, 1, bruit(i + 3) > 0.7 ? '#FFFFFF' : '#7B5CD6');
    });
    if (c) g.drawImage(c, 0, 0);
    if (moment === 'nuit') { halo(g, 64, 18, 18, '255,232,163', 0.25); motif(g, 60, 14, 9, 9, (px, py) => { const d = (px - 64) ** 2 + (py - 18) ** 2, e = (px - 66.5) ** 2 + (py - 16.5) ** 2; return d < 17 && e > 9 ? '#FFE8A3' : null; }); }
    if (!nuit) nuages(g, moment, 0, 0, W, 60, t, 4, 2, 40);
    const v = ville(moment);
    if (v) g.drawImage(v, 0, 0);
    if (nuit) {
      for (let i = 0; i < 8; i++) { const b = IMMEUBLES[(i * 5) % IMMEUBLES.length]; if (Math.floor(t * 1.2 + b.x) % 2 === 0) R(g, b.x + Math.floor(b.w / 2) + b.plan * 4, 142 - Math.round(b.h * [1, 0.8, 0.6][b.plan]) - b.plan * 4 - 2, 1, 2, '#E8467C'); }
      const clignote = (k) => Math.sin(t * (3 + k) + k * 5) > -0.7 || !t;
      if (clignote(1)) R(g, 30, 104, 3, 16, '#E8467C');
      if (clignote(2)) R(g, 76, 98, 12, 3, '#4FD8E8');
      if (clignote(3)) R(g, 226, 108, 3, 14, '#7B5CD6');
      R(g, 118, 40, 1, 1, Math.sin(t * 3) > 0 ? '#FF5050' : '#5E2420'); R(g, 272, 8, 1, 1, Math.sin(t * 2.5) > 0 ? '#FF5050' : '#5E2420');
    }
    // train aérien
    const pT = t ? ((t * 40) % 900) - 160 : -200;
    R(g, 0, 134, W, 2, '#2F2A3E'); for (let x = 6; x < W; x += 30) R(g, x, 136, 2, 8, '#2F2A3E');
    if (pT > -150 && pT < W) for (let k = 0; k < 4; k++) {
      const x = Math.round(pT + k * 34); R(g, x, 126, 32, 8, nuit ? '#5E6470' : '#D8D4CC'); R(g, x, 126, 32, 1, nuit ? '#8C8C96' : '#FFFFFF'); R(g, x, 131, 32, 1, '#3B6E8C');
      for (let w = 3; w < 30; w += 5) R(g, x + w, 128, 3, 2, nuit ? '#FFE8A3' : '#3A3F4A');
    }
  },
  fond(g, s) {
    const { saison } = normal(s), hiver = saison === 'hiver';
    g.clearRect(0, 0, W, H);
    // château d'eau
    motif(g, 12, 66, 48, 54, (px, py) => { const lx = px - 12; if (py === 66) return '#D8D2C8'; if ((py - 66) % 8 === 0) return '#6E737E'; return lx < 4 ? '#B4B0A8' : lx > 40 ? '#6E737E' : hash(px, py >> 2) > 0.92 ? '#8E6A50' : '#9A9A9E'; });
    if (hiver) R(g, 12, 64, 48, 3, '#FFFFFF');
    for (const x of [18, 52]) poteau(g, x, 120, 3, 36, '#3A3F4A');
    R(g, 18, 136, 37, 2, '#3A3F4A'); R(g, 20, 128, 33, 1, '#3A3F4A');
    // muret et rambarde
    beton(g, 0, 140, 300, 16, '#6E737E', { dalle: 20 }); R(g, 0, 140, 300, 2, '#A8ACB4');
    R(g, 0, 122, 300, 2, '#A8ACB4'); R(g, 0, 124, 300, 1, '#5E6470'); for (let x = 4; x < 300; x += 12) R(g, x, 122, 1, 18, '#8C9098');
    // cabanon, enseigne au néon « ラーメン », distributeur
    beton(g, 300, 56, 84, 100, '#8A8E98', { dalle: 28 }); R(g, 296, 52, 88, 5, '#4A4E58'); R(g, 296, 52, 88, 1, '#8C9098');
    R(g, 304, 58, 14, 40, '#1E1A28'); R(g, 304, 58, 14, 1, '#4A4458');
    GLYPHES.forEach((gl, k) => gl.forEach((l, y) => [...l].forEach((c, x) => { if (c === '#') R(g, 307 + x, 61 + k * 9 + y, 1, 1, '#FF7AB0'); })));
    R(g, 326, 60, 50, 30, '#5E6470'); R(g, 327, 61, 48, 28, '#3A3F4A'); for (let y = 63; y < 88; y += 3) R(g, 328, y, 46, 1, '#4A4E58');
    motif(g, 330, 104, 34, 56, (px, py) => { const lx = px - 330, ly = py - 104; if (lx === 0 || ly === 0) return '#FFFFFF'; if (lx === 33) return '#A8ACB4'; return '#E4E8EE'; });
    R(g, 332, 106, 30, 30, '#A8D0DC'); R(g, 332, 106, 30, 1, '#E0F4F8');
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) { const col = ['#C0342A', '#2C4A7E', '#4E8A3A', '#E9C46A', '#E8467C'][(r + c) % 5]; R(g, 334 + c * 6, 108 + r * 10, 4, 7, col); R(g, 334 + c * 6, 108 + r * 10, 1, 7, clair(col, 0.3)); R(g, 334 + c * 6, 115 + r * 10, 4, 1, '#5E6470'); }
    R(g, 332, 138, 30, 6, '#5E6470'); R(g, 336, 148, 22, 8, '#2F2A26'); R(g, 356, 140, 4, 4, '#E8467C'); R(g, 352, 140, 2, 4, '#4FD8E8');
    // sol de béton (dalles)
    beton(g, 0, 156, W, 60, hiver ? '#B8BCC6' : '#8A8F99', { dalle: 24 });
    motif(g, 0, 156, W, 3, (px, py) => trame(['#4A4E58', '#6E737E'], (py - 156) / 3, px, py));
    // trappe ouverte sur l'échelle de la chambre, couvercle relevé, rampes
    motif(g, 232, 166, 44, 14, (px, py) => { const lx = px - 232, ly = py - 166; if (lx < 2 || lx > 41 || ly < 2 || ly > 11) return lx < 2 || ly < 2 ? '#C9CDD4' : '#4A4E58'; return trame(['#3A2A22', '#22160E', '#120A06'], ly / 12, px, py); });
    for (let k = 0; k < 3; k++) R(g, 240, 170 + k * 3, 28, 1, '#7A5232');
    motif(g, 234, 144, 40, 22, (px, py) => { const lx = px - 234, ly = py - 144, p = lx - Math.round(ly * 0.35); if (p < 0 || p > 30 || ly > 20) return null; if (p === 0 || ly === 0) return '#C9CDD4'; return (p + ly) % 6 === 0 ? '#6E737E' : '#8C9098'; });
    for (const x of [230, 278]) { R(g, x, 148, 2, 22, '#E9C46A'); R(g, x, 148, 1, 22, '#FFF0A0'); R(g, x - 1, 147, 4, 2, '#E9C46A'); }
    // climatiseurs
    for (const x of [76, 100]) { motif(g, x, 156, 22, 20, (px, py) => { const lx = px - x, ly = py - 156; if (ly === 0) return '#E8E4DC'; if (lx === 21 || ly === 19) return '#8C8C8C'; return '#C9C2B5'; }); R(g, x + 2, 158, 18, 16, '#7A7A80'); R(g, x, 176, 22, 2, '#5E6470'); }
    // télescope sur trépied
    R(g, 196, 140, 2, 26, '#2F2A26'); R(g, 192, 160, 2, 6, '#2F2A26'); R(g, 200, 160, 2, 6, '#2F2A26'); R(g, 190, 164, 14, 2, '#2F2A26');
    g.save(); g.translate(198, 140); g.rotate(-0.42); R(g, -6, -4, 26, 7, '#2C4A7E'); R(g, -6, -4, 26, 2, '#4E72A8'); R(g, 16, -5, 5, 9, '#E9C46A'); R(g, 16, -5, 1, 9, '#FFF0A0'); R(g, -9, -3, 4, 5, '#2F2A26'); g.restore();
    // plantes en pot
    for (const [x, c] of [[150, '#C0342A'], [166, '#5E6470']]) { R(g, x, 150, 10, 8, c); R(g, x, 150, 10, 1, clair(c, 0.3)); houppier(g, x + 5, 144, 7, 5, hiver ? FEUILLAGE.hiver : FEUILLAGE.ete, x, 4); }
    poteau(g, 4, 40, 3, 100, '#3A3F4A');
    // fil de la guirlande (les ampoules s'allument dans les reflets)
    for (let x = 5; x <= 300; x++) R(g, x, Math.round(40 + Math.sin(((x - 5) / 295) * Math.PI) * 22), 1, 1, '#4A4656');
  },
  sol(g, s, t) {
    for (const x of [76, 100]) { const k = Math.floor(t * 12) % 2; R(g, x + 6, 160, 10, 8, '#5E6470'); R(g, x + (k ? 8 : 10), 161, 2, 6, '#C9C2B5'); R(g, x + 6, 163 + (k ? 1 : 0), 10, 2, '#C9C2B5'); }
    // flaque : reflète le ciel et les néons
    const nuit = nuitOuSoir(normal(s).moment);
    g.save(); g.beginPath(); g.ellipse(160, 200, 30, 5, 0, 0, Math.PI * 2); g.clip();
    degrade(g, 130, 195, 60, 10, nuit ? ['#3A1E5E', '#1E1446'] : ['#B4CCE6', '#86A0C0']);
    if (nuit) for (let i = 0; i < 5; i++) R(g, 136 + ((i * 11 + t * 3) % 46), 197 + (i % 3) * 2, 5, 1, i % 2 ? '#E8467C' : '#4FD8E8');
    R(g, 146 + Math.sin(t) * 2, 198, 10, 1, 'rgba(255,255,255,0.5)');
    g.restore();
  },
  eclairage(s, t) {
    const { moment } = normal(s), nuit = nuitOuSoir(moment), lampes = [];
    if (!nuit) return { cle: `toit|${moment}`, def: { ambiant: AMBIANT_DEHORS[moment], lampes } };
    const neon = !t || Math.sin(t * 9) > -0.85;
    lampes.push({ x: 311, y: 80, r: 96, ry: 1.1, c: ROSE, i: neon ? 0.95 : 0.4 });
    lampes.push({ x: 347, y: 124, r: 84, ry: 0.9, c: BLANC, i: 0.9 });
    lampes.push({ x: 254, y: 172, r: 40, ry: 0.5, c: CHAUD, i: 0.55 });
    for (let i = 0; i <= 24; i += 4) lampes.push({ x: 5 + (295 * i) / 24, y: 44 + Math.sin((i / 24) * Math.PI) * 22, r: 46, ry: 1.6, c: CHAUD, i: 0.32, bas: true });
    lampes.push({ x: 192, y: 260, r: 260, ry: 0.4, c: [0.6, 0.3, 0.8], i: 0.25 });
    return { cle: `toit|${moment}|${neon}`, def: { ambiant: AMBIANT_DEHORS[moment], lampes } };
  },
  reflets(g, s, t) {
    const nuit = nuitOuSoir(normal(s).moment), pts = 24;
    for (let i = 0; i <= pts; i++) {
      const x = 5 + (295 * i) / pts, y = 40 + Math.sin((i / pts) * Math.PI) * 22, on = !t || Math.sin(t * 1.5 + i * 0.8) > -0.6;
      if (i % 2 === 0 && nuit && on) { R(g, x, y + 1, 2, 2, '#FFE8A3'); halo(g, x + 1, y + 2, 6, '255,232,163', 0.4); }
    }
    if (nuit) { if (!t || Math.sin(t * 9) > -0.85) halo(g, 311, 80, 22, '255,90,160', 0.35); halo(g, 347, 121, 20, '200,240,255', 0.18); halo(g, 254, 172, 16, '255,200,130', 0.25); }
  },
};

/** Les pièces peintes, par id. */
export const PEINTRES = Object.freeze({ salon, chambre, jardin, toit });
export { W, H };
