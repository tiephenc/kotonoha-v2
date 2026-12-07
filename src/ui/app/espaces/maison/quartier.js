// KOTONOHA 2 · le quartier devant la maison, peint en pixel art comme les pièces (pieces.js) : la rue, le cinéma, la bibliothèque,
// le musée et la boîte de nuit. Chaque lieu a les cinq faces des pièces : `ciel`, `fond` (en cache), `sol` (animé, derrière
// l'avatar), `eclairage` (voir lumiere.js) et `reflets` (en mode « lighter »). Dessins originaux : aucune œuvre, aucune marque.
// `s` : l'état de la scène (moment, saison, dvd, lectures, souvenirs, musique…), `t` : secondes (0 en mouvement réduit).
import { W, H } from './geometrie.js';
import { mix, ombre, clair, bruit, hash, trame, motif, degrade, bois, poteau, enduit, beton } from './rendu.js';
import {
  R, img, halo, normal, nuitOuSoir, enCache, CHAUD, ROSE, BLANC, TELE, BOUGIE, AMBIANT_DEDANS, AMBIANT_DEHORS,
  fondCiel, astres, nuages, oiseaux, chute, FEUILLAGE, houppier, horizon,
} from './decor.js';
import { vieux } from './pnj.js';

// ——— Petite fonte 3 × 5 (enseignes, tableaux des départs) ———
/** Glyphes 3 × 5, ligne par ligne (« # » allumé). */
const GL = {
  '0': '### #.# #.# #.# ###',
  '1': '.#. ##. .#. .#. ###',
  '2': '##. ..# .#. #.. ###',
  '3': '##. ..# .#. ..# ##.',
  '4': '#.# #.# ### ..# ..#',
  '5': '### #.. ##. ..# ##.',
  '6': '.## #.. ### #.# ###',
  '7': '### ..# .#. .#. .#.',
  '8': '### #.# ### #.# ###',
  '9': '### #.# ### ..# ##.',
  'A': '.#. #.# ### #.# #.#',
  'B': '##. #.# ##. #.# ##.',
  'C': '.## #.. #.. #.. .##',
  'D': '##. #.# #.# #.# ##.',
  'E': '### #.. ##. #.. ###',
  'F': '### #.. ##. #.. #..',
  'G': '.## #.. #.# #.# .##',
  'H': '#.# #.# ### #.# #.#',
  'I': '### .#. .#. .#. ###',
  'J': '..# ..# ..# #.# .#.',
  'K': '#.# #.# ##. #.# #.#',
  'L': '#.. #.. #.. #.. ###',
  'M': '#.# ### ### #.# #.#',
  'N': '##. #.# #.# #.# #.#',
  'O': '.#. #.# #.# #.# .#.',
  'P': '##. #.# ##. #.. #..',
  'Q': '.#. #.# #.# ##. .##',
  'R': '##. #.# ##. #.# #.#',
  'S': '.## #.. .#. ..# ##.',
  'T': '### .#. .#. .#. .#.',
  'U': '#.# #.# #.# #.# ###',
  'V': '#.# #.# #.# #.# .#.',
  'W': '#.# #.# ### ### #.#',
  'X': '#.# #.# .#. #.# #.#',
  'Y': '#.# #.# .#. .#. .#.',
  'Z': '### ..# .#. #.. ###',
  ':': '... .#. ... .#. ...',
  '-': '... ... ### ... ...',
  '.': '... ... ... ... .#.',
  ' ': '... ... ... ... ...',
  '>': '#.. .#. ..# .#. #..',
};
const glyphe = (c) => (GL[c] ?? GL[' ']).replace(/ /g, '');
/** Écrit un texte en capitales 3 × 5 (avance de 4 pixels). Rend la largeur. */
export function texte(g, s, x, y, c) {
  [...String(s).toUpperCase()].forEach((ch, k) => { const p = glyphe(ch); for (let i = 0; i < 15; i++) if (p[i] === '#') R(g, x + k * 4 + (i % 3), y + Math.floor(i / 3), 1, 1, c); });
  return s.length * 4 - 1;
}

const DOS = ['#A3302A', '#2C4A7E', '#606C38', '#B8862B', '#5B3A6E', '#3B6E8C', '#BC6C25', '#E9C46A', '#7A3E5E', '#3E6B48'];
const BOIS = '#8A5A36', BOIS_F = '#5C3A24', BOIS_C = '#B07A4A';
/** Rangée de livres sur une planche : dos de couleurs, hauteurs et largeurs variées, quelques livres penchés ou couchés. */
function livres(g, x, y, w, graine, { hmin = 12, hmax = 20, sombre = 0 } = {}) {
  let px = x, i = 0;
  while (px < x + w - 3) {
    const k = bruit(graine + i), lw = 3 + Math.floor(bruit(graine + i + 50) * 3), lh = hmin + Math.floor(k * (hmax - hmin));
    if (px + lw > x + w) break;
    const dos = ombre(DOS[Math.floor(bruit(graine + i + 7) * DOS.length)], sombre);
    if (k > 0.93 && px + lh < x + w) { R(g, px, y - lw, lh, lw, dos); R(g, px, y - lw, lh, 1, clair(dos, 0.25)); px += lh + 1; i++; continue; }
    R(g, px, y - lh, lw, lh, dos); R(g, px, y - lh, 1, lh, clair(dos, 0.22)); R(g, px + lw - 1, y - lh, 1, lh, ombre(dos, 0.3));
    if (lh > 12) { R(g, px, y - lh + 3, lw, 1, clair(dos, 0.4)); R(g, px, y - 4, lw, 1, clair(dos, 0.4)); }
    px += lw + (k > 0.8 ? 1 : 0); i++;
  }
}
/** Fenêtre éclairée de l'intérieur (le soir) ou reflétant le ciel (le jour). */
function vitre(g, x, y, w, h, moment, interieur = '#FFD98A') {
  const nuit = nuitOuSoir(moment);
  motif(g, x, y, w, h, (px, py) => {
    const ly = py - y, lx = px - x;
    if (nuit) return trame([clair(interieur, 0.25), interieur, ombre(interieur, 0.25)], ly / h * 0.8 + (hash(px >> 2, py >> 2) - 0.5) * 0.2, px, py);
    const reflet = ((lx + ly) % 14) < 3;
    return reflet ? '#E6EEF4' : trame(['#9CB8CC', '#7E9CB4', '#5E7A94'], ly / h, px, py);
  });
}

