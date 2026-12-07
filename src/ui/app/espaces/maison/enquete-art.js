// KOTONOHA 2 · images des jeux de la maison : décors (80 × 40 pixels) et personnages peints au pixel près, dans le style des
// habitants du quartier (pnj.js). Dessins procéduraux originaux ; `x` : le milieu du personnage, `b` : la ligne des pieds.
import { R } from './decor.js';
import { clair, ombre } from './rendu.js';
import { moine, obaasan, pecheur, vieux, trait } from './pnj.js';

export const LARGEUR = 80, HAUTEUR = 40, SOL = 38;

/** Ciel ou mur en bandes, du haut vers le bas. */
function bandes(g, y0, y1, couleurs) {
  const n = couleurs.length, hb = (y1 - y0) / n;
  couleurs.forEach((c, i) => R(g, 0, y0 + i * hb, LARGEUR, Math.ceil(hb), c));
}
/** Une lanterne de papier (allumée ou non), avec, si `grue`, la petite grue peinte en bas à gauche. */
export function lanterne(g, x, y, allumee = true, grue = false) {
  const c = allumee ? '#E8703A' : '#C9BFA8', cl = allumee ? '#FFD08A' : '#E2DACA';
  R(g, x, y - 1, 3, 1, '#2A2420'); R(g, x - 1, y, 5, 5, c); R(g, x, y + 1, 3, 3, cl); R(g, x, y + 5, 3, 1, '#2A2420');
  if (grue) R(g, x - 1, y + 4, 1, 1, '#F2EEE6');
}

