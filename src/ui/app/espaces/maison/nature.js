// KOTONOHA 2 · les excursions : le vieux temple au fond de la forêt (on y monte en bus), son onsen en plein air derrière le grand
// cèdre, et le petit port du cap, au phare (on y va à vélo). Mêmes cinq faces que les pièces (pieces.js) : `ciel`, `fond` (en
// cache), `sol` (animé, derrière l'avatar), `eclairage` (lumiere.js) et `reflets` (en mode « lighter »). Lumière feutrée sous
// les cèdres : rayons qui tombent des trouées, brume au ras de la mousse, lanternes de pierre, lucioles les nuits d'été.
// Dessins originaux. `s` : l'état de la scène (moment, saison, cloche, archive…), `t` : secondes (0 en mouvement réduit).
import { W, H } from './geometrie.js';
import { mix, ombre, clair, bruit, hash, trame, motif, degrade, bayer } from './rendu.js';
import {
  R, halo, normal, nuitOuSoir, enCache, CHAUD, BOUGIE, LUNE, BLANC, SOLEIL, AMBIANT_DEHORS, flamme,
  fondCiel, astres, nuages, relief, oiseaux, chute, FEUILLAGE, houppier, horizon,
} from './decor.js';
import { moine, obaasan, pecheur, trait } from './pnj.js';
import { velo } from './quartier.js';

const BRUME = { matin: '#E4DACB', jour: '#C6D4C8', soir: '#B48A88', nuit: '#2A3052' };
const ECORCE = ['#8A5638', '#6E4230', '#4E2E20', '#301C14'];
const MOUSSE = ['#9AB05E', '#7A9446', '#5A7434', '#3C5226'];
const MOUSSE_H = ['#F4F6F8', '#DCE4EC', '#AAB8C4', '#7A8C78'];
const PATINE = ['#A8CCBC', '#7EAA98', '#5A8A78', '#3A6A5A', '#24483E'];
const PIERRE = ['#C4C0B4', '#A49E92', '#86807A', '#5E5A56'];
const ERABLE = { printemps: ['#C8E088', '#9CC460', '#6E9840', '#44682C'], ete: FEUILLAGE.ete, automne: ['#F28A3A', '#DC4E2A', '#A82A20', '#6A1A18'], hiver: FEUILLAGE.hiver };
const CHAUD_VIF = [1.0, 0.78, 0.48];
const maintenant = () => (typeof performance !== 'undefined' ? performance.now() : 0);

// ——— Outils de la forêt ———
/** Tronc de cèdre : fibres verticales rougeâtres, crevasses sombres, éclairé à gauche. */
function tronc(g, x, y, w, h, voile = 0, brume = '#000000', evase = 0) {
  const tons = ECORCE.map((c) => mix(c, brume, voile));
  motif(g, x - evase, y, w + evase * 2, h, (px, py) => {
    const ly = py - y, e = evase * Math.max(0, (ly - h + 14) / 14) ** 2, lx = px - x;
    if (lx < -e || lx >= w + e) return null;
    const u = (lx + e) / (w + e * 2), fibre = hash(px, py >> 3) > 0.82 ? 0.25 : 0;
    if (hash(px, (py >> 2) + 7) > 0.93) return tons[3];
    return trame(tons, 0.15 + u * 0.7 + fibre, px, py);
  });
}
/** Masse de feuillage de cèdre en étages tombants. */
function ramure(g, x, y, w, h, tons, graine) {
  motif(g, x, y, w, h, (px, py) => {
    const lx = px - x, ly = py - y, etage = Math.floor((ly + bruit(graine + Math.floor(lx / 9)) * 6) / 7);
    const bord = Math.sin((lx + etage * 5) * 0.55 + graine) * 2 + (ly % 7);
    if (hash(px >> 1, py >> 1) > 0.9 || bord > 7.5) return null;
    return trame(tons, 0.2 + (ly % 7) / 9 + (hash(px, py) - 0.5) * 0.3, px, py);
  });
}
/** Bande de brume tramée (en cache), à poser avec une opacité : plus dense au milieu, effilochée sur les bords. */
function brumeSprite(moment, h = 36) {
  return enCache(`brume|${moment}|${h}`, W * 2, h, (gg) => motif(gg, 0, 0, W * 2, h, (px, py) => {
    const v = Math.sin((py / h) * Math.PI) * (0.55 + 0.25 * Math.sin(px * 0.021) + 0.2 * Math.sin(px * 0.057 + 1.7)) + (hash(px >> 2, py >> 1) - 0.5) * 0.25;
    return v > bayer(px, py) + 0.12 ? BRUME[moment] : null;
  }));
}
/** Le fond de forêt (en cache) : profondeur bleutée, futaie lointaine noyée de brume, futaie moyenne, voûte trouée de ciel. */
function futaie(g, moment, saison, { y0 = 16, bas = 140, voute = 30, ouvert = null } = {}) {
  const br = BRUME[moment], nuit = moment === 'nuit', fe = saison === 'hiver' ? FEUILLAGE.hiver : ['#3E6A3A', '#2E5230', '#1E3A26', '#122618'];
  degrade(g, 0, y0, W, bas - y0, [mix(br, '#FFFFFF', nuit ? 0 : 0.1), br, mix('#2E4A30', br, 0.55), mix('#1E3424', br, 0.35)]);
  for (let i = 0; i < 46; i++) {
    const x = Math.round(bruit(i + 11) * W), w = 2 + Math.round(bruit(i + 12) * 3);
    if (ouvert && x > ouvert[0] && x < ouvert[1]) continue;
    tronc(g, x, y0, w, bas - y0 - 6, 0.72, br);
  }
  motif(g, 0, bas - 44, W, 40, (px, py) => { const ly = py - bas + 44, d = Math.sin((ly / 40) * Math.PI) * 0.8 + (hash(px >> 2, py >> 1) - 0.5) * 0.3; return d > bayer(px, py) ? mix(br, '#FFFFFF', nuit ? 0.02 : 0.15) : null; });
  if (saison === 'automne') for (const [cx, cy] of [[60, 96], [292, 88], [168, 100]]) houppier(g, cx, cy, 16, 10, ERABLE.automne.map((c) => mix(c, br, 0.45)), cx, 6);
  if (saison === 'printemps') for (const [cx, cy] of [[96, 90], [250, 84]]) houppier(g, cx, cy, 14, 9, ['#F9D3DC', '#F2B2C3', '#DE8BA2', '#A85F7E'].map((c) => mix(c, br, 0.5)), cx, 6);
  for (let i = 0; i < 12; i++) {
    const x = Math.round(bruit(i + 61) * (W - 10)), w = 5 + Math.round(bruit(i + 62) * 4);
    if (ouvert && x > ouvert[0] && x < ouvert[1]) continue;
    tronc(g, x, 0, w, bas, 0.42, br);
  }
  // la voûte, trouée de ciel
  motif(g, 0, 0, W, voute + 22, (px, py) => {
    const fond = voute + Math.sin(px * 0.07) * 6 + Math.sin(px * 0.19 + 2) * 4 + (hash(px >> 2, 3) - 0.5) * 6;
    if (ouvert && px > ouvert[0] && px < ouvert[1] && py > 6 + Math.abs(px - (ouvert[0] + ouvert[1]) / 2) * 0.12) return null;
    if (py > fond) return null;
    const n = hash(px >> 2, py >> 2) + Math.sin(px * 0.045 + py * 0.08) * 0.25;
    if (n > 0.93 && py > 4) return null;
    return trame(fe.map((c) => mix(c, br, 0.15)), 0.25 + py / (voute + 20) * 0.5 + (hash(px, py) - 0.5) * 0.3, px, py);
  });
  for (let i = 0; i < 9; i++) { const x = 10 + i * 44 + Math.round(bruit(i + 90) * 20); if (ouvert && x > ouvert[0] - 30 && x < ouvert[1]) continue; ramure(g, x - 18, voute - 4, 44, 26, fe.map((c) => mix(c, br, 0.25)), i); }
}
/** Lanterne de pierre (kasuga) : socle, fût, foyer à fenêtre, chapeau aux coins relevés, joyau ; mousse ou neige. */
function toro(g, x, b, allumee, hiver, k = 1) {
  const bloc = (bx, by, w, h) => motif(g, bx, by, w, h, (px, py) => (px === bx ? PIERRE[0] : px >= bx + w - 2 ? PIERRE[2] : py === by ? PIERRE[0] : hash(px, py) > 0.86 ? (hiver ? PIERRE[3] : '#5E7A3A') : PIERRE[1]));
  const u = (v) => Math.round(v * k);
  bloc(x - u(7), b - u(6), u(14), u(6)); bloc(x - u(2), b - u(24), u(4), u(18)); bloc(x - u(8), b - u(28), u(16), u(4));
  bloc(x - u(6), b - u(38), u(12), u(10)); R(g, x - u(3), b - u(36), u(6), u(5), allumee ? '#FFD98A' : '#2A2420');
  if (allumee) R(g, x - u(3), b - u(36), u(6), 1, '#FFF2C0');
  motif(g, x - u(11), b - u(45), u(22), u(7), (px, py) => { const lx = Math.abs(px - x), ly = py - b + u(45); if (ly < u(5) - (u(11) - lx) * 0.6 && lx > u(3)) return null; if (lx > u(10) && ly < u(5)) return null; return ly === 0 || (lx > u(9) && ly < 3) ? PIERRE[0] : ly > u(5) ? PIERRE[3] : PIERRE[1]; });
  R(g, x - 1, b - u(48), 3, u(3), PIERRE[1]); R(g, x - 1, b - u(48), 1, 1, PIERRE[0]);
  if (hiver) { R(g, x - u(10), b - u(46), u(20), 2, '#FFFFFF'); R(g, x - u(7), b - u(29), u(14), 1, '#FFFFFF'); }
  else { R(g, x - u(9), b - u(45), u(6), 1, '#6E8A3A'); R(g, x + u(3), b - u(44), u(5), 1, '#5E7A3A'); R(g, x - u(7), b - u(7), u(5), 1, '#6E8A3A'); }
}
/** Cerf sika (biche), de profil : broute, relève la tête, remue la queue. */
function cerf(g, x, b, t, dir = 1, saison = 'ete') {
  const C = saison === 'hiver' ? '#7A5A44' : '#A0683E', Cs = '#6A4028', Cc = '#C8925E', V = '#E8D4B4';
  const P = (dx, dy, w, h, c) => R(g, dir > 0 ? x + dx : x - dx - w + 1, b + dy, w, h, c);
  const cyc = t ? (t % 11) / 11 : 0.9, broute = cyc < 0.68, mache = broute && Math.sin(t * 7) > 0;
  for (const [dx, k] of [[-5, 0], [-3, 1], [4, 1], [6, 0]]) { P(dx, -7 - (k && !broute && t && Math.sin(t * 2) > 0.9 ? 1 : 0), 1, 7, Cs); P(dx, -1, 1, 1, '#2A1A12'); }
  P(-7, -13, 15, 6, C); P(-6, -14, 12, 1, C); P(-6, -14, 10, 1, Cc); P(-5, -8, 11, 1, V); P(6, -13, 2, 4, '#F2EADA');
  P(8, -13 - (t && Math.sin(t * 5) > 0.7 ? 1 : 0), 2, 2, C);
  if (saison !== 'hiver') for (const [dx, dy] of [[-3, -12], [0, -12], [3, -11], [-1, -10], [4, -13], [1, -11]]) P(dx, dy, 1, 1, '#F4E4C8');
  if (broute) {
    P(-10, -12, 4, 5, C); P(-12, -8, 4, 3, C); P(-14, -6 + (mache ? 1 : 0), 3, 2, Cc); P(-14, -5 + (mache ? 1 : 0), 1, 1, '#2A1A12'); P(-11, -8, 1, 1, '#1A100A'); P(-9, -10, 1, 2, C);
  } else {
    const r = t && Math.sin(t * 1.5) > 0.3 ? 1 : 0;
    P(-9, -19, 3, 7, C); P(-12, -21, 5, 3, C); P(-14 + r, -20, 2, 2, Cc); P(-14 + r, -20, 1, 1, '#2A1A12'); P(-11, -21, 1, 1, '#1A100A');
    P(-9, -23, 1, 2, C); P(-8, -24 + (t && Math.sin(t * 3.3) > 0.8 ? 1 : 0), 1, 2, Cc);
  }
}
/** Moulinet de papier (kazaguruma) qui tourne au vent. */
function moulinet(g, x, y, t, c) {
  R(g, x, y, 1, 10, '#8A6A40');
  const a = t * 3, cs = ['#E8463C', '#E9C46A', '#4E8AC8', '#F2EEE6'];
  for (let k = 0; k < 4; k++) { const an = a + (k * Math.PI) / 2; for (let r = 1; r < 4; r++) R(g, x + Math.round(Math.cos(an) * r), y + Math.round(Math.sin(an) * r), 1, 1, cs[(k + c) % 4]); }
  R(g, x, y, 1, 1, '#2A2420');
}
/** Volutes tramées (fumée d'encens, vapeur) : `n` bouffées qui montent, s'élargissent et s'effacent. */
function volutes(g, x0, w, y, t, { n = 6, h = 30, c = '255,255,255', a = 0.5, larg = 6, vent = 3, periode = 5 } = {}) {
  for (let i = 0; i < n; i++) {
    const u = ((t / periode + bruit(i + 3)) % 1), px = x0 + bruit(i + 7) * w + Math.sin(t * 0.8 + i * 2) * vent * u + u * vent, py = y - u * h;
    const l = Math.round(2 + u * larg), al = a * Math.sin(u * Math.PI) * (0.6 + 0.4 * bruit(i));
    if (al < 0.03) continue;
    g.fillStyle = `rgba(${c},${al.toFixed(3)})`;
    for (let k = 0; k < l; k++) if (((k + i + Math.floor(t * 4)) & 1) === 0 || l < 4) g.fillRect(Math.round(px - l / 2 + k), Math.round(py + Math.sin(k + t) * 1), 1, 1);
    g.fillRect(Math.round(px - l / 4), Math.round(py - 1), Math.max(1, Math.round(l / 2)), 1);
  }
}
/** Rayons de lumière obliques qui tombent des trouées, avec leurs poussières (en « lighter »). */
function rayons(g, sources, dx, couleur, a, t, bas = H) {
  for (const [k, [x, w]] of sources.entries()) {
    const b = a * (0.7 + 0.3 * Math.sin(t * 0.25 + k * 1.7)), L = bas;
    const gr = g.createLinearGradient(0, 0, 0, L);
    gr.addColorStop(0, `rgba(${couleur},${b.toFixed(3)})`); gr.addColorStop(0.65, `rgba(${couleur},${(b * 0.45).toFixed(3)})`); gr.addColorStop(1, `rgba(${couleur},0)`);
    g.fillStyle = gr; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + w, 0); g.lineTo(x + w * 1.8 + dx * L, L); g.lineTo(x - w * 0.4 + dx * L, L); g.closePath(); g.fill();
    for (let i = 0; i < 9; i++) {
      const u = ((bruit(i + k * 13) + t * 0.018 * (1 + bruit(i))) % 1), lat = bruit(i + k * 7 + 50) * w * (1 + u), px = x - w * 0.2 + lat + dx * L * u + Math.sin(t * 0.6 + i) * 2, py = L * u;
      if (Math.sin(t * 1.1 + i * 2.3 + k) > -0.3) R(g, px, py, 1, 1, `rgba(${couleur},${Math.min(0.9, b * 5).toFixed(2)})`);
    }
  }
}
/** Lucioles : points qui errent et palpitent lentement. */
function lucioles(g, n, x, y, w, h, t, graine = 0) {
  for (let i = 0; i < n; i++) {
    const px = x + ((bruit(i + graine) * w + Math.sin(t * 0.3 + i) * 18 + t * 2 * (bruit(i + 5) - 0.5)) % w + w) % w, py = y + bruit(i + graine + 9) * h + Math.sin(t * 0.5 + i * 3) * 8;
    const p = Math.max(0, Math.sin(t * (0.9 + bruit(i + 2) * 0.6) + i * 2.1));
    if (p < 0.15) continue;
    halo(g, px, py, 7, '190,255,120', p * 0.4); R(g, px, py, 1, 1, `rgba(230,255,170,${p.toFixed(2)})`);
  }
}

