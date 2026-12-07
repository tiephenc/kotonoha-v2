// KOTONOHA 2 · partir du quartier : la gare (trains pour Kamakura, Hakone, Nikkō et navette de l'aéroport), l'aéroport (vols
// vers les étapes atteintes du voyage), l'escale (un lieu par destination, peint en pixel art) et les trajets animés qui les
// relient (la fenêtre du train, le pare-brise du taxi, le hublot de l'avion). Mêmes cinq faces que les pièces (pieces.js).
// Dessins originaux, d'après les lieux réels : aucune photographie, aucune marque.
import { W, H } from './geometrie.js';
import { mix, ombre, clair, bruit, hash, trame, motif, degrade, bois, beton } from './rendu.js';
import {
  R, halo, normal, nuitOuSoir, enCache, CHAUD, BOUGIE, BLANC, LUNE, AMBIANT_DEHORS, AMBIANT_DEDANS,
  fondCiel, astres, nuages, relief, oiseaux, chute, FEUILLAGE, houppier, horizon,
} from './decor.js';
import { texte } from './quartier.js';

/** Destinations : nom affiché sur les tableaux, moyen d'y aller, aéroport d'arrivée pour les vols. */
export const DESTINATIONS = Object.freeze({
  kamakura: { tableau: 'KAMAKURA', par: 'train' },
  hakone: { tableau: 'HAKONE', par: 'train' },
  nikko: { tableau: 'NIKKO', par: 'train' },
  kyoto: { tableau: 'OSAKA ITAMI', par: 'avion', aeroport: 'Osaka-Itami' },
  nara: { tableau: 'OSAKA ITAMI', par: 'avion', aeroport: 'Osaka-Itami' },
  osaka: { tableau: 'OSAKA ITAMI', par: 'avion', aeroport: 'Osaka-Itami' },
  kanazawa: { tableau: 'KOMATSU', par: 'avion', aeroport: 'Komatsu' },
  kumano: { tableau: 'SHIRAHAMA', par: 'avion', aeroport: 'Nanki-Shirahama' },
  hiroshima: { tableau: 'HIROSHIMA', par: 'avion', aeroport: 'Hiroshima' },
  miyajima: { tableau: 'HIROSHIMA', par: 'avion', aeroport: 'Hiroshima' },
  matsushima: { tableau: 'SENDAI', par: 'avion', aeroport: 'Sendai' },
  hakodate: { tableau: 'HAKODATE', par: 'avion', aeroport: 'Hakodate' },
  sapporo: { tableau: 'NEW CHITOSE', par: 'avion', aeroport: 'New Chitose (Sapporo)' },
});

// ═════════════════════════════════════════════ La gare ═════════════════════════════════════════════
const QUAI = 152;
/** Rame de banlieue à quai : caisse inox, bandeau vert, portes doubles éclairées, pantographe. */
function rame(g, x0, x1, y, moment) {
  const nuit = nuitOuSoir(moment);
  motif(g, x0, y, x1 - x0, 86, (px, py) => {
    const ly = py - y, lx = px - x0, voiture = Math.floor(lx / 104), lv = lx % 104;
    if (lv < 2) return '#2F2A36';
    if (ly < 3) return lv < 6 || lv > 100 ? null : '#9CA2AC';
    if (ly > 80) return ly > 83 ? '#22242C' : '#4A4E58';
    if (ly >= 54 && ly < 60) return ly === 54 ? '#6ED88A' : '#2E8A4A';
    const porte = (lv >= 16 && lv < 30) || (lv >= 72 && lv < 86);
    if (porte) { if (lv === 22 || lv === 23 || lv === 78 || lv === 79) return '#6E737E'; if (ly > 12 && ly < 46) return nuit ? '#FFF2C8' : (lv + ly) % 13 < 2 ? '#F0F6FA' : '#B8CCD8'; return '#C9CDD4'; }
    if (ly > 14 && ly < 44 && lv > 34 && lv < 68 && (lv - 34) % 17 > 1) return nuit ? trame(['#FFF2C8', '#F0D8A0'], (ly - 14) / 30, px, py) : ((lv + ly) % 17 < 3 ? '#EAF2F6' : trame(['#A8C0D0', '#7E98AC'], (ly - 14) / 30, px, py));
    if (ly > 14 && ly < 44 && (lv > 88 && lv < 100 || lv > 4 && lv < 14)) return nuit ? '#FFF2C8' : '#A8C0D0';
    return trame(['#E4E8EE', '#C9CDD4', '#A8ACB4'], ly / 80 + (voiture % 2) * 0.02, px, py);
  });
  for (let x = x0 + 30; x < x1; x += 104) { R(g, x, y - 8, 22, 2, '#3A3F4A'); for (let k = 0; k < 6; k++) R(g, x + 4 + k * 2, y - 6 + (k % 2) * 2, 1, 6, '#3A3F4A'); }
}
const gare = {
  ciel(g, s, t) {
    const { moment } = normal(s);
    fondCiel(g, moment, 0, 0, W, 100); astres(g, moment, 0, 12, W, 50, t); nuages(g, moment, 0, 12, W, 40, t, 3, 2, 40);
    const c = enCache(`gare-loin|${moment}`, W, 100, (gg) => {
      const hz = horizon(moment), nuit = nuitOuSoir(moment);
      relief(gg, 0, 0, W, 100, 84, { hauteur: 30, freq: 1.2, graine: 4, couleur: mix(nuit ? '#24264A' : '#6E86A8', hz, 0.4) });
      for (let i = 0; i < 24; i++) { const x = i * 17 + Math.round(bruit(i + 40) * 8), h = 10 + Math.round(bruit(i + 41) * 24), c2 = mix(nuit ? '#2A2848' : '#9AA0B8', hz, 0.3); R(gg, x, 100 - h, 12, h, c2); if (nuit) for (let k = 0; k < 4; k++) if (hash(x, k) > 0.5) R(gg, x + 2 + k * 2, 100 - h + 3 + (k % 2) * 4, 1, 1, '#FFE0A0'); }
    });
    if (c) g.drawImage(c, 0, 0);
  },
  fond(g, s) {
    const { moment, saison } = normal(s), nuit = nuitOuSoir(moment);
    g.clearRect(0, 0, W, H);
    // voie, ballast, caténaire
    motif(g, 0, 100, W, 52, (px, py) => { const ly = py - 100; return ly > 40 ? (hash(px, py) > 0.5 ? '#6E6A64' : '#4A4640') : null; });
    R(g, 0, 60, W, 1, '#2F2A36'); for (let x = 30; x < W; x += 120) { R(g, x, 18, 3, 82, '#5E6470'); R(g, x - 8, 56, 19, 2, '#5E6470'); }
    rame(g, 0, 316, 64, moment);
    // auvent du quai
    motif(g, 0, 0, W, 14, (px, py) => (py === 13 ? '#2F2A36' : (px % 32 < 2) ? '#4A4E58' : trame(['#8C9098', '#6E737E'], py / 13, px, py)));
    for (const x of [96, 236]) { motif(g, x, 14, 6, 140, (px) => (px === x ? '#A8ACB4' : px === x + 5 ? '#4A4E58' : '#6E737E')); R(g, x - 2, 150, 10, 4, '#4A4E58'); }
    for (const x of [40, 170, 300]) { R(g, x, 14, 22, 3, '#F4F6F8'); }
    // panneau de gare (nom, gares voisines)
    R(g, 250, 110, 2, 42, '#6E737E'); R(g, 284, 110, 2, 42, '#6E737E');
    R(g, 240, 96, 56, 22, '#F4F6F8'); R(g, 240, 96, 56, 1, '#FFFFFF'); R(g, 240, 112, 56, 3, '#2E8A4A');
    texte(g, 'KOTONOHA', 252, 99, '#2F2A26'); texte(g, '<', 242, 106, '#6E737E'); texte(g, '>', 291, 106, '#6E737E');
    // quai : bord blanc, bande podotactile, béton
    R(g, 0, QUAI, W, 3, '#E8E4DC');
    motif(g, 0, QUAI + 3, W, 6, (px, py) => ((px >> 1) % 2 === ((py - QUAI) >> 1) % 2 ? '#E9C46A' : '#C9A040'));
    beton(g, 0, QUAI + 9, W, H - QUAI - 9, saison === 'hiver' ? '#B8BCC6' : '#A8ACB4', { dalle: 32 });
    // escalier qui monte vers la rue
    motif(g, 330, 92, 54, 100, (px, py) => { const lx = px - 330, ly = py - 92; if (ly > 122 - lx * 0.2) return null; return (lx + ly) % 8 === 0 ? '#E4E8EE' : trame(['#C9CDD4', '#9CA2AC', '#6E737E'], 1 - ly / 100, px, py); });
    for (const [x, y] of [[332, 92], [380, 92]]) { R(g, x, y, 2, 92, '#E9C46A'); R(g, x, y, 1, 92, '#FFF0A0'); }
    R(g, 334, 80, 46, 10, '#2F5E3A'); texte(g, 'EXIT', 342, 82, '#FEFAE0'); texte(g, '>', 368, 82, '#FEFAE0');
    if (nuit) R(g, 334, 89, 46, 1, '#6ED88A');
  },
  sol(g, s, t) {
    // tableau des départs (LED orange), qui fait défiler les trains
    const b = { x: 120, y: 4, w: 96, h: 28 };
    R(g, b.x + 20, 0, 2, 4, '#4A4E58'); R(g, b.x + b.w - 22, 0, 2, 4, '#4A4E58');
    R(g, b.x, b.y, b.w, b.h, '#1A1620'); R(g, b.x, b.y, b.w, 1, '#4A4E58');
    const lignes = s.departs?.length ? s.departs : ['KAMAKURA', 'HAKONE', 'NIKKO', 'AIRPORT'];
    const d = t ? Math.floor(t / 3) : 0;
    for (let k = 0; k < 3; k++) {
      const nom = lignes[(d + k) % lignes.length], h = 10 + ((d + k) % 12), m = (k * 17 + d * 7) % 60;
      texte(g, `${h}:${String(m).padStart(2, '0')}`, b.x + 3, b.y + 3 + k * 8, '#E9C46A');
      texte(g, nom.slice(0, 12), b.x + 26, b.y + 3 + k * 8, k === 0 && (!t || Math.sin(t * 6) > -0.4) ? '#FFB060' : '#E9A040');
    }
    // voyants des portes
    for (let x = 22; x < 316; x += 104) if (!t || Math.sin(t * 4 + x) > 0) { R(g, x, 74, 2, 2, '#E8463C'); R(g, x + 56, 74, 2, 2, '#E8463C'); }
  },
  eclairage(s) {
    const { moment } = normal(s), nuit = nuitOuSoir(moment), lampes = [];
    if (nuit) {
      for (const x of [51, 181, 311]) lampes.push({ x, y: 16, r: 110, ry: 1.2, c: BLANC, i: 0.75, bas: true });
      for (let x = 40; x < 316; x += 52) lampes.push({ x, y: 94, r: 40, c: CHAUD, i: 0.35 });
      lampes.push({ x: 268, y: 106, r: 40, c: BLANC, i: 0.5 }); lampes.push({ x: 168, y: 18, r: 44, c: [1, 0.6, 0.25], i: 0.5 });
    }
    return { cle: `gare|${moment}`, def: { ambiant: AMBIANT_DEHORS[moment], ao: { haut: 0.22, cotes: 0 }, lampes } };
  },
  reflets(g, s) {
    if (nuitOuSoir(normal(s).moment)) for (const x of [51, 181, 311]) halo(g, x, 16, 18, '230,245,255', 0.3);
  },
};