const DECORS = {
  temple(g, t, nuit) {
    bandes(g, 0, 24, nuit ? ['#1E1A33', '#2A2444', '#3A2E4E'] : ['#8FB6C9', '#A9C8D4', '#C8DCD8']);
    R(g, 0, 18, 80, 6, nuit ? '#1B2A22' : '#3E6B48');
    R(g, 10, 6, 60, 4, '#3A2A22'); R(g, 6, 10, 68, 2, '#2A1E18'); R(g, 14, 12, 52, 14, '#6B4226'); R(g, 34, 14, 12, 12, '#2A1E18');
    for (const x of [16, 30, 48, 62]) R(g, x, 12, 2, 14, '#4A2E1A');
    R(g, 0, 26, 80, 14, nuit ? '#4A4038' : '#B8A88A'); R(g, 0, 26, 80, 1, nuit ? '#5A5048' : '#CDBE9E');
    if (nuit) for (const x of [20, 58]) { const a = t ? (Math.sin(t * 3 + x) > 0 ? 1 : 0) : 0; R(g, x, 13, 3, 4, a ? '#F0A050' : '#E08A40'); }
  },
  remise(g) {
    bandes(g, 0, 30, ['#4A3626', '#57402C', '#4A3626']);
    for (let x = 0; x < 80; x += 8) R(g, x, 0, 1, 30, '#3A2A1E');
    for (const y of [8, 16, 24]) { R(g, 6, y, 68, 2, '#8D5A3B'); for (let x = 10; x < 72; x += 6) R(g, x, y - 3, 1, 3, '#2A2420'); }
    R(g, 0, 30, 80, 10, '#6E5A40'); R(g, 0, 30, 80, 1, '#8A7454');
    R(g, 38, 34, 6, 1, '#E9E9F0'); R(g, 43, 33, 1, 1, '#E9E9F0');
  },
  rue(g, t, nuit) {
    bandes(g, 0, 14, nuit ? ['#1E1A33', '#2A2444'] : ['#F2C9A0', '#F7DDBC']);
    const murs = ['#C9BFA8', '#B8A88A', '#D8CCB0', '#A89878'];
    for (let i = 0; i < 4; i++) { const x = i * 20; R(g, x, 6 + (i % 2) * 2, 20, 24, murs[i]); R(g, x, 6 + (i % 2) * 2, 20, 2, '#4A3B30'); R(g, x + 4, 18, 12, 10, nuit ? '#F0C070' : '#6E8AA0'); R(g, x + 4, 16, 12, 3, ['#A3302A', '#2C4A7E', '#606C38', '#5B3A6E'][i]); }
    R(g, 0, 30, 80, 10, '#7A7468'); R(g, 0, 30, 80, 1, '#9A9488');
    for (let x = 4; x < 80; x += 14) R(g, x, 35, 6, 1, '#E9E2CF');
  },
  boutique(g) {
    bandes(g, 0, 30, ['#6B4226', '#7A4E2E']);
    for (const y of [6, 16]) { R(g, 2, y + 7, 76, 2, '#4A2E1A'); for (let x = 6; x < 76; x += 8) lanterne(g, x, y, (x / 8) % 2 === 0, false); }
    R(g, 0, 30, 80, 10, '#8D5A3B'); R(g, 0, 30, 80, 1, '#A87048'); R(g, 50, 24, 26, 7, '#4A2E1A'); R(g, 50, 24, 26, 1, '#6B4226');
  },
  onsen(g, t, nuit) {
    bandes(g, 0, 20, nuit ? ['#1E1A33', '#2A2444'] : ['#E8A070', '#F2C9A0']);
    R(g, 0, 14, 80, 8, nuit ? '#1B2A22' : '#3E6B48');
    R(g, 0, 22, 80, 18, '#8C8C8C'); R(g, 6, 26, 40, 10, '#7FA7C9'); R(g, 6, 26, 40, 1, '#A8D0DC');
    for (const [x, y] of [[4, 24], [44, 25], [20, 35], [48, 34]]) R(g, x, y, 5, 3, '#5E6470');
    if (t) for (let k = 0; k < 5; k++) { const u = (t * 0.3 + k / 5) % 1; R(g, 10 + k * 7 + Math.round(Math.sin(t + k) * 2), 25 - u * 12, 2, 1, `rgba(255,255,255,${(0.5 * (1 - u)).toFixed(2)})`); }
    R(g, 54, 30, 20, 2, '#8D5A3B'); R(g, 55, 32, 1, 6, '#6B4226'); R(g, 72, 32, 1, 6, '#6B4226');
  },
  arret(g, t, nuit) {
    bandes(g, 0, 26, nuit ? ['#1E1A33', '#2A2444'] : ['#A9C8D4', '#C8DCD8']);
    R(g, 0, 20, 80, 6, nuit ? '#1B2A22' : '#606C38');
    R(g, 0, 26, 80, 14, '#5E6470'); R(g, 0, 26, 80, 1, '#8A8E96'); for (let x = 2; x < 80; x += 12) R(g, x, 33, 6, 1, '#E9C46A');
    R(g, 58, 8, 1, 30, '#8A8E96'); R(g, 54, 6, 9, 6, '#2C4A7E'); R(g, 55, 7, 7, 4, '#F2EEE6'); R(g, 57, 8, 3, 2, '#2C4A7E');
    R(g, 64, 32, 14, 2, '#8D5A3B'); R(g, 65, 34, 1, 4, '#6B4226'); R(g, 76, 34, 1, 4, '#6B4226');
  },
  port(g, t, nuit) {
    bandes(g, 0, 18, nuit ? ['#0E0B1C', '#1E1A33'] : ['#8FB6C9', '#C8DCD8']);
    if (nuit) { R(g, 10, 4, 4, 4, '#F2EEE6'); R(g, 11, 4, 3, 1, '#C9C2B5'); }
    for (let y = 18; y < 30; y++) R(g, 0, y, 80, 1, nuit ? (y % 3 ? '#1E2A44' : '#2A3A58') : (y % 3 ? '#3B6E8C' : '#4E86A6'));
    if (t) for (let k = 0; k < 4; k++) R(g, (k * 23 + Math.round(t * 4)) % 80, 20 + k * 2, 4, 1, nuit ? '#4A5A78' : '#A8D0DC');
    R(g, 0, 30, 80, 10, '#7A6A5A'); R(g, 0, 30, 80, 1, '#9A8A7A');
    R(g, 54, 14, 22, 16, '#6E5A40'); R(g, 52, 12, 26, 3, '#3A2A1E');
    R(g, 58, 18, 6, 5, nuit ? '#F0B060' : '#D8D2C2'); R(g, 68, 18, 6, 5, nuit ? '#E89A50' : '#D8D2C2');
    if (!nuit) for (const x of [59, 61, 69, 71]) R(g, x, 19, 1, 3, '#9A9488');
    R(g, 64, 23, 4, 7, '#3A2A1E'); R(g, 66, 26, 1, 1, '#E9C46A');
  },
  festival(g, t) {
    bandes(g, 0, 26, ['#0E0B1C', '#1E1A33', '#2A2444']);
    for (let x = 0; x < 80; x += 1) R(g, x, 8 + Math.round(Math.sin(x / 13) * 2), 1, 1, '#4A3B30');
    for (let i = 0; i < 9; i++) { const x = 3 + i * 9, y = 9 + Math.round(Math.sin((3 + i * 9) / 13) * 2); lanterne(g, x, y + 1, true, true); if (t && Math.sin(t * 2 + i) > 0.7) R(g, x, y + 2, 3, 1, '#FFF0C0'); }
    R(g, 0, 26, 80, 14, '#4A4038'); R(g, 0, 26, 80, 1, '#6A5A48');
    for (let x = 2; x < 80; x += 9) R(g, x, 27, 5, 1, 'rgba(255,200,120,0.35)');
  },
  studio(g, t) {
    bandes(g, 0, 28, ['#1E1A33', '#2A2444', '#3A2E4E']);
    for (let i = 0; i < 5; i++) { const on = !t || Math.sin(t * 2.4 + i) > -0.3; R(g, 6 + i * 16, 2, 6, 3, on ? '#FFE8A3' : '#7A6A5A'); }
    R(g, 0, 28, 80, 12, '#5B3A6E'); R(g, 0, 28, 80, 1, '#7B5CD6');
    R(g, 30, 10, 20, 10, '#A3302A'); R(g, 31, 11, 18, 8, '#D9584F'); R(g, 34, 13, 12, 1, '#FFE8A3'); R(g, 36, 16, 8, 1, '#FFE8A3');
    R(g, 10, 24, 12, 14, '#4A3B30'); R(g, 10, 24, 12, 2, '#E9C46A'); R(g, 58, 24, 12, 14, '#4A3B30'); R(g, 58, 24, 12, 2, '#4FD8E8');
  },
};
export const LIEUX_IMAGE = Object.freeze(Object.keys(DECORS));