// ═════════════════════════════════════════════ La rue du quartier ═════════════════════════════════════════════
const TROTTOIR = 154, BORD = 186, ROUTE = 190;
const LOIN = Array.from({ length: 32 }, (_, i) => ({ x: i * 13 - 8 + Math.round(bruit(i + 70) * 8), w: 9 + Math.round(bruit(i + 71) * 10), h: 30 + Math.round(bruit(i + 72) * 46) }));
/** La ville au loin, derrière la rue (en cache par moment). */
function lointain(moment) {
  return enCache(`rue-loin|${moment}`, W, 120, (g) => {
    const hz = horizon(moment), nuit = nuitOuSoir(moment), base = nuit ? '#2A2848' : '#8E96B4';
    for (const b of LOIN) {
      const y = 112 - b.h, c = mix(base, hz, nuit ? 0.2 : 0.45);
      motif(g, b.x, y, b.w, b.h, (px, py) => ((px - b.x) === 0 ? clair(c, 0.1) : (!nuit && (py - y) % 5 === 2 && (px - b.x) % 3 === 1) ? mix(c, '#FFFFFF', 0.12) : c));
      if (nuit) for (let wy = y + 3; wy < 110; wy += 4) for (let wx = b.x + 2; wx < b.x + b.w - 1; wx += 3) if (hash(wx * 3, wy * 7) > 0.62) R(g, wx, wy, 1, 1, hash(wx, wy) > 0.9 ? '#9FE8F0' : '#FFE0A0');
    }
    // la tour de la ville, au loin
    motif(g, 214, 6, 21, 108, (px, py) => { const y = py - 6, dx = px - 224, l = y < 18 ? 0.6 : 1 + (y - 18) * 0.08; if (Math.abs(dx) > l) return null; return (y >= 24 && y < 27) || (y >= 50 && y < 53) ? (nuit ? '#E8743C' : '#D9584F') : mix(nuit ? '#5E5A78' : '#B8B4C8', hz, 0.35); });
  });
}
/** Poteau électrique de béton, traverses et transformateur. */
function poteauElec(g, x, haut, bas) {
  motif(g, x, haut, 5, bas - haut, (px) => (px === x ? '#B4B0A8' : px === x + 4 ? '#5E5E66' : '#8E8C88'));
  for (const y of [haut + 8, haut + 20]) { R(g, x - 10, y, 25, 2, '#4A4A52'); R(g, x - 10, y, 25, 1, '#6E6E78'); for (const k of [-9, -3, 7, 13]) R(g, x + k, y - 2, 2, 2, '#DDD8CC'); }
  R(g, x + 5, haut + 30, 8, 12, '#6E737E'); R(g, x + 5, haut + 30, 8, 1, '#A8ACB4'); R(g, x + 6, haut + 42, 6, 1, '#3A3F4A');
  R(g, x - 1, haut + 70, 7, 2, '#E9C46A'); R(g, x - 1, haut + 74, 7, 2, '#2F2A26'); // bande de signalisation
}
/** Fil électrique qui pend entre deux points. */
function fil(g, x0, y0, x1, y1, creux, c = '#2F2A36') {
  for (let x = Math.min(x0, x1); x <= Math.max(x0, x1); x++) { const u = (x - x0) / (x1 - x0 || 1); R(g, x, Math.round(y0 + (y1 - y0) * u + Math.sin(u * Math.PI) * creux), 1, 1, c); }
}
/** Taxi garé le long du trottoir (profil, tourné vers la gauche). */
function taxi(g, x, y) {
  const c = '#26385C', cc = clair(c, 0.25), co = ombre(c, 0.35);
  // carrosserie
  motif(g, x, y + 10, 88, 14, (px, py) => { const lx = px - x, ly = py - y - 10; if ((lx < 3 && ly < 3) || (lx > 84 && ly < 2)) return null; return ly === 0 ? cc : ly > 11 ? co : ly === 6 ? '#E9C46A' : c; });
  motif(g, x + 16, y, 54, 11, (px, py) => { const lx = px - x - 16, ly = py - y; if (lx < 10 - ly || lx > 44 + ly * 0.9) return null; if (ly === 0) return cc; return c; });
  // vitres
  motif(g, x + 20, y + 2, 46, 8, (px, py) => { const lx = px - x - 20, ly = py - y - 2; if (lx < 8 - ly || lx > 42 + ly * 0.5) return null; if (lx === 22 || lx === 23) return c; return (lx + ly) % 9 < 2 ? '#E0F0F8' : trame(['#A8C8DC', '#7EA0B8'], ly / 8, px, py); });
  // lumineux de toit (andon), poignées, phares, roues
  R(g, x + 36, y - 5, 14, 5, '#E9C46A'); R(g, x + 36, y - 5, 14, 1, '#FFF0A0'); R(g, x + 38, y - 3, 10, 1, '#B8862B');
  R(g, x + 30, y + 13, 4, 1, '#A8ACB4'); R(g, x + 52, y + 13, 4, 1, '#A8ACB4');
  R(g, x + 1, y + 13, 3, 3, '#FFF6D0'); R(g, x + 85, y + 13, 2, 3, '#E8463C');
  for (const wx of [x + 12, x + 66]) { motif(g, wx, y + 18, 13, 9, (px, py) => { const d = (px - wx - 6) ** 2 + (py - y - 23) ** 2; return d > 20 ? null : d < 5 ? '#B4B0A8' : '#1A1620'; }); }
  R(g, x + 4, y + 26, 82, 2, 'rgba(10,8,14,0.35)');
}
/** Bicyclette garée (mamachari), panier à l'avant. */
export function velo(g, x, y) {
  const c = '#C0342A';
  for (const rx of [x + 4, x + 18]) motif(g, rx - 5, y - 10, 11, 11, (px, py) => { const d = Math.hypot(px - rx, py - y + 5); return d > 4.6 && d < 5.6 ? '#2F2A26' : d < 1 ? '#8C8C96' : null; });
  for (let i = 0; i < 14; i++) R(g, x + 4 + i, y - 5 - Math.round(i * 0.35), 1, 1, c);
  for (let i = 0; i < 8; i++) R(g, x + 9 + i * 0.4, y - 5 - i, 1, 1, c);
  R(g, x + 7, y - 14, 6, 2, '#2F2A26'); R(g, x + 16, y - 12, 2, 8, c); R(g, x + 14, y - 13, 6, 1, '#8C8C96');
  R(g, x + 17, y - 18, 7, 5, '#A8ACB4'); for (let k = 0; k < 7; k += 2) R(g, x + 17 + k, y - 18, 1, 5, '#6E737E');
}