// ═════════════════════════════════════════════ L'aéroport ═════════════════════════════════════════════
const VITRE = { y: 12, h: 128 };
/** Avion de ligne de profil (vers la gauche), à l'échelle k. */
function avion(g, x, y, k = 1, nuit = false, incl = 0) {
  g.save(); g.translate(x, y); g.rotate(incl); g.scale(k, k);
  const c = nuit ? '#9CA2B4' : '#F4F6F8', o = nuit ? '#6E7488' : '#C9CDD4', bleu = '#2C4A7E';
  R(g, -30, -4, 64, 9, c); R(g, -30, 2, 64, 3, o); R(g, -36, -2, 8, 6, c); R(g, -38, 0, 3, 3, c);
  R(g, -34, -2, 4, 2, '#2F3A4E');
  for (let i = 0; i < 12; i++) R(g, -24 + i * 4, -2, 2, 2, nuit ? '#FFE0A0' : '#5E7A94');
  R(g, 22, -16, 6, 12, bleu); R(g, 20, -16, 8, 2, bleu); R(g, 26, -4, 10, 3, c);
  R(g, -4, 3, 22, 3, o); R(g, 0, 6, 8, 4, '#8C9098');
  R(g, -30, -1, 64, 1, bleu);
  g.restore();
}
const aeroport = {
  ciel(g, s, t) {
    const { moment } = normal(s), nuit = nuitOuSoir(moment);
    fondCiel(g, moment, 0, VITRE.y, W, 96); astres(g, moment, 0, VITRE.y, W, 60, t); nuages(g, moment, 0, VITRE.y, W, 50, t, 4, 3, 48);
    const c = enCache(`aero-loin|${moment}`, W, 60, (gg) => {
      const hz = horizon(moment);
      relief(gg, 0, 0, W, 60, 30, { hauteur: 14, freq: 2, graine: 12, couleur: mix(nuit ? '#24264A' : '#7E94B0', hz, 0.45) });
      motif(gg, 0, 28, W, 32, (px, py) => { const ly = py - 28; if (ly < 2) return '#6E7A5A'; if (ly === 12 || ly === 22) return px % 16 < 8 ? '#E8E4DC' : '#5E626C'; return hash(px, py) > 0.9 ? '#6E727C' : '#5E626C'; });
      R(gg, 300, 4, 6, 24, '#C9CDD4'); R(gg, 296, 2, 14, 5, '#5E7A94'); R(gg, 296, 2, 14, 1, '#A8C0D0');
    });
    if (c) g.drawImage(c, 0, 84);
    // un avion roule, un autre décolle de temps en temps
    const p = t ? (t * 14) % (W + 160) : 120;
    avion(g, W + 60 - p, 104, 0.9, nuit);
    const q = t ? (t * 0.08) % 1 : 0.5;
    if (q < 0.45) { const u = q / 0.45; avion(g, 360 - u * 400, 92 - u * u * 70, 0.55, nuit, 0.18 * u); }
    if (nuit) for (let x = 0; x < W; x += 12) R(g, x, 124, 1, 1, Math.floor(t * 4 + x / 12) % 6 === 0 ? '#FFFFFF' : '#4FD8E8');
  },
  fond(g, s) {
    const { moment } = normal(s), nuit = nuitOuSoir(moment);
    g.clearRect(0, 0, W, H);
    // plafond et ses lignes de lumière, montants de la verrière
    motif(g, 0, 0, W, VITRE.y, (px, py) => (py === VITRE.y - 1 ? '#3A3F4A' : (py % 4 === 1 && px % 40 < 30) ? '#F4F6F8' : '#C9CDD4'));
    for (let x = 0; x < W; x += 48) { R(g, x, VITRE.y, 4, VITRE.h, '#4A4E58'); R(g, x, VITRE.y, 1, VITRE.h, '#8C9098'); }
    R(g, 0, VITRE.y + 60, W, 2, '#4A4E58');
    // allège, sièges en rang, plantes
    beton(g, 0, VITRE.y + VITRE.h, W, 10, '#C9CDD4', { dalle: 48 });
    for (let x = 150; x < 290; x += 12) { R(g, x, 138, 10, 8, '#2C4A7E'); R(g, x, 138, 10, 1, '#4E72A8'); R(g, x, 146, 10, 4, '#1E3458'); R(g, x + 4, 150, 2, 4, '#6E737E'); }
    // tableau des vols
    R(g, 50, 16, 100, 62, '#3A3F4A'); R(g, 52, 18, 96, 58, '#14121A'); R(g, 52, 18, 96, 8, '#2C4A7E'); texte(g, 'DEPARTS', 56, 20, '#FFFFFF');
    // porte d'embarquement : passerelle, comptoir, panneau
    motif(g, 298, 60, 78, 96, (px, py) => { const lx = px - 298, ly = py - 60; if (lx < 3 || lx > 74 || ly < 3) return '#5E6470'; if (lx > 12 && lx < 64 && ly > 14 && ly < 90) return nuit ? trame(['#3A4058', '#262A3E'], ly / 90, px, py) : trame(['#8C9AB4', '#6E7A94'], ly / 90, px, py); return '#C9CDD4'; });
    R(g, 304, 46, 66, 12, '#E9C46A'); R(g, 304, 46, 66, 1, '#FFF0A0'); texte(g, 'GATE 5', 314, 49, '#2F2A26');
    R(g, 300, 132, 24, 22, '#E4E8EE'); R(g, 300, 132, 24, 2, '#2C4A7E');
    // navette : porte vitrée et pictogramme de train
    motif(g, 6, 84, 36, 72, (px, py) => { const lx = px - 6, ly = py - 84; if (lx < 2 || lx > 33 || ly < 2) return '#5E6470'; if (lx === 17 || lx === 18) return '#5E6470'; return nuit ? '#3A4058' : (lx + ly) % 15 < 2 ? '#EAF2F6' : '#A8C0D0'; });
    R(g, 6, 70, 36, 12, '#2E8A4A'); R(g, 6, 70, 36, 1, '#6ED88A'); texte(g, 'TRAIN', 12, 73, '#FFFFFF');
    // sol poli
    motif(g, 0, 150, W, 66, (px, py) => { const ly = py - 150; if ((px + ly * 2) % 48 === 0 || ly % 22 === 0) return '#B4B8C0'; return trame(['#E4E8EE', '#D0D4DC', '#BCC0C8'], ly / 66, px, py); });
  },
  sol(g, s, t) {
    // sans vol ouvert (aucune étape lointaine atteinte), le tableau l'affiche sur une seule ligne
    const vols = s.vols ?? ['SAPPORO', 'HIROSHIMA'], n = vols.length ? 5 : 1;
    const d = t ? Math.floor(t / 2.5) : 0;
    for (let k = 0; k < n; k++) {
      const nom = vols.length ? vols[(d + k) % vols.length] : 'AUCUN VOL', h = 8 + ((k * 3 + d) % 14), m = (k * 13 + d * 11) % 60, y = 30 + k * 9;
      R(g, 54, y - 1, 92, 7, k % 2 ? '#1C1A24' : '#14121A');
      texte(g, `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`, 56, y, '#E9C46A');
      texte(g, nom.slice(0, 13), 78, y, k === 0 && (!t || Math.sin(t * 5) > -0.3) ? '#FFFFFF' : '#C9D8E0');
    }
    // reflets des avions sur le sol poli
    g.save(); g.globalAlpha = 0.12; g.fillStyle = '#FFFFFF'; for (let x = 0; x < W; x += 48) g.fillRect(x + 6, 156, 30, 1); g.restore();
  },
  eclairage(s) {
    const { moment } = normal(s), nuit = nuitOuSoir(moment);
    const lampes = [{ x: 100, y: 46, r: 60, c: [1, 0.9, 0.6], i: 0.35 }, { x: 337, y: 52, r: 50, c: CHAUD, i: 0.4 }];
    if (nuit) for (let x = 20; x < W; x += 80) lampes.push({ x, y: 8, r: 120, ry: 1.3, c: BLANC, i: 0.6, bas: true });
    const flaques = nuit ? [] : [{ x: 0, y: VITRE.y, w: W, h: VITRE.h, sol: 150, k: 1.6, dx: 0.3, c: [1, 0.96, 0.88], i: 0.18 }];
    return { cle: `aero|${moment}`, def: { ambiant: nuit ? [0.5, 0.52, 0.62] : AMBIANT_DEDANS.jour, ao: { haut: 0.1, cotes: 0.1 }, lampes, flaques } };
  },
  reflets(g, s) {
    const { moment } = normal(s);
    g.save(); g.beginPath(); g.rect(0, VITRE.y, W, VITRE.h); g.clip(); g.fillStyle = 'rgba(255,255,255,0.05)';
    for (let o = 0; o < W; o += 96) { g.beginPath(); g.moveTo(o + 20, VITRE.y); g.lineTo(o + 44, VITRE.y); g.lineTo(o - 20, VITRE.y + VITRE.h); g.lineTo(o - 44, VITRE.y + VITRE.h); g.fill(); }
    g.restore();
    if (nuitOuSoir(moment)) halo(g, 100, 46, 30, '255,230,160', 0.15);
  },
};