/** Ren, le lycéen : uniforme sombre, cheveux en bataille, un bocal à lucioles. */
export function ren(g, x, b, t) {
  const uni = '#26304A', peau = '#E8C0A0', ch = '#2A2420', d = t ? Math.round(Math.sin(t * 2)) : 0;
  R(g, x - 2, b - 8, 2, 8, '#1E2438'); R(g, x + 1, b - 8, 2, 8, '#1E2438'); R(g, x - 3, b - 1, 3, 1, '#E9E2CF'); R(g, x + 1, b - 1, 3, 1, '#E9E2CF');
  R(g, x - 4, b - 17, 9, 9, uni); R(g, x - 4, b - 17, 9, 1, clair(uni, 0.2)); R(g, x, b - 16, 1, 6, '#E9C46A');
  R(g, x - 1, b - 18, 3, 1, '#F2EEE6');
  R(g, x - 2, b - 23, 5, 5, peau); R(g, x - 3, b - 25, 7, 3, ch); R(g, x - 3, b - 23, 1, 2, ch); R(g, x + 3, b - 24, 1, 2, ch); R(g, x - 1, b - 26, 2, 1, ch); R(g, x + 2, b - 26, 1, 1, ch);
  R(g, x - 1, b - 21, 1, 1, '#2A2420'); R(g, x + 1, b - 21, 1, 1, '#2A2420');
  R(g, x + 5, b - 12, 3, 4, 'rgba(200,230,240,0.7)'); R(g, x + 5, b - 13, 3, 1, '#8C8C8C');
  if (t) R(g, x + 6, b - 11 + d, 1, 1, Math.sin(t * 5) > 0 ? '#E8F870' : '#A8B840');
}