const rue = {
  ciel(g, s, t) {
    const { moment } = normal(s);
    fondCiel(g, moment, 0, 0, W, 130); astres(g, moment, 0, 0, W, 70, t); nuages(g, moment, 0, 0, W, 54, t, 4, 2, 44);
    const c = lointain(moment);
    if (c) g.drawImage(c, 0, 0);
    if (moment !== 'nuit') oiseaux(g, 40, 14, W - 80, t);
    else R(g, 224, 6, 1, 1, Math.sin(t * 3) > 0 ? '#FF5050' : '#5E2420');
  },
  fond(g, s) {
    const { moment, saison } = normal(s), nuit = nuitOuSoir(moment), hiver = saison === 'hiver';
    g.clearRect(0, 0, W, H);
    // ——— la maison (machiya) ———
    bois(g, 0, 30, 54, 50, '#6E4A30', { lame: 6, longueur: 54 });
    vitre(g, 10, 40, 34, 20, moment); for (let x = 12; x < 44; x += 4) R(g, x, 40, 1, 20, BOIS_F); R(g, 10, 50, 34, 1, BOIS_F);
    motif(g, 0, 66, 58, 16, (px, py) => { const ly = py - 66, lx = px; if (lx > 52 + ly * 0.4) return null; if (ly < 2) return '#3A3F4A'; return (lx + (ly >> 1) * 3) % 6 === 0 ? '#2A2E38' : ly % 4 === 0 ? '#4A505C' : '#3E4450'; });
    if (hiver) R(g, 0, 64, 54, 3, '#FFFFFF');
    poteau(g, 0, 82, 4, 72, BOIS_F); poteau(g, 50, 82, 4, 72, BOIS_F);
    motif(g, 4, 82, 46, 72, (px, py) => ((px - 4) % 3 === 0 ? BOIS_F : trame([BOIS, ombre(BOIS, 0.15)], (py - 82) / 72, px, py)));
    // porte coulissante, noren indigo et son cercle blanc
    motif(g, 12, 96, 34, 58, (px, py) => { const lx = px - 12, ly = py - 96; if (lx === 0 || lx === 33 || lx === 16 || lx === 17) return BOIS_F; return ly % 7 === 0 || lx % 8 === 4 ? ombre(BOIS, 0.2) : nuit ? '#E8C890' : '#D8CCB0'; });
    motif(g, 12, 92, 34, 18, (px, py) => { const lx = px - 12, ly = py - 92; if (lx === 11 || lx === 22) return ly < 3 ? '#2C3E64' : null; const d = (lx - 17) ** 2 + (ly - 9) ** 2; return d < 14 && d > 5 ? '#F0EDE4' : ly === 17 ? '#1E2C4A' : '#2C3E64'; });
    R(g, 10, 91, 38, 2, BOIS_F);
    R(g, 46, 102, 2, 10, '#2F2A26'); motif(g, 43, 110, 9, 13, (px, py) => { const d = ((px - 47.5) / 4.5) ** 2 + ((py - 116.5) / 6.5) ** 2; return d > 1 ? null : (py - 110) % 3 === 0 ? '#A3302A' : '#E8463C'; });
    for (const [px, c] of [[2, '#8E4A16'], [44, '#5E6470']]) { R(g, px, 144, 9, 10, c); R(g, px, 144, 9, 1, clair(c, 0.3)); houppier(g, px + 4, 138, 7, 6, hiver ? FEUILLAGE.hiver : FEUILLAGE.ete, px, 4); }
    // ——— distributeur ———
    motif(g, 56, 110, 20, 44, (px, py) => { const lx = px - 56, ly = py - 110; if (lx === 0 || ly === 0) return '#F4F6F8'; if (lx === 19) return '#8C9098'; return '#D8DEE6'; });
    R(g, 58, 114, 16, 16, nuit ? '#CFF4FA' : '#A8D0DC');
    for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) { const col = ['#C0342A', '#2C4A7E', '#4E8A3A', '#E9C46A'][(r + c) % 4]; R(g, 59 + c * 4, 115 + r * 8, 3, 6, col); R(g, 59 + c * 4, 121 + r * 8, 3, 1, '#5E6470'); }
    R(g, 58, 134, 16, 4, '#5E6470'); R(g, 60, 144, 12, 6, '#2F2A26'); R(g, 70, 132, 2, 1, '#E8463C');
    // ——— le cinéma ———
    enduit(g, 78, 36, 72, 118, '#E4D4B4', { haut: 0.1, cotes: 0.06, largeurCote: 10 });
    R(g, 76, 34, 76, 3, '#8E4A16'); R(g, 76, 34, 76, 1, '#BC6C25');
    motif(g, 82, 42, 64, 20, (px, py) => { const lx = px - 82, ly = py - 42; if (lx === 0 || ly === 0 || lx === 63 || ly === 19) return '#3A2418'; return trame(['#C0342A', '#A3302A', '#7A2420'], ly / 20, px, py); });
    // bobine et étoiles de l'enseigne
    motif(g, 104, 44, 17, 17, (px, py) => { const d = (px - 112) ** 2 + (py - 52) ** 2; if (d > 56) return null; if (d > 42) return '#E9C46A'; for (const [a, b] of [[0, -4], [4, 0], [0, 4], [-4, 0]]) if ((px - 112 - a) ** 2 + (py - 52 - b) ** 2 < 4) return '#3A2418'; return '#F4E2A0'; });
    for (const x of [90, 132]) { R(g, x, 50, 1, 5, '#FFF0A0'); R(g, x - 2, 52, 5, 1, '#FFF0A0'); }
    // marquise (auvent) et affiches
    R(g, 76, 84, 76, 6, '#3A2418'); R(g, 76, 84, 76, 1, '#6E4A30'); R(g, 78, 90, 72, 2, '#22140E');
    for (const [x, c1, c2] of [[82, '#2C4A7E', '#E9C46A'], [126, '#606C38', '#F7C6D2']]) {
      R(g, x, 98, 18, 40, '#E9C46A'); R(g, x + 1, 99, 16, 38, '#3A2418'); degrade(g, x + 2, 100, 14, 36, [c1, mix(c1, c2, 0.5), c2]);
      R(g, x + 5, 106, 8, 8, c2); R(g, x + 4, 128, 10, 1, '#FEFAE0'); R(g, x + 5, 131, 8, 1, '#FEFAE0');
    }
    motif(g, 102, 98, 22, 56, (px, py) => { const lx = px - 102, ly = py - 98; if (lx === 0 || lx === 21 || lx === 10 || lx === 11 || ly === 0) return '#8E4A16'; return nuit ? trame(['#FFE0A0', '#E8B860'], ly / 56, px, py) : trame(['#5E3A2A', '#3A2418'], ly / 56, px, py); });
    R(g, 106, 124, 2, 6, '#E9C46A'); R(g, 116, 124, 2, 6, '#E9C46A');
    R(g, 100, 150, 26, 4, '#B4B0A8'); R(g, 98, 152, 30, 2, '#8C8C8C');
    // ——— poteau, fils ———
    poteauElec(g, 150, 4, 156);
    // ——— la bibliothèque ———
    motif(g, 158, 48, 76, 106, (px, py) => { const lx = px - 158, ly = py - 48, rang = Math.floor(ly / 4), dec = rang % 2 ? 4 : 0; if (ly % 4 === 3 || (lx + dec) % 8 === 0) return '#8E6A58'; const n = hash((lx + dec) >> 3, rang); return n > 0.8 ? '#A0503A' : n < 0.2 ? '#7E3E2E' : '#8E4634'; });
    R(g, 156, 44, 80, 5, '#C9C2B5'); R(g, 156, 44, 80, 1, '#F0EDE4'); R(g, 156, 49, 80, 1, '#6E6A64');
    for (const x of [164, 188, 212]) {
      R(g, x - 1, 56, 18, 30, '#C9C2B5'); vitre(g, x, 57, 16, 28, moment);
      if (nuit) { livres(g, x + 1, 70, 14, x, { hmin: 5, hmax: 9, sombre: 0.2 }); livres(g, x + 1, 83, 14, x + 9, { hmin: 5, hmax: 9, sombre: 0.2 }); }
      R(g, x + 7, 57, 2, 28, '#C9C2B5'); R(g, x - 2, 85, 20, 2, '#F0EDE4');
    }
    R(g, 178, 92, 32, 8, '#2C4A7E'); R(g, 178, 92, 32, 1, '#4E72A8');
    motif(g, 187, 93, 14, 6, (px, py) => { const lx = px - 187, ly = py - 93; if (lx === 6 || lx === 7) return '#C9C2B5'; return ly < 5 && Math.abs(lx - 6.5) < 7 - (ly === 0 ? 2 : 0) ? '#FEFAE0' : null; });
    motif(g, 176, 104, 36, 50, (px, py) => { const lx = px - 176, ly = py - 104; if (lx < 2 || lx > 33 || ly < 2 || lx === 17 || lx === 18) return '#4A4E58'; return nuit ? trame(['#FFE8B0', '#F0C878'], ly / 50, px, py) : (lx + ly) % 16 < 3 ? '#E0ECF2' : trame(['#9CB8CC', '#6E8CA4'], ly / 50, px, py); });
    R(g, 214, 132, 12, 22, '#2C4A7E'); R(g, 214, 132, 12, 1, '#4E72A8'); R(g, 216, 136, 8, 2, '#1A1630');
    velo(g, 160, 154);
    // ——— l'arrêt du bus de montagne ———
    R(g, 229, 108, 2, 46, '#8C9098'); R(g, 229, 108, 1, 46, '#C9CDD4'); R(g, 225, 152, 10, 3, '#7E8490');
    motif(g, 223, 97, 15, 13, (px, py) => { const d = (px - 230) ** 2 + (py - 103.5) ** 2; return d > 44 ? null : d > 30 ? '#2E6A8A' : '#F4F6F8'; });
    R(g, 227, 102, 7, 1, '#2E6A8A'); R(g, 227, 104, 7, 1, '#2E6A8A'); R(g, 226, 114, 9, 11, '#F4F6F8'); for (let y = 116; y < 124; y += 2) R(g, 227, y, 7, 1, '#8C9098');
    // ——— le musée ———
    const PIERRE = '#D9D2C2';
    motif(g, 238, 56, 76, 98, (px, py) => { const ly = py - 56; if (ly % 12 === 11) return ombre(PIERRE, 0.12); return hash(px >> 2, py >> 1) > 0.85 ? ombre(PIERRE, 0.06) : PIERRE; });
    motif(g, 236, 34, 80, 24, (px, py) => { const lx = px - 236, ly = py - 34, h = 22 - Math.abs(lx - 40) * 0.5; if (22 - ly > h) return null; if (22 - ly > h - 2) return clair(PIERRE, 0.3); return ly > 18 ? ombre(PIERRE, 0.15) : mix(PIERRE, '#B8AE98', 0.3); });
    R(g, 236, 56, 80, 4, clair(PIERRE, 0.2)); R(g, 236, 59, 80, 1, ombre(PIERRE, 0.3));
    for (const x of [242, 262, 286, 306]) {
      motif(g, x, 62, 7, 82, (px) => { const lx = px - x; return lx === 0 ? clair(PIERRE, 0.3) : lx === 6 ? ombre(PIERRE, 0.3) : lx % 2 ? ombre(PIERRE, 0.08) : PIERRE; });
      R(g, x - 1, 60, 9, 3, clair(PIERRE, 0.25)); R(g, x - 1, 143, 9, 3, ombre(PIERRE, 0.12));
    }
    for (const [x, c] of [[250, '#A3302A'], [296, '#2C4A7E']]) {
      R(g, x, 66, 9, 34, c); R(g, x, 66, 9, 1, clair(c, 0.3)); R(g, x + 2, 76, 5, 5, '#FEFAE0'); R(g, x + 3, 77, 3, 3, c); R(g, x + 2, 86, 5, 1, '#FEFAE0'); R(g, x + 2, 90, 5, 1, '#FEFAE0');
      R(g, x, 100, 2, 3, c); R(g, x + 7, 100, 2, 3, c);
    }
    motif(g, 270, 100, 14, 46, (px, py) => { const lx = px - 270, ly = py - 100; if (lx === 0 || lx === 13 || ly === 0 || lx === 6 || lx === 7) return '#6E5A3A'; return nuit ? trame(['#FFE8B0', '#E8C890'], ly / 46, px, py) : trame(['#5E4A36', '#3A2C20'], ly / 46, px, py); });
    for (let k = 0; k < 3; k++) R(g, 238 + k * 3, 146 + k * 3, 76 - k * 6, 3, k % 2 ? '#B8AE98' : '#CFC6B2');
    // ——— poteau, fils ———
    poteauElec(g, 314, 10, 156);
    fil(g, 0, 18, 152, 14, 10); fil(g, 0, 26, 152, 26, 12); fil(g, 156, 14, 318, 20, 12); fil(g, 156, 26, 318, 32, 14); fil(g, 320, 20, W, 16, 6); fil(g, 320, 32, W, 30, 8);
    fil(g, 155, 36, 210, 96, 4, '#3A3640');
    // ——— la gare ———
    beton(g, 318, 60, 66, 96, '#B4B8C0', { dalle: 22 });
    R(g, 318, 56, 66, 5, '#5E6470'); R(g, 318, 56, 66, 1, '#8C9098');
    R(g, 322, 66, 58, 16, '#F4F6F8'); R(g, 322, 66, 58, 1, '#FFFFFF'); R(g, 322, 80, 58, 2, '#3E8A4A');
    // pictogramme de train et nom de la gare
    motif(g, 326, 68, 13, 11, (px, py) => { const lx = px - 326, ly = py - 68; if (ly > 9) return lx === 2 || lx === 10 ? '#2F2A26' : null; if (lx === 0 && ly < 2) return null; if (lx === 12 && ly < 2) return null; return ly > 1 && ly < 5 && lx > 1 && lx < 11 && lx % 3 !== 1 ? '#E6EEF4' : '#2F5E3A'; });
    texte(g, 'EKI', 344, 71, '#2F2A26');
    R(g, 366, 69, 10, 10, '#F4F6F8'); motif(g, 366, 69, 10, 10, (px, py) => { const d = (px - 370.5) ** 2 + (py - 73.5) ** 2; return d > 20 ? null : d > 14 ? '#2F2A26' : '#FFFFFF'; }); R(g, 370, 70, 1, 4, '#2F2A26'); R(g, 370, 73, 3, 1, '#2F2A26');
    // escalier qui descend aux quais
    motif(g, 324, 96, 56, 60, (px, py) => { const lx = px - 324, ly = py - 96; if (lx < 3 || lx > 52) return lx < 3 ? '#8C9098' : '#5E6470'; return ly % 6 === 0 ? mix('#A8ACB4', '#22242C', ly / 70) : trame(['#7E8490', '#4A4E58', '#22242C'], ly / 60 + 0.05, px, py); });
    for (const x of [326, 376]) { R(g, x, 94, 2, 62, '#C9CDD4'); R(g, x, 94, 1, 62, '#FFFFFF'); }
    R(g, 324, 90, 56, 6, '#2F5E3A'); R(g, 324, 90, 56, 1, '#4E8A5A'); texte(g, '>', 342, 90, '#FEFAE0'); texte(g, 'JR', 360, 90, '#FEFAE0');
    // ——— trottoir, bordure, chaussée ———
    motif(g, 0, TROTTOIR, W, BORD - TROTTOIR, (px, py) => {
      const lx = px, ly = py - TROTTOIR;
      if (ly >= 20 && ly < 24) return (lx >> 1) % 2 === (ly >> 1) % 2 ? '#E9C46A' : '#D4AE48';
      if (lx % 16 === 0 || ly % 10 === 0) return hiver ? '#C4CAD4' : '#9A968C';
      const n = hash(lx, py); return hiver ? (n > 0.6 ? '#F4F6F8' : '#E4E8EE') : n > 0.92 ? '#C8C2B4' : n < 0.05 ? '#9A968C' : '#B4AEA0';
    });
    R(g, 0, BORD, W, 4, '#D4D0C8'); R(g, 0, BORD, W, 1, '#F0EDE4'); R(g, 0, BORD + 3, W, 1, '#6E6A64');
    motif(g, 0, ROUTE, W, H - ROUTE, (px, py) => { const ly = py - ROUTE; if (ly >= 16 && ly < 18 && px % 24 < 14) return '#E8E4DC'; const n = hash(px, py); return n > 0.93 ? '#5E5E66' : n < 0.06 ? '#26262C' : '#3A3A42'; });
    motif(g, 300, 196, 17, 9, (px, py) => { const d = ((px - 308) / 8) ** 2 + ((py - 200) / 4) ** 2; if (d > 1) return null; if (d > 0.8) return '#2A2A30'; return (px + py) % 3 === 0 ? '#6E6A64' : '#8E8A80'; });
    taxi(g, 140, 186);
  },
  sol(g, s, t) {
    const { moment } = normal(s), nuit = nuitOuSoir(moment);
    // ampoules de la marquise du cinéma, qui défilent
    for (let i = 0; i < 18; i++) { const on = !t ? i % 2 : Math.floor(t * 6 + i) % 3 === 0; R(g, 78 + i * 4, 92, 2, 1, on ? '#FFF0A0' : '#8E6A30'); }
    for (let i = 0; i < 16; i++) { const on = !t ? i % 2 : Math.floor(t * 5 - i) % 3 === 0; R(g, 82 + i * 4, 41, 2, 1, on ? '#FFF0A0' : '#7A5A2A'); R(g, 82 + i * 4, 62, 2, 1, on ? '#FFF0A0' : '#7A5A2A'); }
    // lumineux du taxi (« libre » : rouge), feu de croisement
    if (nuit || Math.floor(t * 2) % 2 === 0) R(g, 152, 199, 3, 2, '#FFE8A3');
    R(g, 166, 196, 6, 2, Math.sin(t * 2) > -0.5 ? '#E8463C' : '#8E2A24');
    // chat qui dort sur le distributeur
    R(g, 60, 106, 9, 4, '#D9762E'); R(g, 66, 104, 4, 3, '#D9762E'); R(g, 66, 104, 1, 1, '#8E4A16'); R(g, 69, 104, 1, 1, '#8E4A16');
    const q = t ? Math.round(Math.sin(t * 2) * 2) : 0; R(g, 58, 108 + q, 3, 1, '#D9762E'); R(g, 57, 109 + q, 1, 2, '#D9762E');
    // le vieil homme qui attend le bus de la montagne
    vieux(g, 243, 157, t);
    chute(g, normal(s).saison, 0, 0, W, TROTTOIR + 30, t, 18);
  },
  eclairage(s, t) {
    const { moment } = normal(s), nuit = nuitOuSoir(moment), lampes = [];
    if (nuit) {
      const k = moment === 'nuit' ? 1 : 0.7;
      lampes.push({ x: 114, y: 92, r: 78, ry: 0.8, c: CHAUD, i: 0.9 * k, bas: true });
      lampes.push({ x: 194, y: 72, r: 60, ry: 1.2, c: CHAUD, i: 0.6 * k });
      lampes.push({ x: 194, y: 130, r: 46, ry: 0.9, c: CHAUD, i: 0.6 * k });
      lampes.push({ x: 277, y: 124, r: 52, c: CHAUD, i: 0.55 * k });
      lampes.push({ x: 351, y: 74, r: 58, c: BLANC, i: 0.7 * k });
      lampes.push({ x: 352, y: 130, r: 44, c: BLANC, i: 0.4 * k });
      lampes.push({ x: 66, y: 122, r: 40, c: BLANC, i: 0.75 * k });
      lampes.push({ x: 47, y: 116, r: 40, c: BOUGIE, i: 0.75 * k });
      lampes.push({ x: 29, y: 120, r: 36, c: CHAUD, i: 0.4 * k });
      lampes.push({ x: 183, y: 183, r: 30, ry: 0.6, c: CHAUD, i: 0.5 * k });
      lampes.push({ x: 141, y: 200, r: 60, ry: 0.35, c: [1, 0.95, 0.8], i: 0.45 * k });
    }
    return { cle: `rue|${moment}`, def: { ambiant: AMBIANT_DEHORS[moment], lampes } };
  },
  reflets(g, s, t) {
    if (!nuitOuSoir(normal(s).moment)) return;
    halo(g, 113, 52, 34, '255,200,120', 0.2); halo(g, 351, 74, 26, '220,240,255', 0.2); halo(g, 66, 122, 16, '220,250,255', 0.25);
    halo(g, 47, 116, 12, '255,150,90', 0.35); halo(g, 183, 186, 10, '255,220,120', 0.4);
  },
};