// ═════════════════════════════════════════════ Les escales ═════════════════════════════════════════════
const SOLS = {
  gravier: (px, py) => { const n = hash(px, py); return n > 0.8 ? '#E0D6BC' : n < 0.15 ? '#A89C80' : (py & 3) === 0 ? '#C8BC9E' : '#D4C9AC'; },
  pave: (px, py) => { const ly = py, r = Math.floor(ly / 8), lx = px + (r % 2) * 7; if (ly % 8 === 0 || lx % 14 === 0) return '#6E6A64'; return hash(lx >> 3, r) > 0.5 ? '#A8A49A' : '#9A968C'; },
  mousse: (px, py) => { const r = Math.floor(py / 9), lx = px + (r % 2) * 9; if (py % 9 === 0 || lx % 18 === 0) return hash(px, py) > 0.4 ? '#4E6E2E' : '#3A3A30'; return hash(lx >> 3, r) > 0.5 ? '#8C8A7A' : '#7A786A'; },
  herbe: (px, py) => { const n = hash(px, py >> 1); return n > 0.85 ? '#9DBB5E' : n < 0.2 ? '#4B6E2E' : '#6E9440'; },
  bois: (px, py) => { if (py % 7 === 0) return '#5C3A24'; const n = hash(px >> 4, Math.floor(py / 7)); return px % 48 === Math.floor(n * 48) ? '#5C3A24' : n > 0.5 ? '#9C6B3F' : '#8A5A36'; },
  sable: (px, py) => { const n = hash(px, py); return n > 0.85 ? '#F4E4C0' : n < 0.1 ? '#C8B48C' : '#E4D2AC'; },
  neige: (px, py) => { const n = hash(px, py); return n > 0.8 ? '#FFFFFF' : n < 0.1 ? '#C9D4E0' : '#E8EEF4'; },
};
/** Eau tramée qui reflète le ciel. */
const eau = (gg, x, y, w, h, moment) => motif(gg, x, y, w, h, (px, py) => { const ly = py - y; if ((px * 3 + ly * 7) % 23 === 0) return mix(horizon(moment), '#FFFFFF', 0.4); return trame([mix(horizon(moment), '#3B6E8C', 0.5), mix('#3B6E8C', '#1C1430', 0.2), mix('#2C4A7E', '#1C1430', 0.35)], ly / h, px, py); });
const VERMILLON = '#D9482E', VERM_O = '#9E2A1E';
/** Torii : deux piliers, deux linteaux (le kasagi courbé). */
function torii(gg, cx, base, h, l, c = VERMILLON) {
  const ep = Math.max(2, Math.round(l / 12)), x0 = cx - l / 2;
  for (const x of [x0 + l * 0.18, x0 + l * 0.82 - ep]) { R(gg, x, base - h, ep, h, c); R(gg, x + ep - 1, base - h, 1, h, ombre(c, 0.3)); }
  R(gg, x0 + l * 0.1, base - h * 0.78, l * 0.8, Math.max(1, ep - 1), c);
  for (let x = 0; x < l; x++) { const y = base - h - Math.round(Math.abs(x - l / 2) * -0.08 + (x < 3 || x > l - 4 ? -1 : 0)); R(gg, x0 + x, y - ep, 1, ep, '#2F2A26'); R(gg, x0 + x, y, 1, Math.max(1, ep - 1), c); }
}
/** Arbre conifère (cèdre, pin). */
function cedre(gg, cx, base, h, tons) {
  R(gg, cx - 1, base - h * 0.4, 3, h * 0.4, '#4A3020');
  motif(gg, cx - h * 0.22, base - h, h * 0.44 + 1, h * 0.8, (px, py) => { const ly = py - (base - h), l = (ly / (h * 0.8)) * h * 0.22 * (0.8 + 0.2 * Math.sin(ly * 0.7)); if (Math.abs(px - cx) > l) return null; return trame(tons, 0.2 + (px - cx) / (l * 2 + 1) + (hash(px, py) - 0.5) * 0.3, px, py); });
}
const PAYSAGES = {
  kamakura(gg, m, sa) {
    const nuit = m === 'nuit', hz = horizon(m);
    relief(gg, 0, 0, W, 160, 110, { hauteur: 50, freq: 1.4, graine: 3, couleur: mix('#4B6E2E', hz, 0.35), arbres: [mix('#3A5A22', hz, 0.3), mix('#6E9440', hz, 0.3)] });
    // le Grand Bouddha, assis en méditation sur son socle
    const cx = 226, B = '#5E7E70', Bc = '#8AAA98', Bo = '#3A5448';
    motif(gg, cx - 60, 30, 120, 122, (px, py) => {
      const x = px - cx, y = py - 30;
      if (y > 100) return Math.abs(x) < 58 ? (y === 101 ? '#C9C2B5' : trame(['#A8A49A', '#8C8478'], (y - 100) / 22, px, py)) : null;
      const tete = (x / 15) ** 2 + ((y - 20) / 17) ** 2 < 1, chignon = (x / 13) ** 2 + ((y - 6) / 9) ** 2 < 1, cou = Math.abs(x) < 10 && y > 34 && y < 42;
      const corps = y >= 38 && Math.abs(x) < 22 + (y - 38) * 0.6 && y < 86, jambes = y >= 80 && y <= 100 && Math.abs(x) < 54 - (y - 80) * 0.2;
      const oreille = y > 16 && y < 36 && Math.abs(Math.abs(x) - 16) < 2;
      if (!(tete || chignon || cou || corps || jambes || oreille)) return null;
      if (chignon && !tete) return hash(px >> 1, py >> 1) > 0.5 ? Bo : B;
      const lum = -x / 40 + (y < 40 ? 0.1 : 0) + (hash(px, py) - 0.5) * 0.2;
      if (jambes && y > 82 && y < 90 && Math.abs(x) < 16) return Bo;
      if (tete && y > 20 && y < 23 && Math.abs(Math.abs(x) - 6) < 3) return Bo;
      return lum > 0.25 ? Bc : lum < -0.2 ? Bo : B;
    });
    for (let i = 0; i < 5; i++) R(gg, cx - 26 + i * 3, 88 - i * 1.5, 2, 1, '#3A5448');
    for (const x of [130, 322]) { R(gg, x, 122, 10, 30, '#8C8478'); R(gg, x - 3, 118, 16, 5, '#6E6A64'); R(gg, x + 2, 126, 6, 6, nuit ? '#FFD98A' : '#4A4640'); }
    for (let i = 0; i < 9; i++) { const x = 20 + i * 42 + bruit(i + 3) * 10; if (Math.abs(x - cx) < 64) continue; houppier(gg, x, 146, 14, 8, sa === 'ete' || sa === 'printemps' ? ['#B8C8F0', '#8EA0E0', '#6E74C0', '#4E5090'] : FEUILLAGE[sa], i * 9, 6); }
  },
  hakone(gg, m) {
    const hz = horizon(m), nuit = m === 'nuit';
    motif(gg, 70, 10, 200, 80, (px, py) => { const pente = Math.abs(px - 170) * 0.62, top = 22 + pente; if (py < top) return null; if (py < top + 12 - Math.abs(px - 170) * 0.05 && Math.abs(px - 170) < 40) return mix('#FFFFFF', hz, nuit ? 0.6 : 0.15); return mix('#4E5E8E', hz, 0.4); });
    relief(gg, 0, 0, W, 160, 96, { hauteur: 26, freq: 1.8, graine: 8, couleur: mix('#2F4A22', hz, 0.3), arbres: [mix('#24381A', hz, 0.3), mix('#4B6E2E', hz, 0.3)] });
    eau(gg, 0, 96, W, 54, m);
    torii(gg, 110, 134, 44, 40);
    motif(gg, 90, 134, 40, 12, (px, py) => ((px * 5 + py * 3) % 7 < 3 && py - 134 < 10 - Math.abs(px - 110) * 0.3 ? mix(VERMILLON, '#2C4A7E', 0.5) : null));
    for (let i = 0; i < 4; i++) { R(gg, 300 + i * 9, 88 - i * 3, 6, 4, nuit ? '#FFD98A' : '#E8E4DC'); }
  },
  nikko(gg, m) {
    const hz = horizon(m);
    for (let i = 0; i < 14; i++) cedre(gg, 10 + i * 28 + bruit(i) * 10, 120 + bruit(i + 1) * 10, 80 + bruit(i + 2) * 40, [mix('#4B6E2E', hz, 0.2), mix('#2F4A22', hz, 0.2), mix('#1E2E18', hz, 0.2)]);
    motif(gg, 0, 120, W, 32, (px, py) => { const ly = py - 120; return (px * 7 + ly * 13 + Math.floor(ly / 3)) % 11 < 2 ? '#F4F6F8' : trame(['#8CC0D0', '#5E94AC', '#3B6E8C'], ly / 32, px, py); });
    // le pont sacré, en arc, laqué de vermillon
    motif(gg, 80, 86, 224, 44, (px, py) => { const x = px - 192, y = py - 86, arc = 18 - (x / 112) ** 2 * 18; if (y > arc + 6 && y < arc + 10) return VERM_O; if (y > arc - 6 && y <= arc + 6) return y === Math.round(arc - 6) ? '#2F2A26' : (x + 120) % 14 < 2 ? VERM_O : VERMILLON; return null; });
    for (const x of [130, 254]) { R(gg, x, 108, 6, 22, '#6E6A64'); R(gg, x, 108, 2, 22, '#A8A49A'); }
  },
  kyoto(gg, m) {
    // tunnel de torii qui monte dans la colline, en perspective
    const nuit = m === 'nuit', fx = 192, fy = 70;
    relief(gg, 0, 0, W, 160, 100, { hauteur: 60, freq: 1.2, graine: 21, couleur: '#2F4A22', arbres: ['#24381A', '#4B6E2E'] });
    for (let k = 18; k >= 0; k--) {
      const d = k / 18, l = 300 * (1 - d) + 24 * d, h = 150 * (1 - d) + 18 * d, base = 156 * (1 - d) + (fy + 14) * d;
      const c = mix(VERMILLON, '#1C1430', d * 0.55 + (nuit ? 0.25 : 0));
      const ep = Math.max(1, Math.round(l / 22));
      R(gg, fx - l / 2 + l * 0.08, base - h, ep, h, c); R(gg, fx + l / 2 - l * 0.08 - ep, base - h, ep, h, c);
      R(gg, fx - l / 2, base - h - ep, l, ep, mix('#2F2A26', '#1C1430', d * 0.4)); R(gg, fx - l / 2 + l * 0.04, base - h + ep, l * 0.92, Math.max(1, ep - 1), c);
    }
  },
  nara(gg, m) {
    const hz = horizon(m);
    relief(gg, 0, 0, W, 160, 96, { hauteur: 40, freq: 1.3, graine: 5, couleur: mix('#4B6E2E', hz, 0.4), arbres: [mix('#3A5A22', hz, 0.35), mix('#6E9440', hz, 0.35)] });
    // la grande salle : toit immense à deux pans, ornements dorés aux extrémités
    const cx = 220;
    motif(gg, cx - 110, 40, 220, 70, (px, py) => {
      const x = px - cx, y = py - 40;
      const toit = y < 30 && Math.abs(x) < 70 + y * 1.3 && y > 6 - (Math.abs(x) < 70 ? 6 : 0);
      const mur = y >= 30 && y < 66 && Math.abs(x) < 90, toit2 = y >= 26 && y < 38 && Math.abs(x) < 106 - (y - 26);
      if (toit) return y < 2 ? '#4A4E58' : (x + 200) % 5 === 0 ? '#2F3238' : '#3A3E48';
      if (toit2) return (x + 200) % 5 === 0 ? '#2F3238' : '#3A3E48';
      if (mur) return y < 34 ? '#E8DCC0' : (x + 200) % 18 < 3 ? '#8E3A22' : y > 54 ? '#8E3A22' : '#E8DCC0';
      return null;
    });
    for (const x of [cx - 70, cx + 64]) { R(gg, x, 34, 6, 8, '#E9C46A'); R(gg, x, 34, 6, 1, '#FFF0A0'); }
    R(gg, cx - 10, 84, 20, 22, '#5C2A1A');
  },
  osaka(gg, m) {
    const hz = horizon(m), nuit = m === 'nuit';
    for (let i = 0; i < 18; i++) { const x = i * 22, h = 20 + bruit(i + 60) * 50; R(gg, x, 110 - h, 18, h, mix(nuit ? '#2A2848' : '#9AA0B8', hz, 0.4)); if (nuit) for (let k = 0; k < 6; k++) if (hash(i, k) > 0.5) R(gg, x + 3 + (k % 3) * 5, 110 - h + 4 + Math.floor(k / 3) * 6, 2, 2, '#FFE0A0'); }
    houppier(gg, 60, 112, 50, 14, FEUILLAGE.ete, 3, 9); houppier(gg, 330, 112, 50, 14, FEUILLAGE.ete, 13, 9);
    // château : socle de pierre, étages blancs, toits verts aux ornements dorés
    const cx = 196;
    motif(gg, cx - 56, 104, 112, 26, (px, py) => { const x = px - cx, y = py - 104; if (Math.abs(x) > 56 - y * 0.15 - (26 - y) * 0.4) return null; return (x + y * 3) % 9 === 0 || y % 6 === 0 ? '#6E6A64' : hash(px >> 2, py >> 1) > 0.5 ? '#A8A49A' : '#9A968C'; });
    for (let k = 0; k < 5; k++) {
      const y = 104 - k * 16, l = 44 - k * 7;
      R(gg, cx - l, y - 10, l * 2, 10, '#F4F0E8'); for (let w = -l + 4; w < l - 2; w += 7) R(gg, cx + w, y - 7, 3, 3, '#2F2A26');
      motif(gg, cx - l - 8, y - 16, l * 2 + 16, 7, (px, py) => { const ly = py - (y - 16), x = Math.abs(px - cx); if (x > l + 8 - (ly < 2 ? 4 : 0)) return null; return ly === 6 ? '#E9C46A' : ly < 2 ? '#3E8A6E' : '#2E6E58'; });
    }
    R(gg, cx - 12, 18, 4, 6, '#E9C46A'); R(gg, cx + 8, 18, 4, 6, '#E9C46A');
    eau(gg, 0, 130, W, 22, m);
  },
  kanazawa(gg, m, sa) {
    const hz = horizon(m);
    relief(gg, 0, 0, W, 160, 100, { hauteur: 30, freq: 2, graine: 31, couleur: mix('#3A5A22', hz, 0.3), arbres: [mix('#2F4A22', hz, 0.3), mix('#4B6E2E', hz, 0.3)] });
    eau(gg, 0, 112, W, 40, m);
    // pin aux cordes (yukitsuri) et la lanterne à deux pieds
    const px0 = 260;
    houppier(gg, px0, 56, 60, 26, sa === 'hiver' ? ['#FFFFFF', '#C9D4E0', '#4B6E2E', '#2F4A22'] : ['#6E9440', '#4B6E2E', '#2F4A22', '#1E2E18'], 77, 10);
    R(gg, px0 - 3, 70, 6, 46, '#4A3020');
    for (let k = -6; k <= 6; k++) for (let i = 0; i < 60; i++) R(gg, px0 + Math.round((k * 10 * i) / 60), 4 + i, 1, 1, '#E8DCC0');
    R(gg, px0 - 1, 0, 2, 6, '#8C8478');
    const lx = 120;
    R(gg, lx - 18, 104, 4, 28, '#7A766C'); R(gg, lx + 10, 110, 4, 24, '#7A766C');
    R(gg, lx - 16, 96, 32, 6, '#8C8478'); R(gg, lx - 8, 86, 16, 10, '#9A968C'); R(gg, lx - 4, 89, 8, 5, m === 'nuit' ? '#FFD98A' : '#4A4640');
    motif(gg, lx - 20, 76, 40, 10, (px, py) => { const ly = py - 76; return Math.abs(px - lx) < 6 + ly * 1.4 ? (ly < 2 ? '#A8A49A' : '#7A766C') : null; });
    R(gg, lx + 2, 128, 22, 10, '#6E6A64');
  },
  kumano(gg, m) {
    const hz = horizon(m);
    for (let i = 0; i < 16; i++) cedre(gg, i * 26 + bruit(i + 5) * 8, 150, 120 + bruit(i + 6) * 50, [mix('#3A5A22', hz, 0.15), mix('#24381A', hz, 0.15), '#14200E']);
    // la cascade, au loin, entre les cèdres
    motif(gg, 180, 10, 24, 90, (px, py) => (hash(px, py >> 1) > 0.3 ? '#F4F8FA' : '#C9DCE4'));
    R(gg, 290, 70, 24, 30, '#D9482E'); R(gg, 286, 64, 32, 6, '#2F2A26'); R(gg, 288, 84, 28, 4, '#2F2A26'); R(gg, 290, 52, 24, 12, '#D9482E'); R(gg, 286, 48, 32, 5, '#2F2A26');
    // escalier de pierre moussue, qui monte
    motif(gg, 120, 100, 144, 52, (px, py) => { const ly = py - 100, l = 18 + ly * 2.2; if (Math.abs(px - 192) > l / 2) return null; return ly % 6 === 0 ? '#5E5A50' : hash(px >> 2, ly >> 2) > 0.6 ? '#5E7A3A' : '#8C8A7A'; });
  },
  hiroshima(gg, m) {
    const hz = horizon(m);
    relief(gg, 0, 0, W, 160, 90, { hauteur: 24, freq: 1.5, graine: 14, couleur: mix('#6E86A8', hz, 0.5) });
    for (let i = 0; i < 16; i++) { const x = i * 24 + 6, h = 14 + bruit(i + 80) * 30; R(gg, x, 100 - h, 18, h, mix('#B4B8C0', hz, 0.4)); }
    // le dôme, sur l'autre rive, entre les arbres
    const cx = 120;
    R(gg, cx - 26, 78, 52, 30, '#9A6E50'); R(gg, cx - 26, 78, 52, 2, '#B48660');
    for (let x = cx - 22; x < cx + 22; x += 8) R(gg, x, 84, 4, 8, '#3A2A22');
    R(gg, cx - 12, 66, 24, 12, '#8E6648');
    for (let a = 0; a <= 8; a++) { const ang = Math.PI * (a / 8); for (let r = 0; r < 16; r++) R(gg, cx + Math.round(Math.cos(ang) * r), 66 - Math.round(Math.sin(ang) * r * 0.9), 1, 1, '#4A4E58'); }
    houppier(gg, 40, 104, 30, 10, FEUILLAGE.ete, 5, 7); houppier(gg, 220, 104, 40, 10, FEUILLAGE.ete, 9, 8);
    eau(gg, 0, 110, W, 26, m);
    motif(gg, 0, 136, W, 16, (px, py) => (py - 136 < 3 ? '#8C8478' : '#6E9440'));
    // guirlandes de grues en papier
    for (let k = 0; k < 7; k++) for (let i = 0; i < 6; i++) R(gg, 300 + k * 10, 60 + i * 4, 3, 2, ['#E8463C', '#E9C46A', '#4FA8E8', '#60C080', '#E87AB0'][(k + i) % 5]);
    R(gg, 296, 56, 74, 2, '#5C3A24');
  },
  miyajima(gg, m) {
    const hz = horizon(m);
    relief(gg, 0, 0, W, 160, 92, { hauteur: 56, freq: 1.1, graine: 9, couleur: mix('#2F4A22', hz, 0.4), arbres: [mix('#24381A', hz, 0.4), mix('#4B6E2E', hz, 0.4)] });
    eau(gg, 0, 92, W, 60, m);
    torii(gg, 192, 140, 74, 96);
    motif(gg, 120, 140, 144, 14, (px, py) => ((px * 7 + py * 5) % 9 < 3 ? mix(VERMILLON, '#2C4A7E', 0.45) : null));
  },
  matsushima(gg, m, sa) {
    const hz = horizon(m);
    eau(gg, 0, 60, W, 92, m);
    for (let i = 0; i < 9; i++) {
      const cx = 20 + i * 44 + bruit(i + 20) * 20, base = 76 + (i % 3) * 22, l = 12 + bruit(i + 21) * 20;
      motif(gg, cx - l, base - 10, l * 2, 12, (px, py) => { const ly = py - base + 10; return Math.abs(px - cx) < l - (10 - ly) * 0.8 ? trame(['#C9C2B5', '#8C8478', '#5E5A50'], ly / 12, px, py) : null; });
      for (let k = 0; k < 3; k++) cedre(gg, cx - l * 0.4 + k * l * 0.4, base - 8, 18 + bruit(i * 3 + k) * 14, sa === 'hiver' ? ['#FFFFFF', '#4B6E2E', '#2F4A22'] : ['#4B6E2E', '#2F4A22', '#1E2E18']);
    }
  },
  hakodate(gg, m, sa) {
    const hz = horizon(m), nuit = nuitOuSoir(m);
    eau(gg, 0, 60, W, 92, m);
    // la forteresse en étoile vue d'en haut : douves, remparts, arbres
    const cx = 192, cy = 108;
    motif(gg, cx - 110, cy - 40, 220, 80, (px, py) => {
      const x = (px - cx) / 1.0, y = (py - cy) * 2.2, a = Math.atan2(y, x), r = Math.hypot(x, y), etoile = 70 + 26 * Math.pow(Math.abs(Math.cos(a * 2.5)), 3);
      if (r > etoile + 12) return null;
      if (r > etoile) return mix('#3B6E8C', hz, 0.3);
      if (r > etoile - 3) return '#8C8478';
      return hash(px >> 1, py >> 1) > 0.7 ? (sa === 'printemps' ? '#F2B2C3' : sa === 'hiver' ? '#FFFFFF' : '#4B6E2E') : sa === 'hiver' ? '#E8EEF4' : '#6E9440';
    });
    if (nuit) for (let i = 0; i < 40; i++) R(gg, bruit(i + 7) * W, 62 + bruit(i + 8) * 10, 1, 1, '#FFE0A0');
  },
  sapporo(gg, m) {
    const hz = horizon(m), nuit = nuitOuSoir(m);
    for (let i = 0; i < 16; i++) { const x = i * 24, h = 20 + bruit(i + 90) * 40; R(gg, x, 100 - h, 20, h, mix(nuit ? '#2A2848' : '#B4B8C8', hz, 0.4)); R(gg, x, 100 - h, 20, 2, '#FFFFFF'); }
    // la tour de télévision, au loin
    motif(gg, 60, 20, 20, 80, (px, py) => { const y = py - 20, l = 1 + y * 0.1; return Math.abs(px - 70) < l && (Math.abs(px - 70) > l - 1.5 || y % 8 === 0) ? '#C0342A' : null; });
    // une grande sculpture de neige : un château aux toits arrondis
    const cx = 220;
    motif(gg, cx - 70, 30, 140, 112, (px, py) => {
      const x = px - cx, y = py - 30;
      const socle = y > 84 && Math.abs(x) < 70 - (y - 84) * -0.2, corps = y > 44 && Math.abs(x) < 50, tour = y > 14 && Math.abs(x) < 20, dome = (x / 22) ** 2 + ((y - 16) / 14) ** 2 < 1;
      const tours = y > 30 && (Math.abs(x - 40) < 8 || Math.abs(x + 40) < 8), pt = ((Math.abs(x) - 40) / 9) ** 2 + ((y - 30) / 8) ** 2 < 1;
      if (!(socle || corps || tour || dome || tours || pt)) return null;
      if (corps && y > 60 && y < 76 && (x + 60) % 14 < 5) return '#8EA8C8';
      return trame(['#FFFFFF', '#E8EEF4', '#C9D4E0', '#9CB0C8'], 0.2 + x / 140 + (hash(px, py) - 0.5) * 0.2, px, py);
    });
  },
};
/** Ce qui bouge dans chaque escale. */
const ANIME = {
  hakone: (g, t) => { const x = (t * 6) % (W + 60) - 30; R(g, x, 118, 16, 4, '#E8E4DC'); R(g, x + 4, 114, 6, 4, '#C0342A'); },
  matsushima: (g, t) => { const x = W - ((t * 7) % (W + 60)); R(g, x, 128, 20, 4, '#F4F0E8'); R(g, x + 6, 123, 8, 5, '#2C4A7E'); for (let k = 0; k < 4; k++) R(g, x + 22 + k * 4, 131 + (k % 2), 3, 1, '#FFFFFF'); },
  kumano: (g, t) => { for (let i = 0; i < 6; i++) R(g, 182 + i * 4, 12 + ((t * 40 + i * 13) % 86), 1, 4, '#FFFFFF'); },
  nara: (g, t) => {
    for (const [x, d] of [[90, 1], [130, -1], [320, 1]]) {
      const tete = t ? Math.round(Math.sin(t * 0.8 + x) * 1.5) : 0;
      R(g, x, 136, 16, 8, '#A8723E'); R(g, x + 2, 138, 2, 2, '#F4E4C0'); R(g, x + 8, 137, 2, 2, '#F4E4C0');
      for (const l of [1, 4, 11, 14]) R(g, x + l, 144, 1, 8, '#6E4A2A');
      const hx = d > 0 ? x + 14 : x - 4; R(g, hx, 128 + tete, 6, 8, '#A8723E'); R(g, hx + (d > 0 ? 5 : 0), 131 + tete, 2, 2, '#2F2A26'); R(g, hx + 1, 126 + tete, 1, 3, '#6E4A2A'); R(g, hx + 4, 126 + tete, 1, 3, '#6E4A2A');
      R(g, d > 0 ? x - 1 : x + 16, 136, 2, 3, '#FFFFFF');
    }
  },
  sapporo: (g, t) => { for (let i = 0; i < 30; i++) { const v = 8 + bruit(i) * 8; R(g, (bruit(i + 3) * W + Math.sin(t + i) * 8) % W, (bruit(i + 5) * 160 + t * v) % 160, bruit(i) > 0.6 ? 2 : 1, 1, '#FFFFFF'); } },
  miyajima: (g, t) => { for (let i = 0; i < 8; i++) R(g, 150 + ((i * 41 + t * 5) % 90), 120 + (i % 4) * 7, 6, 1, 'rgba(255,255,255,0.5)'); },
};
const SOL_DE = { kamakura: 'gravier', hakone: 'bois', nikko: 'pave', kyoto: 'pave', nara: 'herbe', osaka: 'pave', kanazawa: 'gravier', kumano: 'mousse', hiroshima: 'herbe', miyajima: 'sable', matsushima: 'bois', hakodate: 'herbe', sapporo: 'neige' };
/** Lanternes qui s'allument le soir, par escale : [x, y]. */
const LANTERNES = { kamakura: [[135, 128], [327, 128]], kanazawa: [[120, 91]], kyoto: [[60, 120], [324, 120]], hakone: [[110, 92]], miyajima: [[192, 70]], hakodate: [[192, 100]], sapporo: [[220, 100], [140, 140], [300, 140]], osaka: [[196, 60]], nara: [[220, 95]], nikko: [[192, 100]], kumano: [[302, 80]], hiroshima: [[120, 80]], matsushima: [[192, 120]] };
const lieuDe = (s) => (s.escale?.lieu && PAYSAGES[s.escale.lieu] ? s.escale.lieu : 'kamakura');
const escale = {
  ciel(g, s, t) {
    const { moment, saison } = normal(s), lieu = lieuDe(s);
    fondCiel(g, moment, 0, 0, W, 160); astres(g, moment, 0, 0, W, 80, t); nuages(g, moment, 0, 0, W, 60, t, 4, 2, 44);
    const c = enCache(`escale|${lieu}|${moment}|${saison}`, W, 160, (gg) => PAYSAGES[lieu](gg, moment, saison));
    if (c) g.drawImage(c, 0, 0);
    if (moment !== 'nuit' && lieu !== 'sapporo') oiseaux(g, 20, 20, W - 40, t);
    ANIME[lieu]?.(g, t);
    if (lieu !== 'sapporo') chute(g, saison, 0, 0, W, 160, t, 14);
  },
  fond(g, s) {
    const { saison } = normal(s), lieu = lieuDe(s), sol = saison === 'hiver' && lieu !== 'miyajima' ? 'neige' : SOL_DE[lieu];
    g.clearRect(0, 0, W, H);
    motif(g, 0, 152, W, H - 152, SOLS[sol]);
    motif(g, 0, 150, W, 4, (px, py) => trame(['#2F2A26', ombre(SOLS[sol](px, 160), 0.2)], (py - 150) / 4, px, py));
    // le chemin du retour : panneau de gare ou arrêt de la navette de l'aéroport
    const train = (s.escale?.par ?? 'train') === 'train';
    R(g, 14, 104, 3, 50, '#6E737E'); R(g, 44, 104, 3, 50, '#6E737E');
    R(g, 6, 96, 48, 18, train ? '#F4F6F8' : '#2C4A7E'); R(g, 6, 96, 48, 1, '#FFFFFF');
    if (train) { R(g, 6, 110, 48, 3, '#2E8A4A'); texte(g, 'EKI', 10, 101, '#2F2A26'); texte(g, '>', 46, 101, '#2E8A4A'); }
    else { texte(g, 'BUS', 10, 101, '#FFFFFF'); motif(g, 30, 98, 18, 10, (px, py) => { const lx = px - 30, ly = py - 98; return (ly < 7 && lx < 17 && lx > 0) ? (ly > 1 && ly < 4 && lx % 4 > 0 ? '#A8C0D0' : '#FFFFFF') : (ly === 8 && (lx === 3 || lx === 13)) ? '#FFFFFF' : null; }); }
    R(g, 8, 150, 44, 4, '#8C8478');
  },
  sol() {},
  eclairage(s, t) {
    const { moment } = normal(s), lieu = lieuDe(s), nuit = nuitOuSoir(moment), lampes = [];
    if (nuit) for (const [x, y] of LANTERNES[lieu] ?? []) lampes.push({ x, y, r: 64, c: BOUGIE, i: 0.8 });
    if (nuit) lampes.push({ x: 30, y: 100, r: 40, c: BLANC, i: 0.5 });
    if (lieu === 'sapporo' && nuit) lampes.push({ x: 220, y: 80, r: 120, c: [0.6, 0.75, 1], i: 0.5 });
    return { cle: `escale|${lieu}|${moment}`, def: { ambiant: AMBIANT_DEHORS[moment], lampes } };
  },
  reflets(g, s) {
    if (!nuitOuSoir(normal(s).moment)) return;
    for (const [x, y] of LANTERNES[lieuDe(s)] ?? []) halo(g, x, y, 12, '255,190,110', 0.4);
  },
};