// ═════════════════════════════════════ Le temple de la forêt ═════════════════════════════════════
const HC = 226, SOURCES_TEMPLE = [[62, 9], [168, 14], [254, 11], [318, 7]];
const DX_RAYON = { matin: 0.55, jour: 0.16, soir: -0.62, nuit: 0.22 };
const AMB_FORET = { matin: [0.84, 0.8, 0.76], jour: [0.83, 0.88, 0.8], soir: [0.56, 0.42, 0.46], nuit: [0.15, 0.17, 0.3] };

function hondo(g, moment, hiver) {
  const nuit = nuitOuSoir(moment), BOIS = '#5A3A26', BOIS_C = '#7A5236', BOIS_F = '#2E1C12';
  // soubassement de pierre, plancher, garde-corps
  motif(g, 154, 126, 144, 9, (px, py) => { const ly = py - 126, lx = px - 154 + (ly > 4 ? 6 : 0); if (ly === 0) return PIERRE[0]; if (lx % 12 === 0 || ly === 4) return PIERRE[3]; return hash(px >> 1, py) > 0.85 ? (hiver ? '#FFFFFF' : '#6E7A4A') : PIERRE[1]; });
  motif(g, 158, 114, 136, 12, (px, py) => ((px - 158) % 12 < 3 ? '#3A2A20' : trame(['#1E1612', '#140E0C'], (py - 114) / 12, px, py)));
  R(g, 156, 110, 140, 4, '#8A6A48'); R(g, 156, 110, 140, 1, '#B08A60'); R(g, 156, 113, 140, 1, '#4A3020');
  // murs : poteaux, portes à claire-voie, panneaux enduits, la travée du milieu ouverte sur l'autel
  motif(g, 160, 80, 132, 30, (px, py) => {
    const lx = px, ly = py - 80;
    if ([160, 188, 206, 246, 264, 290].some((x) => lx >= x && lx < x + 3)) return lx % 3 === 0 ? BOIS_C : BOIS;
    if (ly < 4) return ly === 0 ? '#F2ECE0' : '#E2DACA';
    if ((lx > 163 && lx < 188) || (lx > 267 && lx < 290)) return (lx % 3 === 0 || ly % 3 === 0) ? '#6A4A30' : nuit ? trame(['#E8B070', '#B87A40'], ly / 30, px, py) : '#2E2018';
    if ((lx > 190 && lx < 206) || (lx > 248 && lx < 264)) return ly > 22 ? '#6A4A30' : trame(['#F0EAE0', '#D8D0C0'], ly / 22, px, py);
    return trame(['#2A1C14', '#1A120E', '#0E0A08'], ly / 30, px, py);
  });
  // l'autel, au fond de la travée ouverte : un bouddha doré à peine visible, des ors
  motif(g, 214, 86, 24, 20, (px, py) => { const x = px - HC, y = py - 86, tete = x * x + (y - 5) ** 2 < 10, corps = y > 7 && Math.abs(x) < 3 + (y - 7) * 0.5, aure = Math.abs(Math.hypot(x, y - 6) - 9) < 0.6; if (tete || corps) return hash(px, py) > 0.7 ? '#C9A040' : '#7A5E26'; return aure ? '#5E4A20' : null; });
  for (let x = 212; x < 242; x += 3) R(g, x, 84, 1, 1, '#B8902E');
  R(g, 216, 104, 20, 2, '#4A2E1E'); R(g, 216, 104, 20, 1, '#8A6A3A');
  // garde-corps
  for (const [a, z] of [[156, 208], [244, 296]]) { R(g, a, 102, z - a, 2, BOIS); R(g, a, 102, z - a, 1, BOIS_C); R(g, a, 108, z - a, 1, BOIS); for (let x = a; x < z; x += 14) R(g, x, 102, 2, 8, BOIS_F); }
  // consoles et chevrons sous l'avant-toit
  motif(g, 150, 74, 152, 6, (px, py) => ((px >> 2) % 2 ? (py === 74 ? '#8A6A48' : '#6A4A30') : '#22160E'));
  for (let x = 146; x < 306; x += 3) R(g, x, 72, 1, 2, '#D8C49A');
  // le grand toit de cuivre patiné
  motif(g, 138, 30, 176, 46, (px, py) => {
    const d = Math.abs(px - HC), yt = d < 36 ? 36 : 36 + (d - 36) * 0.56, yb = 72 - Math.max(0, d - 58) * 0.32;
    if (py < yt || py > yb) return null;
    if (py > yb - 2) return py === Math.floor(yb) ? PATINE[4] : PATINE[0];
    const u = (py - yt) / Math.max(1, yb - yt);
    if ((px - HC) % 5 === 0 && py > yt + 1) return mix(PATINE[3], '#1C1430', 0.1);
    return trame(PATINE.slice(0, 4), 0.15 + u * 0.75 + (hash(px >> 1, py) - 0.5) * 0.12, px, py);
  });
  if (hiver) motif(g, 138, 30, 176, 46, (px, py) => { const d = Math.abs(px - HC), yt = d < 36 ? 36 : 36 + (d - 36) * 0.56; return py >= yt && py < yt + 3 + (hash(px >> 2, 0) > 0.5 ? 1 : 0) && py < 66 ? '#FFFFFF' : null; });
  R(g, HC - 40, 32, 80, 4, '#2A2E2A'); R(g, HC - 40, 32, 80, 1, '#4A524A');
  for (const s of [-1, 1]) { R(g, HC + s * 40 - (s > 0 ? 0 : 5), 28, 6, 8, '#2A2E2A'); R(g, HC + s * 40 - (s > 0 ? 0 : 5), 28, 6, 1, '#5A625A'); }
  // pignon à l'avant (chidori-hafu) et son ornement doré
  motif(g, HC - 26, 42, 53, 22, (px, py) => { const x = Math.abs(px - HC), y = py - 42; if (x > y * 1.18 + 1) return null; if (x > y * 1.18 - 2) return '#E6DECA'; return y > 18 ? '#22160E' : trame(['#4A2E1E', '#3A2418'], y / 20, px, py); });
  R(g, HC - 2, 46, 5, 5, '#C9A040'); R(g, HC - 1, 47, 3, 3, '#E9C46A'); R(g, HC, 51, 1, 3, '#C9A040');
  // auvent de l'escalier (kōhai), ses deux poteaux, le gong et sa corde rouge et blanche
  motif(g, HC - 32, 80, 64, 11, (px, py) => { const x = px - HC, ly = py - 80, haut = Math.abs(x) < 10 ? -Math.cos((x / 10) * Math.PI) * 1.5 - 1.5 : (Math.abs(x) - 10) * 0.12; if (ly < haut + 1) return null; if (ly > 8) return PATINE[4]; return ly < haut + 2 ? PATINE[0] : trame(PATINE.slice(1, 4), ly / 9, px, py); });
  for (const x of [HC - 28, HC + 25]) { R(g, x, 91, 4, 37, BOIS); R(g, x, 91, 1, 37, BOIS_C); }
  R(g, HC - 5, 92, 11, 5, '#8A7A4A'); R(g, HC - 5, 92, 11, 1, '#B8A870'); R(g, HC - 3, 95, 7, 1, '#2A2420');
  for (let y = 97; y < 124; y++) R(g, HC - 1, y, 3, 1, ((y >> 1) & 1) ? '#C0342A' : '#F2EEE6');
  R(g, HC - 1, 124, 3, 3, '#C0342A');
  // escalier et tronc à offrandes
  motif(g, HC - 17, 112, 34, 16, (px, py) => ((py - 112) % 3 === 0 ? '#B08A60' : (py - 112) % 3 === 1 ? '#8A6A48' : '#3A2418'));
  motif(g, HC - 14, 124, 28, 11, (px, py) => { const ly = py - 124; if (ly < 3) return (px - HC) % 2 ? '#2A1A10' : '#6A4A30'; return ly === 3 ? '#8A6A48' : trame(['#5A3A26', '#3A2418'], ly / 11, px, py); });
  // lanternes de bronze suspendues aux coins
  for (const x of [168, 284]) { R(g, x, 74, 1, 6, '#3A3A30'); R(g, x - 4, 80, 9, 2, '#4A5A3A'); R(g, x - 3, 82, 7, 8, '#3A4A2E'); R(g, x - 2, 83, 5, 5, nuit ? '#FFD98A' : '#1E1A14'); R(g, x - 4, 90, 9, 1, '#4A5A3A'); }
}
function shoro(g, hiver) {
  // le clocher : socle de pierre, quatre poteaux, toit de tuiles ; la cloche et sa poutre sont animées (sol)
  motif(g, 18, 130, 78, 12, (px, py) => { const ly = py - 130, lx = px - 18 + (ly > 5 ? 5 : 0); if (ly < 2) return ly ? PIERRE[1] : PIERRE[0]; if (lx % 13 === 0 || ly === 6) return PIERRE[3]; return hash(px, py >> 1) > 0.85 ? (hiver ? '#FFFFFF' : '#6E7A4A') : PIERRE[2]; });
  for (const x of [34, 76]) { R(g, x, 70, 3, 60, '#3A2418'); }
  for (const x of [26, 86]) { R(g, x, 66, 4, 64, '#5A3A26'); R(g, x, 66, 1, 64, '#7A5236'); }
  R(g, 24, 70, 68, 3, '#5A3A26'); R(g, 24, 70, 68, 1, '#7A5236'); R(g, 26, 120, 64, 2, '#4A2E1E');
  motif(g, 10, 36, 96, 34, (px, py) => {
    const d = Math.abs(px - 58), yt = d < 16 ? 40 : 40 + (d - 16) * 0.66, yb = 68 - Math.max(0, d - 34) * 0.4;
    if (py < yt || py > yb) return null;
    if (py > yb - 2) return py === Math.floor(yb) ? '#1E2028' : '#8A909A';
    if (hiver && py < yt + 3) return '#FFFFFF';
    return (px % 4 === 0) ? '#2A2E38' : trame(['#5E6470', '#4A505C', '#3A3F4A'], (py - yt) / (yb - yt), px, py);
  });
  R(g, 40, 38, 37, 3, '#2A2E38'); R(g, 38, 35, 4, 5, '#2A2E38'); R(g, 75, 35, 4, 5, '#2A2E38');
  for (let x = 16; x < 102; x += 3) R(g, x, 66 - Math.max(0, Math.abs(x - 58) - 34) * 0.4 + 2, 1, 2, '#D8C49A');
}
function chozuya(g, moment, hiver) {
  motif(g, 316, 138, 28, 14, (px, py) => { const ly = py - 138; if (ly === 0) return hiver ? '#FFFFFF' : PIERRE[0]; if (ly < 3) return nuitOuSoir(moment) ? '#2A3A5A' : '#5A8AA8'; return trame(PIERRE.slice(1), ly / 14 + (px - 316) / 60, px, py); });
  R(g, 312, 151, 36, 3, PIERRE[2]);
  trait(g, 352, 128, 334, 135, '#7E9A4A'); trait(g, 352, 127, 334, 134, '#A8C46A'); R(g, 350, 126, 3, 26, '#6E8A3A');
  for (const x of [320, 327, 334]) { R(g, x, 136, 4, 2, '#C8A870'); trait(g, x + 3, 137, x + 8, 133, '#C8A870'); }
}
function emaKake(g, hiver) {
  // portique aux ex-voto (ema) et les papiers de fortune noués
  for (const x of [98, 130]) { R(g, x, 110, 3, 36, '#5A3A26'); R(g, x, 110, 1, 36, '#7A5236'); }
  R(g, 94, 106, 42, 4, '#3A3F4A'); R(g, 94, 106, 42, 1, hiver ? '#FFFFFF' : '#5E6470');
  for (const y of [115, 124, 133]) R(g, 100, y, 30, 1, '#4A2E1E');
  for (let r = 0; r < 3; r++) for (let i = 0; i < 6; i++) {
    const x = 101 + i * 5 + (r % 2), y = 116 + r * 9 + (hash(i, r) > 0.6 ? 1 : 0);
    motif(g, x, y, 5, 5, (px, py) => { const lx = px - x, ly = py - y; if (ly === 0 && (lx === 0 || lx === 4)) return null; return ly === 4 ? '#A88A58' : hash(px, py) > 0.75 ? (hash(i, r + 4) > 0.5 ? '#A3302A' : '#2A2420') : '#E0C490'; });
  }
  R(g, 100, 142, 30, 1, '#6A6A6A');
  for (let i = 0; i < 9; i++) { const x = 101 + i * 3 + (i % 2); R(g, x, 142, 2, 2, '#FAF6EE'); R(g, x, 144, 1, 1, '#E2DED4'); }
}
function cedreSacre(g, moment, hiver) {
  tronc(g, 346, 0, 28, 162, 0, '#000000', 8);
  for (let y = 96; y < 103; y++) for (let x = 340; x < 382; x++) if (Math.abs(x - 360) < 21 - (y === 96 || y === 102 ? 1 : 0)) R(g, x, y, 1, 1, (x + y * 2) % 5 < 2 ? '#A88A4A' : y === 96 ? '#E8D49A' : '#D8C08A');
  for (const x of [350, 362, 373]) { for (let k = 0; k < 4; k++) R(g, x + (k % 2 ? 1 : -1), 103 + k * 3, 3, 3, '#FAF6EE'); R(g, x, 103, 1, 12, '#E2DED4'); }
  for (const [x, l] of [[336, 6], [384, 4]]) R(g, x - 4, 160, l + 4, 2, ECORCE[2]);
  // le panneau de l'onsen, au départ du sentier
  R(g, 378, 120, 2, 34, '#6A4A30'); R(g, 372, 118, 12, 9, '#C8A870'); R(g, 372, 118, 12, 1, '#E0C490');
  motif(g, 374, 119, 7, 7, (px, py) => { const lx = px - 374, ly = py - 119; if (ly > 3 && Math.abs(lx - 3) < 3 && ly < 6) return ly === 5 || lx === 0 || lx === 6 ? '#A3302A' : null; return ly < 4 && (lx === 1 || lx === 3 || lx === 5) && ((ly + lx) & 1) ? '#A3302A' : null; });
}
function jizo(g, x, b, hiver) {
  motif(g, x - 4, b - 14, 9, 14, (px, py) => { const lx = px - x, ly = py - b + 14, tete = lx * lx + (ly - 3) ** 2 < 11, corps = ly > 5 && Math.abs(lx) < 3 + (ly - 5) * 0.2; if (!tete && !corps) return null; if (hiver && ly < 2) return '#FFFFFF'; return hash(px, py) > 0.78 ? '#6E8A3A' : lx < 0 ? PIERRE[1] : PIERRE[2]; });
  motif(g, x - 3, b - 8, 7, 4, (px, py) => (Math.abs(px - x) < 4 - (py - b + 8) ? '#C0342A' : null));
}