// ═════════════════════════════════════════════ Le cinéma ═════════════════════════════════════════════
const ECRAN = { x: 96, y: 16, w: 192, h: 84 };
/** Le petit film projeté (original) : une barque sous la lune, un phare qui balaie la mer, une étoile filante. */
function film(g, t) {
  const { x, y, w, h } = ECRAN;
  const c = enCache('film-fond', w, h, (gg) => {
    degrade(gg, 0, 0, w, h * 0.62, ['#141A3E', '#2A3468', '#4A5A94', '#8A8AB8']);
    for (let i = 0; i < 40; i++) R(gg, Math.floor(bruit(i + 900) * w), Math.floor(bruit(i + 901) * h * 0.45), 1, 1, bruit(i) > 0.7 ? '#FFFFFF' : '#9EA8D8');
    motif(gg, 0, Math.round(h * 0.62), w, h - Math.round(h * 0.62), (px, py) => trame(['#2A3A6E', '#1A2450', '#0E1434'], (py - h * 0.62) / (h * 0.38), px, py));
    motif(gg, 140, 34, 40, 20, (px, py) => { const hm = 18 - Math.abs(px - 160) * 0.9; return 54 - py < hm ? '#10142A' : null; });
    R(gg, 154, 24, 5, 14, '#E8E4DC'); R(gg, 154, 24, 5, 2, '#A3302A'); R(gg, 154, 30, 5, 2, '#A3302A'); R(gg, 153, 22, 7, 2, '#2F2A36');
    motif(gg, 22, 6, 15, 15, (px, py) => { const d = (px - 29) ** 2 + (py - 13) ** 2; return d < 40 ? (d < 30 ? '#FFF6D0' : '#E8DCA8') : null; });
  });
  if (c) g.drawImage(c, x, y);
  // reflet de la lune et vagues
  for (let i = 0; i < 6; i++) R(g, x + 26 + Math.sin(t * 1.3 + i) * 3, y + 56 + i * 4, 8 - i, 1, '#E8DCA8');
  for (let i = 0; i < 14; i++) { const wx = x + ((i * 29 + t * 8) % w), wy = y + 58 + (i % 5) * 5; R(g, wx, wy, 4, 1, '#5A6EA8'); }
  // faisceau du phare
  const a = t * 0.8;
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = 'rgba(255,246,200,0.18)';
  g.beginPath(); g.moveTo(x + 156, y + 25); g.lineTo(x + 156 + Math.cos(a) * 160, y + 25 + Math.sin(a) * 20 - 18); g.lineTo(x + 156 + Math.cos(a) * 160, y + 25 + Math.sin(a) * 20 + 10); g.fill(); g.restore();
  R(g, x + 154, y + 25, 5, 3, '#FFF6C0');
  // la barque qui tangue
  const bx = x + 70 + Math.sin(t * 0.25) * 30, by = y + 60 + Math.sin(t * 1.6) * 1.5;
  motif(g, bx, by, 26, 6, (px, py) => { const lx = px - bx, ly = py - by; return lx > ly && lx < 26 - ly ? (ly === 0 ? '#8E6A40' : '#4A3020') : null; });
  R(g, bx + 12, by - 12, 1, 12, '#3A2418'); motif(g, bx + 13, by - 12, 9, 10, (px, py) => (px - bx - 13 < (py - by + 12) * 0.9 ? '#E8DCC0' : null));
  R(g, bx + 6, by - 4, 3, 4, '#2F2A36'); R(g, bx + 6, by - 6, 3, 2, '#F2C9A0');
  // étoile filante, de temps en temps
  const p = (t * 0.35) % 1;
  if (t && p < 0.25) { const sx = x + 40 + p * 300, sy = y + 6 + p * 40; for (let k = 0; k < 8; k++) R(g, sx - k * 3, sy - k, 2, 1, `rgba(255,255,255,${1 - k / 8})`); }
}
const cinema = {
  ciel(g, s, t) { film(g, t); },
  fond(g, s) {
    g.clearRect(0, 0, W, H);
    // murs tendus de velours, plafond sombre, moulures
    motif(g, 0, 0, W, 150, (px, py) => { const pli = Math.sin(px * 0.5) > 0.4; return trame(['#5A1E26', '#44161E', '#2E0E14', '#1E0A0E'], py / 150 * 0.6 + (pli ? 0.18 : 0), px, py); });
    R(g, 0, 0, W, 8, '#140608'); R(g, 0, 8, W, 2, '#B8862B'); R(g, 0, 10, W, 1, '#6E4A1A');
    // cadre de l'écran, rideaux rouges drapés
    R(g, ECRAN.x - 4, ECRAN.y - 4, ECRAN.w + 8, ECRAN.h + 8, '#0A0406');
    g.clearRect(ECRAN.x, ECRAN.y, ECRAN.w, ECRAN.h);
    for (const [x0, sens] of [[ECRAN.x - 14, 1], [ECRAN.x + ECRAN.w - 6, -1]]) motif(g, x0, 10, 20, 104, (px, py) => {
      const lx = px - x0, ly = py - 10, bord = sens > 0 ? 20 - ly * 0.06 : ly * 0.06; if (sens > 0 ? lx > bord : lx < bord) return null;
      const pli = Math.sin(lx * 1.3); return pli > 0.5 ? '#C0342A' : pli < -0.5 ? '#6E1A1E' : '#9A2428';
    });
    motif(g, ECRAN.x - 14, 8, ECRAN.w + 28, 10, (px, py) => { const ly = py - 8, v = Math.sin((px - ECRAN.x) * 0.35); return ly > 7 + v * 2 ? null : ly === 0 ? '#E9C46A' : v > 0.4 ? '#C0342A' : '#8A2026'; });
    // scène, sol, porte de sortie avec son panneau vert
    bois(g, ECRAN.x - 20, 114, ECRAN.w + 40, 10, '#4A2A1A', { lame: 5, longueur: 60 }); R(g, ECRAN.x - 20, 114, ECRAN.w + 40, 1, '#B8862B');
    motif(g, 0, 124, W, 92, (px, py) => { const ly = py - 124; return trame(['#3A1A24', '#2A1018', '#1A080E'], ly / 92 * 0.5 + (hash(px >> 1, py) > 0.85 ? 0.2 : 0), px, py); });
    motif(g, 0, 150, W, 40, (px, py) => ((px + (py >> 1)) % 11 === 0 ? '#5A2030' : null));
    motif(g, 6, 74, 32, 80, (px, py) => { const lx = px - 6, ly = py - 74; if (lx < 2 || lx > 29 || ly < 2) return '#2A1A12'; return lx === 15 || lx === 16 ? '#1A0E0A' : ly % 12 === 0 ? '#4A3020' : '#3A2418'; });
    R(g, 22, 112, 2, 6, '#B8862B'); R(g, 15, 112, 2, 6, '#B8862B');
    R(g, 8, 62, 28, 10, '#2E8A4A'); R(g, 8, 62, 28, 1, '#6ED88A'); motif(g, 12, 64, 8, 7, (px, py) => { const lx = px - 12, ly = py - 64; return (lx === 3 && ly < 2) || (ly >= 2 && ly < 5 && lx > 1 && lx < 5) || (ly >= 5 && (lx === 1 || lx === 5)) ? '#FFFFFF' : null; }); R(g, 22, 66, 10, 2, '#FFFFFF'); R(g, 28, 64, 2, 6, '#FFFFFF');
    // présentoir à DVD : six rayons, boîtiers des films débloqués
    const d = { x: 44, y: 80, w: 32, h: 74 };
    motif(g, d.x, d.y, d.w, d.h, (px, py) => { const lx = px - d.x; return lx < 2 || lx > d.w - 3 ? '#8E4A16' : '#2A1410'; });
    R(g, d.x - 1, d.y - 4, d.w + 2, 5, '#BC6C25'); R(g, d.x - 1, d.y - 4, d.w + 2, 1, '#E9C46A'); texte(g, 'DVD', d.x + 10, d.y - 3, '#3A1A0A');
    for (let r = 0; r < 6; r++) R(g, d.x, d.y + 12 + r * 12, d.w, 2, '#BC6C25');
    for (let i = 0; i < Math.min(s.dvd ?? 0, 30); i++) {
      const r = Math.floor(i / 5), c = i % 5, x = d.x + 3 + c * 5.4, y = d.y + 2 + r * 12, col = DOS[(i * 3 + 1) % DOS.length];
      R(g, x, y, 5, 10, col); R(g, x, y, 5, 1, clair(col, 0.35)); R(g, x + 1, y + 3, 3, 3, '#FEFAE0'); R(g, x + 1, y + 7, 3, 1, clair(col, 0.4));
    }
    // stand de pop-corn
    motif(g, 312, 108, 60, 46, (px, py) => { const lx = px - 312, ly = py - 108; if (ly < 2) return '#E9C46A'; return (lx >> 2) % 2 ? '#E8E4DC' : '#C0342A'; });
    motif(g, 318, 84, 30, 24, (px, py) => { const lx = px - 318, ly = py - 84; if (lx === 0 || lx === 29 || ly === 0) return '#B8862B'; return ly > 12 ? (hash(px, py) > 0.4 ? '#FFF6D0' : '#F0D890') : '#3A2A1A'; });
    for (let i = 0; i < 3; i++) { const x = 352 + i * 6; R(g, x, 96, 5, 12, '#E8E4DC'); for (let k = 0; k < 5; k += 2) R(g, x + k, 96, 1, 12, '#C0342A'); R(g, x, 92, 5, 4, '#FFF6D0'); }
    // rangée de fauteuils au premier plan
    for (let x = 0; x < W; x += 26) motif(g, x, 196, 24, 20, (px, py) => { const lx = px - x, ly = py - 196; if ((lx < 3 || lx > 20) && ly < 6) return null; if (ly < 2) return '#C0342A'; if (lx < 2 || lx > 21) return '#3A1A0E'; return trame(['#A3302A', '#7A1E22', '#4E1216'], ly / 20, px, py); });
  },
  sol(g, s, t) {
    // poussières dans le faisceau du projecteur
    for (let i = 0; i < 16; i++) { const u = (bruit(i + 31) + t * 0.05) % 1, px = 384 - u * 200 + Math.sin(t + i) * 4, py = 10 + u * 50 + bruit(i) * 30; if (Math.sin(t * 2 + i) > -0.3) R(g, px, py, 1, 1, 'rgba(255,248,220,0.5)'); }
  },
  eclairage(s, t) {
    const q = t ? Math.floor(t * 3) % 3 : 0, lampes = [
      { x: 192, y: 60, r: 220, ry: 0.75, c: [0.55, 0.62, 1.0], i: 0.5 + q * 0.04 },
      { x: 22, y: 66, r: 34, c: [0.3, 1.0, 0.45], i: 0.6 },
      { x: 340, y: 100, r: 60, c: CHAUD, i: 0.6 },
      { x: 60, y: 110, r: 40, c: CHAUD, i: 0.35 },
    ];
    return { cle: `cinema|${q}`, def: { ambiant: [0.32, 0.26, 0.34], ao: { haut: 0.1, cotes: 0.2 }, lampes } };
  },
  reflets(g, s, t) {
    // faisceau du projecteur, depuis la cabine derrière nous
    g.save(); g.globalAlpha = 0.08 + (t ? Math.sin(t * 7) * 0.01 : 0); g.fillStyle = '#DDE4FF';
    g.beginPath(); g.moveTo(W, 0); g.lineTo(W, 10); g.lineTo(ECRAN.x + ECRAN.w, ECRAN.y + ECRAN.h); g.lineTo(ECRAN.x, ECRAN.y); g.closePath(); g.fill(); g.restore();
    halo(g, 22, 66, 14, '120,255,160', 0.3); halo(g, 334, 96, 22, '255,220,140', 0.2);
  },
};

