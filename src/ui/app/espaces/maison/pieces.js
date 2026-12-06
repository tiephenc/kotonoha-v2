// KOTONOHA 2 · les quatre pièces de la maison, peintes en pixel art sur un canvas 384 × 216. Chaque pièce a quatre calques :
//  - `ciel(g, s, t)` : ce que l'on voit au loin (fenêtres, ciel, ville), animé, peint en premier ;
//  - `fond(g, s)` : la pièce elle-même, fixe, mise en cache ; les fenêtres et le ciel y restent transparents ;
//  - `sol(g, s, t)` : ce qui bouge dans la pièce, derrière l'avatar (eau, carpes, ventilateurs, rayon de soleil) ;
//  - `lumieres(g, s, t)` : ce qui brille le soir et la nuit, peint par-dessus le voile d'ombre (mode « lighter »).
// `s` : {moment, saison, livres, carnets, souvenirs, musique, lanterne, ondes}. `t` : secondes (0 en mouvement réduit).
// Dessins originaux ; palette de la maison lofi et du site.
import { peindre } from './pixel.js';
import { melange, paletteScene, MOMENTS, SAISONS_SCENE } from '../detente/scene-pixel.js';
import { GENERIQUES } from './images.js';
import { MEUBLES } from './images-maison.js';
import { W, H, GEOMETRIE } from './geometrie.js';

