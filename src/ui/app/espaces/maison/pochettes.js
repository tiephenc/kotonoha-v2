// KOTONOHA 2 · pochettes des DVD et couvertures des livres de la maison : des affiches « alternatives » en pixel art
// (96 × 136 pixels). Ce ne sont PAS les affiches ni les couvertures des éditeurs (œuvres protégées, et le site n'utilise que
// des images originales) : chaque pochette est une composition originale qui évoque l'œuvre par un lieu, une lumière, un
// objet (la pluie sur un arrêt de bus, un bol fumant, une comète…), sans aucun personnage des œuvres. Le titre, le nom de
// l'auteur et l'année s'écrivent par-dessus en texte (lisible et accessible) ; le bas de l'image est assombri pour eux.
// Le dessin n'utilise que fillRect : pixels nets, dégradés tramés (matrice de Bayer), hasard à graine (image stable).

export const PL = 96, PH = 136;

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
const hacher = (s) => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.codePointAt(0), 16777619); return h >>> 0; };
function alea(graine) {
  let a = graine >>> 0 || 1;
  return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Le pinceau : primitives en pixels, toujours bornées au cadre. */
function pinceau(g, graine) {
  const rnd = alea(graine);
  const r = (x, y, w, h, c) => {
    const x0 = Math.max(0, Math.round(x)), y0 = Math.max(0, Math.round(y)), x1 = Math.min(PL, Math.round(x + w)), y1 = Math.min(PH, Math.round(y + h));
    if (x1 > x0 && y1 > y0) { g.fillStyle = c; g.fillRect(x0, y0, x1 - x0, y1 - y0); }
  };
  const px = (x, y, c) => r(x, y, 1, 1, c);
  const entre = (a, b) => a + rnd() * (b - a);
  const P = {
    rnd, r, px, entre,
    /** Dégradé vertical tramé entre plusieurs couleurs. */
    degrade(stops, y0 = 0, y1 = PH, x0 = 0, x1 = PL) {
      const n = stops.length, H = Math.max(1, y1 - y0 - 1);
      for (let y = y0; y < y1; y++) {
        const t = ((y - y0) / H) * (n - 1), i = Math.min(n - 2, Math.floor(t)), f = t - i;
        r(x0, y, x1 - x0, 1, stops[i]);
        if (f > 1 / 17) for (let x = x0; x < x1; x++) if (BAYER[(y % 4) * 4 + (x % 4)] < f * 16) px(x, y, stops[i + 1]);
      }
    },
    disque(cx, cy, rad, c) { for (let dy = -rad; dy <= rad; dy++) { const w = Math.floor(Math.sqrt(rad * rad - dy * dy)); r(cx - w, cy + dy, 2 * w + 1, 1, c); } },
    ellipse(cx, cy, rx, ry, c) { for (let dy = -ry; dy <= ry; dy++) { const w = Math.floor(rx * Math.sqrt(Math.max(0, 1 - (dy * dy) / (ry * ry)))); r(cx - w, cy + dy, 2 * w + 1, 1, c); } },
    /** Halo tramé autour d'une lumière. */
    halo(cx, cy, rad, c, force = 0.7) {
      for (let dy = -rad; dy <= rad; dy++) for (let dx = -rad; dx <= rad; dx++) {
        const d = Math.sqrt(dx * dx + dy * dy) / rad, x = Math.round(cx + dx), y = Math.round(cy + dy);
        if (d < 1 && x >= 0 && y >= 0 && BAYER[((y & 3) * 4) + (x & 3)] < (1 - d) * 16 * force) px(x, y, c);
      }
    },
    /** Ligne de crête (montagnes, collines, toits) remplie jusqu'en bas (ou jusqu'à y1). */
    crete(y0, amp, freq, c, y1 = PH) {
      const p = [entre(0, 6), entre(0, 6), entre(0, 6)];
      for (let x = 0; x < PL; x++) { const y = y0 + amp * (Math.sin(x * freq + p[0]) * 0.6 + Math.sin(x * freq * 2.3 + p[1]) * 0.3 + Math.sin(x * freq * 5.1 + p[2]) * 0.1); r(x, y, 1, y1 - y, c); }
    },
    sapin(x, base, H, c) { for (let k = 0; k < H; k++) { const w = Math.floor(k * 0.42) - (k % 4 === 0 && k > 3 ? 1 : 0); r(x - w, base - H + k, 2 * w + 1, 1, c); } r(x, base, 1, 2, c); },
    foret(base, n, h0, h1, c) { for (let i = 0; i < n; i++) P.sapin(Math.round(entre(-4, PL + 4)), base + Math.round(entre(-2, 3)), Math.round(entre(h0, h1)), c); },
    /** Une ville en silhouette, fenêtres allumées. */
    ville(base, hMax, c, lum, densite = 0.25, hMin = 6) {
      let x = -2;
      while (x < PL) {
        const w = Math.round(entre(5, 12)), H = Math.round(entre(hMin, hMax));
        r(x, base - H, w, H + 1, c);
        if (rnd() < 0.3) r(x + Math.floor(w / 2), base - H - 3, 1, 3, c);
        for (let yy = base - H + 2; yy < base - 1; yy += 3) for (let xx = x + 1; xx < x + w - 1; xx += 2) if (rnd() < densite) px(xx, yy, lum);
        x += w + (rnd() < 0.25 ? 1 : 0);
      }
    },
    pluie(n, c, long = 6, y1 = PH) { for (let i = 0; i < n; i++) { const x = entre(0, PL), y = entre(-4, y1); for (let k = 0; k < long; k++) px(x - k * 0.35, y + k, c); } },
    neige(n, c, y1 = PH) { for (let i = 0; i < n; i++) { const x = entre(0, PL), y = entre(0, y1); if (rnd() < 0.25) r(x, y, 2, 2, c); else px(x, y, c); } },
    etoiles(n, y1, c = '#F2EEE6') {
      for (let i = 0; i < n; i++) {
        const x = Math.round(entre(1, PL - 2)), y = Math.round(entre(1, y1)), pale = 'rgba(242,238,230,0.5)';
        if (rnd() < 0.12) { px(x, y, c); px(x - 1, y, pale); px(x + 1, y, pale); px(x, y - 1, pale); px(x, y + 1, pale); }
        else px(x, y, rnd() < 0.5 ? c : pale);
      }
    },
    /** Une étendue d'eau : bandes, éclats de lumière. */
    eau(y0, y1, c1, c2, eclat) {
      for (let y = y0; y < y1; y++) r(0, y, PL, 1, (y - y0) % 3 === 0 ? c2 : c1);
      for (let i = 0; i < (y1 - y0) * 2; i++) r(entre(0, PL), Math.round(entre(y0, y1)), Math.round(entre(2, 7)), 1, eclat);
    },
    /** Reflet vertical d'une lumière sur l'eau. */
    reflet(x, y0, y1, w, c) { for (let y = y0; y < y1; y += 2) { const ww = Math.max(1, Math.round(w * (1 - (y - y0) / (y1 - y0)) + entre(-1, 2))); r(x - ww / 2 + entre(-1, 1), y, ww, 1, c); } },
    feu(cx, cy, rad, c, c2) { for (let a = 0; a < 16; a++) { const ang = (a / 16) * Math.PI * 2; for (let k = 2; k <= rad; k += 2) px(cx + Math.cos(ang) * k, cy + Math.sin(ang) * k, k > rad - 3 ? c2 : c); } P.halo(cx, cy, rad + 2, c, 0.25); },
    nuage(x, y, w, c, ombre) { P.ellipse(x, y, w, Math.max(2, Math.round(w / 3)), c); P.ellipse(x - w / 2, y + 1, Math.round(w / 2), Math.max(2, Math.round(w / 4)), c); P.ellipse(x + w / 2, y + 1, Math.round(w / 2), Math.max(2, Math.round(w / 4)), c); r(x - w, y + Math.round(w / 4), 2 * w, 1, ombre); },
    petales(n, couleurs, y1 = PH) { for (let i = 0; i < n; i++) { const x = entre(0, PL), y = entre(0, y1), c = couleurs[i % couleurs.length]; r(x, y, 2, 1, c); px(x + 1, y + 1, c); } },
    lanterne(x, y, c = '#D9584F', lum = '#F2C35B') { P.halo(x + 3, y + 5, 12, lum, 0.45); r(x + 1, y, 4, 1, '#2A2420'); r(x, y + 1, 6, 8, c); r(x + 1, y + 2, 4, 6, lum); r(x, y + 4, 6, 1, c); r(x + 1, y + 9, 4, 1, '#2A2420'); },
    /** Grain de pellicule, bords assombris et bas d'affiche foncé pour le titre : la touche « affiche ». */
    finition(sombre = 'rgba(10,8,20,0.12)') {
      for (let i = 0; i < 520; i++) px(entre(0, PL), entre(0, PH), rnd() < 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.09)');
      for (let k = 0; k < 5; k++) { r(k, 0, 1, PH, sombre); r(PL - 1 - k, 0, 1, PH, sombre); r(0, k, PL, 1, sombre); }
      const y0 = Math.round(PH * 0.72);
      for (let y = y0; y < PH; y++) r(0, y, PL, 1, `rgba(12,9,22,${(0.08 + ((y - y0) / (PH - y0)) * 0.62).toFixed(2)})`);
    },
  };
  return P;
}

/** Les compositions : chacune peint une scène originale sur toute la pochette. */
const MOTIFS = {
  pluie(P) { // la nuit sous la pluie dans la campagne : un grand camphrier, un arrêt de bus, un parapluie jaune posé
    P.degrade(['#0B1512', '#122019', '#182B21', '#1F3628'], 0, 104);
    P.foret(96, 26, 20, 40, '#0F1C16');
    P.r(4, 30, 16, 76, '#161009'); P.r(8, 30, 4, 76, '#20170E'); P.r(18, 80, 10, 4, '#161009');
    for (const [x, y, rr, c] of [[12, 26, 24, '#0E1A13'], [36, 14, 20, '#11201A'], [0, 50, 18, '#0E1A13'], [30, 36, 14, '#132219'], [58, 8, 14, '#0F1C16']]) P.disque(x, y, rr, c);
    for (let i = 0; i < 160; i++) P.px(P.entre(0, 66), P.entre(0, 58), P.rnd() < 0.5 ? '#1E3A2A' : '#264A34');
    P.r(0, 104, PL, 32, '#24201C'); P.r(0, 104, PL, 1, '#3A332C');
    P.halo(66, 44, 26, '#F2C35B', 0.5); P.r(64, 40, 5, 3, '#F7E2A0'); P.r(65, 43, 3, 1, '#B8862B');
    P.r(72, 58, 2, 48, '#7A7E86'); P.disque(73, 56, 6, '#D8D0BC'); P.disque(73, 56, 4, '#2C4A7E'); P.r(71, 55, 5, 2, '#D8D0BC');
    P.ellipse(46, 116, 24, 3, '#2E3A44'); P.reflet(66, 113, 122, 5, 'rgba(242,195,91,0.55)');
    for (let dy = 0; dy < 7; dy++) { const w = 12 - Math.floor(((6 - dy) * (6 - dy)) / 4); P.r(40 - w, 92 + dy, 2 * w + 1, 1, dy < 5 ? '#E9C46A' : '#B8862B'); }
    P.r(40, 99, 1, 7, '#4A3B30'); P.r(38, 106, 3, 1, '#4A3B30');
    P.pluie(170, 'rgba(168,208,220,0.45)', 7, 112);
    for (let i = 0; i < 30; i++) P.px(P.entre(0, PL), P.entre(105, 128), 'rgba(168,208,220,0.6)');
    P.finition();
  },
  mer(P) { // le soir au bord de la mer intérieure : deux silhouettes sur la digue, un phare, le soleil bas
    P.degrade(['#F2C9A0', '#EBAF84', '#D88E6E', '#9C6A76'], 0, 72);
    P.disque(30, 62, 11, '#F7E2B0'); P.halo(30, 62, 22, '#F7E2B0', 0.4);
    for (const [x, y, w] of [[70, 16, 14], [20, 26, 10], [56, 36, 8]]) P.nuage(x, y, w, '#F0D0B4', '#D4A088');
    P.crete(66, 4, 0.08, '#6E5A6A', 74);
    P.eau(72, 108, '#5E7A94', '#6E8CA8', 'rgba(247,226,176,0.45)'); P.reflet(30, 74, 106, 12, 'rgba(247,226,176,0.7)');
    P.r(80, 48, 4, 24, '#F2EEE6'); P.r(80, 52, 4, 2, '#A3302A'); P.r(80, 60, 4, 2, '#A3302A'); P.r(79, 46, 6, 2, '#3A3028'); P.halo(82, 47, 8, '#F7E2B0', 0.5);
    P.r(0, 106, PL, 30, '#5A4A40'); P.r(0, 106, PL, 2, '#8D7A5A'); for (let x = 0; x < PL; x += 8) P.r(x, 108, 1, 28, '#4A3B32');
    P.r(32, 96, 6, 10, '#2A2420'); P.disque(35, 93, 3, '#2A2420'); P.r(42, 98, 6, 8, '#3A3028'); P.disque(45, 95, 3, '#3A3028');
    P.finition();
  },
  cerisiers(P) { // un cerisier en fleurs au-dessus d'une petite échoppe à dorayaki, rideau bleu, vapeur
    P.degrade(['#F7E8EA', '#F2D8DC', '#EAC6CE', '#E0B4BE'], 0, 90);
    P.r(68, 20, 4, 70, '#5A3A26'); P.r(56, 40, 14, 2, '#5A3A26'); P.r(70, 30, 18, 2, '#5A3A26');
    for (let i = 0; i < 70; i++) P.disque(Math.round(P.entre(30, 100)), Math.round(P.entre(-4, 46)), Math.round(P.entre(3, 7)), ['#E8A0A8', '#F2C9D0', '#D98894', '#F7DCE0'][i % 4]);
    P.r(6, 58, 52, 34, '#8D5A3B'); P.r(6, 58, 52, 3, '#A87048'); P.r(2, 52, 60, 7, '#4A3B30'); P.r(2, 52, 60, 2, '#6B5040');
    for (let x = 8; x < 58; x += 10) { P.r(x, 61, 9, 12, '#2C4A7E'); P.r(x, 61, 9, 2, '#3A5C94'); } P.r(28, 64, 8, 5, '#F2EEE6');
    P.r(10, 78, 44, 3, '#C9A06A'); for (const x of [14, 24, 34, 44]) { P.ellipse(x + 3, 76, 4, 2, '#B8762B'); P.r(x, 76, 7, 1, '#6B3A1E'); }
    for (let k = 0; k < 4; k++) P.halo(20 + k * 8, 60 - k * 6, 5, 'rgba(255,255,255,0.8)', 0.4);
    P.r(0, 92, PL, 44, '#C9B8A0'); for (let x = 0; x < PL; x += 6) P.r(x, 92, 1, 44, '#B8A68C');
    P.petales(90, ['#E8A0A8', '#F7DCE0', '#D98894']);
    P.finition();
  },
  hanabi(P) { // les feux d'artifice d'été au-dessus des toits serrés d'un quartier modeste
    P.degrade(['#07060F', '#0E0B1C', '#1A1633', '#2A2444'], 0, 100);
    P.etoiles(50, 60);
    P.feu(26, 30, 16, '#E8703A', '#F7C47A'); P.feu(66, 20, 18, '#E9C46A', '#F7F0E0'); P.feu(54, 50, 11, '#E8467C', '#F7B0C8'); P.feu(84, 44, 8, '#7FA7C9', '#F2EEE6');
    P.ville(104, 28, '#0E0B16', '#E9C46A', 0.18, 10);
    for (let x = 0; x < PL; x += 12) P.r(x, 82 + (x % 5), 12, 2, '#1E1A26');
    P.r(0, 104, PL, 32, '#0A0810'); for (let i = 0; i < 14; i++) P.lanterne(Math.round(P.entre(2, 88)), Math.round(P.entre(106, 116)), '#A3302A', '#F2C35B');
    P.finition();
  },
  noren(P) { // une ruelle la nuit : la lanterne rouge et le rideau d'un petit restaurant ouvert de minuit à l'aube
    P.degrade(['#0A0A14', '#12121E', '#1A1826'], 0, PH);
    P.r(0, 0, 18, 110, '#16141E'); P.r(78, 0, 18, 110, '#1A1822'); for (let y = 6; y < 100; y += 9) { P.r(2, y, 4, 5, '#3A3448'); P.r(86, y + 3, 5, 4, '#F2C35B'); }
    P.r(24, 30, 48, 74, '#2A2018'); P.r(24, 30, 48, 3, '#3A2E22');
    P.halo(48, 70, 30, '#F2C35B', 0.35); P.r(30, 50, 36, 54, '#E8B860'); P.r(30, 50, 36, 54, 'rgba(255,240,200,0.25)');
    for (let x = 30; x < 66; x += 9) { P.r(x, 44, 8, 22, '#A3302A'); P.r(x, 44, 8, 2, '#C4443A'); } P.r(44, 50, 8, 8, '#F7F0E0'); P.r(46, 52, 4, 4, '#A3302A');
    P.lanterne(14, 36, '#C4372E', '#F7C46A'); P.lanterne(72, 36, '#C4372E', '#F7C46A');
    P.r(0, 104, PL, 32, '#141420'); P.reflet(48, 106, 132, 18, 'rgba(242,195,91,0.35)'); P.reflet(17, 106, 126, 5, 'rgba(217,88,79,0.4)'); P.reflet(75, 106, 126, 5, 'rgba(217,88,79,0.4)');
    P.pluie(60, 'rgba(168,208,220,0.25)', 5, 104);
    P.finition();
  },
  bol(P) { // au comptoir : un grand bol fumant, des baguettes, la lumière chaude du midi
    P.degrade(['#3A2A20', '#4A3426', '#5A3E2C'], 0, 80);
    for (let x = 4; x < PL; x += 14) { P.r(x, 8, 10, 30, '#6B4A32'); P.r(x + 1, 9, 8, 28, '#E9D8B0'); P.r(x + 1, 22, 8, 1, '#6B4A32'); }
    P.halo(48, 30, 40, '#F2C35B', 0.25);
    P.r(0, 80, PL, 56, '#8D5A3B'); P.r(0, 80, PL, 3, '#A87048'); for (let x = 0; x < PL; x += 7) P.r(x, 84, 5, 1, '#7A4A30');
    P.ellipse(48, 84, 30, 7, '#E8E0D0'); P.ellipse(48, 84, 27, 5, '#C47A3A'); P.ellipse(48, 84, 25, 4, '#D89040');
    for (let x = 28; x < 68; x += 3) P.r(x, 83 + (x % 2), 2, 1, '#F2E0A0');
    P.disque(40, 83, 4, '#F2EEE6'); P.disque(40, 83, 2, '#E9C46A'); P.r(54, 81, 8, 4, '#C46A78'); P.r(55, 82, 6, 2, '#E8A0A8'); P.r(30, 82, 6, 2, '#606C38');
    for (let dy = 0; dy < 20; dy++) { const w = Math.round(26 - (dy * dy) / 22); P.r(48 - w, 92 + dy, 2 * w, 1, dy % 5 === 0 ? '#2A2420' : '#3A3028'); }
    P.r(58, 60, 34, 2, '#C9A06A'); P.r(60, 64, 32, 2, '#B8904E');
    for (let k = 0; k < 3; k++) for (let y = 40; y < 76; y += 2) P.px(36 + k * 10 + Math.round(Math.sin(y / 4 + k) * 3), y, 'rgba(255,255,255,0.5)');
    P.finition();
  },
  enfance(P) { // un ciel d'été sur une petite ville de province : école, cartable rouge, nuages
    P.degrade(['#5FA8E0', '#7FBDE8', '#A8D4F0', '#D0E8F4'], 0, 80);
    P.nuage(24, 18, 14, '#F7F7F2', '#D8E4EC'); P.nuage(72, 30, 12, '#F7F7F2', '#D8E4EC'); P.nuage(50, 8, 8, '#F7F7F2', '#D8E4EC');
    P.crete(70, 5, 0.06, '#7FA088', 90); P.crete(78, 3, 0.1, '#6A8C70', 90);
    P.r(10, 60, 52, 30, '#F2EEE6'); P.r(10, 58, 52, 3, '#C9BFA8'); for (let x = 14; x < 60; x += 8) for (const y of [64, 74]) { P.r(x, y, 5, 6, '#7FA7C9'); P.r(x, y, 5, 1, '#5A7A94'); }
    P.r(32, 50, 8, 10, '#F2EEE6'); P.disque(36, 54, 3, '#E9E2CF'); P.r(36, 52, 1, 3, '#2A2420');
    P.r(0, 90, PL, 46, '#D8C8A0'); P.r(0, 90, PL, 2, '#C0AE84'); for (let i = 0; i < 40; i++) P.px(P.entre(0, PL), P.entre(92, 136), '#B8A478');
    P.r(66, 92, 18, 18, '#E8463C'); P.r(66, 92, 18, 5, '#C4302A'); P.r(68, 100, 14, 1, '#A3302A'); P.r(73, 97, 4, 3, '#E9C46A'); P.r(64, 96, 2, 10, '#C4302A'); P.r(84, 96, 2, 10, '#C4302A');
    for (const [x, y] of [[20, 40], [84, 48]]) { P.r(x, y, 3, 1, '#2A2420'); P.px(x + 1, y - 1, '#2A2420'); }
    P.finition('rgba(10,8,20,0.06)');
  },
  vapeur(P) { // au crépuscule, une grande maison de bains aux fenêtres rouges, un pont, la vapeur, l'eau
    P.degrade(['#2A1E44', '#5A2E5A', '#A8486A', '#E0806A'], 0, 76);
    P.etoiles(18, 30);
    P.r(22, 22, 52, 56, '#3A1A1E'); P.r(18, 20, 60, 4, '#1E1014'); P.r(26, 10, 44, 12, '#2A1418'); P.r(22, 8, 52, 3, '#1E1014'); P.r(36, 0, 24, 10, '#2A1418'); P.r(32, 0, 32, 2, '#1E1014');
    for (let y = 28; y < 74; y += 8) for (let x = 26; x < 72; x += 6) P.r(x, y, 4, 5, P.rnd() < 0.8 ? '#F2A040' : '#C45A2A');
    P.r(46, 2, 4, 6, '#F2A040'); P.r(40, 13, 16, 6, '#F2A040');
    P.halo(48, 50, 40, '#F2A040', 0.18);
    P.r(64, 0, 4, 14, '#4A2A2A'); for (let y = 0; y < 22; y += 2) P.px(66 + Math.round(Math.sin(y / 3) * 2), y, 'rgba(255,255,255,0.5)');
    P.eau(78, PH, '#2A2A4A', '#34345A', 'rgba(242,160,64,0.35)'); P.reflet(48, 80, 126, 30, 'rgba(242,160,64,0.3)');
    P.r(0, 88, 60, 4, '#6B2A26'); P.r(0, 86, 60, 2, '#A3302A'); for (let x = 2; x < 60; x += 8) P.r(x, 80, 2, 8, '#A3302A');
    for (let i = 0; i < 6; i++) P.lanterne(4 + i * 10, 76, '#C4372E', '#F7C46A');
    for (let k = 0; k < 5; k++) P.halo(Math.round(P.entre(10, 86)), Math.round(P.entre(60, 80)), 8, 'rgba(255,255,255,0.7)', 0.35);
    P.finition();
  },
  champ(P) { // une ville portuaire vue des collines, la baie, des navires, un champ de fleurs, un ciel immense
    P.degrade(['#7FA8C8', '#A0C0D4', '#D0DCD8', '#E8E0C8'], 0, 70);
    P.nuage(70, 16, 16, '#F7F2E8', '#D8D4C8'); P.nuage(20, 30, 10, '#F7F2E8', '#D8D4C8');
    P.crete(52, 8, 0.05, '#7C8E8C', 72); P.eau(62, 80, '#5E7E96', '#6E90A8', 'rgba(247,242,232,0.5)');
    for (const [x, w] of [[20, 18], [60, 26]]) { P.r(x, 64, w, 3, '#4A4E58'); P.r(x + 4, 60, 4, 4, '#4A4E58'); P.r(x + w - 8, 61, 2, 3, '#4A4E58'); }
    P.ville(82, 8, '#8C7E70', '#E9E2CF', 0.1, 3);
    P.crete(86, 6, 0.07, '#7A8A4A', PH); P.crete(98, 6, 0.05, '#606C38', PH);
    for (let i = 0; i < 160; i++) { const x = P.entre(0, PL), y = P.entre(96, 134); P.px(x, y, ['#E9C46A', '#F2EEE6', '#D9584F', '#C9A0D8'][i % 4]); P.px(x, y + 1, '#4A5A2A'); }
    for (let i = 0; i < 4; i++) P.r(P.entre(10, 80), P.entre(6, 30), 1, 1, '#2A2420');
    P.finition('rgba(10,8,20,0.08)');
  },
  comete(P) { // un soir d'automne : une comète se partage en deux au-dessus d'un lac rond de montagne
    P.degrade(['#141A44', '#2A2A6A', '#6A4A9A', '#D88AA8', '#F2C9A0'], 0, 92);
    P.etoiles(70, 50);
    for (let k = 0; k < 60; k++) { const x = 84 - k * 1.1, y = 4 + k * 0.9; P.px(x, y, k < 40 ? '#F7F0E0' : 'rgba(247,240,224,0.5)'); P.px(x + 1, y, 'rgba(168,208,240,0.6)'); }
    for (let k = 0; k < 30; k++) { const x = 40 - k * 0.6, y = 46 + k * 1.2; P.px(x, y, 'rgba(232,160,200,0.8)'); P.px(x - 3 - k * 0.5, y - 2, 'rgba(168,208,240,0.6)'); }
    P.halo(40, 46, 10, '#F7F0E0', 0.6); P.disque(40, 46, 1, '#FFFFFF');
    P.crete(84, 8, 0.06, '#2A2444', 100); P.crete(92, 5, 0.09, '#1E1A33', 100);
    P.ellipse(48, 108, 40, 12, '#3A3A6A'); P.ellipse(48, 108, 36, 9, '#4A4A80'); P.reflet(30, 100, 116, 6, 'rgba(232,160,200,0.6)');
    P.r(0, 116, PL, 20, '#141228'); P.ville(118, 6, '#141228', '#F2C35B', 0.3, 2);
    P.finition();
  },
  neige(P) { // une nuit de neige dans la montagne : la lune, la forêt, une maison isolée et des traces dans la neige
    P.degrade(['#0E1630', '#1A2A50', '#2C4A7E', '#5A7AA8'], 0, 80);
    P.etoiles(40, 40); P.disque(72, 22, 9, '#F2EEE6'); P.halo(72, 22, 20, '#F2EEE6', 0.4); P.disque(75, 20, 7, '#E0E4EC');
    P.crete(56, 12, 0.05, '#D8E0EC', 90); P.crete(70, 8, 0.07, '#B8C8DC', 90);
    P.foret(96, 30, 16, 34, '#1A2A3A');
    P.r(0, 96, PL, 40, '#E8EEF4'); P.crete(96, 2, 0.1, '#F2F6FA', PH);
    P.r(14, 82, 20, 14, '#4A3B30'); for (let dy = 0; dy < 8; dy++) P.r(12 + dy, 74 + dy, 24 - 2 * dy, 1, '#F2F6FA'); P.r(18, 86, 5, 4, '#F2C35B'); P.halo(20, 88, 10, '#F2C35B', 0.4);
    for (let k = 0; k < 12; k++) { P.px(40 + k * 4, 104 + k * 2, '#8CA0BC'); P.px(42 + k * 4, 106 + k * 2, '#8CA0BC'); }
    P.neige(150, '#F2F6FA');
    P.finition();
  },
  tournesol(P) { // un champ de tournesols sous un ciel d'été, un vélo d'enfant
    P.degrade(['#4F9AD8', '#7FBDE8', '#BFE0F0'], 0, 70); P.nuage(70, 20, 12, '#FFFFFF', '#D8E4EC');
    P.r(0, 70, PL, 66, '#5A7A2A');
    for (let i = 0; i < 26; i++) { const x = Math.round(P.entre(0, PL)), y = Math.round(P.entre(64, 118)), rr = y > 100 ? 6 : y > 84 ? 4 : 3; P.r(x, y, 1, PH - y, '#3E5A1E'); P.disque(x, y, rr, '#E9C46A'); P.disque(x, y, Math.max(1, rr - 3), '#6B3A1E'); P.px(x - rr, y, '#F2D27A'); }
    P.r(10, 120, 24, 2, '#A3302A'); P.disque(12, 124, 4, '#2A2420'); P.disque(32, 124, 4, '#2A2420'); P.disque(12, 124, 2, '#5A7A2A'); P.disque(32, 124, 2, '#5A7A2A');
    P.finition('rgba(10,8,20,0.06)');
  },
  pelote(P) { // un chaton invisible : la pelote déroulée, le panier, un rayon de soleil sur le parquet
    P.degrade(['#F2E0C8', '#EBD2B4', '#E0C4A0'], 0, 86);
    P.r(56, 6, 32, 40, '#F7F0E0'); P.r(56, 6, 32, 2, '#C9A06A'); P.r(71, 6, 2, 40, '#C9A06A'); P.r(56, 25, 32, 2, '#C9A06A');
    for (let y = 46; y < 120; y++) P.r(56 - (y - 46) * 0.6, y, 32 + (y - 46) * 0.3, 1, 'rgba(247,226,160,0.35)');
    P.r(0, 86, PL, 50, '#B8875A'); for (let y = 86; y < PH; y += 6) P.r(0, y, PL, 1, '#A0724A');
    P.ellipse(26, 98, 18, 6, '#8D5A3B'); P.ellipse(26, 96, 16, 4, '#C4A0D0'); P.ellipse(26, 95, 12, 2, '#D8B8E4');
    P.disque(66, 110, 8, '#C46A78'); for (let k = -6; k <= 6; k += 3) P.r(60, 110 + k, 13, 1, '#D98894');
    for (let k = 0; k < 40; k++) P.px(58 - k * 0.8, 112 + Math.round(Math.sin(k / 3) * 4), '#C46A78');
    for (const [x, y] of [[40, 120], [48, 126], [30, 128]]) { P.r(x, y, 2, 2, '#6B4A32'); P.px(x - 1, y - 2, '#6B4A32'); P.px(x + 2, y - 2, '#6B4A32'); }
    P.finition('rgba(10,8,20,0.07)');
  },
  ours(P) { // un café du zoo : comptoir, tasse fumante, banquise par la fenêtre
    P.degrade(['#E8F0F4', '#D0E2EC', '#A8C8DC'], 0, 64);
    P.r(6, 8, 84, 52, '#7FA7C9'); P.r(8, 10, 80, 48, '#BFD8E8'); P.crete(40, 6, 0.08, '#F2F6FA', 58); P.eau(46, 58, '#5A8AB0', '#6E9AC0', 'rgba(255,255,255,0.5)');
    P.ellipse(64, 34, 8, 5, '#F7F7F2'); P.disque(70, 30, 4, '#F7F7F2'); P.px(72, 29, '#2A2420');
    P.r(46, 8, 2, 52, '#7FA7C9'); P.r(6, 33, 84, 2, '#7FA7C9');
    P.r(0, 64, PL, 72, '#8D5A3B'); P.r(0, 64, PL, 4, '#A87048'); for (let y = 72; y < PH; y += 8) P.r(0, y, PL, 1, '#7A4A30');
    P.r(36, 84, 24, 20, '#F2EEE6'); P.r(60, 88, 6, 10, '#F2EEE6'); P.r(62, 90, 3, 6, '#8D5A3B'); P.ellipse(48, 104, 18, 3, '#E0D8C8'); P.r(38, 86, 20, 3, '#6B3A1E');
    for (let k = 0; k < 3; k++) for (let y = 60; y < 82; y += 2) P.px(42 + k * 6 + Math.round(Math.sin(y / 3 + k) * 2), y, 'rgba(255,255,255,0.7)');
    P.finition('rgba(10,8,20,0.07)');
  },
  horloge(P) { // un petit café en sous-sol : une horloge, une tasse, la lumière d'une lampe
    P.degrade(['#1E140E', '#2A1C14', '#3A281C'], 0, PH);
    P.halo(48, 34, 36, '#F2C35B', 0.3); P.r(46, 0, 2, 22, '#4A3B30'); P.r(40, 22, 14, 5, '#B8862B'); P.r(43, 27, 8, 2, '#F7E2A0');
    P.disque(74, 50, 12, '#B8862B'); P.disque(74, 50, 10, '#F2EEE6'); P.r(74, 42, 1, 8, '#2A2420'); P.r(74, 50, 6, 1, '#2A2420'); for (let a = 0; a < 12; a++) P.px(74 + Math.cos(a / 1.91) * 9, 50 + Math.sin(a / 1.91) * 9, '#4A3B30');
    P.r(72, 62, 4, 24, '#8D5A3B'); P.disque(74, 88, 4, '#B8862B');
    P.r(0, 96, PL, 40, '#5A3A26'); P.r(0, 96, PL, 3, '#7A5034');
    P.r(26, 78, 22, 18, '#F2EEE6'); P.r(48, 82, 6, 8, '#F2EEE6'); P.r(50, 84, 3, 4, '#3A281C'); P.r(28, 80, 18, 3, '#3A1E10'); P.ellipse(37, 96, 16, 3, '#E0D8C8');
    for (let k = 0; k < 2; k++) for (let y = 54; y < 76; y += 2) P.px(32 + k * 8 + Math.round(Math.sin(y / 3 + k) * 2), y, 'rgba(255,255,255,0.6)');
    P.finition();
  },
  escargot(P) { // une cuisine de campagne au matin : une marmite, des légumes, un escargot sur la fenêtre
    P.degrade(['#F7EED8', '#EFE2C0', '#E4D2A8'], 0, 80);
    P.r(52, 8, 36, 40, '#A8C870'); P.r(54, 10, 32, 36, '#D0E4A0'); P.crete(30, 5, 0.1, '#7A9A4A', 46); P.r(69, 8, 2, 40, '#8D5A3B'); P.r(52, 27, 36, 2, '#8D5A3B');
    P.disque(60, 46, 4, '#C9A06A'); P.disque(60, 46, 2, '#8D5A3B'); P.r(62, 48, 8, 2, '#B8A080'); P.px(69, 46, '#B8A080');
    P.r(0, 80, PL, 56, '#8D5A3B'); P.r(0, 80, PL, 3, '#A87048');
    P.r(18, 60, 32, 22, '#3A3A40'); P.r(14, 60, 40, 3, '#4A4A52'); P.r(12, 64, 4, 3, '#3A3A40'); P.r(52, 64, 4, 3, '#3A3A40');
    for (let k = 0; k < 3; k++) for (let y = 30; y < 58; y += 2) P.px(26 + k * 8 + Math.round(Math.sin(y / 4 + k) * 3), y, 'rgba(255,255,255,0.7)');
    P.disque(66, 92, 6, '#D9584F'); P.r(65, 85, 2, 3, '#606C38'); P.ellipse(80, 96, 8, 4, '#E8A048'); P.r(30, 94, 18, 4, '#F2EEE6'); P.r(32, 92, 3, 2, '#606C38');
    P.finition('rgba(10,8,20,0.06)');
  },
  superette(P) { // la nuit, la vitrine allumée d'une supérette de quartier, comme un aquarium
    P.degrade(['#0A0E1A', '#121A2A', '#1A2438'], 0, PH);
    P.etoiles(16, 20);
    P.r(6, 26, 84, 80, '#2A2E38'); P.r(6, 26, 84, 10, '#3E6B48'); P.r(6, 36, 84, 3, '#E9C46A'); P.r(6, 39, 84, 2, '#D9584F');
    P.halo(48, 70, 46, '#E8F4F0', 0.25); P.r(10, 44, 76, 56, '#DCEEEA');
    for (let y = 50; y < 96; y += 11) { P.r(14, y + 8, 68, 2, '#A8B8B4'); for (let x = 16; x < 80; x += 4) P.r(x, y + 2, 3, 6, ['#D9584F', '#E9C46A', '#7FA7C9', '#606C38', '#C46A78'][(x + y) % 5]); }
    P.r(46, 44, 2, 56, '#2A2E38');
    P.r(0, 106, PL, 30, '#141A26'); P.reflet(30, 108, 132, 20, 'rgba(220,238,234,0.3)'); P.reflet(66, 108, 132, 20, 'rgba(220,238,234,0.3)');
    P.r(84, 84, 6, 22, '#4A4E58'); P.r(85, 86, 4, 6, '#7FA7C9');
    P.finition();
  },
  chat(P) { // un chat noir sur un mur de jardin, sous la lune, dans le Tokyo d'autrefois
    P.degrade(['#1A1A30', '#2A2A48', '#3E3A5A', '#5A4E6A'], 0, 96);
    P.etoiles(30, 50); P.disque(26, 28, 12, '#F2EEE6'); P.halo(26, 28, 24, '#F2EEE6', 0.35);
    P.crete(78, 3, 0.2, '#1A1626', 100); for (let x = 0; x < PL; x += 16) { P.r(x, 66, 16, 2, '#14111E'); P.r(x + 2, 62, 12, 4, '#14111E'); }
    P.r(0, 96, PL, 8, '#8C8478'); P.r(0, 96, PL, 2, '#A8A094'); for (let x = 0; x < PL; x += 10) P.r(x, 98, 1, 6, '#6E6658');
    P.r(0, 104, PL, 32, '#3A3448');
    P.ellipse(60, 90, 9, 5, '#0E0B12'); P.disque(68, 84, 4, '#0E0B12'); P.r(65, 79, 2, 3, '#0E0B12'); P.r(70, 79, 2, 3, '#0E0B12'); P.px(69, 84, '#E9C46A');
    for (let k = 0; k < 10; k++) P.px(51 - k * 0.6, 92 + Math.round(Math.sin(k / 2) * 3 + k * 0.4), '#0E0B12');
    for (let i = 0; i < 6; i++) P.r(P.entre(4, 90), P.entre(110, 130), 3, 1, '#4A4458');
    P.finition();
  },
  journal(P) { // un journal du jour, plié, et une tasse de thé sur une table au soleil
    P.degrade(['#EDE4CE', '#E2D6BA', '#D6C8A6'], 0, PH);
    for (let y = 0; y < 30; y++) P.r(60 + y, y, 30, 1, 'rgba(255,248,220,0.35)');
    P.r(10, 30, 62, 80, '#F7F2E6'); P.r(10, 30, 62, 12, '#2C4A7E'); P.r(14, 33, 26, 6, '#F7F2E6'); P.r(44, 34, 22, 1, '#A8C0DC'); P.r(44, 37, 18, 1, '#A8C0DC');
    for (let y = 48; y < 104; y += 4) { P.r(14, y, 26, 1, '#8C8C8C'); P.r(44, y, 24, 1, '#8C8C8C'); }
    P.r(44, 48, 24, 18, '#A8D0DC'); P.crete(58, 3, 0.4, '#5E8AA0', 66); P.r(14, 46, 26, 1, '#A3302A');
    P.r(72, 30, 2, 80, 'rgba(0,0,0,0.12)');
    P.disque(80, 104, 10, '#F2EEE6'); P.disque(80, 104, 7, '#8DA860'); P.disque(78, 102, 2, '#B8C890');
    P.finition('rgba(10,8,20,0.06)');
  },
  etagere(P) { // une bibliothèque immense de livres anciens, une échelle, une lampe
    P.degrade(['#2A1E14', '#3A2A1C', '#4A3626'], 0, PH);
    const dos = ['#A3302A', '#2C4A7E', '#606C38', '#B8862B', '#5B3A6E', '#8D5A3B', '#C9BFA8', '#3E6B48'];
    for (let y = 6; y < 120; y += 22) { P.r(0, y + 19, PL, 3, '#6B4A32'); let x = 2; while (x < PL - 2) { const w = Math.round(P.entre(2, 5)), hh = Math.round(P.entre(13, 19)); P.r(x, y + 19 - hh, w, hh, dos[Math.floor(P.rnd() * dos.length)]); P.r(x, y + 21 - hh, w, 1, 'rgba(242,238,230,0.35)'); x += w + (P.rnd() < 0.15 ? 2 : 0); } }
    P.r(66, 4, 2, 132, '#8D5A3B'); P.r(80, 4, 2, 132, '#8D5A3B'); for (let y = 10; y < PH; y += 10) P.r(66, y, 16, 2, '#8D5A3B');
    P.halo(24, 20, 26, '#F2C35B', 0.3);
    P.finition();
  },
  pile(P) { // une pile de petits livres gradués, du plus simple au plus épais, et un marque-page
    P.degrade(['#F2E8D0', '#EBDCBC', '#E0CEA8'], 0, PH);
    const c = ['#E8463C', '#E9C46A', '#606C38', '#2C4A7E', '#5B3A6E', '#8D5A3B'];
    c.forEach((k, i) => { const y = 112 - i * 14, w = 64 - i * 6, x = 16 + i * 2 + (i % 2 ? 4 : 0); P.r(x, y, w, 12, k); P.r(x, y, w, 2, 'rgba(255,255,255,0.3)'); P.r(x + w - 3, y + 2, 3, 9, '#F7F0E0'); P.r(x + 6, y + 5, 14, 2, '#F7F0E0'); });
    P.r(50, 28, 3, 14, '#A3302A'); P.px(50, 42, '#A3302A'); P.px(52, 42, '#A3302A');
    P.r(0, 124, PL, 12, '#B8875A');
    P.finition('rgba(10,8,20,0.06)');
  },
  diplome(P) { // un certificat, son sceau rouge, et la nuit des révisions par la fenêtre
    P.degrade(['#1A1630', '#2A2444', '#3A2E4E'], 0, PH);
    P.etoiles(26, 40); P.disque(80, 16, 6, '#F2EEE6');
    P.r(14, 30, 68, 86, '#F7F0E0'); P.r(16, 32, 64, 82, '#EDE4CE'); P.r(16, 32, 64, 2, '#B8862B'); P.r(16, 112, 64, 2, '#B8862B'); P.r(16, 32, 2, 82, '#B8862B'); P.r(78, 32, 2, 82, '#B8862B');
    P.r(30, 42, 36, 3, '#4A3B30'); for (let y = 52; y < 92; y += 5) P.r(24, y, 48 - (y % 3) * 6, 1, '#6B5A48');
    P.disque(62, 100, 7, '#A3302A'); P.disque(62, 100, 5, '#C4443A'); P.r(60, 98, 4, 4, '#A3302A');
    P.halo(48, 74, 40, '#F2C35B', 0.12);
    P.finition();
  },
  lanterne(P) { // un conte : des lanternes de papier dans la nuit, un chemin de pierre
    P.degrade(['#0E0B1C', '#1A1630', '#2A2444'], 0, PH);
    P.etoiles(40, 60); P.crete(70, 8, 0.05, '#141022', PH);
    for (let i = 0; i < 7; i++) P.lanterne(10 + i * 12, 30 + Math.round(Math.sin(i) * 8), '#C4372E', '#F7C46A');
    for (let k = 0; k < 10; k++) P.ellipse(48 + Math.round(Math.sin(k / 2) * 10), 84 + k * 5, 6 - Math.floor(k / 4), 2, '#4A4458');
    P.finition();
  },
  vague(P) { // la mer qui garde un palais : une vague haute, une tortue, des bulles, le palais sous l'eau
    P.degrade(['#E8D8B0', '#D8C8A0', '#A8C0C8'], 0, 50);
    P.disque(76, 18, 7, '#D9584F');
    P.eau(50, PH, '#1E3A5E', '#2C4A7E', 'rgba(168,208,220,0.35)');
    for (let x = 0; x < PL; x++) { const y = 46 + Math.round(Math.sin(x / 9) * 5 + Math.sin(x / 3) * 1.5); P.r(x, y, 1, 6, '#2C4A7E'); P.px(x, y, '#F2EEE6'); if (x % 4 === 0) P.px(x, y - 1, '#F2EEE6'); }
    for (let k = 0; k < 30; k++) { const a = (k / 30) * Math.PI; P.disque(Math.round(22 + Math.cos(a) * 16), Math.round(48 - Math.sin(a) * 26), 2, k % 3 ? '#2C4A7E' : '#F2EEE6'); }
    P.ellipse(48, 112, 26, 6, '#C9A040'); P.r(26, 106, 44, 2, '#A3302A'); P.r(32, 98, 32, 8, '#A3302A'); P.r(28, 96, 40, 2, '#6B1E1A'); P.r(40, 90, 16, 6, '#A3302A'); P.halo(48, 100, 26, '#F2C35B', 0.25);
    P.ellipse(30, 74, 9, 5, '#606C38'); P.ellipse(30, 74, 7, 3, '#7A8A4A'); P.disque(40, 72, 2, '#606C38'); P.r(24, 78, 3, 2, '#606C38'); P.r(34, 78, 3, 2, '#606C38');
    for (let i = 0; i < 16; i++) P.disque(Math.round(P.entre(50, 90)), Math.round(P.entre(60, 96)), 1, 'rgba(242,238,230,0.6)');
    P.finition();
  },
  bambou(P) { // une nuit de pleine lune dans la bambouseraie : une tige lumineuse
    P.degrade(['#0A1410', '#122218', '#1A3022'], 0, PH);
    P.disque(70, 22, 12, '#F2EEE6'); P.halo(70, 22, 26, '#F2EEE6', 0.4);
    for (let i = 0; i < 16; i++) { const x = Math.round(P.entre(0, PL)), w = Math.round(P.entre(2, 4)), c = P.rnd() < 0.5 ? '#2E5A36' : '#3E6B48'; P.r(x, 0, w, PH, c); for (let y = 6 + (i % 5) * 3; y < PH; y += 16) P.r(x - 1, y, w + 2, 1, '#1A3022'); P.r(x + w, Math.round(P.entre(10, 100)), 5, 1, '#4A7A50'); }
    P.halo(40, 96, 22, '#F7E2A0', 0.55); P.r(38, 40, 5, 96, '#A8C870'); P.r(37, 88, 7, 14, '#F7E2A0'); for (let y = 46; y < PH; y += 16) P.r(37, y, 7, 1, '#6A8A40');
    for (let i = 0; i < 20; i++) P.px(P.entre(20, 60), P.entre(70, 120), '#F7E2A0');
    P.finition();
  },
  rouleau(P) { // une fiche culture : un rouleau déplié, un pinceau, l'encre
    P.degrade(['#E9E2CF', '#DED4BC', '#D2C6AA'], 0, PH);
    P.r(14, 16, 68, 98, '#F7F0E0'); P.r(10, 12, 76, 6, '#8D5A3B'); P.r(10, 112, 76, 6, '#8D5A3B'); P.r(8, 13, 2, 4, '#4A3B30'); P.r(86, 13, 2, 4, '#4A3B30');
    for (let x = 66; x > 24; x -= 8) for (let y = 26; y < 100; y += 5) if ((x * 7 + y) % 9 > 2) P.r(x, y, 4, 3, '#2A2420');
    P.disque(70, 104, 4, '#A3302A');
    P.r(84, 60, 3, 50, '#6B4A32'); P.r(84, 108, 3, 8, '#2A2420');
    P.finition('rgba(10,8,20,0.06)');
  },
  cafe(P) { // par défaut : une tasse fumante sur une table, une fenêtre de pluie
    P.degrade(['#2A1E16', '#3A281C', '#4A3424'], 0, PH);
    P.r(14, 10, 68, 50, '#3A4A5A'); P.r(16, 12, 64, 46, '#5A7A94'); P.pluie(40, 'rgba(220,236,244,0.5)', 5, 58);
    P.r(0, 90, PL, 46, '#6B4A32');
    P.r(34, 72, 24, 18, '#F2EEE6'); P.r(58, 76, 6, 8, '#F2EEE6'); P.r(36, 74, 20, 3, '#3A1E10');
    for (let k = 0; k < 2; k++) for (let y = 48; y < 70; y += 2) P.px(42 + k * 8 + Math.round(Math.sin(y / 3 + k) * 2), y, 'rgba(255,255,255,0.6)');
    P.finition();
  },
};
export const NOMS_MOTIFS = Object.keys(MOTIFS);

const PAR_TITRE = {
  'Mon voisin Totoro': ['pluie', '#3E6B48'], 'Voyage à Tokyo': ['mer', '#2A2420'], 'Les Délices de Tokyo': ['cerisiers', '#C46A78'],
  'Une affaire de famille': ['hanabi', '#E8703A'], 'Midnight Diner': ['noren', '#A3302A'], 'Le Gourmet solitaire': ['bol', '#2A2420'],
  'Chibi Maruko-chan': ['enfance', '#E8463C'], 'Le Voyage de Chihiro': ['vapeur', '#A3302A'], 'Dans un recoin de ce monde': ['champ', '#606C38'],
  'Your Name': ['comete', '#7B5CD6'], 'Les Enfants loups, Ame et Yuki': ['neige', '#2C4A7E'],
  'Yotsuba&!': ['tournesol', '#E9C46A'], 'Chi, une vie de chat': ['pelote', '#C46A78'], 'Shirokuma Café': ['ours', '#2C4A7E'],
  'Tant que le café est encore chaud': ['horloge', '#B8862B'], 'Le Restaurant de l’amour retrouvé': ['escargot', '#606C38'],
  'La Fille de la supérette': ['superette', '#3E6B48'], 'Je suis un chat': ['chat', '#2A2420'],
  'NEWS WEB EASY': ['journal', '#2C4A7E'], 'Aozora Bunko': ['etagere', '#8D5A3B'], 'Lectures graduées': ['pile', '#E9C46A'], 'Le site officiel du JLPT': ['diplome', '#A3302A'],
  'Urashima Tarō': ['vague', '#2C4A7E'], 'La princesse Kaguya': ['bambou', '#3E6B48'],
};
/** Le motif et la couleur d'une œuvre. */
export function motifDe(titre, type = '') {
  if (PAR_TITRE[titre]) return PAR_TITRE[titre];
  if (type === 'fiche') return ['rouleau', '#8D5A3B'];
  if (type === 'histoire') return ['lanterne', '#A3302A'];
  return ['cafe', '#4A3B30'];
}

/** Peint l'affiche d'une œuvre (le titre, l'auteur et l'année s'écrivent par-dessus, en texte). */
export function peindrePochette(g, titre, type = '') {
  const [m, c] = motifDe(titre, type);
  g.clearRect(0, 0, PL, PH);
  const P = pinceau(g, hacher(titre));
  MOTIFS[m](P);
  P.r(0, 0, PL, 1, c); P.r(0, PH - 1, PL, 1, c); P.r(0, 0, 1, PH, c); P.r(PL - 1, 0, 1, PH, c);
}