// ═════════════════════════════════════════════ Les trajets ═════════════════════════════════════════════
/** Vue animée pendant un trajet (train, taxi, avion), sur tout le canvas ; `u` : avancement de 0 à 1. */
export function trajet(g, sens, moment, t) {
  const nuit = nuitOuSoir(moment);
  if (sens === 'train') {
    const F = { x: 52, y: 34, w: 280, h: 104 };
    fondCiel(g, moment, F.x, F.y, F.w, F.h);
    const loin = enCache(`trajet-loin|${moment}`, W * 2, 80, (gg) => relief(gg, 0, 0, W * 2, 80, 70, { hauteur: 34, freq: 0.9, graine: 2, couleur: mix(nuit ? '#24264A' : '#6E86A8', horizon(moment), 0.45) }));
    g.save(); g.beginPath(); g.rect(F.x, F.y, F.w, F.h); g.clip();
    if (loin) { const d = (t * 12) % (W * 2 - F.w); g.drawImage(loin, -d + F.x - 40, F.y + 10); }
    // champs et maisons, plus vite ; poteaux, très vite
    for (let i = 0; i < 12; i++) { const x = F.x + F.w - ((t * 90 + i * 70) % (F.w + 80)) + 40, y = F.y + 74; R(g, x, y - 12, 22, 12, i % 3 ? '#E8DCC0' : '#C9C2B5'); R(g, x - 2, y - 16, 26, 4, i % 2 ? '#3A3F4A' : '#8E4A16'); if (nuit) R(g, x + 8, y - 8, 4, 4, '#FFE0A0'); }
    motif(g, F.x, F.y + 74, F.w, 30, (px, py) => trame(nuit ? ['#24381A', '#14200E'] : ['#9DBB5E', '#6E9440', '#4B6E2E'], (py - F.y - 74) / 30, px, py));
    for (let i = 0; i < 4; i++) { const x = F.x + F.w - ((t * 400 + i * 110) % (F.w + 40)); R(g, x, F.y, 4, F.h, '#2F2A36'); }
    g.restore();
    // l'intérieur de la voiture : parois, fenêtre, sièges, poignées
    motif(g, 0, 0, W, H, (px, py) => (px >= F.x && px < F.x + F.w && py >= F.y && py < F.y + F.h ? null : py > 150 ? trame(['#4E72A8', '#2C4A7E', '#1E3458'], (py - 150) / 66, px, py) : trame(['#E8E4DC', '#D8D2C6'], py / 150, px, py)));
    R(g, F.x - 4, F.y - 4, F.w + 8, 4, '#A8ACB4'); R(g, F.x - 4, F.y + F.h, F.w + 8, 4, '#A8ACB4'); R(g, F.x - 4, F.y, 4, F.h, '#A8ACB4'); R(g, F.x + F.w, F.y, 4, F.h, '#A8ACB4');
    R(g, F.x + F.w / 2 - 1, F.y, 3, F.h, '#A8ACB4');
    R(g, 0, 10, W, 3, '#C9CDD4');
    for (let x = 30; x < W; x += 50) { const b = Math.round(Math.sin(t * 3 + x) * 2); R(g, x + b, 13, 1, 12, '#8C9098'); motif(g, x + b - 4, 24, 9, 9, (px, py) => { const d = Math.hypot(px - x - b, py - 28.5); return d < 4.5 && d > 2.8 ? '#F4F6F8' : null; }); }
    return;
  }
  if (sens === 'taxi') {
    // la nuit en ville, par le pare-brise : lignes de la route, réverbères, enseignes qui défilent
    degrade(g, 0, 0, W, 120, ['#0A0818', '#1E1446', '#3A1E5E']);
    for (let i = 0; i < 18; i++) { const x = bruit(i + 3) * W, h = 20 + bruit(i + 4) * 60; R(g, x, 120 - h, 16, h, '#141028'); for (let k = 0; k < 6; k++) if (hash(i, k) > 0.4) R(g, x + 2 + (k % 3) * 5, 120 - h + 4 + Math.floor(k / 3) * 8, 2, 3, ['#FFE0A0', '#4FD8E8', '#E8467C'][(i + k) % 3]); }
    motif(g, 0, 120, W, 96, (px, py) => { const ly = py - 120, l = ly * 4; return Math.abs(px - 192) < l / 2 + 8 ? trame(['#2A2A32', '#1A1A20'], ly / 96, px, py) : trame(['#3A3448', '#22202C'], ly / 96, px, py); });
    for (let k = 0; k < 6; k++) { const u = ((t * 1.6 + k / 6) % 1), y = 120 + u * u * 96, l = 2 + u * 10; R(g, 192 - l / 4, y, l / 2, 2 + u * 6, '#E8E4DC'); }
    for (let k = 0; k < 4; k++) for (const c of [-1, 1]) { const u = ((t * 1.2 + k / 4) % 1), x = 192 + c * (10 + u * u * 260), y = 120 - u * u * 90; R(g, x, y, 1 + u * 3, 90 * u * u + 2, '#5E5A70'); halo(g, x, y, 4 + u * 20, '255,220,150', 0.5); }
    // tableau de bord, compteur, rétroviseur
    motif(g, 0, 170, W, 46, (px, py) => (py < 174 ? '#3A3440' : trame(['#2A2430', '#1A1620'], (py - 170) / 46, px, py)));
    R(g, 280, 182, 60, 18, '#0E0C12'); texte(g, '730', 300, 188, '#60E080'); R(g, 284, 186, 10, 2, '#E8463C');
    R(g, 160, 0, 64, 14, '#2A2430'); R(g, 164, 2, 56, 9, '#5E6E8E');
    motif(g, 0, 0, W, H, (px, py) => (py < 8 || px < 10 || px > W - 11 ? '#14121A' : null));
    return;
  }
  // avion : le hublot, les nuages qui passent, le bout de l'aile
  degrade(g, 0, 0, W, H, ['#E8E4DC', '#D8D2C6', '#C9C2B5']);
  const cx = 192, cy = 104, rx = 64, ry = 78;
  g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.clip();
  degrade(g, cx - rx, cy - ry, rx * 2, ry * 2, nuit ? ['#06051A', '#141236', '#2A2858'] : ['#3E7EC4', '#6FA7DC', '#A8CCEC', '#E3EEEC']);
  if (nuit) for (let i = 0; i < 20; i++) R(g, cx - rx + bruit(i) * rx * 2, cy - ry + bruit(i + 1) * ry, 1, 1, '#FFFFFF');
  for (let i = 0; i < 7; i++) { const x = cx + rx - ((t * (30 + i * 12) + i * 60) % (rx * 2 + 120)) + 60, y = cy + 10 + (i % 3) * 22; g.fillStyle = nuit ? 'rgba(80,80,130,0.7)' : 'rgba(255,255,255,0.9)'; g.beginPath(); g.ellipse(x, y, 30 + i * 3, 8 + (i % 2) * 4, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = nuit ? '#4A4E66' : '#C9CDD4'; g.beginPath(); g.moveTo(cx - rx, cy + 30); g.lineTo(cx + 20, cy + 50); g.lineTo(cx + 30, cy + 58); g.lineTo(cx - rx, cy + 58); g.fill();
  if (nuit && Math.sin(t * 8) > 0.5) R(g, cx + 22, cy + 50, 3, 3, '#E8463C');
  g.restore();
  g.strokeStyle = '#A8A49A'; g.lineWidth = 6; g.beginPath(); g.ellipse(cx, cy, rx + 3, ry + 3, 0, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#F4F0E8'; g.lineWidth = 2; g.beginPath(); g.ellipse(cx, cy, rx + 7, ry + 7, 0, 0, Math.PI * 2); g.stroke();
}

export const VOYAGES = Object.freeze({ gare, aeroport, escale });
export const LIEUX_ESCALE = Object.freeze(Object.keys(PAYSAGES));