const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
const bruit = (n) => { const v = Math.sin(n * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); };
const img = (g, im, x, y, e = 1) => im && peindre(g, im, x, y, { e });
const halo = (g, x, y, r, c, a) => {
  const gr = g.createRadialGradient(x, y, 1, x, y, r);
  gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`);
  g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
};
export const normal = (s) => ({
  moment: MOMENTS.includes(s.moment) ? s.moment : 'jour',
  saison: SAISONS_SCENE.includes(s.saison) ? s.saison : 'ete',
});
const nuitOuSoir = (m) => m === 'nuit' || m === 'soir';

/** Voile d'ombre posé sur la pièce (pas sur le ciel) selon le moment. */
export const VOILE = Object.freeze({ matin: 'rgba(255,214,170,0.10)', jour: null, soir: 'rgba(96,44,40,0.28)', nuit: 'rgba(14,12,38,0.52)' });

// ——— Ciel commun ———
function cielDegrade(g, P, x, y, w, h) {
  const gr = g.createLinearGradient(0, y, 0, y + h);
  gr.addColorStop(0, P.ciel[0]); gr.addColorStop(1, P.ciel[1]);
  g.fillStyle = gr; g.fillRect(x, y, w, h);
}
function astres(g, moment, x, y, w, h, t) {
  if (moment === 'nuit') {
    for (let i = 0; i < 26; i++) {
      const sx = x + Math.floor(bruit(i) * w), sy = y + Math.floor(bruit(i + 50) * h * 0.7);
      g.fillStyle = (Math.sin(t * 2 + i) > 0.6) ? '#FFFFFF' : '#FEFAE0'; g.fillRect(sx, sy, 1, 1);
    }
    R(g, x + w * 0.78, y + 8, 7, 7, '#FEFAE0'); R(g, x + w * 0.78 + 5, y + 8, 2, 2, melange('#FEFAE0', '#C9C2B5', .5));
  } else if (moment === 'soir') {
    halo(g, x + w * 0.7, y + h * 0.62, 26, '252,191,73', .5); R(g, x + w * 0.7 - 5, y + h * 0.62 - 5, 10, 10, '#F4A259');
  } else {
    R(g, x + w * 0.8, y + 8, 8, 8, melange('#FEFAE0', '#FFFFFF', .6));
  }
}
function nuages(g, P, x, y, w, h, t, n = 3, vitesse = 3) {
  const c = melange(P.ciel[1], '#FFFFFF', .55);
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  for (let i = 0; i < n; i++) {
    const L = 22 + bruit(i + 3) * 26, px = x + ((bruit(i) * (w + L) + t * vitesse * (0.6 + bruit(i + 9))) % (w + L)) - L, py = y + 6 + bruit(i + 7) * h * 0.4;
    R(g, Math.round(px), Math.round(py), Math.round(L), 3, c); R(g, Math.round(px + 4), Math.round(py - 2), Math.round(L * 0.5), 2, c);
  }
  g.restore();
}
function oiseaux(g, x, y, w, t, c = '#2F2A26') {
  const p = (t * 9) % (w + 60) - 30;
  for (let i = 0; i < 3; i++) {
    const bx = Math.round(x + p - i * 7), by = Math.round(y + i * 3 + Math.sin(t * 2 + i) * 2), aile = Math.sin(t * 10 + i) > 0 ? -1 : 0;
    if (bx < x || bx > x + w - 4) continue;
    R(g, bx, by + aile, 1, 1, c); R(g, bx + 1, by + 1, 1, 1, c); R(g, bx + 2, by + aile, 1, 1, c);
  }
}
/** Pétales, feuilles, neige, ou rien (été) qui tombent dans un cadre. */
function chute(g, saison, x, y, w, h, t, n = 14) {
  if (saison === 'ete') return;
  const c = { printemps: ['#F2B8C6', '#E8A0A8'], automne: ['#BC6C25', '#A3302A'], hiver: ['#FFFFFF', '#E9E2CF'] }[saison];
  for (let i = 0; i < n; i++) {
    const v = 6 + bruit(i) * 8, py = y + ((bruit(i + 20) * h + t * v) % h), px = x + ((bruit(i + 40) * w + Math.sin(t + i) * 6 + t * 3) % w);
    g.fillStyle = c[i % 2]; g.fillRect(Math.round(px), Math.round(py), saison === 'hiver' ? 1 : 2, 1);
  }
}

// ——— Salon ———
const FEN = { x: 138, y: 18, w: 96, h: 80 };
const DOS = ['#A3302A', '#2C4A7E', '#606C38', '#B8862B', '#5B3A6E', '#3B6E8C', '#BC6C25'];

const salon = {
  ciel(g, s, t) {
    const { moment, saison } = normal(s), P = paletteScene(moment, saison), f = FEN;
    cielDegrade(g, P, f.x, f.y, f.w, f.h); astres(g, moment, f.x, f.y, f.w, f.h, t); nuages(g, P, f.x, f.y, f.w, 40, t);
    g.fillStyle = P.m1; for (let x = 0; x < f.w; x++) { const hm = 18 + Math.round(10 * Math.sin((x + 8) / 14)); g.fillRect(f.x + x, f.y + f.h - hm, 1, hm); }
    g.fillStyle = P.m3; for (let x = 0; x < f.w; x++) { const hm = 8 + Math.round(4 * Math.sin(x / 7)); g.fillRect(f.x + x, f.y + f.h - hm, 1, hm); }
    if (saison === 'hiver') R(g, f.x, f.y + f.h - 4, f.w, 4, P.neige);
    if (moment !== 'nuit') oiseaux(g, f.x, f.y + 14, f.w, t);
    chute(g, saison, f.x, f.y, f.w, f.h, t, 10);
  },
  fond(g, s) {
    R(g, 0, 0, W, 150, '#EFE6CF'); R(g, 0, 0, W, 8, '#6B4226'); R(g, 0, 8, W, 2, '#4A3B30'); R(g, 0, 142, W, 8, '#6B4226');
    for (const x of [0, 124, 276, 378]) { R(g, x, 0, 6, 150, '#9C6B3F'); R(g, x + 4, 0, 2, 150, '#6B4226'); }
    R(g, 0, 98, 124, 4, '#9C6B3F');
    const f = FEN;
    g.clearRect(f.x, f.y, f.w, f.h);
    R(g, f.x - 4, f.y - 4, f.w + 8, 4, '#6B4226'); R(g, f.x - 4, f.y + f.h, f.w + 8, 4, '#6B4226'); R(g, f.x - 4, f.y, 4, f.h, '#6B4226'); R(g, f.x + f.w, f.y, 4, f.h, '#6B4226');
    R(g, f.x + f.w / 2 - 1, f.y, 2, f.h, '#9C6B3F'); for (const k of [1, 2, 3]) R(g, f.x, f.y + (f.h / 4) * k, f.w, 1, '#9C6B3F');
    // tatamis
    R(g, 0, 150, W, 66, '#C9B97A'); for (let y = 152; y < H; y += 3) R(g, 0, y, W, 1, '#BBA968');
    R(g, 0, 150, W, 2, '#606C38'); R(g, 0, 182, W, 2, '#606C38'); for (const x of [96, 192, 288]) R(g, x, 150, 2, 66, '#606C38');
    // étagère aux souvenirs
    const e = GEOMETRIE.salon.meubles[0];
    R(g, e.x, e.y, e.w, e.h, '#6B4226'); R(g, e.x + 3, e.y + 3, e.w - 6, e.h - 6, '#4A3B30');
    for (let r = 0; r < 3; r++) R(g, e.x, e.y + 32 + r * 34, e.w, 3, '#9C6B3F');
    (s.souvenirs ?? []).slice(0, 15).forEach((im, i) => img(g, im, e.x + 4 + (i % 5) * 20, e.y + 14 + Math.floor(i / 5) * 34));
    // alcôve (tokonoma)
    R(g, 284, 22, 60, 124, '#9C6B3F'); R(g, 288, 26, 52, 112, '#E2D6B8'); R(g, 284, 136, 60, 10, '#6B4226'); R(g, 286, 136, 56, 2, '#9C6B3F');
    // bibliothèque
    const b = GEOMETRIE.salon.meubles[1];
    R(g, b.x, b.y, b.w, b.h, '#6B4226'); R(g, b.x + 2, b.y + 2, b.w - 4, b.h - 4, '#4A3B30');
    for (let r = 0; r < 4; r++) R(g, b.x, b.y + 26 + r * 27, b.w, 2, '#9C6B3F');
    for (let i = 0; i < Math.min(s.livres ?? 0, 24); i++) { const r = Math.floor(i / 6), c = i % 6; R(g, b.x + 3 + c * 4.4, b.y + 6 + r * 27 + (c % 2), 3, 20 - (c % 2), DOS[i % DOS.length]); }
    // télévision et carnets
    img(g, GENERIQUES.tele, 302, 162, 2);
    for (let i = 0; i < Math.min(s.carnets ?? 0, 6); i++) R(g, 302 + i * 6, 196, 5, 3, DOS[(i + 2) % DOS.length]);
    // coffre
    const c = GEOMETRIE.salon.meubles[3];
    R(g, c.x, c.y + 8, c.w, c.h - 8, '#8E4A16'); R(g, c.x, c.y, c.w, 10, '#BC6C25'); R(g, c.x, c.y + 10, c.w, 2, '#4A3B30');
    R(g, c.x + 4, c.y, 3, c.h, '#4A3B30'); R(g, c.x + c.w - 7, c.y, 3, c.h, '#4A3B30'); R(g, c.x + c.w / 2 - 3, c.y + 8, 6, 7, '#E9C46A');
  },
  sol(g, s, t) {
    const { moment } = normal(s);
    if (moment === 'jour' || moment === 'matin') {
      // rayon de soleil de la fenêtre sur les tatamis, poussières qui flottent
      g.save(); g.globalAlpha = moment === 'matin' ? 0.16 : 0.12; g.fillStyle = '#FFF6D8';
      g.beginPath(); g.moveTo(FEN.x, FEN.y + FEN.h); g.lineTo(FEN.x + FEN.w, FEN.y + FEN.h); g.lineTo(FEN.x + FEN.w + 60, 214); g.lineTo(FEN.x + 30, 214); g.closePath(); g.fill(); g.restore();
      for (let i = 0; i < 9; i++) {
        const px = FEN.x + 20 + ((bruit(i) * 110 + Math.sin(t * 0.4 + i) * 8) % 110), py = 110 + ((bruit(i + 5) * 90 - t * 2) % 90 + 90) % 90;
        R(g, Math.round(px), Math.round(py), 1, 1, 'rgba(255,250,224,0.7)');
      }
    }
    if ((s.carnets ?? 0) > 0) { // écran : une image qui change doucement
      const k = Math.floor(t * 1.5) % 4;
      R(g, 308, 176, 12, 6, ['#7FA7C9', '#A8D0DC', '#8A9A5B', '#E9C46A'][k]); R(g, 310 + (k % 3) * 3, 178, 3, 2, '#FEFAE0');
    }
  },
  lumieres(g, s, t) {
    const { moment } = normal(s);
    if (!nuitOuSoir(moment)) return;
    if ((s.carnets ?? 0) > 0) halo(g, 314, 180, 26, '168,208,220', 0.18 + 0.05 * Math.sin(t * 3));
  },
};

// ——— Chambre du Fuji ———
const FJ = { x: 28, y: 20, w: 220, h: 104 };
function fuji(g, s, t) {
  const { moment, saison } = normal(s), P = paletteScene(moment, saison), f = FJ;
  cielDegrade(g, P, f.x, f.y, f.w, f.h); astres(g, moment, f.x, f.y, f.w, 60, t); nuages(g, P, f.x, f.y, f.w, 46, t, 4, 2.5);
  const lac = f.y + 80, sommet = { x: f.x + 126, y: f.y + 18 };
  const roche = melange(P.m3, '#2C4A7E', .45), roche2 = melange(roche, '#160C0A', .2), neige = melange('#FFFFFF', P.ciel[1], moment === 'nuit' ? .55 : .12);
  const coiffe = { hiver: 30, printemps: 20, automne: 12, ete: 5 }[saison];
  const pente = (y) => { const d = y - sommet.y; return 5 + d * 0.95 + d * d * 0.014; };
  for (let y = sommet.y; y < lac; y++) {
    const dx = Math.round(pente(y)), neigeuse = y - sommet.y < coiffe + Math.round(Math.sin(y * 1.7) * 2);
    R(g, sommet.x - dx, y, dx * 2, 1, neigeuse ? neige : roche);
    R(g, sommet.x + Math.round(dx * 0.3), y, Math.round(dx * 0.7), 1, neigeuse ? melange(neige, '#7FA7C9', .25) : roche2);
    if (!neigeuse && (y - sommet.y) % 7 === 0) for (let k = -2; k <= 2; k++) R(g, sommet.x + Math.round(k * dx * 0.32), y, 1, 3, melange(roche2, '#160C0A', .2));
  }
  R(g, sommet.x - 6, sommet.y, 12, 2, neige);
  // collines et pagode (silhouette à cinq toits) à gauche
  const colline = (x) => 26 + Math.round(9 * Math.sin((x + 10) / 16));
  const pg = { x: f.x + 46, y: lac - colline(53) - 34 }, rouge = moment === 'nuit' ? '#5E2420' : '#A3302A';
  R(g, pg.x + 7, pg.y - 6, 1, 6, '#4A3B30');
  for (let k = 0; k < 5; k++) { const y = pg.y + k * 7, l = 8 + k * 2; R(g, pg.x + 8 - l, y, l * 2, 2, '#2F2A26'); R(g, pg.x + 4 - k, y + 2, 8 + k * 2, 5, rouge); }
  g.fillStyle = P.m3; for (let x = 0; x < 92; x++) { const hm = colline(x); g.fillRect(f.x + x, lac - hm, 1, hm); }
  // arbres de saison au pied des collines
  const feuille = { printemps: '#F2B8C6', ete: '#606C38', automne: '#BC6C25', hiver: '#E9E2CF' }[saison];
  for (let i = 0; i < 7; i++) {
    const x = f.x + 4 + i * 13, y = lac - 14 - (i % 2) * 4;
    if (saison === 'hiver') { R(g, x + 2, y + 1, 6, 6, '#3E6B48'); R(g, x + 1, y + 4, 8, 3, '#3E6B48'); R(g, x + 2, y, 6, 2, feuille); R(g, x + 1, y + 4, 3, 1, feuille); }
    else { R(g, x, y, 10, 7, feuille); R(g, x + 1, y, 8, 2, melange(feuille, '#FFFFFF', .2)); }
    R(g, x + 4, y + 7, 2, 4, '#4A3B30');
  }
  // lac : reflet du Fuji (逆さ富士), qui ondule
  R(g, f.x, lac, f.w, f.h - 80, melange('#3B6E8C', P.ciel[1], moment === 'nuit' ? .15 : .35));
  g.save(); g.globalAlpha = 0.45;
  for (let y = 0; y < f.h - 80; y++) {
    const src = lac - 1 - y * 2; if (src < sommet.y) break;
    const dx = Math.round(pente(src)), ond = Math.round(Math.sin(t * 1.6 + y * 0.9) * (t ? 1.5 : 0));
    R(g, sommet.x - dx + ond, lac + y, dx * 2, 1, src - sommet.y < coiffe ? neige : roche);
  }
  g.restore();
  for (let i = 0; i < 6; i++) { const y = lac + 4 + i * 4, x = f.x + ((bruit(i) * f.w + t * 6 * (i % 2 ? 1 : -1)) % f.w + f.w) % f.w; R(g, Math.round(x), y, 10, 1, 'rgba(255,255,255,0.35)'); }
  if (moment !== 'nuit') oiseaux(g, f.x, f.y + 26, f.w, t * 0.8);
  chute(g, saison, f.x, f.y, f.w, f.h, t, 16);
}
const chambre = {
  ciel: fuji,
  fond(g, s) {
    R(g, 0, 0, W, 150, '#F1E8D2'); R(g, 0, 0, W, 6, '#6B4226'); R(g, 0, 146, W, 6, '#6B4226');
    for (const x of [0, 258, 378]) { R(g, x, 0, 6, 150, '#9C6B3F'); R(g, x + 4, 0, 2, 150, '#6B4226'); }
    // plancher de bois
    R(g, 0, 150, W, 66, '#B98A55'); for (let y = 152; y < H; y += 8) R(g, 0, y, W, 1, '#9C6B3F');
    for (let y = 152, k = 0; y < H; y += 8, k++) for (let x = (k % 2) * 40; x < W; x += 80) R(g, x, y, 1, 8, '#8E6A3F');
    // grande fenêtre (shōji ouvert)
    const f = FJ;
    g.clearRect(f.x, f.y, f.w, f.h);
    R(g, f.x - 4, f.y - 4, f.w + 8, 4, '#6B4226'); R(g, f.x - 4, f.y + f.h, f.w + 8, 6, '#6B4226'); R(g, f.x - 4, f.y, 4, f.h, '#6B4226'); R(g, f.x + f.w, f.y, 4, f.h, '#6B4226');
    R(g, f.x + f.w / 2 - 1, f.y, 2, f.h, '#9C6B3F');
    // panneau de shōji repoussé à droite de la fenêtre
    R(g, f.x + f.w + 4, f.y - 4, 20, f.h + 8, '#9C6B3F'); R(g, f.x + f.w + 6, f.y - 2, 16, f.h + 4, '#FEFAE0');
    for (let k = 1; k < 6; k++) R(g, f.x + f.w + 6, f.y - 2 + k * 18, 16, 1, '#C9B97A'); R(g, f.x + f.w + 13, f.y - 2, 1, f.h + 4, '#C9B97A');
    // meuble bas et platine
    R(g, 20, 140, 48, 24, '#6B4226'); R(g, 22, 142, 44, 9, '#4A3B30'); R(g, 22, 153, 44, 9, '#4A3B30'); R(g, 42, 146, 4, 1, '#E9C46A'); R(g, 42, 157, 4, 1, '#E9C46A');
    R(g, 24, 132, 40, 8, '#2F2A26'); R(g, 26, 130, 36, 3, '#5E6470');
    R(g, 58, 128, 2, 6, '#C9C2B5'); R(g, 54, 128, 5, 1, '#C9C2B5');
    // commode (tansu)
    img(g, MEUBLES.tansu, 298, 106, 3);
    // futon
    R(g, 266, 182, 108, 20, '#E9E2CF'); R(g, 266, 200, 108, 3, '#C9C2B5');
    R(g, 290, 178, 84, 22, '#3B6E8C'); for (let x = 294; x < 372; x += 10) R(g, x, 180, 4, 18, '#2C4A7E');
    R(g, 268, 180, 20, 10, '#FEFAE0'); R(g, 268, 189, 20, 2, '#C9C2B5');
  },
  sol(g, s, t) {
    // disque qui tourne quand la musique joue
    R(g, 30, 129, 24, 3, '#160C0A');
    if (s.musique) { const k = Math.floor(t * 8) % 4; R(g, 32 + k * 5, 129, 3, 1, '#8C8C8C'); R(g, 41, 129, 2, 1, '#A3302A'); }
  },
  lumieres(g, s, t) {
    const { moment } = normal(s);
    if (moment === 'nuit') halo(g, FJ.x + FJ.w * 0.78 + 3, FJ.y + 11, 30, '254,250,224', 0.15);
    if (s.musique) halo(g, 44, 132, 18, '233,196,106', 0.12 + 0.05 * Math.sin(t * 4));
  },
};

// ——— Jardin ———
const KOI = [{ c: '#DDA15E', d: '#FFFFFF', r: 0.0 }, { c: '#FFFFFF', d: '#A3302A', r: 2.1 }, { c: '#BC6C25', d: '#160C0A', r: 4.2 }];
const jardin = {
  ciel(g, s, t) {
    const { moment, saison } = normal(s), P = paletteScene(moment, saison);
    cielDegrade(g, P, 0, 0, W, 120); astres(g, moment, 0, 0, W, 90, t); nuages(g, P, 0, 0, W, 50, t, 5, 3);
    g.fillStyle = P.m1; for (let x = 0; x < W; x++) { const hm = 30 + Math.round(12 * Math.sin((x + 30) / 40)); g.fillRect(x, 96 - hm, 1, hm); }
    if (moment !== 'nuit') oiseaux(g, 0, 18, W, t);
  },
  fond(g, s) {
    const { saison } = normal(s);
    g.clearRect(0, 0, W, H);
    // bosquet de bambous derrière la palissade
    for (let i = 0; i < 26; i++) {
      const x = 6 + i * 10 + Math.round(bruit(i) * 6), c = i % 2 ? '#606C38' : '#8A9A5B';
      if (x > 250) break;
      R(g, x, 26 + (i % 3) * 6, 3, 60, c); for (let y = 34; y < 86; y += 12) R(g, x, y + (i % 3) * 2, 3, 1, '#3E6B48');
      R(g, x - 3, 30 + (i % 4) * 8, 4, 2, '#8DB36B'); R(g, x + 3, 40 + (i % 3) * 9, 4, 2, '#8DB36B');
    }
    // palissade de bambou
    R(g, 0, 70, 262, 44, '#C9B97A'); for (let x = 0; x < 262; x += 5) { R(g, x, 70, 4, 44, x % 10 ? '#BBA968' : '#D6C78C'); R(g, x + 4, 70, 1, 44, '#9C8A55'); }
    for (const y of [78, 104]) { R(g, 0, y, 262, 3, '#6B4226'); for (let x = 8; x < 262; x += 24) R(g, x, y - 1, 4, 5, '#2F2A26'); }
    R(g, 0, 68, 262, 3, '#9C6B3F');
    // maison et engawa à droite
    R(g, 262, 30, 122, 90, '#EFE6CF'); R(g, 262, 26, 122, 6, '#2F2A26'); R(g, 258, 22, 126, 4, '#4A3B30');
    for (const x of [262, 302, 342, 380]) R(g, x, 30, 4, 90, '#6B4226');
    for (const x of [266, 306, 346]) { R(g, x, 34, 36, 80, '#FEFAE0'); for (let k = 1; k < 5; k++) R(g, x, 34 + k * 16, 36, 1, '#C9B97A'); R(g, x + 17, 34, 1, 80, '#C9B97A'); }
    R(g, 262, 116, 122, 8, '#9C6B3F'); for (let x = 262; x < 384; x += 12) R(g, x, 116, 1, 8, '#6B4226');
    R(g, 262, 124, 122, 4, '#6B4226'); for (const x of [270, 330, 376]) R(g, x, 128, 4, 22, '#4A3B30');
    // sol : mousse et gravier ratissé
    R(g, 0, 114, 262, 36, saison === 'hiver' ? '#E9E2CF' : '#7A8B4A'); R(g, 262, 150, 122, 0, '#7A8B4A');
    R(g, 0, 132, W, 84, saison === 'hiver' ? '#F1ECE0' : '#D8D0BC');
    for (let y = 136; y < H; y += 4) for (let x = 0; x < W; x += 2) if (!(((x - 112) / 72) ** 2 + ((y - 172) / 30) ** 2 < 1)) R(g, x, y, 2, 1, saison === 'hiver' ? '#E2DCCC' : '#C6BDA6');
    R(g, 0, 128, 262, 6, saison === 'hiver' ? '#E9E2CF' : '#606C38');
    // pierres de gué vers l'engawa
    for (const [x, y] of [[214, 196], [240, 184], [262, 170], [286, 160]]) { R(g, x, y, 16, 6, '#8C8C8C'); R(g, x + 2, y, 12, 2, '#C9C2B5'); }
    // bordure du bassin (l'eau est animée)
    g.fillStyle = '#5E6470'; g.beginPath(); g.ellipse(112, 172, 70, 26, 0, 0, Math.PI * 2); g.fill();
    for (let i = 0; i < 16; i++) { const a = (i / 16) * Math.PI * 2; R(g, Math.round(112 + Math.cos(a) * 68 - 4), Math.round(172 + Math.sin(a) * 25 - 2), 8, 5, i % 2 ? '#8C8C8C' : '#C9C2B5'); }
    g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(112, 172, 62, 20, 0, 0, Math.PI * 2); g.fill(); g.globalCompositeOperation = 'source-over';
    // lanterne de pierre (tōrō)
    const L = { x: 196, y: 102 };
    R(g, L.x + 8, L.y + 40, 8, 8, '#8C8C8C'); R(g, L.x + 10, L.y + 22, 4, 18, '#8C8C8C'); R(g, L.x + 4, L.y + 18, 16, 4, '#C9C2B5');
    R(g, L.x + 6, L.y + 10, 12, 8, '#8C8C8C'); R(g, L.x + 9, L.y + 12, 6, 4, '#2F2A26'); R(g, L.x, L.y + 6, 24, 4, '#C9C2B5'); R(g, L.x + 6, L.y + 2, 12, 4, '#8C8C8C'); R(g, L.x + 10, L.y, 4, 2, '#8C8C8C');
    if (saison === 'hiver') { R(g, L.x, L.y + 4, 24, 2, '#FFFFFF'); R(g, L.x + 4, L.y + 16, 16, 2, '#FFFFFF'); }
    // arbre de saison à gauche
    R(g, 18, 40, 8, 92, '#4A3B30'); R(g, 26, 60, 14, 3, '#4A3B30'); R(g, 6, 74, 12, 3, '#4A3B30');
    const feuilles = { printemps: ['#F2B8C6', '#E8A0A8'], ete: ['#606C38', '#8A9A5B'], automne: ['#BC6C25', '#A3302A'], hiver: null }[saison];
    if (feuilles) for (let i = 0; i < 60; i++) { const a = bruit(i) * Math.PI * 2, r = bruit(i + 70) * 30; R(g, Math.round(22 + Math.cos(a) * r * 1.4), Math.round(46 + Math.sin(a) * r * 0.7), 6, 4, feuilles[i % 2]); }
    else {
      for (const [x, y, l, d] of [[26, 50, 16, -1], [6, 62, 14, 1], [26, 74, 12, -1], [8, 86, 10, 1], [22, 40, 10, -2]]) for (let i = 0; i < l; i++) R(g, d > 0 ? x + i : x + i, y + Math.round(i * (d > 0 ? -0.4 : -0.5)), 2, 2, '#4A3B30');
      for (const [x, y, l] of [[26, 48, 14], [6, 60, 12], [26, 72, 10], [18, 38, 10]]) R(g, x, y - 2, l, 2, '#FFFFFF');
    }
  },
  sol(g, s, t) {
    const { saison } = normal(s);
    // eau, reflets et ondes
    g.save(); g.beginPath(); g.ellipse(112, 172, 62, 20, 0, 0, Math.PI * 2); g.clip();
    R(g, 50, 152, 124, 40, saison === 'hiver' ? '#A8D0DC' : '#3B6E8C');
    for (let i = 0; i < 8; i++) R(g, 56 + ((bruit(i) * 110 + t * 5) % 110), 156 + i * 4, 8, 1, 'rgba(168,208,220,0.6)');
    for (const o of s.ondes ?? []) {
      const r = (t - o.t) * 18; if (r < 0 || r > 40) continue;
      g.strokeStyle = `rgba(254,250,224,${(1 - r / 40) * 0.8})`; g.lineWidth = 1; g.beginPath(); g.ellipse(o.x, o.y, r, r * 0.35, 0, 0, Math.PI * 2); g.stroke();
    }
    // carpes : elles tournent, ou viennent vers la dernière onde
    const onde = (s.ondes ?? []).filter((o) => t - o.t < 4).pop();
    KOI.forEach((k, i) => {
      const a = t * (0.35 + i * 0.07) + k.r;
      let x = 112 + Math.cos(a) * (40 - i * 8), y = 172 + Math.sin(a) * (12 - i * 2);
      if (onde) { const p = Math.min(1, (t - onde.t) / 1.5); x += (onde.x + (i - 1) * 6 - x) * p; y += (onde.y + (i - 1) * 2 - y) * p; }
      const dir = onde ? 1 : -Math.sin(a) >= 0 ? 1 : -1;
      R(g, Math.round(x - 4), Math.round(y), 8, 3, k.c); R(g, Math.round(x - 2 * dir), Math.round(y), 3, 2, k.d); R(g, Math.round(x + (dir > 0 ? -6 : 4)), Math.round(y), 2, 3, k.c);
    });
    if (saison === 'hiver') { g.globalAlpha = .35; R(g, 50, 152, 124, 40, '#FFFFFF'); g.globalAlpha = 1; }
    g.restore();
    // shishi-odoshi : le bambou se remplit, bascule, claque
    const cycle = t ? (t % 6) / 6 : 0, bascule = cycle > 0.85 ? -0.5 : cycle * 0.25;
    R(g, 178, 146, 3, 14, '#6B4226'); R(g, 192, 146, 3, 14, '#6B4226');
    g.save(); g.translate(186, 148); g.rotate(bascule); R(g, -14, -2, 28, 4, '#8A9A5B'); R(g, -14, -2, 2, 4, '#606C38'); g.restore();
    R(g, 170, 158, 8, 4, '#8C8C8C');
    if (cycle > 0.85) for (let i = 0; i < 4; i++) R(g, 172 + i * 2, 150 + ((t * 40 + i * 3) % 10), 1, 2, '#A8D0DC');
    chute(g, saison, 0, 0, W, 210, t, saison === 'hiver' ? 40 : 18);
  },
  lumieres(g, s, t) {
    const { moment, saison } = normal(s);
    if (s.lanterne !== false && nuitOuSoir(moment)) halo(g, 208, 116, 34, '252,191,73', 0.32 + 0.04 * Math.sin(t * 5));
    if (moment === 'nuit' && (saison === 'ete' || saison === 'printemps')) {
      for (let i = 0; i < 12; i++) {
        const x = 30 + bruit(i) * 320 + Math.sin(t * 0.7 + i) * 14, y = 110 + bruit(i + 30) * 80 + Math.cos(t * 0.9 + i * 2) * 8, a = 0.3 + 0.7 * Math.max(0, Math.sin(t * 2.2 + i * 1.7));
        halo(g, x, y, 5, '216,240,140', 0.45 * a); R(g, Math.round(x), Math.round(y), 1, 1, `rgba(232,255,170,${a})`);
      }
    }
  },
};

// ——— Toit (Tokyo au loin) ———
const CIEL_TOIT = { matin: ['#B9A6D6', '#F2C9A0'], jour: ['#8FB3D9', '#D7D2E8'], soir: ['#4B2A6E', '#E8467C'], nuit: ['#0E0B22', '#3A2466'] };
const IMMEUBLES = Array.from({ length: 34 }, (_, i) => ({ x: i * 12 - 6 + Math.round(bruit(i) * 6), w: 9 + Math.round(bruit(i + 1) * 8), h: 26 + Math.round(bruit(i + 2) * 46), plan: i % 3 }));
const toit = {
  ciel(g, s, t) {
    const { moment } = normal(s), [a, b] = CIEL_TOIT[moment], nuit = nuitOuSoir(moment);
    const gr = g.createLinearGradient(0, 0, 0, 150); gr.addColorStop(0, a); gr.addColorStop(1, b); g.fillStyle = gr; g.fillRect(0, 0, W, 150);
    if (moment === 'nuit') for (let i = 0; i < 30; i++) R(g, Math.floor(bruit(i) * W), Math.floor(bruit(i + 9) * 60), 1, 1, Math.sin(t * 3 + i) > .5 ? '#FFFFFF' : '#7B5CD6');
    if (moment === 'nuit') { R(g, 60, 14, 8, 8, '#FFE8A3'); R(g, 64, 14, 4, 4, '#3A2466'); }
    // Fuji très loin, par temps clair
    if (moment === 'matin' || moment === 'jour') { g.fillStyle = 'rgba(180,170,210,0.7)'; for (let x = 0; x < 70; x++) { const hm = Math.max(0, 22 - Math.abs(x - 35) * 0.7); g.fillRect(150 + x, 116 - hm, 1, hm); } R(g, 180, 95, 10, 3, 'rgba(255,255,255,0.7)'); }
    // tour de Tokyo (rouge et blanche)
    const T = { x: 118, y: 52 }, rouge = nuit ? '#E8743C' : '#D9584F';
    for (let y = 0; y < 86; y++) { const l = Math.round(2 + y * 0.14); R(g, T.x - l, T.y + y, l * 2 + 1, 1, Math.floor(y / 10) % 2 ? '#FEFAE0' : rouge); if (y % 6 === 0 && y > 20) R(g, T.x - l + 1, T.y + y, l * 2 - 1, 1, 'rgba(0,0,0,0.25)'); }
    R(g, T.x, T.y - 10, 1, 10, '#C9C2B5'); R(g, T.x - 6, T.y + 30, 13, 3, rouge); R(g, T.x - 9, T.y + 56, 19, 3, rouge);
    // Skytree (fine, bleutée)
    const S = { x: 272, y: 18 };
    for (let y = 0; y < 120; y++) { const l = y < 40 ? 1 : Math.round(1 + (y - 40) * 0.07); R(g, S.x - l, S.y + y, l * 2 + 1, 1, nuit ? '#A8D0DC' : '#E9E2CF'); }
    R(g, S.x - 4, S.y + 36, 9, 3, nuit ? '#4FD8E8' : '#C9C2B5'); R(g, S.x - 5, S.y + 54, 11, 4, nuit ? '#7B5CD6' : '#C9C2B5'); R(g, S.x, S.y - 8, 1, 8, '#C9C2B5');
    // immeubles : trois plans, fenêtres allumées le soir
    for (const plan of [2, 1, 0]) {
      const c = ['#3A3F4A', '#2F2A3E', '#1E1A33'][plan], ch = [0.6, 0.8, 1][plan];
      for (const b of IMMEUBLES.filter((x) => x.plan === plan)) {
        const h = Math.round(b.h * ch) + plan * 4, y = 142 - h, x = b.x + plan * 4;
        R(g, x, y, b.w, h, nuit ? c : melange(c, a, 0.55 - plan * 0.12));
        if (nuit) for (let wy = y + 3; wy < 140; wy += 4) for (let wx = x + 2; wx < x + b.w - 1; wx += 3) {
          const k = bruit(wx * 7 + wy * 13); if (k > 0.55) R(g, wx, wy, 1, 2, k > 0.93 ? (Math.sin(t * 0.8 + k * 40) > 0 ? '#4FD8E8' : '#E8467C') : '#FFE8A3');
        }
        if (h > 50) { const on = Math.floor(t * 1.2 + b.x) % 2 === 0; R(g, x + Math.floor(b.w / 2), y - 2, 1, 2, on ? '#E8467C' : '#5E2420'); }
      }
    }
    // néons qui clignotent sur les immeubles proches
    if (nuit) {
      const clignote = (k) => (Math.sin(t * (3 + k) + k * 5) > -0.7 || !t);
      if (clignote(1)) R(g, 30, 104, 3, 16, '#E8467C');
      if (clignote(2)) R(g, 76, 98, 12, 3, '#4FD8E8');
      if (clignote(3)) R(g, 226, 108, 3, 14, '#7B5CD6');
      if (clignote(4)) R(g, 300, 100, 10, 3, '#E8467C');
    }
    // train aérien qui passe
    const pT = t ? ((t * 40) % 900) - 160 : -200;
    R(g, 0, 134, W, 2, '#2F2A3E');
    if (pT > -150 && pT < W) for (let k = 0; k < 4; k++) {
      const x = Math.round(pT + k * 34); R(g, x, 126, 32, 8, nuit ? '#5E6470' : '#C9C2B5'); R(g, x, 132, 32, 1, '#3B6E8C');
      for (let w = 3; w < 30; w += 5) R(g, x + w, 128, 3, 2, nuit ? '#FFE8A3' : '#3A3F4A');
    }
  },
  fond(g, s) {
    const { saison } = normal(s);
    g.clearRect(0, 0, W, H);
    // château d'eau
    R(g, 12, 66, 48, 54, '#8C8C8C'); R(g, 12, 66, 48, 4, '#C9C2B5'); for (let y = 74; y < 120; y += 8) R(g, 12, y, 48, 1, '#5E6470');
    R(g, 18, 120, 3, 36, '#3A3F4A'); R(g, 52, 120, 3, 36, '#3A3F4A'); R(g, 18, 136, 37, 2, '#3A3F4A');
    // muret et rambarde
    R(g, 0, 140, 300, 16, '#5E6470'); R(g, 0, 140, 300, 2, '#8C8C8C'); for (let x = 0; x < 300; x += 20) R(g, x, 142, 1, 14, '#3A3F4A');
    R(g, 0, 122, 300, 2, '#8C8C8C'); for (let x = 4; x < 300; x += 12) R(g, x, 122, 1, 18, '#8C8C8C');
    // cage d'escalier, porte
    R(g, 300, 56, 84, 100, '#8C8C8C'); R(g, 296, 52, 88, 6, '#5E6470'); for (let y = 64; y < 156; y += 10) R(g, 300, y, 84, 1, '#7A7A7A');
    R(g, 304, 100, 22, 56, '#3A3F4A'); R(g, 306, 102, 18, 52, '#5E6470'); R(g, 320, 126, 2, 4, '#E9C46A');
    // distributeur de boissons
    R(g, 330, 104, 34, 56, '#E9E2CF'); R(g, 332, 106, 30, 30, '#A8D0DC');
    for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) R(g, 334 + c * 6, 108 + r * 10, 4, 7, ['#A3302A', '#2C4A7E', '#606C38', '#E9C46A', '#E8467C'][(r + c) % 5]);
    R(g, 332, 138, 30, 6, '#5E6470'); R(g, 336, 148, 22, 8, '#2F2A26'); R(g, 356, 140, 4, 4, '#E8467C');
    // sol de béton, flaque
    R(g, 0, 156, 300, 60, '#8A8F99'); R(g, 300, 156, 84, 60, '#8A8F99');
    for (let y = 164; y < H; y += 12) R(g, 0, y, W, 1, '#767B85'); for (let x = 0; x < W; x += 24) R(g, x, 156, 1, 60, '#767B85');
    g.fillStyle = saison === 'hiver' ? '#A8B8C8' : '#5E6A80'; g.beginPath(); g.ellipse(160, 200, 30, 5, 0, 0, Math.PI * 2); g.fill();
    // climatiseurs
    for (const x of [76, 100]) { R(g, x, 156, 22, 20, '#C9C2B5'); R(g, x + 2, 158, 18, 16, '#8C8C8C'); R(g, x, 176, 22, 2, '#5E6470'); }
    // télescope sur trépied
    R(g, 196, 140, 2, 26, '#2F2A26'); R(g, 192, 160, 2, 6, '#2F2A26'); R(g, 200, 160, 2, 6, '#2F2A26'); R(g, 190, 164, 14, 2, '#2F2A26');
    g.save(); g.translate(198, 140); g.rotate(-0.42); R(g, -6, -4, 26, 7, '#2C4A7E'); R(g, 16, -5, 5, 9, '#E9C46A'); R(g, -9, -3, 4, 5, '#2F2A26'); g.restore();
    // poteau et fil des guirlandes
    R(g, 4, 40, 2, 100, '#3A3F4A');
  },
  sol(g, s, t) {
    // pales des climatiseurs
    for (const x of [76, 100]) { const k = Math.floor(t * 12) % 2; R(g, x + 6, 160, 10, 8, '#5E6470'); R(g, x + (k ? 8 : 10), 161, 2, 6, '#C9C2B5'); R(g, x + 6, 163 + (k ? 1 : 0), 10, 2, '#C9C2B5'); }
    const { moment } = normal(s);
    if (nuitOuSoir(moment)) for (let i = 0; i < 4; i++) R(g, 140 + ((i * 13 + t * 4) % 40), 198 + (i % 2) * 2, 6, 1, i % 2 ? 'rgba(232,70,124,0.6)' : 'rgba(79,216,232,0.6)');
  },
  lumieres(g, s, t) {
    const { moment } = normal(s), nuit = nuitOuSoir(moment);
    // guirlande d'ampoules entre le poteau et la cage d'escalier
    const pts = 24;
    for (let i = 0; i <= pts; i++) {
      const x = 5 + (295 * i) / pts, y = 40 + Math.sin((i / pts) * Math.PI) * 22, on = !t || Math.sin(t * 1.5 + i * 0.8) > -0.6;
      R(g, Math.round(x), Math.round(y), 1, 1, '#3A3F4A');
      if (i % 2 === 0) { R(g, Math.round(x), Math.round(y) + 1, 2, 2, nuit && on ? '#FFE8A3' : '#C9C2B5'); if (nuit && on) halo(g, x + 1, y + 2, 7, '255,232,163', 0.35); }
    }
    if (nuit) halo(g, 347, 122, 30, '168,208,220', 0.25 + 0.03 * Math.sin(t * 7));
  },
};

/** Les pièces peintes, par id. */
export const PEINTRES = Object.freeze({ salon, chambre, jardin, toit });
export { W, H };