/** Mika, l'organisatrice : happi rouge du festival, queue de cheval, carnet de listes. */
export function mika(g, x, b, t) {
  const hp = '#A3302A', peau = '#F2C9A0', ch = '#3A2420', q = t ? Math.round(Math.sin(t * 2.2)) : 0;
  R(g, x - 2, b - 7, 2, 7, '#2A2A34'); R(g, x + 1, b - 7, 2, 7, '#2A2A34'); R(g, x - 3, b - 1, 3, 1, '#6B4226'); R(g, x + 1, b - 1, 3, 1, '#6B4226');
  R(g, x - 4, b - 16, 9, 9, hp); R(g, x - 4, b - 16, 9, 1, '#D9584F'); R(g, x - 1, b - 16, 3, 9, '#F2EEE6'); R(g, x - 4, b - 9, 9, 1, '#2A2420');
  R(g, x - 2, b - 22, 5, 5, peau); R(g, x - 3, b - 23, 7, 2, ch); R(g, x - 3, b - 21, 1, 3, ch); R(g, x + 3, b - 21, 1, 1, ch);
  R(g, x + 4, b - 22 + q, 2, 4, ch); R(g, x + 3, b - 22, 1, 1, '#E8467C');
  R(g, x - 1, b - 20, 1, 1, '#2A2420'); R(g, x + 1, b - 20, 1, 1, '#2A2420'); R(g, x, b - 18, 1, 1, ombre(peau, 0.25));
  R(g, x - 7, b - 13, 3, 4, '#F2EEE6'); R(g, x - 7, b - 13, 3, 1, '#2C4A7E'); R(g, x - 5, b - 12, 2, 2, peau);
}

/** M. Sato, le marchand de lanternes : tablier, bandeau, les bras croisés. */
export function sato(g, x, b, t) {
  const kimono = '#4A3B30', tab = '#2C4A7E', peau = '#D8A880';
  R(g, x - 3, b - 7, 3, 7, '#3A2E26'); R(g, x + 1, b - 7, 3, 7, '#3A2E26'); R(g, x - 4, b - 1, 4, 1, '#C9BFA8'); R(g, x + 1, b - 1, 4, 1, '#C9BFA8');
  R(g, x - 5, b - 17, 11, 10, kimono); R(g, x - 3, b - 15, 7, 9, tab); R(g, x - 3, b - 15, 7, 1, clair(tab, 0.2));
  R(g, x - 5, b - 13, 11, 2, ombre(kimono, 0.15)); R(g, x - 4, b - 13, 2, 2, peau); R(g, x + 3, b - 13, 2, 2, peau);
  R(g, x - 2, b - 23, 6, 6, peau); R(g, x - 3, b - 24, 8, 2, '#F2EEE6'); R(g, x + 4, b - 23, 2, 1, '#F2EEE6');
  const cligne = t && Math.sin(t * 0.9) > 0.95;
  R(g, x - 1, b - 21, 2, cligne ? 0 : 1, '#2A2420'); R(g, x + 2, b - 21, 2, cligne ? 0 : 1, '#2A2420'); R(g, x - 1, b - 22, 2, 1, '#5A5A62'); R(g, x + 2, b - 22, 2, 1, '#5A5A62');
  R(g, x, b - 18, 3, 1, ombre(peau, 0.3));
}