function solForet(g, moment, saison) {
  const hiver = saison === 'hiver', M = hiver ? MOUSSE_H : MOUSSE;
  motif(g, 0, 132, W, H - 132, (px, py) => {
    const ly = py - 132, n = hash(px >> 1, py >> 1);
    if (n > 0.965) return hiver ? '#8A9A7A' : '#B8C878';
    if (!hiver && hash(px, py) > 0.985) return '#8A5A36';
    return trame(M, 0.25 + ly / 160 + Math.sin(px * 0.05 + py * 0.11) * 0.12 + (n - 0.5) * 0.3, px, py);
  });
  // allée de dalles qui monte vers le pavillon
  const rangs = [134, 139, 145, 152, 160, 169, 179, 190, 202, 216];
  for (let r = 0; r < rangs.length - 1; r++) {
    const y0 = rangs[r], y1 = rangs[r + 1], u = (y0 - 134) / 82, demi = 18 + u * 40, l = 10 + u * 14;
    motif(g, HC - demi, y0, demi * 2, y1 - y0, (px, py) => {
      const off = r % 2 ? l / 2 : 0, k = Math.floor((px - HC + demi + off) / l), lx = (px - HC + demi + off) % l;
      if (py === y0 || lx < 1) return hiver ? '#C8D0D8' : '#4E6A32';
      const sn = hiver && (py - y0 < 2 || hash(k, r) > 0.6);
      return sn ? '#F4F6F8' : hash(k, r) > 0.7 ? PIERRE[0] : hash(px, py) > 0.9 ? '#6E8A4A' : trame(PIERRE.slice(0, 3), (py - y0) / (y1 - y0) * 0.6 + hash(k, r) * 0.3, px, py);
    });
  }
  // fougères et pierres moussues au premier plan
  for (const [x, y, d] of [[6, 206, 1], [30, 212, 1], [352, 208, -1], [374, 202, -1], [118, 214, 1]]) {
    for (let f = 0; f < 5; f++) { const a = -1.9 + f * 0.45; for (let k = 0; k < 10; k++) R(g, x + Math.cos(a) * k * d * 1.2, y + Math.sin(a) * k + k * k * 0.04, 2, 1, hiver ? '#E6ECF0' : M[(k + f) % 3 === 0 ? 0 : 1]); }
  }
  motif(g, 0, 186, 38, 30, (px, py) => { const dx = (px - 16) / 22, dy = (py - 204) / 14; if (dx * dx + dy * dy > 1) return null; return dy < -0.4 ? (hiver ? '#FFFFFF' : M[0]) : trame(PIERRE.slice(1), 0.3 + dy * 0.5, px, py); });
}