// ═════════════════════════════════════════════ La bibliothèque ═════════════════════════════════════════════
const BAIE = { x: 160, y: 20, w: 64, h: 92 };
/** Grande bibliothèque de bois : montants, planches, livres (avec une graine propre à chaque rayon). */
function rayonnage(g, x, y, w, h, graine, sombre = 0) {
  motif(g, x, y, w, h, (px, py) => (hash(px, py) > 0.92 ? '#2E1A10' : '#22140C'));
  poteau(g, x, y, 4, h, BOIS); poteau(g, x + w - 4, y, 4, h, BOIS);
  bois(g, x - 2, y - 4, w + 4, 5, BOIS_C, { lame: 5, longueur: w + 4 });
  for (let r = 0, sy = y + 22; sy < y + h; r++, sy += 24) {
    livres(g, x + 5, sy, w - 10, graine + r * 37, { sombre });
    R(g, x + 2, sy, w - 4, 3, BOIS); R(g, x + 2, sy, w - 4, 1, clair(BOIS, 0.3)); R(g, x + 2, sy + 3, w - 4, 1, '#120A06');
  }
}
const bibliotheque = {
  ciel(g, s, t) {
    const { moment, saison } = normal(s), b = BAIE;
    fondCiel(g, moment, b.x, b.y, b.w, b.h); astres(g, moment, b.x, b.y, b.w, b.h, t); nuages(g, moment, b.x, b.y, b.w, 40, t, 2, 2, 28);
    houppier(g, b.x + 14, b.y + 74, 20, 16, FEUILLAGE[saison], 41, 7); houppier(g, b.x + 52, b.y + 80, 18, 14, FEUILLAGE[saison], 83, 6);
    chute(g, saison, b.x, b.y, b.w, b.h, t, 6);
  },
  fond(g, s) {
    const { moment } = normal(s), b = BAIE;
    g.clearRect(0, 0, W, H);
    enduit(g, 0, 0, W, 156, '#E8DCC0', { haut: 0.22, cotes: 0.14 });
    bois(g, 0, 0, W, 8, '#4A2A1A', { lame: 4, longueur: 90 });
    rayonnage(g, 44, 14, 108, 142, 3);
    rayonnage(g, 234, 14, 144, 142, 9);
    // coin manga : dos plus vifs, étiquettes
    for (let r = 0; r < 5; r++) for (let i = 0; i < 26; i++) { const x = 300 + i * 2.8, y = 36 + r * 24; if (hash(i, r) > 0.35) { const c = ['#E8463C', '#4FA8E8', '#F0C040', '#E87AB0', '#60C080', '#FFFFFF'][Math.floor(hash(i + 7, r) * 6)]; R(g, x, y - 13, 2, 13, c); R(g, x, y - 4, 2, 1, '#2F2A26'); } }
    R(g, 300, 4, 70, 8, '#E8463C'); R(g, 300, 4, 70, 1, '#FF8A7A'); texte(g, 'MANGA', 322, 6, '#FFFFFF');
    R(g, 64, 4, 70, 8, '#2C4A7E'); R(g, 64, 4, 70, 1, '#4E72A8'); texte(g, 'CONTES', 86, 6, '#FFFFFF');
    // grande baie vitrée, arrondie en haut
    motif(g, b.x - 5, b.y - 5, b.w + 10, b.h + 10, (px, py) => {
      const lx = px - b.x, ly = py - b.y, haut = ly < 32 ? Math.sqrt(Math.max(0, 32 * 32 - (lx - 32) ** 2)) : 99, dedans = lx >= 0 && lx < b.w && ly < b.h && 32 - ly < haut;
      if (dedans) return null; const bord = lx >= -5 && lx < b.w + 5 && ly < b.h + 5 && 32 - ly < haut + 5;
      return bord ? (ly > b.h ? '#B07A4A' : '#8A5A36') : null;
    });
    for (const x of [b.x + 21, b.x + 42]) R(g, x, b.y, 2, b.h, '#8A5A36');
    R(g, b.x, b.y + 52, b.w, 2, '#8A5A36');
    // porte, plinthe, parquet
    motif(g, 6, 72, 32, 84, (px, py) => { const lx = px - 6, ly = py - 72; if (lx < 2 || lx > 29 || ly < 2) return '#5C3A24'; if (lx > 5 && lx < 26 && ly > 6 && ly < 40) return moment === 'nuit' ? '#1A2440' : '#A8C0D4'; return ly % 10 === 0 ? '#6E4A30' : '#7A5232'; });
    R(g, 30, 112, 3, 8, '#E9C46A');
    bois(g, 0, 152, W, 4, BOIS_F, { lame: 4, longueur: 120 });
    bois(g, 0, 156, W, 60, '#9C6B3F', { lame: 10, longueur: 64 });
    // table de lecture, lampes vertes, livres ouverts
    bois(g, 138, 170, 108, 6, '#6E4226', { lame: 6, longueur: 108 }); R(g, 138, 170, 108, 1, '#B07A4A');
    for (const x of [144, 236]) { R(g, x, 176, 4, 22, '#4A2A1A'); R(g, x, 176, 1, 22, '#6E4226'); }
    for (const x of [160, 214]) { R(g, x + 4, 158, 2, 12, '#B8862B'); motif(g, x, 152, 12, 6, (px, py) => { const ly = py - 152; return ly === 0 ? '#5ED88A' : trame(['#2E8A4A', '#1E5E32'], ly / 6, px, py); }); R(g, x + 2, 168, 8, 2, '#B8862B'); }
    motif(g, 180, 166, 22, 5, (px, py) => { const lx = px - 180; return lx === 11 ? '#B8A888' : py === 166 ? '#FFFFFF' : '#F4EEDC'; });
    for (let k = 0; k < 4; k++) R(g, 183 + k * 4.5 + (k > 1 ? 2 : 0), 168, 3, 1, '#8C8478');
    // présentoir des nouveautés : vos lectures
    const n = Math.min(s.lectures ?? 0, 12);
    motif(g, 252, 158, 40, 14, (px, py) => ((px - 252) % 13 === 0 ? '#5C3A24' : '#8A5A36'));
    for (let i = 0; i < n; i++) { const x = 254 + (i % 6) * 6, y = 150 - Math.floor(i / 6) * 9, c = DOS[(i * 5 + 2) % DOS.length]; R(g, x, y, 5, 8, c); R(g, x, y, 5, 1, clair(c, 0.35)); R(g, x + 1, y + 2, 3, 2, '#FEFAE0'); }
    // échelle de bibliothèque sur son rail
    R(g, 234, 10, 144, 2, '#B8862B');
    for (const x of [262, 276]) for (let y = 12; y < 156; y++) R(g, x + Math.round((y - 12) * 0.08), y, 2, 1, '#6E4226');
    for (let y = 22; y < 156; y += 12) R(g, 263 + Math.round((y - 12) * 0.08), y, 14, 2, '#8A5A36');
  },
  sol(g, s, t) {
    // poussières dans la lumière de la baie
    if (nuitOuSoir(normal(s).moment)) return;
    for (let i = 0; i < 10; i++) { const u = (bruit(i + 70) * 50 + t * 2) % 50; if (Math.sin(t * 1.2 + i) > -0.2) R(g, BAIE.x + bruit(i) * BAIE.w + u * 0.5, BAIE.y + BAIE.h + u, 1, 1, 'rgba(255,248,220,0.55)'); }
  },
  eclairage(s, t) {
    const { moment } = normal(s), nuit = nuitOuSoir(moment), lampes = [{ x: 166, y: 160, r: 54, ry: 0.7, c: [0.85, 1.0, 0.7], i: 0.55 }, { x: 220, y: 160, r: 54, ry: 0.7, c: [0.85, 1.0, 0.7], i: 0.55 }];
    if (nuit) lampes.push({ x: 192, y: 4, r: 200, ry: 0.8, c: CHAUD, i: 0.55 });
    const flaques = [{ ...BAIE, sol: 156, k: 0.6, dx: 0.2, c: nuit ? [0.5, 0.6, 0.95] : [1, 0.95, 0.82], i: nuit ? 0.12 : 0.32, meneaux: { v: [BAIE.x + 21, BAIE.x + 42], h: [BAIE.y + 52] } }];
    return { cle: `biblio|${moment}`, def: { ambiant: AMBIANT_DEDANS[moment], ao: { haut: 0.15, cotes: 0.18, sol: 156 }, lampes, flaques } };
  },
  reflets(g, s) {
    if (nuitOuSoir(normal(s).moment)) { halo(g, 166, 158, 12, '180,255,190', 0.3); halo(g, 220, 158, 12, '180,255,190', 0.3); }
  },
};