/** L'animateur du quiz : costume à paillettes, nœud papillon, micro. */
export function animateur(g, x, b, t) {
  const veste = '#7B5CD6', peau = '#F2C9A0', brille = t ? Math.floor(t * 6) % 3 : 0;
  R(g, x - 2, b - 8, 2, 8, '#1E1A33'); R(g, x + 1, b - 8, 2, 8, '#1E1A33'); R(g, x - 3, b - 1, 3, 1, '#0E0B1C'); R(g, x + 1, b - 1, 3, 1, '#0E0B1C');
  R(g, x - 4, b - 17, 9, 9, veste); for (let k = 0; k < 4; k++) R(g, x - 3 + k * 2 + (brille === k % 3 ? 0 : 1), b - 15 + (k % 2) * 3, 1, 1, '#FFE8A3');
  R(g, x - 1, b - 17, 3, 3, '#F2EEE6'); R(g, x - 1, b - 16, 3, 1, '#A3302A');
  R(g, x - 2, b - 23, 5, 5, peau); R(g, x - 3, b - 25, 7, 3, '#2A2420'); R(g, x + 3, b - 24, 1, 2, '#2A2420');
  R(g, x - 1, b - 21, 1, 1, '#2A2420'); R(g, x + 1, b - 21, 1, 1, '#2A2420'); R(g, x - 1, b - 19, 3, 1, '#A3302A');
  R(g, x + 5, b - 16, 2, 2, peau); trait(g, x + 6, b - 17, x + 5, b - 20, '#5E6470'); R(g, x + 4, b - 22, 3, 3, '#2A2420');
}

/** Le forain du stand de poissons rouges : hachimaki, maillot, une épuisette. */
export function forain(g, x, b, t) {
  const peau = '#D8A880';
  R(g, x - 2, b - 7, 2, 7, '#4A3B30'); R(g, x + 1, b - 7, 2, 7, '#4A3B30');
  R(g, x - 4, b - 16, 9, 9, '#F2EEE6'); R(g, x - 4, b - 16, 9, 1, '#C9C2B5'); R(g, x - 5, b - 15, 1, 5, peau); R(g, x + 5, b - 15, 1, 5, peau);
  R(g, x - 2, b - 22, 5, 6, peau); R(g, x - 3, b - 23, 7, 2, '#A3302A'); R(g, x + 3, b - 23, 2, 3, '#A3302A');
  R(g, x - 1, b - 20, 1, 1, '#2A2420'); R(g, x + 1, b - 20, 1, 1, '#2A2420'); R(g, x - 1, b - 18, 3, 1, '#8D5A3B');
  const a = t ? Math.round(Math.sin(t * 1.6) * 2) : 0;
  trait(g, x + 6, b - 12, x + 12, b - 20 + a, '#E8467C'); R(g, x + 10, b - 23 + a, 4, 4, '#F2EEE6'); R(g, x + 10, b - 23 + a, 4, 1, '#E8467C');
}

const PERSOS = {
  mika, ren, sato, animateur, forain,
  moine: (g, x, b, t) => moine(g, x, b, t),
  obaasan: (g, x, b, t) => obaasan(g, x, b - 6, t, 'ete'),
  pecheur: (g, x, b, t) => pecheur(g, x - 6, b, t),
  vieux: (g, x, b, t) => vieux(g, x, b, t),
};
export const PERSONNAGES = Object.freeze(Object.keys(PERSOS));

/**
 * Peint une image de jeu : un décor et, devant, un ou deux personnages.
 * @param {CanvasRenderingContext2D} g @param {string} lieu @param {string[]} qui @param {number} t secondes (0 : image fixe) @param {boolean} [nuit]
 */
export function peindre(g, lieu, qui = [], t = 0, nuit = false) {
  g.clearRect(0, 0, LARGEUR, HAUTEUR);
  (DECORS[lieu] ?? DECORS.rue)(g, t, nuit);
  const xs = qui.length > 1 ? [28, 54] : [40];
  qui.forEach((p, i) => PERSOS[p]?.(g, xs[i], SOL, t));
}