const foret = {
  ciel(g, s, t) {
    const { moment } = normal(s);
    fondCiel(g, moment, 0, 0, W, 60); astres(g, moment, 0, 0, W, 40, t); nuages(g, moment, 0, 0, W, 30, t, 3, 1.5, 30);
  },
  fond(g, s) {
    const { moment, saison } = normal(s), hiver = saison === 'hiver', nuit = nuitOuSoir(moment);
    g.clearRect(0, 0, W, H);
    futaie(g, moment, saison, { bas: 140, voute: 26 });
    solForet(g, moment, saison);
    shoro(g, hiver); hondo(g, moment, hiver); emaKake(g, hiver); chozuya(g, moment, hiver); cedreSacre(g, moment, hiver);
    // le coffret des oracles (omikuji), sur son pied
    R(g, 264, 126, 2, 10, '#5A3A26'); R(g, 274, 126, 2, 10, '#5A3A26');
    motif(g, 261, 114, 18, 13, (px, py) => { const lx = px - 261, ly = py - 114; if (ly < 2) return Math.abs(lx - 9) < 7 + ly * 2 ? '#3A2418' : null; if (lx < 1 || lx > 16) return null; if (ly > 4 && ly < 9 && lx > 5 && lx < 12) return lx === 8 ? '#2A1A10' : '#F2EEE6'; return ly === 2 ? '#C9A040' : trame(['#B8302A', '#8E2420'], (ly - 2) / 11, px, py); });
    toro(g, 148, 154, nuit, hiver); toro(g, 304, 154, nuit, hiver);
    for (const x of [354, 364, 374]) jizo(g, x, 160, hiver);
    // brûle-parfum de bronze au milieu de l'allée
    motif(g, HC - 10, 136, 21, 14, (px, py) => { const x = px - HC, ly = py - 136; if (ly < 4) return Math.abs(x) < 8 - ly ? (ly === 0 ? '#8A9670' : '#4A5A3A') : null; if (ly < 10) return Math.abs(x) < 10 - (ly - 4) * 0.4 ? (ly === 4 ? '#8A9670' : trame(['#5E6A4E', '#3A4630'], (ly - 4) / 6, px, py)) : null; return Math.abs(Math.abs(x) - 5) < 1 || x === 0 ? '#2E3626' : null; });
    R(g, HC - 1, 132, 3, 4, '#4A5A3A');
    // l'arrêt du bus de montagne, au bord de la route
    R(g, 9, 104, 2, 52, '#8C9098'); R(g, 9, 104, 1, 52, '#C9CDD4'); R(g, 5, 154, 10, 3, '#7E8490');
    motif(g, 3, 94, 15, 13, (px, py) => { const d = (px - 10) ** 2 + (py - 100.5) ** 2; return d > 44 ? null : d > 30 ? '#2E6A8A' : '#F4F6F8'; });
    R(g, 7, 99, 7, 1, '#2E6A8A'); R(g, 7, 101, 7, 1, '#2E6A8A'); R(g, 6, 112, 10, 12, '#F4F6F8'); for (let y = 114; y < 123; y += 2) R(g, 7, y, 8, 1, '#8C9098');
  },
  sol(g, s, t) {
    const { moment, saison } = normal(s), nuit = nuitOuSoir(moment), hiver = saison === 'hiver';
    // la cloche et sa poutre, qui balancent quand on la sonne
    const dc = s.cloche ? (maintenant() - s.cloche) / 1000 : 99, sw = t && dc < 9 ? Math.sin(dc * 3.2) * Math.exp(-dc * 0.45) : 0;
    g.save(); g.translate(58, 73); g.rotate(sw * 0.05);
    motif(g, -11, 0, 23, 33, (px, py) => {
      const lx = px, ly = py, w = ly < 5 ? 6 + ly * 1.2 : ly < 28 ? 10 + (ly - 5) * 0.03 : 11, a = Math.abs(lx);
      if (ly === 0) return a < 2 ? '#3A4630' : null;
      if (a > w) return null;
      if (ly === 12 || ly === 24 || (ly > 26 && ly < 28)) return '#2E3626';
      if (ly > 4 && ly < 12 && a > 2 && (lx + 20) % 3 === 0 && ly % 2) return '#9AA680';
      return a > w - 2 ? '#2E3626' : lx < -w * 0.4 ? '#7A8862' : trame(['#5E6A4E', '#46513A', '#2E3626'], 0.2 + (lx + w) / (w * 2) * 0.7, px, py);
    });
    g.restore();
    const pb = t && dc < 1.2 ? -Math.sin(Math.min(1, dc * 2.2) * Math.PI) * 6 : 0;
    for (const x of [74, 92]) trait(g, x, 72, x + pb, 96, '#C8B48A');
    R(g, 72 + pb, 96, 26, 4, '#B89A6A'); R(g, 72 + pb, 96, 26, 1, '#D8BC8A'); R(g, 72 + pb, 96, 2, 4, '#8A6A40');
    if (t && dc < 3.5) for (let k = 0; k < 3; k++) { const r = dc * 26 + k * 9, a = Math.max(0, 0.45 - dc * 0.13); if (a <= 0) continue; g.strokeStyle = `rgba(255,246,220,${a.toFixed(2)})`; g.lineWidth = 1; g.beginPath(); g.arc(58, 92, r, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
    // fumée d'encens, flammes des bougies de l'autel, foyers des lanternes
    volutes(g, HC - 4, 8, 134, t, { n: 7, h: 46, c: nuit ? '200,200,220' : '236,232,226', a: nuit ? 0.35 : 0.5, larg: 5, vent: 6, periode: 6 });
    if (nuit) {
      for (const [x, y] of [[214, 99], [237, 99]]) { const f = t ? Math.round(Math.sin(t * 9 + x) * 0.6) : 0; R(g, x, y + 2, 1, 4, '#F2EEE6'); R(g, x, y - f, 1, 2, '#FFD27A'); R(g, x, y + 1, 1, 1, '#FFF4C0'); }
      for (const x of [148, 304]) { const f = flamme(t, x).f; R(g, x - 2, 120, 4, 3, f > 1.02 ? '#FFF2C0' : '#FFE0A0'); }
    }
    // les moulinets des jizō, le cerf qui broute, le moine qui balaie
    for (const [k, x] of [348, 359, 369, 380].entries()) moulinet(g, x, 142 + (k % 2) * 2, t + k, k);
    cerf(g, 278, 166, t, 1, saison);
    moine(g, 112 + (t ? Math.round(Math.sin(t * 0.22) * 9) : 0), 172, t);
    // un oiseau sautille sur le garde-corps ; un écureuil grimpe parfois au grand cèdre
    if (!nuit && t) { const c = (t % 14) / 14, x = 166 + Math.round(c * 30) + (Math.sin(t * 6) > 0.6 ? 1 : 0), h = Math.sin(t * 6) > 0.6 ? 1 : 0; R(g, x, 99 - h, 3, 2, '#5A4A3A'); R(g, x + 2, 98 - h, 2, 2, '#5A4A3A'); R(g, x + 4, 99 - h, 1, 1, '#E9C46A'); R(g, x - 1, 100 - h, 2, 1, '#3A2E22'); R(g, x, 101, 1, 1, '#D8A050'); }
    if (t && (t % 37) < 4 && !hiver) { const u = (t % 37) / 4, y = 156 - u * 110, x = 352 + Math.round(Math.sin(u * 9) * 2); R(g, x, y, 3, 5, '#A8582A'); R(g, x - 1, y + 4, 2, 5, '#C87A3A'); R(g, x + 1, y - 1, 1, 1, '#1A100A'); }
    // gouttes du bassin d'ablutions
    if (t) { const u = (t % 1.3) / 1.3; if (u < 0.5) R(g, 334, 136 + u * 8, 1, 2, '#BCE0F0'); else { const r = (u - 0.5) * 10; g.fillStyle = `rgba(220,240,250,${(0.8 - (u - 0.5) * 1.5).toFixed(2)})`; g.fillRect(334 - r, 139, 1, 1); g.fillRect(334 + r, 139, 1, 1); } }
    // brume qui roule au ras de la mousse
    const br = brumeSprite(moment), ab = { matin: 0.55, jour: 0.28, soir: 0.32, nuit: 0.4 }[moment];
    if (br) { g.save(); g.globalAlpha = ab; const d = t ? (t * 2.2) % W : 0; g.drawImage(br, -d, 120); g.globalAlpha = ab * 0.6; g.drawImage(br, -((d * 1.7 + 150) % W), 150, W * 2, 26); g.restore(); }
    chute(g, saison, 0, 20, W, 180, t, hiver ? 30 : 12);
    if (saison === 'ete' && !nuit && t) for (let i = 0; i < 6; i++) R(g, (bruit(i + 1) * W + t * 4 * (bruit(i) + 0.3)) % W, 40 + bruit(i + 3) * 120 + Math.sin(t + i) * 6, 1, 1, '#F4F0C8');
  },
  eclairage(s, t) {
    const { moment, saison } = normal(s), nuit = nuitOuSoir(moment), lampes = [], fl = flamme(t, 7);
    if (moment !== 'nuit') {
      const so = SOLEIL[moment], dx = DX_RAYON[moment], k = moment === 'soir' ? 0.8 : 1;
      for (const [x, w] of SOURCES_TEMPLE) {
        lampes.push({ x: x + w / 2 + dx * 180, y: 182, r: 26 + w * 1.5, ry: 0.32, c: so.c, i: 0.55 * k });
        if (x + dx * 60 > 140 && x + dx * 60 < 310) lampes.push({ x: x + w / 2 + dx * 56, y: 56, r: 22, ry: 0.6, c: so.c, i: 0.35 * k });
      }
    }
    if (nuit) {
      const k = moment === 'nuit' ? 1 : 0.65;
      for (const x of [148, 304]) lampes.push({ x, y: 120, r: 62, ry: 0.9, c: BOUGIE, i: 1.0 * k * fl.f });
      for (const x of [168, 284]) lampes.push({ x, y: 86, r: 40, c: CHAUD, i: 0.55 * k });
      lampes.push({ x: HC, y: 98, r: 50, ry: 0.8, c: BOUGIE, i: 0.75 * k * fl.f });
      if (moment === 'nuit') lampes.push({ x: 200, y: 186, r: 130, ry: 0.3, c: LUNE, i: 0.16 });
    }
    return { cle: `foret|${moment}|${saison}|${nuit ? fl.q : 0}`, def: { ambiant: AMB_FORET[moment], ao: { haut: 0.32, cotes: 0.24 }, lampes } };
  },
  reflets(g, s, t) {
    const { moment, saison } = normal(s), nuit = nuitOuSoir(moment);
    const c = { matin: '255,226,170', jour: '255,248,214', soir: '255,170,110', nuit: '170,190,255' }[moment], a = { matin: 0.16, jour: 0.1, soir: 0.12, nuit: 0.06 }[moment];
    rayons(g, moment === 'nuit' ? [SOURCES_TEMPLE[1]] : SOURCES_TEMPLE, DX_RAYON[moment], c, a, t, 196);
    if (nuit) {
      const k = moment === 'nuit' ? 1 : 0.6;
      for (const x of [148, 304]) halo(g, x, 120, 16, '255,200,120', 0.4 * k * flamme(t, x).f);
      for (const x of [168, 284]) halo(g, x, 85, 10, '255,210,140', 0.35 * k);
      halo(g, HC, 98, 22, '255,190,110', 0.22 * k); halo(g, HC, 132, 6, '255,120,60', 0.3 * k);
      if (saison === 'ete' || saison === 'printemps') lucioles(g, saison === 'ete' ? 16 : 7, 0, 110, W, 90, t, 3);
    }
    if (moment === 'matin' && t) for (let i = 0; i < 12; i++) if (Math.sin(t * 2 + i * 7.1) > 0.85) R(g, bruit(i + 31) * W, 164 + bruit(i + 32) * 50, 1, 1, 'rgba(255,255,255,0.8)');
  },
};

// ═════════════════════════════════════ L'onsen ═════════════════════════════════════
const BAIN = { cx: 190, cy: 178, rx: 98, ry: 21 };
const AMB_ONSEN = { matin: [0.92, 0.86, 0.8], jour: [0.95, 0.96, 0.92], soir: [0.64, 0.48, 0.5], nuit: [0.17, 0.19, 0.34] };
function rocher(g, x, y, w, h, hiver, graine) {
  motif(g, x - w / 2, y - h, w, h, (px, py) => {
    const dx = (px - x) / (w / 2), dy = (py - y + h) / h, bord = 1 - (dx * dx) * (0.8 + 0.3 * bruit(graine + Math.round(dx * 4)));
    if (dy < 1 - bord) return null;
    if (hiver && dy < 1 - bord + 0.25) return '#FFFFFF';
    if (!hiver && dy < 1 - bord + 0.12 && hash(px, py) > 0.4) return '#6E8A3A';
    return trame(['#8A8680', '#6A6662', '#4A4642', '#2E2C2A'], 0.1 + dy * 0.6 + dx * 0.15 + (hash(px >> 1, py >> 1) - 0.5) * 0.25, px, py);
  });
}
const onsen = {
  ciel(g, s, t) {
    const { moment } = normal(s), nuit = moment === 'nuit';
    fondCiel(g, moment, 0, 0, W, 110); astres(g, moment, 0, 0, W, 70, t); nuages(g, moment, 0, 0, W, 40, t, 3, 1.5, 36);
    const c = enCache(`onsen-loin|${moment}`, W, 110, (gg) => {
      relief(gg, 0, 0, W, 110, 92, { hauteur: 46, freq: 0.7, graine: 6, couleur: mix(nuit ? '#1E2242' : '#6A7E9E', horizon(moment), 0.55) });
      relief(gg, 0, 0, W, 110, 100, { hauteur: 30, freq: 1.3, graine: 9, couleur: mix(nuit ? '#1A2A22' : '#3E5E3A', horizon(moment), 0.4) });
    });
    if (c) g.drawImage(c, 0, 0);
    if (!nuit) oiseaux(g, 120, 20, 160, t);
  },
  fond(g, s) {
    const { moment, saison } = normal(s), hiver = saison === 'hiver', nuit = nuitOuSoir(moment);
    g.clearRect(0, 0, W, H);
    futaie(g, moment, saison, { y0: 92, bas: 150, voute: 18, ouvert: [96, 300] });
    // sol de gravier et de mousse, pas japonais du portillon au banc
    motif(g, 0, 148, W, H - 148, (px, py) => trame(hiver ? MOUSSE_H : ['#B8AE96', '#9C927A', '#7A7260', '#5A5446'], 0.2 + (py - 148) / 140 + (hash(px >> 1, py >> 1) - 0.5) * 0.35, px, py));
    for (const [x, y, w] of [[28, 156, 16], [44, 196, 18], [310, 156, 16], [330, 196, 18], [352, 176, 16]]) motif(g, x, y, w, 7, (px, py) => { const dx = (px - x - w / 2) / (w / 2), dy = (py - y - 3.5) / 3.5; if (dx * dx + dy * dy > 1) return null; return dy < -0.3 ? (hiver ? '#FFFFFF' : PIERRE[0]) : dy > 0.5 ? PIERRE[3] : PIERRE[1]; });
    // palissade de bambou et portillon de branchages vers le temple
    const vb = hiver ? ['#E8ECE4', '#C8D0C0', '#9AA690'] : ['#C8B878', '#A89A5A', '#7E7240'];
    motif(g, 0, 70, 86, 82, (px, py) => { if (px > 13 && px < 45 && py > 96) return null; const k = px % 5; if (k === 4) return '#5E5430'; if (py < 72) return '#6E5A30'; return (py - 70 + (px % 10 < 5 ? 0 : 6)) % 14 === 0 ? vb[2] : k === 0 ? vb[0] : vb[1]; });
    for (const y of [82, 120]) { R(g, 0, y, 86, 3, '#5A3A26'); for (let x = 6; x < 86; x += 16) R(g, x, y - 1, 3, 5, '#1E1A18'); }
    motif(g, 14, 96, 31, 56, (px, py) => trame(['#2A3A2A', '#1A261C', '#101810'], (py - 96) / 56 + Math.abs(px - 29) / 40, px, py));
    R(g, 12, 92, 35, 4, '#6A4A30'); R(g, 12, 92, 35, 1, '#8A6A48'); for (const x of [12, 43]) R(g, x, 92, 3, 60, '#5A3A26');
    motif(g, 15, 98, 13, 50, (px, py) => ((px + py) % 4 === 0 || (px - py + 400) % 5 === 0 ? '#8A6A40' : null));
    // l'érable penché au-dessus du bain
    for (let k = 0; k < 70; k++) { const x = 104 + Math.round(Math.sin(k * 0.05) * 6) + k * 0.25, y = 150 - k * 1.6; R(g, x, y, 5 - Math.floor(k / 20), 2, k % 7 ? '#4A3426' : '#6A4A36'); }
    for (const [x, y, l, d] of [[118, 54, 40, 1], [112, 70, 30, -1], [124, 40, 26, 1]]) for (let i = 0; i < l; i++) R(g, x + i * d, y - Math.round(i * 0.35), 2, 1, '#3A2A1E');
    if (!hiver) { houppier(g, 150, 30, 64, 22, ERABLE[saison], 12, 11); houppier(g, 96, 50, 30, 14, ERABLE[saison], 31, 6); houppier(g, 206, 20, 34, 12, ERABLE[saison], 44, 6); }
    else for (const [x, y, l] of [[118, 52, 40], [92, 66, 22], [124, 38, 28], [150, 30, 20]]) R(g, x, y - 2, l, 2, '#FFFFFF');
    // le pavillon : toit de chaume, poteaux, banc, rideau marqué du signe des sources chaudes
    motif(g, 262, 30, 122, 36, (px, py) => { const lx = px - 262, ly = py - 30, haut = 22 - lx * 0.18; if (ly < haut) return null; if (ly > 32) return '#3A2A1A'; if (hiver && ly < haut + 4) return '#FFFFFF'; return ((px + (py >> 1) * 3) % 5 === 0) ? '#5E4E32' : trame(['#B8A272', '#9A8456', '#7A6640'], (ly - haut) / 14, px, py); });
    for (const x of [284, 378]) { R(g, x, 64, 4, 88, '#5A3A26'); R(g, x, 64, 1, 88, '#7A5236'); }
    R(g, 270, 64, 114, 3, '#4A2E1E');
    motif(g, 330, 72, 40, 26, (px, py) => { const lx = px - 330, ly = py - 72; if (ly > 18 && (lx === 13 || lx === 26)) return null; return ly < 2 ? '#22305A' : trame(['#34487A', '#2C3E6E'], ly / 26, px, py); });
    motif(g, 343, 76, 15, 15, (px, py) => { const lx = px - 343, ly = py - 76; if (ly > 6) { const d = ((lx - 7) / 7) ** 2 + ((ly - 9) / 5) ** 2; return d < 1 && (d > 0.55 || ly > 10) ? '#F2EEE6' : null; } return (lx === 3 || lx === 7 || lx === 11) && ((ly + (lx >> 2)) % 3 !== 2) ? '#F2EEE6' : null; });
    R(g, 296, 128, 56, 4, '#9C7A50'); R(g, 296, 128, 56, 1, '#C49A6A'); for (const x of [300, 346]) R(g, x, 132, 3, 18, '#6A4A30');
    // caisse de lait au café et seaux de bois
    R(g, 302, 120, 18, 8, '#8A6A40'); R(g, 302, 120, 18, 1, '#B08A5A');
    for (let k = 0; k < 4; k++) { R(g, 303 + k * 4, 114, 3, 7, '#B07A48'); R(g, 303 + k * 4, 114, 3, 1, '#F2EEE6'); R(g, 304 + k * 4, 117, 1, 2, '#D8A878'); }
    for (const [x, y] of [[356, 150], [368, 150], [362, 142]]) { R(g, x - 5, y - 8, 10, 8, '#D8B070'); R(g, x - 5, y - 8, 10, 1, '#F0D090'); R(g, x - 5, y - 6, 10, 1, '#5A3A26'); R(g, x - 5, y - 2, 10, 1, '#5A3A26'); }
    // lanterne en papier sous l'auvent
    R(g, 300, 66, 1, 4, '#2A2420'); R(g, 296, 70, 9, 2, '#2A2420'); R(g, 296, 82, 9, 2, '#2A2420');
    motif(g, 295, 72, 11, 10, (px, py) => ((py - 72) % 3 === 0 ? (nuit ? '#E8A860' : '#C8C0B0') : nuit ? '#FFE0A8' : '#F2EEE6')); R(g, 295, 75, 11, 2, '#C0342A');
    // lanterne « à regarder la neige » au bord du bain
    const L = 78; for (const [dx, dl] of [[-8, -3], [0, 0], [8, 3]]) trait(g, L + dx, 160, L + dx - dl, 152, PIERRE[2]);
    motif(g, L - 7, 140, 14, 12, (px, py) => (py < 142 || py > 149 ? PIERRE[1] : Math.abs(px - L) < 4 ? (nuit ? '#FFD98A' : '#2A2420') : PIERRE[2]));
    motif(g, L - 15, 132, 30, 8, (px, py) => { const lx = Math.abs(px - L), ly = py - 132; if (ly < 7 - (15 - lx) * 0.5) return null; return hiver && ly < 3 ? '#FFFFFF' : ly > 5 ? PIERRE[3] : PIERRE[1]; });
    R(g, L - 2, 128, 4, 4, PIERRE[1]);
    // le bain : margelle de roches, gros rochers au fond, bec de bambou d'où coule la source
    for (const [x, w, h] of [[120, 34, 18], [150, 26, 14], [176, 38, 22], [210, 30, 16], [240, 40, 26], [270, 28, 16]]) rocher(g, x, 162, w, h, hiver, x);
    trait(g, 262, 142, 250, 150, '#7E9A4A'); trait(g, 262, 141, 250, 149, '#A8C46A');
    for (let i = 0; i < 26; i++) { const a = (i / 26) * Math.PI * 2, x = BAIN.cx + Math.cos(a) * (BAIN.rx + 4), y = BAIN.cy + Math.sin(a) * (BAIN.ry + 3), w = 10 + (i % 3) * 4; if (y < 166) continue; rocher(g, x, y + 4, w, 7 + (i % 2) * 3, hiver, i); }
    g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.ellipse(BAIN.cx, BAIN.cy, BAIN.rx, BAIN.ry, 0, 0, Math.PI * 2); g.fill(); g.restore();
  },
  sol(g, s, t) {
    const { moment, saison } = normal(s), nuit = nuitOuSoir(moment), hiver = saison === 'hiver';
    g.save(); g.beginPath(); g.ellipse(BAIN.cx, BAIN.cy, BAIN.rx, BAIN.ry, 0, 0, Math.PI * 2); g.clip();
    degrade(g, BAIN.cx - BAIN.rx, BAIN.cy - BAIN.ry, BAIN.rx * 2, BAIN.ry * 2, nuit ? ['#3A5268', '#2A4054', '#1C2E40'] : ['#B8DCD6', '#94C4C0', '#6EA4A4', '#548A8E']);
    for (let i = 0; i < 12; i++) { const x = BAIN.cx - BAIN.rx + ((bruit(i) * BAIN.rx * 2 + t * 3 * (i % 2 ? 1 : -1)) % (BAIN.rx * 2) + BAIN.rx * 2) % (BAIN.rx * 2), y = BAIN.cy - BAIN.ry + 4 + i * 3.2; R(g, x, y, 8 + (i % 4) * 3, 1, nuit ? 'rgba(160,190,220,0.4)' : 'rgba(240,252,250,0.6)'); }
    if (nuit) for (let k = 0; k < 6; k++) R(g, 78 + Math.round(Math.sin(t * 2 + k) * (1 + k * 0.4)), 162 + k * 3, 3 - (k > 3 ? 1 : 0), 1, '#C8A060');
    if (saison === 'automne') for (let i = 0; i < 5; i++) { const x = BAIN.cx - 70 + ((bruit(i + 4) * 140 + t * 1.5) % 140), y = BAIN.cy - 8 + bruit(i + 8) * 16 + Math.sin(t * 0.7 + i); R(g, x, y, 2, 2, ERABLE.automne[i % 3]); R(g, x + 1, y - 1, 1, 1, ERABLE.automne[1]); }
    // l'eau de la source qui tombe du bambou
    for (let k = 0; k < 6; k++) R(g, 249 - k * 0.3, 151 + ((t * 30 + k * 3) % 12), 2, 2, nuit ? '#8AA8C0' : '#E8F8FA');
    if (t) { const r = 2 + ((t * 6) % 6); g.strokeStyle = `rgba(250,255,255,${(0.6 - r / 14).toFixed(2)})`; g.lineWidth = 1; g.beginPath(); g.ellipse(248, 164, r, r * 0.35, 0, 0, Math.PI * 2); g.stroke(); }
    // le singe des neiges qui se prélasse, les yeux mi-clos
    const sx = 266, sy = 176 + (t ? Math.round(Math.sin(t * 0.6)) : 0);
    R(g, sx - 7, sy - 1, 14, 3, '#8E7A68'); R(g, sx - 6, sy - 2, 12, 1, '#A8947E');
    R(g, sx - 4, sy - 8, 9, 7, '#A8947E'); R(g, sx - 4, sy - 8, 9, 1, hiver ? '#FFFFFF' : '#C0AC94');
    R(g, sx - 2, sy - 6, 5, 4, '#E07A6A'); R(g, sx - 1, sy - 5, 1, 1, '#5A2A24'); R(g, sx + 1, sy - 5, 1, 1, '#5A2A24'); R(g, sx, sy - 3, 1, 1, '#B84A3E');
    R(g, sx - 5, sy - 6, 1, 2, '#C0AC94'); R(g, sx + 5, sy - 6, 1, 2, '#C0AC94');
    g.restore();
    // la vieille dame sur le banc (ou plus personne), une libellule l'été
    if (!s.archive?.resolu) obaasan(g, 326, 128, t, saison);
    else { R(g, 322, 125, 4, 3, '#E8E2D4'); R(g, 328, 126, 3, 2, '#FFFFFF'); }
    if (saison === 'ete' && !nuit && t) { const x = 150 + Math.sin(t * 0.7) * 50 + Math.sin(t * 3.1) * 6, y = 150 + Math.sin(t * 1.3) * 8, b = Math.sin(t * 40) > 0; R(g, x, y, 6, 1, '#3E7EC4'); R(g, x + 1, y - (b ? 1 : 0), 1, 1, '#A8CCEC'); R(g, x + 4, y - (b ? 1 : 0), 1, 1, '#A8CCEC'); }
    // la vapeur qui monte du bain
    const av = (hiver ? 0.55 : 0.38) * (nuit ? 0.8 : 1) * (moment === 'matin' ? 1.25 : 1);
    volutes(g, BAIN.cx - BAIN.rx + 10, BAIN.rx * 2 - 20, BAIN.cy + 6, t, { n: 26, h: 54, c: nuit ? '210,220,240' : '250,250,250', a: av, larg: 12, vent: 8, periode: 7 });
    chute(g, saison, 0, 0, W, 200, t, hiver ? 36 : 14);
  },
  eclairage(s, t) {
    const { moment, saison } = normal(s), nuit = nuitOuSoir(moment), lampes = [], fl = flamme(t, 5);
    if (nuit) {
      const k = moment === 'nuit' ? 1 : 0.65;
      lampes.push({ x: 78, y: 146, r: 70, ry: 0.8, c: BOUGIE, i: 1.05 * k * fl.f });
      lampes.push({ x: 300, y: 78, r: 76, ry: 1.1, c: CHAUD_VIF, i: 0.75 * k });
      if (moment === 'nuit') lampes.push({ x: BAIN.cx + 40, y: BAIN.cy, r: 90, ry: 0.3, c: LUNE, i: 0.2 });
    } else {
      const so = SOLEIL[moment];
      lampes.push({ x: 160, y: 186, r: 54, ry: 0.35, c: so.c, i: 0.28 }, { x: 236, y: 196, r: 40, ry: 0.35, c: so.c, i: 0.22 });
    }
    return { cle: `onsen|${moment}|${saison}|${nuit ? fl.q : 0}`, def: { ambiant: AMB_ONSEN[moment], ao: { haut: 0.1, cotes: 0.2 }, lampes } };
  },
  reflets(g, s, t) {
    const { moment, saison } = normal(s), nuit = nuitOuSoir(moment);
    if (moment === 'matin' || moment === 'soir') rayons(g, [[40, 18], [200, 12]], moment === 'matin' ? 0.5 : -0.5, moment === 'matin' ? '255,224,170' : '255,170,120', 0.09, t, 200);
    if (!nuit && t) for (let i = 0; i < 14; i++) if (Math.sin(t * 2.4 + i * 5.3) > 0.8) R(g, BAIN.cx - 80 + bruit(i + 70) * 160, BAIN.cy - 14 + bruit(i + 71) * 28, 2, 1, 'rgba(255,255,240,0.7)');
    if (nuit) {
      const k = moment === 'nuit' ? 1 : 0.6, f = flamme(t, 5).f;
      halo(g, 78, 146, 16, '255,200,120', 0.45 * k * f); halo(g, 300, 77, 18, '255,200,130', 0.4 * k);
      halo(g, 78, 170, 22, '255,180,100', 0.12 * k); halo(g, 230, 150, 60, '255,210,170', 0.05 * k);
      if (moment === 'nuit' && t) for (let i = 0; i < 8; i++) if (Math.sin(t * 1.8 + i * 3.7) > 0.2) R(g, 250 + Math.sin(t + i) * 4, 166 + i * 2.6, 4 - (i % 3), 1, 'rgba(220,230,255,0.5)');
      if (saison === 'ete') lucioles(g, 10, 0, 90, 300, 70, t, 11);
    }
  },
};

// ═════════════════════════════════════ Le port du cap ═════════════════════════════════════
const MER = 98, QUAI = 150;
function mer(g, moment, t) {
  const nuit = moment === 'nuit', hz = horizon(moment);
  const c = enCache(`mer|${moment}`, W, H - MER, (gg) => motif(gg, 0, 0, W, H - MER, (px, py) => trame([mix(hz, '#3B6E8C', 0.45), mix('#3B6E8C', '#1C1430', nuit ? 0.6 : 0.15), mix('#2C4A7E', '#1C1430', nuit ? 0.7 : 0.35)], py / (H - MER) * 1.3, px, py)));
  if (c) g.drawImage(c, 0, MER);
  for (let i = 0; i < 26; i++) { const y = MER + 3 + (i * 7) % (QUAI - MER - 4), x = ((bruit(i) * W + t * (2 + (i % 4))) % (W + 30)) - 15, l = 4 + ((y - MER) >> 3); R(g, x, y, l, 1, nuit ? 'rgba(150,170,220,0.35)' : 'rgba(240,250,255,0.55)'); }
}
function bateau(g, x, y, t) {
  const bob = t ? Math.sin(t * 1.2) * 1.5 : 0, inc = t ? Math.sin(t * 0.9) * 0.03 : 0, ton = (c) => c;
  g.save(); g.translate(x, y + bob); g.rotate(inc);
  motif(g, -40, -6, 80, 12, (px, py) => { const lx = px, ly = py; if (lx < -36 + ly * 1.5 && ly > 0) return null; if (lx > 34 - ly * 0.6 && ly > -2) return null; if (ly < -4) return lx > 30 ? null : ton('#F2F2EE'); return ly < -2 ? ton('#2C5A9E') : ly > 3 ? ton('#5A2A24') : ton('#ECECE6'); });
  R(g, -6, -18, 18, 12, ton('#F2F2EE')); R(g, -4, -15, 6, 4, ton('#6E8EAE')); R(g, 4, -15, 6, 4, ton('#6E8EAE')); R(g, -7, -19, 20, 2, ton('#2C5A9E'));
  R(g, -24, -38, 2, 32, ton('#8A6A48')); for (let k = 0; k < 4; k++) R(g, -22, -36 + k * 4, 6 + Math.round(Math.sin(t * 4 + k)), 3, ton(['#E8463C', '#F2EEE6', '#2C5A9E', '#E9C46A'][k]));
  g.restore();
}
const port = {
  ciel(g, s, t) {
    const { moment } = normal(s), nuit = moment === 'nuit';
    fondCiel(g, moment, 0, 0, W, MER); astres(g, moment, 0, 0, W, 70, t); nuages(g, moment, 0, 0, W, 50, t, 4, 2.5, 44);
    const c = enCache(`port-ile|${moment}`, W, MER, (gg) => relief(gg, 0, 0, W, MER, MER, { hauteur: 10, freq: 2.4, graine: 14, couleur: mix(nuit ? '#1E2040' : '#5E7290', horizon(moment), 0.6) }));
    if (c) g.drawImage(c, 0, 0);
    mer(g, moment, t);
    if (moment !== 'nuit' && t) for (let i = 0; i < 3; i++) { const x = ((t * (9 + i * 3) + i * 140) % (W + 40)) - 20, y = 40 + i * 14 + Math.sin(t * 1.5 + i) * 6, a = Math.sin(t * 5 + i) > 0 ? -1 : 1; R(g, x, y, 2, 1, '#FFFFFF'); R(g, x + 2, y + 1, 1, 1, '#FFFFFF'); R(g, x + 3, y, 2, 1, '#FFFFFF'); R(g, x - 1, y + a, 1, 1, '#E8E8E8'); R(g, x + 5, y + a, 1, 1, '#E8E8E8'); }
  },
  fond(g, s) {
    const { moment, saison } = normal(s), nuit = nuitOuSoir(moment), hiver = saison === 'hiver';
    g.clearRect(0, 0, W, H);
    // le cap : falaise, herbe, la maison du gardien et le phare blanc
    motif(g, 236, 50, 148, 100, (px, py) => {
      const lx = px - 236, haut = 92 - Math.min(lx, 70) * 0.3 + Math.sin(lx * 0.2) * 2 + (lx > 120 ? (lx - 120) * 0.2 : 0);
      if (py < haut) return null;
      if (py < haut + 4) return hiver ? '#F4F6F8' : trame(['#9DBB5E', '#6E9440'], (py - haut) / 4, px, py);
      return trame(['#7A6A5E', '#5E5048', '#3E3430', '#2A2420'], 0.15 + (py - haut) / 120 + (hash(px >> 2, py >> 1) - 0.5) * 0.3, px, py);
    });
    motif(g, 280, 60, 32, 16, (px, py) => { const lx = px - 280, ly = py - 60; if (ly < 6) return Math.abs(lx - 16) < 8 + ly * 1.4 ? (hiver ? '#FFFFFF' : '#3A3F4A') : null; return ly === 6 ? '#2A2E38' : (lx > 6 && lx < 11 && ly > 8 && ly < 13) ? (nuit ? '#FFD98A' : '#5E7A9A') : '#ECE8DE'; });
    motif(g, 318, 26, 20, 46, (px, py) => { const lx = px - 318, ly = py - 26, m = ly * 0.06; if (lx < m || lx > 19 - m) return null; return lx < 6 ? '#FFFFFF' : lx > 15 - m ? '#C9C4BA' : '#ECE8DE'; });
    R(g, 316, 24, 24, 3, '#2A2E38'); for (let x = 316; x < 340; x += 3) R(g, x, 21, 1, 3, '#2A2E38'); R(g, 316, 21, 24, 1, '#2A2E38');
    R(g, 321, 13, 14, 8, nuit ? '#FFF2C0' : '#6E8EAE'); R(g, 327, 13, 2, 8, '#2A2E38');
    motif(g, 319, 5, 18, 8, (px, py) => (Math.abs(px - 327.5) < (py - 4) * 1.3 ? '#3A3F4A' : null)); R(g, 327, 2, 2, 3, '#3A3F4A');
    // la jetée de pierre et son petit feu rouge
    motif(g, 0, 118, 232, 14, (px, py) => { const ly = py - 118; if (px > 222 + ly * 0.6) return null; if (ly < 3) return ly ? '#B4B0A6' : '#D4D0C6'; if ((px + (ly > 8 ? 9 : 0)) % 18 === 0 || ly === 8) return '#4A4E58'; return ly > 10 ? '#2A3A3A' : trame(['#8E8C88', '#6E6C6A'], (ly - 3) / 8, px, py); });
    motif(g, 210, 94, 12, 24, (px, py) => { const lx = px - 210, ly = py - 94; if (ly < 4) return lx > 1 && lx < 10 ? (ly < 2 ? '#2A2E38' : nuit ? '#FF6A5A' : '#A82A20') : null; return lx < 1 || lx > 10 ? null : (ly > 12 && ly < 16) ? '#F2EEE6' : lx < 4 ? '#E8463C' : '#B8302A'; });
    // le quai : béton, bord, bittes d'amarrage, pneus, casiers, filets, bouées
    motif(g, 0, QUAI, W, H - QUAI, (px, py) => { const ly = py - QUAI; if (ly < 3) return ly ? '#C9C4BA' : '#E8E4DC'; if (px % 32 === 0 && ly > 3) return '#8A8680'; const n = hash(px, py); return hiver && n > 0.6 ? '#F4F6F8' : n > 0.93 ? '#8E8A82' : n < 0.05 ? '#6E6A64' : '#A8A49A'; });
    for (const x of [130, 262]) { R(g, x - 3, QUAI - 5, 7, 7, '#2A2A30'); R(g, x - 4, QUAI - 6, 9, 2, '#3A3A42'); R(g, x - 3, QUAI - 6, 7, 1, '#5E5E66'); }
    for (const x of [60, 170, 236]) motif(g, x - 5, QUAI + 2, 11, 10, (px, py) => { const d = Math.hypot(px - x, py - QUAI - 7); return d < 5 && d > 2 ? '#1E1E24' : null; });
    for (const [x, y, c] of [[300, 176, '#2E6E9E'], [318, 176, '#2E6E9E'], [309, 164, '#E9C46A']]) { R(g, x - 8, y - 12, 16, 12, c); R(g, x - 8, y - 12, 16, 1, clair(c, 0.3)); for (let k = 0; k < 3; k++) R(g, x - 6 + k * 5, y - 9, 3, 1, ombre(c, 0.3)); }
    motif(g, 330, 180, 46, 18, (px, py) => { const dx = (px - 353) / 23, dy = (py - 194) / 14; if (dx * dx + dy * dy > 1 || dy > 0.3) return null; return (px + py) % 3 === 0 ? '#2A3A2A' : (px - py + 400) % 4 === 0 ? '#5E6A40' : '#4A5A34'; });
    for (const [x, y, c] of [[342, 184, '#E8762E'], [364, 186, '#E8762E'], [352, 176, '#3E9A7A']]) { motif(g, x - 3, y - 3, 7, 7, (px, py) => ((px - x) ** 2 + (py - y) ** 2 < 10 ? c : null)); R(g, x - 1, y - 2, 2, 1, '#FFFFFF'); }
    // le réverbère du port
    R(g, 160, 104, 3, 48, '#4A4E58'); R(g, 160, 104, 1, 48, '#7E8490'); R(g, 156, 100, 11, 4, '#2A2E38'); R(g, 158, 104, 7, 2, nuit ? '#FFF0C0' : '#C9CDD4');
    // le petit autel de bois au pied de la jetée
    motif(g, 8, 128, 30, 26, (px, py) => { const lx = px - 8, ly = py - 128; if (ly < 6) return Math.abs(lx - 15) < 9 + ly * 1.2 ? (ly < 2 ? '#2A2420' : hiver ? '#FFFFFF' : '#4A3A2E') : null; if (ly > 20) return lx > 2 && lx < 28 ? PIERRE[2] : null; if (lx < 7 || lx > 23) return null; return (lx === 7 || lx === 23) ? '#5A3A26' : ly < 9 ? '#3A2418' : trame(['#8A6A48', '#6A4A30'], (ly - 9) / 12, px, py); });
    R(g, 19, 138, 8, 5, '#2A1A10'); R(g, 20, 139, 6, 1, '#C9A040');
    // le vélo rouge, garé sur le quai
    velo(g, 234, 172);
  },
  sol(g, s, t) {
    const { moment, saison } = normal(s), nuit = nuitOuSoir(moment);
    // vagues qui se brisent au pied du cap et de la jetée
    if (t) for (let i = 0; i < 8; i++) { const u = ((t * 0.5 + i / 8) % 1), x = 236 + i * 18 + Math.sin(i) * 6, y = 148 - (i % 3) * 4; if (u < 0.5) R(g, x, y - u * 6, 4 + u * 6, 1, `rgba(250,252,255,${(0.8 - u).toFixed(2)})`); }
    if (t) for (let i = 0; i < 6; i++) { const u = ((t * 0.4 + i / 6) % 1); if (u < 0.4) R(g, 20 + i * 36, 131 - u * 3, 6, 1, `rgba(250,252,255,${(0.7 - u * 1.5).toFixed(2)})`); }
    if (nuit) { const f = flamme(t, 2); R(g, 21, 137, 1, 2, '#F2EEE6'); R(g, 21, 135 - (f.f > 1.02 ? 1 : 0), 1, 2, '#FFD27A'); }
    bateau(g, 82, 142, t);
    pecheur(g, 198, QUAI + 2, t);
    // le chat qui dort sur les casiers
    R(g, 303, 147, 10, 4, '#3A3A40'); R(g, 310, 145, 4, 3, '#3A3A40'); R(g, 310, 145, 1, 1, '#5A5A62'); R(g, 313, 145, 1, 1, '#5A5A62');
    const q = t ? Math.round(Math.sin(t * 1.6)) : 0; R(g, 300, 149 + q, 3, 1, '#3A3A40');
    chute(g, saison, 0, 0, W, 210, t, saison === 'hiver' ? 30 : 8);
  },
  eclairage(s, t) {
    const { moment } = normal(s), nuit = nuitOuSoir(moment), lampes = [], fl = flamme(t, 2);
    if (nuit) {
      const k = moment === 'nuit' ? 1 : 0.65;
      lampes.push({ x: 161, y: 104, r: 74, ry: 0.9, c: CHAUD, i: 0.85 * k, bas: true });
      lampes.push({ x: 328, y: 17, r: 42, c: BLANC, i: 0.9 * k });
      lampes.push({ x: 290, y: 70, r: 26, c: CHAUD, i: 0.5 * k });
      lampes.push({ x: 21, y: 138, r: 26, c: BOUGIE, i: 0.75 * k * fl.f });
    }
    return { cle: `port|${moment}|${nuit ? fl.q : 0}`, def: { ambiant: AMBIANT_DEHORS[moment], lampes } };
  },
  reflets(g, s, t) {
    const { moment } = normal(s), nuit = nuitOuSoir(moment);
    const sx = moment === 'nuit' ? 300 : moment === 'soir' ? 253 : moment === 'matin' ? 69 : 315;
    const c = { matin: '255,230,190', jour: '255,255,240', soir: '255,190,120', nuit: '210,220,255' }[moment];
    if (t) for (let i = 0; i < 22; i++) { const y = MER + 2 + i * 2.2, w = 3 + i * 0.5; if (Math.sin(t * 3 + i * 2.7) > 0.1 && y < QUAI - 22) R(g, sx - w + Math.sin(t * 1.3 + i) * (2 + i * 0.4), y, w, 1, `rgba(${c},${(0.55 - i * 0.018).toFixed(2)})`); }
    if (!nuit) return;
    const k = moment === 'nuit' ? 1 : 0.6, an = t ? t * 0.8 : 0.5;
    halo(g, 328, 17, 14, '255,250,220', 0.6 * k);
    for (const sgn of [1, -1]) {
      const v = Math.max(0, Math.cos(an) * sgn); if (v < 0.05) continue;
      const a = v * v * 0.22 * k, L = 420, gr = g.createLinearGradient(328, 17, 328 - sgn * L, 17);
      gr.addColorStop(0, `rgba(255,250,220,${a.toFixed(3)})`); gr.addColorStop(1, 'rgba(255,250,220,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(328, 15); g.lineTo(328 - sgn * L, 17 - 26 * v); g.lineTo(328 - sgn * L, 17 + 30 * v); g.closePath(); g.fill();
    }
    halo(g, 161, 105, 14, '255,220,150', 0.5 * k); halo(g, 290, 70, 8, '255,210,140', 0.4 * k); halo(g, 21, 136, 8, '255,190,110', 0.45 * k);
    if (t) for (let i = 0; i < 6; i++) if (Math.sin(t * 2 + i) > 0) R(g, 158 + Math.sin(t + i) * 3, 132 + i * 3, 4, 1, 'rgba(255,220,150,0.3)');
  },
};

// ═════════════════════════════════════ Trajets : bus de montagne, vélo du bord de mer ═════════════════════════════════════
export function trajetNature(g, sens, moment, t) {
  const nuit = nuitOuSoir(moment);
  if (sens === 'bus') {
    // par le pare-brise : la route qui serpente entre les cèdres ; dans le bus, la barre, les poignées, le bouton d'arrêt
    const vir = Math.sin(t * 0.9) * 40;
    degrade(g, 0, 0, W, 110, nuit ? ['#0A0A1E', '#1A1C3A', '#2A2E50'] : ['#9CC0D8', '#C6D8D0', '#D8DEC8']);
    for (let p = 0; p < 3; p++) relief(g, 0, 0, W, 120, 70 + p * 16, { hauteur: 30 - p * 6, freq: 1 + p * 0.6, graine: p * 5, couleur: mix(nuit ? '#141E1A' : '#3E5E3A', BRUME[moment], 0.6 - p * 0.2) });
    motif(g, 0, 110, W, 106, (px, py) => { const ly = py - 110, cx = 192 + vir * (1 - ly / 106) ** 2, l = 10 + ly * 1.6; if (Math.abs(px - cx) < l) { if (Math.abs(px - cx) < 1.5 && ((ly + Math.floor(t * 40)) % 14) < 7) return '#E9C46A'; return trame(['#5E5E66', '#3A3A42'], ly / 106, px, py); } return trame(nuit ? ['#1A2A1E', '#0E1810'] : ['#6E9440', '#4B6E2E', '#2F4A22'], ly / 106, px, py); });
    for (let k = 0; k < 8; k++) for (const c of [-1, 1]) {
      const u = ((t * 0.8 + k / 8) % 1), ly = u * u * 106, cx = 192 + vir * (1 - ly / 106) ** 2, x = cx + c * (18 + ly * 2.2), h = 16 + u * u * 150;
      R(g, x - u * 6, 110 + ly - h, 1 + u * 10, h, nuit ? '#0E1A12' : mix('#2F4A22', '#1C1430', 0.3)); R(g, x - u * 14, 110 + ly - h - u * 20, u * 26 + 2, u * 30 + 4, nuit ? '#0A140E' : '#2E5230');
    }
    if (nuit) for (let k = 0; k < 2; k++) halo(g, 192 + vir * 0.3 + (k ? 20 : -20), 170, 50, '255,240,200', 0.18);
    motif(g, 0, 0, W, H, (px, py) => (py < 10 || px < 14 || px > W - 15 || py > 176 ? (py > 176 ? trame(['#4A4E58', '#2A2E38'], (py - 176) / 40, px, py) : '#22262E') : null));
    R(g, 0, 176, W, 2, '#8C9098'); R(g, 40, 190, 70, 18, '#1A1C22'); texte3(g, 'BUS', 58, 196, '#60E080');
    R(g, 300, 184, 12, 12, '#2A2E38'); R(g, 302, 186, 8, 8, Math.sin(t * 4) > 0 ? '#E8463C' : '#8E2A24');
    R(g, 0, 18, W, 2, '#C9CDD4'); for (let x = 40; x < W; x += 60) { const b = Math.round(Math.sin(t * 3 + x) * 2 + vir * 0.04); R(g, x + b, 20, 1, 10, '#8C9098'); motif(g, x + b - 4, 29, 9, 9, (px, py) => { const d = Math.hypot(px - x - b, py - 33.5); return d < 4.5 && d > 2.8 ? '#F4F6F8' : null; }); }
    return;
  }
  // vélo : la route du bord de mer, la mer à gauche, le guidon, le panier et la sonnette
  degrade(g, 0, 0, W, 96, nuit ? ['#0A0A1E', '#1A1C3A', '#33356B'] : ['#5E9AD4', '#93C0E6', '#E3EEEC']);
  if (!nuit) halo(g, 300, 30, 30, '255,250,220', 0.5);
  motif(g, 0, 96, 180, 60, (px, py) => { const ly = py - 96; if (px > 120 + ly * 1.1) return null; if ((px * 3 + ly * 7 + Math.floor(t * 20)) % 29 === 0) return '#F4F8FC'; return trame(nuit ? ['#2A3A6A', '#141E40'] : ['#7EB4D8', '#3B6E8C', '#2C4A7E'], ly / 60, px, py); });
  motif(g, 120, 70, W - 120, 86, (px, py) => { const ly = py - 70, bord = 26 - (px - 120) * 0.05 + Math.sin(px * 0.08) * 4; if (ly < bord) return null; return trame(nuit ? ['#1A2A1E', '#0E1810'] : ['#9DBB5E', '#6E9440', '#4B6E2E'], (ly - bord) / 60, px, py); });
  motif(g, 0, 96, W, 120, (px, py) => { const ly = py - 96, cx = 220, l = 8 + ly * 1.5; if (Math.abs(px - cx) > l) return null; if (Math.abs(px - (cx - l + 6)) < 1.2 && ly > 8) return '#F2F2EE'; if (Math.abs(px - cx) < 1 && ((ly + Math.floor(t * 60)) % 16) < 8) return '#F2F2EE'; return trame(['#6E6E76', '#4A4A52'], ly / 120, px, py); });
  for (let k = 0; k < 6; k++) { const u = ((t * 1.1 + k / 6) % 1), ly = u * u * 120, x = 220 - (8 + ly * 1.5) - 6 - u * 10; R(g, x, 96 + ly - 4 - u * 18, 1 + u * 3, 4 + u * 18, '#C9CDD4'); R(g, x, 96 + ly - 4 - u * 18, 1 + u * 3, 1, '#F4F6F8'); }
  for (let k = 0; k < 3; k++) { const u = ((t * 0.7 + k / 3) % 1), ly = u * u * 120, x = 220 + 8 + ly * 1.5 + 10 + u * 20; R(g, x, 96 + ly - 20 - u * 80, 2 + u * 4, 20 + u * 80, '#6E5A48'); R(g, x - 6 - u * 10, 96 + ly - 24 - u * 84, 14 + u * 20, 2, '#4A4E58'); }
  // le guidon, le panier, la sonnette
  const tr = Math.sin(t * 5) * 1.2;
  for (let x = 60; x < 324; x++) { const y = 178 + Math.round(((x - 192) / 132) ** 2 * -10 + tr * ((x - 192) / 132)); R(g, x, y, 1, 4, '#A8ACB4'); R(g, x, y, 1, 1, '#E8ECF0'); }
  R(g, 52, 168, 20, 10, '#2A2A30'); R(g, 312, 168, 20, 10, '#2A2A30');
  motif(g, 150, 184, 84, 32, (px, py) => { const lx = px - 150, ly = py - 184; if (lx < ly * 0.2 || lx > 84 - ly * 0.2) return null; if (ly < 2) return '#8A8E96'; return (lx + ly) % 5 === 0 || (lx - ly + 100) % 5 === 0 ? '#B8BCC4' : null; });
  R(g, 256, 170, 10, 6, '#D8DCE4'); R(g, 256, 170, 10, 2, '#F4F6F8'); R(g, 259, 176, 4, 3, '#8A8E96');
}
/** Trois lettres en fonte 3 × 5 (tableau de bord), sans dépendre du quartier. */
const GL3 = { B: '##.#.###.#.###.', U: '#.##.##.##.####', S: '.###...#...###.' };
function texte3(g, s, x, y, c) {
  [...s].forEach((ch, k) => { const m = GL3[ch]; if (!m) return; for (let i = 0; i < 15; i++) if (m[i] === '#') R(g, x + k * 4 + (i % 3), y + Math.floor(i / 3), 1, 1, c); });
}

export const NATURE = Object.freeze({ foret, onsen, port });
export const TRAJETS_NATURE = Object.freeze(['bus', 'velo']);