// ═════════════════════════════════════════════ Le musée ═════════════════════════════════════════════
/** Les trois œuvres accrochées (originales) : un paysage à l'encre, une grue sur fond d'or, une étoffe aux vagues. */
function tableaux(g) {
  // paysage à l'encre (sansuiga) : montagnes dans la brume, pin, cabane
  const a = { x: 34, y: 30, w: 64, h: 54 };
  R(g, a.x - 4, a.y - 4, a.w + 8, a.h + 8, '#3A2418'); R(g, a.x - 3, a.y - 3, a.w + 6, a.h + 6, '#B8862B'); R(g, a.x - 1, a.y - 1, a.w + 2, a.h + 2, '#E8DCC0');
  motif(g, a.x, a.y, a.w, a.h, (px, py) => {
    const lx = px - a.x, ly = py - a.y;
    const m1 = 40 - 30 * Math.exp(-(((lx - 20) / 12) ** 2)) - 8 * Math.sin(lx * 0.4), m2 = 46 - 22 * Math.exp(-(((lx - 46) / 10) ** 2));
    if (ly > m2) return trame(['#8C8478', '#5A544C', '#2F2A26'], (ly - m2) / 14 + (hash(px, py) - 0.5) * 0.3, px, py);
    if (ly > m1) return ly > m1 + 10 ? '#E8E0CC' : trame(['#B8B0A0', '#8C8478', '#5A544C'], (ly - m1) / 10, px, py);
    return hash(px >> 1, py) > 0.97 ? '#DED4BE' : '#F0E8D4';
  });
  for (let i = 0; i < 10; i++) R(g, a.x + 50 + i * 0.6, a.y + 34 - i, 1, 1, '#2F2A26');
  motif(g, a.x + 44, a.y + 20, 16, 8, (px, py) => (hash(px, py) > 0.45 && (px - a.x - 52) ** 2 / 64 + (py - a.y - 24) ** 2 / 9 < 1 ? '#3A3A30' : null));
  R(g, a.x + 56, a.y + 6, 4, 8, '#A3302A'); R(g, a.x + 57, a.y + 8, 2, 1, '#F0E8D4');
  // grue sur fond d'or (paravent à deux feuilles)
  const b = { x: 150, y: 26, w: 84, h: 58 };
  R(g, b.x - 4, b.y - 4, b.w + 8, b.h + 8, '#1A1410');
  motif(g, b.x, b.y, b.w, b.h, (px, py) => { const lx = px - b.x, ly = py - b.y; if (lx === 41 || lx === 42) return '#8E6A20'; if (lx % 14 === 0 || ly % 14 === 0) return '#C9A040'; return trame(['#F4D870', '#E9C46A', '#C9A040'], ly / b.h * 0.6 + (hash(lx >> 3, ly >> 3) - 0.5) * 0.4, px, py); });
  motif(g, b.x, b.y + 40, b.w, 18, (px, py) => { const ly = py - b.y - 40; return ly > 6 + Math.sin((px - b.x) * 0.12) * 4 ? trame(['#4E72A8', '#2C4A7E'], ly / 18, px, py) : null; });
  const gx = b.x + 50, gy = b.y + 14;
  motif(g, gx - 22, gy - 4, 40, 34, (px, py) => {
    const lx = px - gx, ly = py - gy;
    if (Math.abs(lx) < 4 && ly > 2 && ly < 16 && ((lx / 4) ** 2 + ((ly - 9) / 7) ** 2) < 1) return '#FFFFFF';
    if (ly > -2 && ly < 6 && lx < -2 && lx > -22 + ly * 2 && ly > (lx + 4) * -0.25) return ly > 3 ? '#2F2A26' : '#F4F0E8';
    if (ly > -2 && ly < 6 && lx > 2 && lx < 16 - ly && ly > (4 - lx) * 0.25) return ly > 3 ? '#2F2A26' : '#F4F0E8';
    if (ly >= 16 && ly < 30 && (lx === -1 || lx === 2)) return '#2F2A26';
    return null;
  });
  for (let i = 0; i < 9; i++) R(g, gx - 2 - i * 0.5, gy + 1 - i, 2, 1, '#F4F0E8');
  R(g, gx - 8, gy - 9, 3, 3, '#F4F0E8'); R(g, gx - 8, gy - 10, 2, 1, '#C0342A'); R(g, gx - 11, gy - 8, 3, 1, '#2F2A26');
  // étoffe aux vagues (seigaiha), suspendue à un bâton
  const c = { x: 286, y: 32, w: 52, h: 52 };
  R(g, c.x - 4, c.y - 4, c.w + 8, 3, '#3A2418');
  motif(g, c.x, c.y, c.w, c.h, (px, py) => { const lx = px - c.x, ly = py - c.y, rang = Math.floor(ly / 5), cx = ((lx + (rang % 2) * 5) % 10) - 5, dy = (ly % 5) + 3, d = Math.hypot(cx, dy); return Math.floor(d) % 2 ? '#2C4A7E' : '#F0EDE4'; });
  R(g, c.x, c.y + c.h, c.w, 2, '#1E2C4A');
}
const musee = {
  ciel() {},
  fond(g, s) {
    g.clearRect(0, 0, W, H);
    enduit(g, 0, 0, W, 158, '#F2EEE6', { haut: 0.12, cotes: 0.12, largeurCote: 40 });
    R(g, 0, 0, W, 10, '#D8D2C6'); R(g, 0, 10, W, 2, '#B4AEA2');
    for (let x = 20; x < W; x += 60) { R(g, x, 10, 14, 4, '#2F2A26'); R(g, x + 5, 14, 4, 4, '#3A3F4A'); }
    tableaux(g);
    // cartels sous les œuvres
    for (const [x, w] of [[50, 30], [178, 30], [300, 24]]) { R(g, x, 96, w, 6, '#FFFFFF'); R(g, x + 2, 98, w - 8, 1, '#8C8478'); }
    // vitrines (socles et cages de verre) avec les souvenirs
    const souv = s.souvenirs ?? [];
    for (let i = 0; i < 6; i++) {
      const x = 28 + i * 52, y = 118;
      R(g, x, y + 18, 40, 22, '#E4DED2'); R(g, x, y + 18, 40, 1, '#FFFFFF'); R(g, x + 39, y + 18, 1, 22, '#B4AEA2'); R(g, x, y + 39, 40, 1, '#B4AEA2');
      motif(g, x + 2, y - 8, 36, 26, (px, py) => { const lx = px - x - 2, ly = py - y + 8; if (lx === 0 || lx === 35 || ly === 0) return '#C9D8E0'; return (lx + ly) % 17 < 2 ? '#EAF2F6' : null; });
      if (souv[i]) img(g, souv[i], x + 12, y + 1); else { R(g, x + 16, y + 12, 8, 6, '#D8D2C6'); }
    }
    // banc, parquet clair, porte
    bois(g, 0, 156, W, 60, '#C9A27A', { lame: 8, longueur: 90 });
    R(g, 0, 156, W, 2, '#8A6A4A');
    R(g, 160, 178, 64, 6, '#3A3F4A'); R(g, 160, 178, 64, 1, '#6E737E'); R(g, 164, 184, 3, 10, '#2F2A26'); R(g, 217, 184, 3, 10, '#2F2A26');
    motif(g, 348, 72, 32, 84, (px, py) => { const lx = px - 348, ly = py - 72; if (lx < 2 || lx > 29 || ly < 2) return '#8C8478'; return lx > 5 && lx < 26 && ly > 6 && ly < 60 ? ((lx + ly) % 15 < 2 ? '#EAF2F6' : '#B8CCD8') : '#D8D2C6'; });
    R(g, 350, 62, 28, 8, '#2E8A4A'); R(g, 350, 62, 28, 1, '#6ED88A'); texte(g, 'EXIT', 356, 64, '#FFFFFF');
  },
  sol() {},
  eclairage(s) {
    const { moment } = normal(s), lampes = [];
    for (const [x, y] of [[66, 56], [192, 56], [312, 56]]) lampes.push({ x, y, r: 64, ry: 1.2, c: [1, 0.92, 0.78], i: 0.55 });
    for (let i = 0; i < 6; i++) lampes.push({ x: 48 + i * 52, y: 126, r: 22, c: [1, 0.95, 0.85], i: 0.35 });
    const amb = nuitOuSoir(moment) ? [0.55, 0.52, 0.58] : [0.82, 0.8, 0.78];
    return { cle: `musee|${moment}`, def: { ambiant: amb, ao: { haut: 0.12, cotes: 0.2, sol: 156 }, lampes } };
  },
  reflets(g) {
    for (const x of [27, 87, 147, 207, 267, 327]) { g.save(); g.globalAlpha = 0.06; g.fillStyle = '#FFF4D8'; g.beginPath(); g.moveTo(x, 18); g.lineTo(x + 4, 18); g.lineTo(x + 26, 96); g.lineTo(x - 18, 96); g.closePath(); g.fill(); g.restore(); }
  },
};

