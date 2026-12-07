// KOTONOHA 2 · la météo de la maison et du quartier : elle change au hasard, par tranches de trois heures (le même temps pour
// tout le monde à la même heure), selon la saison : beau temps, nuages, brume, pluie, orage, typhon (fin d'été, automne),
// canicule (été), neige (hiver) ; en juin, la saison des pluies (梅雨, tsuyu). Dehors, elle se voit (pluie, flocons, bancs de
// brume, chaleur qui tremble) ; dedans, la lumière baisse et les éclairs passent par les fenêtres. Aucun flash rapide : un
// éclair monte en une demi-seconde et s'éteint lentement ; en mouvement réduit, les éclairs ne s'allument pas.

export const METEOS = Object.freeze(['beau', 'nuages', 'brume', 'pluie', 'orage', 'typhon', 'canicule', 'neige']);
export const LIBELLES = Object.freeze({
  beau: ['晴れ', 'beau temps'], nuages: ['曇り', 'nuageux'], brume: ['霧', 'brume'], pluie: ['雨', 'pluie'],
  orage: ['雷雨', 'orage'], typhon: ['台風', 'typhon'], canicule: ['猛暑', 'canicule'], neige: ['雪', 'neige'],
});
/** Les lieux à ciel ouvert (les autres sont des intérieurs). */
export const DEHORS = new Set(['jardin', 'toit', 'rue', 'foret', 'onsen', 'port', 'escale']);
const POIDS = {
  printemps: { beau: 4, nuages: 3, brume: 2, pluie: 3, orage: 0.8 },
  ete: { beau: 4, nuages: 2, brume: 0.8, pluie: 2, orage: 1.6, canicule: 3, typhon: 0.5 },
  automne: { beau: 4, nuages: 3, brume: 2, pluie: 2, orage: 0.5, typhon: 0.8 },
  hiver: { beau: 4, nuages: 3, brume: 1, pluie: 1, neige: 3 },
};
const h32 = (n) => { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); n = Math.imul(n ^ (n >>> 12), 0x297a2d39); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };

/** Le temps qu'il fait à l'instant `t` (ms), pour la saison donnée ; `force` (dataset.meteo) l'impose (réglages, tests). */
export function meteoDe(t, saison, force = null) {
  if (force && METEOS.includes(force)) return force;
  const d = new Date(t), bloc = Math.floor(d.getHours() / 3);
  const graine = ((d.getFullYear() * 13 + d.getMonth()) * 32 + d.getDate()) * 8 + bloc;
  const p = { ...(POIDS[saison] ?? POIDS.printemps) };
  if (d.getMonth() === 5) p.pluie = (p.pluie ?? 0) * 3; // juin : la saison des pluies
  if (bloc >= 1 && bloc <= 2) p.brume = (p.brume ?? 0) * 2; // la brume du petit matin
  const total = Object.values(p).reduce((a, b) => a + b, 0);
  let r = h32(graine) * total;
  for (const [m, w] of Object.entries(p)) { r -= w; if (r < 0) return m; }
  return 'beau';
}
/** « 雨 · pluie » */
export const texteMeteo = (m) => (LIBELLES[m] ? `${LIBELLES[m][0]} · ${LIBELLES[m][1]}` : '');

const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
/** Un éclair : 0 la plupart du temps ; une lueur qui monte en 0,5 s et s'éteint en 1,8 s, toutes les 19 à 31 s. */
export function eclair(t) {
  if (!t) return 0;
  const cycle = Math.floor(t / 25), debut = cycle * 25 + h32(cycle + 7) * 12, d = t - debut;
  if (d < 0 || d > 2.3) return 0;
  return d < 0.5 ? d / 0.5 : 1 - (d - 0.5) / 1.8;
}