// ═════════════════════════════════════════════ La boîte de nuit ═════════════════════════════════════════════
const DANSEURS = Array.from({ length: 9 }, (_, i) => ({ x: 30 + i * 38 + Math.round(bruit(i + 300) * 14), c: ['#E8467C', '#4FD8E8', '#7B5CD6', '#E9C46A', '#60C080'][i % 5], h: 16 + Math.round(bruit(i + 301) * 6), p: bruit(i + 302) * 6 }));
const TEMPO_CLUB = 120 / 60;
const club = {
  ciel() {},
  fond(g) {
    g.clearRect(0, 0, W, H);
    motif(g, 0, 0, W, 160, (px, py) => trame(['#1A1030', '#120A24', '#0A0616'], py / 160 + (Math.sin(px * 0.2) > 0.6 ? 0.1 : 0), px, py));
    // panneaux acoustiques
    for (let x = 52; x < 136; x += 14) for (let y = 30; y < 80; y += 14) { R(g, x, y, 12, 12, '#22163A'); R(g, x, y, 12, 1, '#3A2A5A'); }
    for (let x = 252; x < 296; x += 14) for (let y = 30; y < 80; y += 14) { R(g, x, y, 12, 12, '#22163A'); R(g, x, y, 12, 1, '#3A2A5A'); }
    // enceintes en colonnes
    for (const x of [48, 250]) for (let k = 0; k < 3; k++) {
      const y = 96 + k * 20; R(g, x, y, 34, 19, '#0E0A16'); R(g, x, y, 34, 1, '#2E2A3A');
      for (const [cx, r] of [[x + 10, 6], [x + 25, 5]]) motif(g, cx - r, y + 9 - r, r * 2 + 1, r * 2 + 1, (px, py) => { const d = Math.hypot(px - cx, py - y - 9); return d > r ? null : d < 2 ? '#4A4458' : d > r - 1 ? '#3A3448' : '#1A1624'; });
    }
    // cabine du DJ
    motif(g, 140, 112, 104, 40, (px, py) => { const lx = px - 140, ly = py - 112; if (ly < 3) return '#3A3448'; return trame(['#2A2438', '#1A1626', '#0E0A16'], ly / 40, px, py); });
    R(g, 150, 104, 84, 8, '#2E2A3A'); R(g, 150, 104, 84, 1, '#5E5A70');
    for (const x of [158, 206]) { motif(g, x, 98, 22, 8, (px, py) => { const d = ((px - x - 11) / 10) ** 2 + ((py - 102) / 3) ** 2; return d < 1 ? (d < 0.15 ? '#C9C2B5' : '#1A1626') : null; }); R(g, x + 18, 96, 2, 6, '#8C8C96'); }
    R(g, 184, 100, 16, 6, '#3A3448'); for (let k = 0; k < 4; k++) R(g, 186 + k * 4, 101, 2, 2, ['#E8467C', '#4FD8E8', '#E9C46A', '#60C080'][k]);
    // bar
    motif(g, 300, 110, 84, 44, (px, py) => { const ly = py - 110; if (ly < 3) return '#8C8C96'; return trame(['#2A2E3A', '#1A1E28'], ly / 44, px, py); });
    for (let r = 0; r < 2; r++) for (let i = 0; i < 9; i++) { const x = 306 + i * 8, y = 70 + r * 18, c = ['#4FD8E8', '#E9C46A', '#E8467C', '#60C080'][(i + r) % 4]; R(g, x, y, 4, 12, mix(c, '#0A0616', 0.3)); R(g, x + 1, y - 3, 2, 3, mix(c, '#0A0616', 0.3)); R(g, x, y + 2, 1, 6, clair(c, 0.3)); }
    R(g, 300, 86, 84, 2, '#5E5A70'); R(g, 300, 104, 84, 2, '#5E5A70');
    // porte de sortie
    motif(g, 6, 78, 34, 80, (px, py) => { const lx = px - 6, ly = py - 78; if (lx < 2 || lx > 31 || ly < 2) return '#3A3448'; return lx === 16 ? '#0A0616' : '#1E1A2A'; });
    R(g, 8, 66, 30, 8, '#2E8A4A'); R(g, 8, 66, 30, 1, '#6ED88A'); texte(g, 'TAXI', 15, 68, '#FFFFFF');
    // logo au néon : croissant de lune et étoile
    motif(g, 172, 22, 40, 40, (px, py) => { const d1 = Math.hypot(px - 192, py - 42), d2 = Math.hypot(px - 199, py - 37); return d1 < 16 && d1 > 13 && d2 > 13 ? '#FF7AB0' : null; });
    for (const [a, b] of [[0, -4], [0, 4], [-4, 0], [4, 0], [0, 0]]) R(g, 204 + a * (a ? 0.75 : 1), 36 + b * (b ? 0.75 : 1), 1, 1, '#9FE8F0');
    R(g, 192, 0, 1, 14, '#4A4458');
  },
  sol(g, s, t) {
    const b = t * TEMPO_CLUB, temps = Math.floor(b), frappe = b - temps < 0.15;
    // piste lumineuse : dalles qui changent à chaque temps
    for (let ty = 0; ty < 4; ty++) for (let tx = 0; tx < 16; tx++) {
      const y = 160 + ty * 14, x = tx * 24, k = hash(tx + temps * 3, ty + temps), c = ['#E8467C', '#4FD8E8', '#7B5CD6', '#E9C46A', '#2A1E3E'][Math.floor(k * 5)];
      R(g, x, y, 23, 13, mix(c, '#0A0616', 0.35 + ty * 0.08)); R(g, x, y, 23, 1, mix(c, '#FFFFFF', 0.25));
    }
    // danseurs en ombres chinoises, qui bougent sur le temps
    for (const d of DANSEURS) {
      if (d.x > 136 && d.x < 250) continue;
      const saut = t ? Math.round(Math.abs(Math.sin((b + d.p) * Math.PI)) * 3) : 0, y = 160 - saut, bras = Math.sin((b + d.p) * Math.PI) > 0;
      R(g, d.x - 3, y - d.h, 6, d.h - 6, '#0A0616'); R(g, d.x - 3, y - d.h - 5, 6, 5, '#0A0616');
      R(g, d.x - 3, y - 6, 2, 6, '#0A0616'); R(g, d.x + 1, y - 6, 2, 6, '#0A0616');
      if (bras) { R(g, d.x - 6, y - d.h - 6, 2, 8, '#0A0616'); R(g, d.x + 4, y - d.h - 6, 2, 8, '#0A0616'); } else { R(g, d.x - 5, y - d.h + 1, 2, 8, '#0A0616'); R(g, d.x + 3, y - d.h + 1, 2, 8, '#0A0616'); }
      R(g, d.x - 3, y - d.h - 5, 6, 1, d.c);
    }
    // le DJ, casque sur une oreille
    const dj = t ? Math.round(Math.sin(b * Math.PI) * 1.5) : 0;
    R(g, 186, 82 + dj, 12, 14, '#1A1626'); R(g, 188, 72 + dj, 8, 9, '#F2C9A0'); R(g, 187, 71 + dj, 10, 3, '#2F2A26'); R(g, 186, 74 + dj, 2, 5, '#E8467C');
    R(g, frappe ? 176 : 178, 92, 10, 3, '#1A1626'); R(g, 198, 92, 10, 3, '#1A1626');
    // vu-mètre
    for (let k = 0; k < 8; k++) { const n = Math.round((Math.sin(t * 9 + k) * 0.5 + 0.5) * 6); for (let j = 0; j < n; j++) R(g, 220 + k * 2, 132 - j * 2, 1, 1, j > 4 ? '#E8463C' : j > 2 ? '#E9C46A' : '#60C080'); }
  },
  eclairage(s, t) {
    const b = t * TEMPO_CLUB, temps = Math.floor(b), cs = [ROSE, [0.3, 0.9, 1.0], [0.55, 0.4, 1.0], [1.0, 0.8, 0.3]], c = cs[temps % 4];
    const lampes = [
      { x: 192, y: 190, r: 200, ry: 0.35, c, i: 0.55 },
      { x: 192, y: 40, r: 60, c: ROSE, i: 0.6 },
      { x: 342, y: 90, r: 54, c: [0.4, 0.9, 1.0], i: 0.5 },
      { x: 23, y: 70, r: 30, c: [0.3, 1.0, 0.45], i: 0.5 },
      { x: 192, y: 100, r: 46, c: TELE, i: 0.4 },
    ];
    return { cle: `club|${temps % 4}`, def: { ambiant: [0.2, 0.16, 0.3], lampes } };
  },
  reflets(g, s, t) {
    const b = t * TEMPO_CLUB;
    // boule à facettes et ses taches de lumière qui tournent
    const bx = 192, by = 18;
    for (let i = 0; i < 26; i++) {
      const a = bruit(i + 500) * Math.PI * 2 + t * 0.6, r = 40 + bruit(i + 501) * 150, x = bx + Math.cos(a) * r, y = by + 40 + Math.sin(a) * r * 0.45 + 30;
      if (y > 0 && y < H) R(g, x, y, 2, 2, `rgba(255,255,255,${0.35 + bruit(i + 502) * 0.3})`);
    }
    halo(g, bx, by, 10, '255,255,255', 0.35);
    R(g, bx - 4, by - 4, 9, 9, 'rgba(200,210,230,0.6)'); for (let k = 0; k < 4; k++) R(g, bx - 3 + ((k + Math.floor(t * 4)) % 4) * 2, by - 3 + k * 2, 1, 1, '#FFFFFF');
    // lasers, sur le temps
    if (!t || Math.floor(b) % 2 === 0) {
      g.save(); g.globalAlpha = 0.25; g.strokeStyle = Math.floor(b / 2) % 2 ? '#4FD8E8' : '#E8467C'; g.lineWidth = 1;
      for (let k = -3; k <= 3; k++) { g.beginPath(); g.moveTo(192, 104); g.lineTo(192 + k * 70 + Math.sin(t) * 40, 0); g.stroke(); }
      g.restore();
    }
    halo(g, 192, 42, 30, '255,120,180', 0.25);
  },
};

export const QUARTIER = Object.freeze({ rue, cinema, bibliotheque, musee, club });
export { TEMPO_CLUB };