/** Par-dessus la pièce, sous le voile de l'enquête. `s.meteo`, `s.piece`, `s.moment` ; `t` : secondes (0 en mouvement réduit). */
export function dessinerMeteo(g, s, t, W, H) {
  const m = s.meteo; if (!m || m === 'beau') return;
  const dehors = DEHORS.has(s.piece), nuit = s.moment === 'nuit' || s.moment === 'soir', tt = t || 0;
  g.save();
  const voile = (c, a) => { g.globalAlpha = a; R(g, 0, 0, W, H, c); g.globalAlpha = 1; };
  const sombre = { nuages: 0.1, brume: 0.04, pluie: 0.16, orage: 0.26, typhon: 0.32, neige: 0.06 }[m] ?? 0;
  if (sombre) voile(nuit ? '#05060E' : '#2A3040', sombre * (dehors ? 1 : 0.5));
  if (m === 'canicule' && !nuit) voile('#FF9A3A', dehors ? 0.13 : 0.06);
  if (!dehors) { // dedans : seulement la lumière, et la lueur des éclairs
    if (m === 'orage' || m === 'typhon') { const e = eclair(tt); if (e) voile('#DCE4FF', 0.14 * e); }
    g.restore(); return;
  }
  if (m === 'brume') {
    for (let i = 0; i < 6; i++) {
      const y = 60 + i * 24, x = ((tt * (3 + i) + i * 90) % (W + 200)) - 200;
      g.globalAlpha = 0.16 + (i % 3) * 0.05; g.fillStyle = nuit ? '#8890A8' : '#EEF0F2';
      g.beginPath(); g.ellipse(x + 100, y, 160, 9 + (i % 2) * 5, 0, 0, Math.PI * 2); g.fill();
    }
    g.globalAlpha = 1; voile(nuit ? '#6A7088' : '#E4E8EC', 0.18);
  }
  if (m === 'pluie' || m === 'orage' || m === 'typhon') {
    const n = m === 'pluie' ? 110 : m === 'orage' ? 160 : 220, pente = m === 'typhon' ? 7 : m === 'orage' ? 2 : 1, vit = m === 'typhon' ? 320 : 240;
    g.globalAlpha = nuit ? 0.45 : 0.55; g.strokeStyle = nuit ? '#8E9AB8' : '#C8D4E4'; g.lineWidth = 1; g.beginPath();
    for (let i = 0; i < n; i++) {
      const x = (h32(i) * (W + 80) + tt * pente * 30) % (W + 80) - 40, y = (h32(i + 999) * H + tt * vit * (0.8 + h32(i + 5) * 0.4)) % H;
      g.moveTo(Math.round(x) + 0.5, Math.round(y)); g.lineTo(Math.round(x - pente) + 0.5, Math.round(y + 6));
    }
    g.stroke();
    // les éclaboussures au sol
    g.globalAlpha = 0.5; for (let i = 0; i < n / 5; i++) { const k = Math.floor(tt * 6 + i * 3.7); const x = h32(k * 31 + i) * W, y = 150 + h32(k * 17 + i) * 60; R(g, x - 1, y, 3, 1, nuit ? '#8E9AB8' : '#E0E8F0'); }
    g.globalAlpha = 1;
    if (m === 'typhon') { // les feuilles et les débris qui filent
      for (let i = 0; i < 14; i++) { const x = W - ((tt * (160 + i * 9) + i * 60) % (W + 40)), y = 30 + h32(i) * 150 + Math.sin(tt * 3 + i) * 8; R(g, x, y, 3, 2, ['#6E9440', '#B8865A', '#E8DCC0'][i % 3]); }
    }
    if (m !== 'pluie') { const e = eclair(tt); if (e) voile('#DCE4FF', 0.28 * e); }
  }
  if (m === 'neige') {
    g.fillStyle = '#FAFAFF';
    for (let i = 0; i < 90; i++) { const x = (h32(i) * W + Math.sin(tt * 0.8 + i) * 6 + tt * 4) % W, y = (h32(i + 400) * H + tt * (14 + h32(i + 9) * 12)) % H, gros = i % 4 === 0 ? 2 : 1; g.globalAlpha = 0.85; g.fillRect(Math.round(x), Math.round(y), gros, gros); }
    g.globalAlpha = 1;
  }
  if (m === 'canicule' && !nuit) { // l'air qui tremble au-dessus du sol
    g.globalAlpha = 0.1; for (let i = 0; i < 8; i++) { const y = 150 + i * 7; for (let x = 0; x < W; x += 6) R(g, x, y + Math.round(Math.sin(x / 14 + tt * 1.5 + i) * 1.5), 4, 1, '#FFF4D8'); }
    g.globalAlpha = 1;
  }
  g.restore();
}

// ——— le ciel : peint juste après le ciel de la pièce, il se voit dehors et par les fenêtres ———
let COUVERT = false;
/** Le ciel est-il couvert (pas de soleil, pas de rayons) ? */
export const couvert = () => COUVERT;
const GRIS = { nuages: [0.45, '#9AA2AE', '#3A3E50'], brume: [0.6, '#DDE2E6', '#5A6078'], pluie: [0.72, '#7E8898', '#22263A'], orage: [0.85, '#4E5668', '#14161F'],
  typhon: [0.9, '#424A5A', '#101218'], neige: [0.65, '#C8CED8', '#3A4058'] };
export function cielMeteo(g, s, t, W, H) {
  const m = s.meteo, c = GRIS[m]; COUVERT = !!c && m !== 'nuages';
  if (!c) return;
  const nuit = s.moment === 'nuit' || s.moment === 'soir', tt = t || 0;
  g.save(); g.globalAlpha = c[0]; g.fillStyle = nuit ? c[2] : c[1]; g.fillRect(0, 0, W, H);
  // la couche de nuages, en bandes qui passent lentement
  g.globalAlpha = c[0] * 0.35; g.fillStyle = nuit ? '#0A0C14' : '#FFFFFF';
  for (let i = 0; i < 5; i++) { const x = ((tt * (2 + i) + i * 140) % (W + 240)) - 240; g.beginPath(); g.ellipse(x + 120, 20 + i * 22, 130, 8 + (i % 2) * 4, 0, 0, Math.PI * 2); g.fill(); }
  if (m === 'pluie' || m === 'orage' || m === 'typhon') { // la pluie au loin, derrière les vitres
    g.globalAlpha = 0.35; g.strokeStyle = nuit ? '#6E7A98' : '#E4EAF2'; g.lineWidth = 1; g.beginPath();
    const p = m === 'typhon' ? 6 : 1;
    for (let i = 0; i < 140; i++) { const x = (h32(i + 50) * (W + 40) + tt * p * 30) % (W + 40) - 20, y = (h32(i + 77) * H + tt * 200) % H; g.moveTo(Math.round(x) + 0.5, Math.round(y)); g.lineTo(Math.round(x - p) + 0.5, Math.round(y + 5)); }
    g.stroke();
  }
  if (m === 'neige') { g.globalAlpha = 0.8; g.fillStyle = '#FAFAFF'; for (let i = 0; i < 80; i++) g.fillRect(Math.round((h32(i + 3) * W + tt * 3) % W), Math.round((h32(i + 600) * H + tt * 12) % H), 1, 1); }
  g.restore();
}
