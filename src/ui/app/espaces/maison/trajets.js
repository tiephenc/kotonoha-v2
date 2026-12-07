// KOTONOHA 2 · les trajets, mis en scène comme des plans de cinéma : on est assis dans la voiture du train de banlieue (banquette
// de moquette, poignées, affiches suspendues, voyageurs), au fond du bus de montagne (boîte à monnaie, bouton d'arrêt, glissière
// de sécurité), sur le vélo du bord de mer (garde-corps, tétrapodes, torii sur son rocher), à l'arrière du taxi la nuit (pluie,
// essuie-glace, housses de dentelle, gants blancs du chauffeur) et au hublot de l'avion (mer de nuages, champs ou lumières des
// villes, aile et feu de position). Les paysages défilent en plusieurs plans, à des vitesses différentes ; les plans fixes sont
// mis en cache. Dessins originaux ; aucun clignotement rapide (les feux passent en fondus lents).
import { W, H } from './geometrie.js';
import { mix, ombre, clair, bruit, hash, trame, motif, degrade } from './rendu.js';
import { R, halo, nuitOuSoir, enCache, fondCiel, astres, nuages, relief, oiseaux, horizon } from './decor.js';
import { texte } from './quartier.js';

const BRUME = { matin: '#E8D8D0', jour: '#D8E4EC', soir: '#E0A890', nuit: '#2A2C4A' };
/** Une silhouette de voyageur assis (tête, épaules), en couleurs plates. */
function voyageur(g, x, b, { peau = '#E2B48C', cheveux = '#2A2420', habit = '#3A3F4A', sorte = 'journal', t = 0 }) {
  const bal = Math.round(Math.sin(t * 2.2 + x) * 0.6);
  R(g, x - 9, b - 26 + bal, 18, 26, habit); R(g, x - 10, b - 22 + bal, 1, 18, ombre(habit, 0.2)); R(g, x + 9, b - 22 + bal, 1, 18, ombre(habit, 0.2));
  R(g, x - 5, b - 38 + bal, 10, 12, peau); R(g, x - 6, b - 40 + bal, 12, 5, cheveux); R(g, x - 6, b - 36 + bal, 2, 6, cheveux);
  R(g, x - 3, b - 32 + bal, 2, 1, '#2A1A14'); R(g, x + 1, b - 32 + bal, 2, 1, '#2A1A14');
  if (sorte === 'journal') { R(g, x - 14, b - 24 + bal, 28, 16, '#E8E4DC'); for (let k = 0; k < 5; k++) R(g, x - 12, b - 21 + k * 3 + bal, 10, 1, '#8C8478'); R(g, x + 2, b - 21 + bal, 9, 7, '#A8A49A'); }
  if (sorte === 'telephone') { R(g, x - 3, b - 18 + bal, 6, 9, '#14121A'); R(g, x - 2, b - 17 + bal, 4, 6, '#8AC8F0'); R(g, x - 5, b - 22 + bal, 2, 1, '#E8E4DC'); }
  if (sorte === 'furoshiki') { R(g, x - 8, b - 12, 16, 10, '#7A3E5E'); R(g, x - 2, b - 15, 4, 4, '#5B3A6E'); R(g, x - 8, b - 12, 16, 1, '#9C5A7E'); }
  if (sorte === 'dort') { R(g, x - 3, b - 32 + bal, 2, 1, peau); R(g, x + 1, b - 32 + bal, 2, 1, peau); R(g, x - 3, b - 31 + bal, 6, 1, '#B88A6A'); }
}

// ═════════════════════════════════════════════ Le train ═════════════════════════════════════════════
const F = { x: 34, y: 28, w: 316, h: 92 };
function interieurTrain(moment) {
  const nuit = nuitOuSoir(moment);
  return enCache(`tr-int|${moment}`, W, H, (g) => {
    motif(g, 0, 0, W, H, (px, py) => {
      if (px >= F.x && px < F.x + F.w && py >= F.y && py < F.y + F.h) return null;
      if (py < 14) return trame(['#F4F2EC', '#E4E0D8'], py / 14, px, py);
      if (py > 196) return trame(['#5E5A52', '#4A4640'], (py - 196) / 20, px, py);
      if (py > 150) return null;
      return (px % 64 === 0 && py > 124) ? '#C9C2B5' : trame(['#ECE8DE', '#DCD6C8', '#CFC8B8'], py / 150, px, py);
    });
    // la banquette de moquette verte, le dossier, le bas en inox
    motif(g, 0, 150, W, 46, (px, py) => {
      const ly = py - 150;
      if (ly < 18) return (px + ly * 2) % 6 === 0 ? '#3E6B48' : trame(['#5E8E5A', '#4E7A4A', '#3E6B48'], ly / 18, px, py);
      if (ly < 26) return ly === 18 ? '#7AA670' : trame(['#6E9A64', '#5E8E5A'], (ly - 18) / 8, px, py);
      return (px % 32 < 1) ? '#8C9098' : trame(['#C9CDD4', '#A8ACB4', '#8C9098'], (ly - 26) / 20, px, py);
    });
    // le cadre de la fenêtre, le montant du milieu, le store roulé
    R(g, F.x - 5, F.y - 6, F.w + 10, 6, '#B4B8C0'); R(g, F.x - 5, F.y - 6, F.w + 10, 1, '#E8ECF0'); R(g, F.x - 5, F.y + F.h, F.w + 10, 5, '#A8ACB4');
    R(g, F.x - 5, F.y, 5, F.h, '#A8ACB4'); R(g, F.x + F.w, F.y, 5, F.h, '#A8ACB4'); R(g, F.x + F.w / 2 - 2, F.y, 5, F.h, '#A8ACB4'); R(g, F.x + F.w / 2 - 1, F.y, 1, F.h, '#E8ECF0');
    R(g, F.x, F.y, F.w, 4, '#D8CBA8'); R(g, F.x, F.y + 3, F.w, 1, '#B8A880');
    // le porte-bagages, les affiches suspendues, les néons du plafond
    for (let x = 0; x < W; x += 3) R(g, x, 18, 2, 1, '#8C9098'); R(g, 0, 20, W, 1, '#A8ACB4');
    R(g, 20, 2, W - 40, 3, nuit ? '#FFFCF0' : '#F8F6EE'); R(g, 20, 5, W - 40, 1, '#C9C2B5');
    for (const [x, c1, c2] of [[64, '#E9C46A', '#A3302A'], [176, '#8AC8F0', '#2C4A7E'], [290, '#F7C6D2', '#5B3A6E']]) {
      R(g, x, 6, 1, 4, '#8C9098'); R(g, x + 39, 6, 1, 4, '#8C9098'); R(g, x - 2, 9, 44, 12, '#F4F0E8'); R(g, x - 1, 10, 42, 10, c1); R(g, x + 1, 12, 14, 6, c2);
      R(g, x + 18, 12, 20, 1, '#FFFFFF'); R(g, x + 18, 15, 16, 1, '#FFFFFF'); R(g, x + 18, 18, 12, 1, '#FFFFFF');
    }
    // le panneau au-dessus de la porte
    R(g, W - 30, 124, 28, 22, '#2A2E38'); R(g, W - 28, 126, 24, 9, '#0E1014');
  });
}
const ASSIS = [[78, { habit: '#2A2E3A', sorte: 'journal' }], [190, { habit: '#1E2A4A', cheveux: '#14121A', sorte: 'telephone' }], [300, { habit: '#6E5A48', cheveux: '#C8C4BC', sorte: 'furoshiki' }]];
function voyageursTrain(g, t, nuit) {
  ASSIS.forEach(([x, o], i) => { g.save(); g.translate(x, 182); g.scale(2, 2); voyageur(g, 0, 0, { ...o, t: t + i }); g.restore(); });
  if (nuit) halo(g, 190, 150, 14, '140,200,240', 0.35);
}
function exterieurTrain(g, moment, t) {
  const nuit = nuitOuSoir(moment), hz = horizon(moment);
  fondCiel(g, moment, F.x, F.y, F.w, F.h);
  astres(g, moment, F.x, F.y, F.w, F.h, t);
  nuages(g, moment, F.x, F.y, F.w, 40, t, 4, 1.4, 40);
  const loin = enCache(`tr-loin|${moment}`, W * 2, 80, (gg) => relief(gg, 0, 0, W * 2, 80, 70, { hauteur: 40, freq: 0.7, graine: 2, couleur: mix(nuit ? '#24264A' : '#6E86A8', hz, 0.5) }));
  const moyen = enCache(`tr-moyen|${moment}`, W * 2, 80, (gg) => relief(gg, 0, 0, W * 2, 80, 76, { hauteur: 26, freq: 1.4, graine: 7, couleur: mix(nuit ? '#1A2A22' : '#4E6E3A', hz, 0.3), arbres: [mix('#2F4A22', hz, 0.3), mix('#6E9440', hz, 0.3)] }));
  const rizieres = enCache(`tr-riz|${moment}`, W * 2, 30, (gg) => motif(gg, 0, 0, W * 2, 30, (px, py) => {
    const bande = Math.floor((py + px * 0.06) / 6), digue = (py + Math.floor(px * 0.06)) % 6 === 0;
    if (digue) return nuit ? '#141E10' : '#5E7A34';
    const ciel = mix(horizon(moment), '#3B6E8C', 0.35 + (bande % 3) * 0.1);
    return (px * 3 + py * 7) % 37 === 0 ? mix(ciel, '#FFFFFF', 0.4) : hash(px >> 3, bande) > 0.7 ? (nuit ? '#1A2A14' : '#7EA04A') : ciel;
  }));
  const d = (v) => ((t * v) % (W * 2 - F.w));
  if (loin) g.drawImage(loin, -d(8) + F.x - 30, F.y + 4);
  if (moyen) g.drawImage(moyen, -d(26) + F.x - 30, F.y + 18);
  // fermes et kakis, sur la colline
  for (let i = 0; i < 8; i++) {
    const x = F.x + F.w - ((t * 40 + i * 97) % (F.w + 120)) + 60, y = F.y + 62;
    R(g, x, y - 8, 16, 8, nuit ? '#3A3644' : '#E8DCC0'); for (let k = 0; k < 18; k++) R(g, x - 2 + k, y - 12 + Math.abs(k - 9) / 3, 1, 4 - Math.abs(k - 9) / 4, nuit ? '#14121C' : '#3A3F4A');
    if (nuit) { R(g, x + 3, y - 6, 3, 3, '#FFD98A'); halo(g, x + 4, y - 5, 6, '255,210,140', 0.4); }
    if (i % 2) { R(g, x + 22, y - 10, 2, 10, '#5C3A24'); R(g, x + 17, y - 16, 12, 7, nuit ? '#1A2414' : '#4B6E2E'); R(g, x + 19, y - 13, 1, 1, '#E8742A'); R(g, x + 25, y - 12, 1, 1, '#E8742A'); }
  }
  if (rizieres) g.drawImage(rizieres, -d(70) + F.x - 30, F.y + 62);
  // les poteaux de la caténaire, très près, et ses fils qui ondulent
  for (let i = 0; i < 3; i++) { const x = F.x + F.w - ((t * 380 + i * 150) % (F.w + 60)); R(g, x, F.y, 5, F.h, nuit ? '#14121A' : '#3A3640'); R(g, x - 14, F.y + 8, 30, 2, nuit ? '#14121A' : '#3A3640'); }
  for (const yy of [F.y + 10, F.y + 16]) for (let x = F.x; x < F.x + F.w; x += 2) R(g, x, yy + Math.round(Math.sin((x + t * 380) / 48) * 2), 2, 1, nuit ? '#2A2836' : '#4A4652');
  // le tunnel : quelques secondes de noir, les lampes qui filent, le reflet de la voiture dans la vitre
  const tun = (t % 14) > 9.5 && (t % 14) < 11.2;
  if (tun) {
    R(g, F.x, F.y, F.w, F.h, '#0C0A10');
    for (let i = 0; i < 4; i++) { const x = F.x + F.w - ((t * 520 + i * 90) % (F.w + 30)); R(g, x, F.y + 20, 8, 3, '#FF9A3A'); halo(g, x + 4, F.y + 21, 10, '255,160,80', 0.5); }
  }
  return tun;
}
function reflets(g, t, fort) {
  g.save(); g.beginPath(); g.rect(F.x, F.y, F.w, F.h); g.clip();
  g.globalAlpha = fort ? 0.12 : 0.06;
  for (const [x, c] of [[78, '#D8D4CC'], [190, '#B8BCC4'], [300, '#C8BCA8']]) {
    g.fillStyle = c; g.beginPath(); g.ellipse(x, F.y + 44, 9, 11, 0, 0, Math.PI * 2); g.fill();
    g.beginPath(); g.moveTo(x - 10, F.y + 58); g.quadraticCurveTo(x, F.y + 52, x + 10, F.y + 58); g.lineTo(x + 18, F.y + F.h); g.lineTo(x - 18, F.y + F.h); g.closePath(); g.fill();
  }
  g.globalAlpha = fort ? 0.3 : 0.12;
  R(g, F.x, F.y + 2, F.w, 2, '#FFFFFF');
  g.restore(); g.globalAlpha = 1;
}
function train(g, moment, t) {
  const nuit = nuitOuSoir(moment);
  g.save(); g.beginPath(); g.rect(F.x, F.y, F.w, F.h); g.clip();
  const tun = exterieurTrain(g, moment, t);
  g.restore();
  reflets(g, t, nuit || tun);
  const int = interieurTrain(moment); if (int) g.drawImage(int, 0, 0);
  // les poignées qui se balancent
  for (let x = 30; x < W; x += 46) { const b = Math.round(Math.sin(t * 2.4 + x) * 2); R(g, x + b, 21, 1, 10, '#8C9098'); R(g, x + b - 3, 30, 7, 1, '#F4F6F8'); R(g, x + b - 3, 30, 1, 6, '#F4F6F8'); R(g, x + b + 3, 30, 1, 6, '#F4F6F8'); R(g, x + b - 3, 35, 7, 1, '#F4F6F8'); }
  voyageursTrain(g, t, nuit);
  // le panneau lumineux qui défile
  g.save(); g.beginPath(); g.rect(W - 28, 126, 24, 9); g.clip(); texte(g, 'NEXT STATION', W - 28 + 24 - ((t * 14) % 80), 128, '#F0A030'); g.restore();
  R(g, W - 28, 137, 24, 7, '#14161C'); R(g, W - 26, 139, Math.round(((t * 3) % 20)), 3, '#60E080');
  if (nuit) { g.globalAlpha = 0.1; R(g, 0, 0, W, H, '#FFF0D0'); g.globalAlpha = 1; }
}

// ═════════════════════════════════════════════ Le bus de montagne ═════════════════════════════════════════════
function bus(g, moment, t) {
  const nuit = nuitOuSoir(moment), hz = horizon(moment), vir = Math.sin(t * 0.9) * 40;
  fondCiel(g, moment, 0, 0, W, 112); astres(g, moment, 20, 10, W - 40, 80, t);
  for (let p = 0; p < 4; p++) relief(g, 0, 0, W, 120, 66 + p * 14, { hauteur: 34 - p * 6, freq: 0.8 + p * 0.5, graine: p * 5 + 1, couleur: mix(nuit ? '#141E1A' : '#3E5E3A', BRUME[moment], 0.7 - p * 0.18) });
  // la brume qui traîne dans la vallée
  for (let i = 0; i < 4; i++) { const x = ((t * (6 + i * 2) + i * 120) % (W + 160)) - 80; g.globalAlpha = 0.35; R(g, x, 88 + i * 4, 120, 3, BRUME[moment]); R(g, x + 20, 86 + i * 4, 70, 2, BRUME[moment]); g.globalAlpha = 1; }
  // la route qui serpente, la ligne jaune, la glissière
  motif(g, 0, 110, W, 70, (px, py) => {
    const ly = py - 110, cx = 192 + vir * (1 - ly / 70) ** 2, l = 10 + ly * 2.4, dx = px - cx;
    if (Math.abs(dx) < l) { if (Math.abs(dx) < 1.5 && ((ly + Math.floor(t * 40)) % 14) < 7) return '#E9C46A'; if (Math.abs(Math.abs(dx) - l + 3) < 1) return '#E8E4DC'; return trame(['#6E6E76', '#4A4A52'], ly / 70, px, py); }
    return trame(nuit ? ['#14201A', '#0A140E'] : ['#5E7E3A', '#3E5E2A'], ly / 70, px, py);
  });
  for (let k = 0; k < 10; k++) {
    const u = ((t * 0.9 + k / 10) % 1), ly = u * u * 70, cx = 192 + vir * (1 - ly / 70) ** 2, l = 10 + ly * 2.4;
    R(g, cx + l + 2, 110 + ly - 3 - u * 8, 1 + u * 2, 3 + u * 8, '#E8E4DC'); R(g, cx + l + 2, 110 + ly - 3 - u * 8, 1 + u * 2, 1, '#A3302A'); // les poteaux de la glissière
    const x = cx - l - 10 - u * 20, h = 18 + u * u * 120; // les cèdres
    R(g, x, 110 + ly - h * 0.4, 1 + u * 4, h * 0.4, nuit ? '#0E1A12' : '#3A2A1E');
    for (let e = 0; e < 4; e++) R(g, x - (e + 1) * u * 4, 110 + ly - h * 0.4 - (e + 1) * h * 0.14, (e + 1) * u * 8 + 2, h * 0.14 + 1, nuit ? '#0A140E' : mix('#2E5230', '#1C1430', e * 0.08));
  }
  // un jizō au bord de la route, avec son bavoir rouge
  { const u = ((t * 0.9 + 0.43) % 1), ly = u * u * 70, cx = 192 + vir * (1 - ly / 70) ** 2, l = 10 + ly * 2.4, x = cx + l + 10 + u * 14, s = 1 + u * 5; if (u > 0.2) { R(g, x, 110 + ly - s * 4, s * 2, s * 4, '#8C8478'); R(g, x + s * 0.3, 110 + ly - s * 5, s * 1.4, s * 1.4, '#9A968C'); R(g, x, 110 + ly - s * 3.2, s * 2, s, '#C0342A'); } }
  if (nuit) { halo(g, 192 + vir * 0.3, 160, 70, '255,240,200', 0.2); }
  // l'intérieur : pare-brise, tableau, boîte à monnaie, sièges devant soi
  motif(g, 0, 0, W, H, (px, py) => (py < 10 || px < 12 || px > W - 13 ? '#22262E' : null));
  R(g, 0, 176, W, 40, '#2A2E38'); R(g, 0, 176, W, 2, '#8C9098');
  R(g, 20, 180, 54, 30, '#4A4E58'); R(g, 24, 184, 46, 8, '#1A1C22'); R(g, 28, 186, 38, 4, '#60E080'); R(g, 30, 196, 34, 10, '#6E727C'); R(g, 32, 198, 30, 2, '#14161C'); // la boîte à monnaie
  R(g, 160, 0, 64, 12, '#22262E'); R(g, 163, 2, 58, 8, nuit ? '#1A1C2A' : '#5E6E8E'); // le rétroviseur intérieur
  R(g, 120, 12, 144, 9, '#14161C'); g.save(); g.beginPath(); g.rect(122, 13, 140, 7); g.clip(); texte(g, '12  ONSEN  JINJA', 262 - ((t * 16) % 200), 14, '#F0A030'); g.restore();
  for (const [x, c, sw] of [[112, '#2A2420', 0], [290, '#C8C4BC', 1.3]]) { const b = Math.round(Math.sin(t * 3 + sw) * 1 + vir * 0.03); R(g, x - 16 + b, 176, 32, 12, '#4A4E66'); R(g, x - 5 + b, 156, 10, 2, c); R(g, x - 7 + b, 158, 14, 2, c); R(g, x - 8 + b, 160, 16, 14, c); R(g, x - 7 + b, 174, 14, 2, c); R(g, x - 9 + b, 165, 1, 5, '#D8A884'); R(g, x + 8 + b, 165, 1, 5, '#D8A884'); R(g, x - 3 + b, 176, 6, 3, '#D8A884'); if (sw) { R(g, x - 4 + b, 157, 8, 1, '#E8E4DC'); R(g, x - 7 + b, 160, 3, 1, '#A8A49A'); } }
  for (const x of [96, 268]) { R(g, x, 186, 60, 30, '#2C4A7E'); R(g, x, 186, 60, 3, '#4E72A8'); for (let k = 0; k < 60; k += 4) R(g, x + k, 190, 2, 26, '#24406E'); R(g, x + 6, 182, 48, 6, '#8C9098'); }
  R(g, 336, 22, 3, 154, '#D8B84A'); R(g, 336, 22, 1, 154, '#F0D878'); R(g, 330, 140, 14, 14, '#E8E4DC'); R(g, 332, 142, 10, 10, Math.sin(t * 1.2) > 0 ? '#E8463C' : '#8E2A24'); // le bouton d'arrêt (lent)
  R(g, 0, 22, W, 2, '#C9CDD4');
  for (let x = 40; x < W; x += 60) { const b = Math.round(Math.sin(t * 3 + x) * 2 + vir * 0.04); R(g, x + b, 24, 1, 10, '#8C9098'); R(g, x + b - 4, 33, 9, 7, '#E9C46A'); R(g, x + b - 2, 35, 5, 3, '#22262E'); }
}

// ═════════════════════════════════════════════ Le vélo du bord de mer ═════════════════════════════════════════════
function velo(g, moment, t) {
  const nuit = nuitOuSoir(moment), hz = horizon(moment);
  fondCiel(g, moment, 0, 0, W, 100); astres(g, moment, 0, 0, W, 90, t); nuages(g, moment, 0, 0, W, 70, t, 4, 2, 40);
  oiseaux(g, 30, 30, 200, t * 0.7, nuit ? '#C9CDD4' : '#2F2A36');
  // la mer, ses reflets, les îlots et le torii sur son rocher
  motif(g, 0, 96, 260, 60, (px, py) => { const ly = py - 96; if ((px * 3 + ly * 7 + Math.floor(t * 20)) % 29 === 0) return '#F4F8FC'; return trame(nuit ? ['#2A3A6A', '#141E40'] : [mix('#7EB4D8', hz, 0.3), '#3B6E8C', '#2C4A7E'], ly / 60, px, py); });
  const sx = moment === 'soir' ? 70 : 40; if (!nuit || moment === 'soir') for (let i = 0; i < 10; i++) if (Math.sin(t * 3 + i * 2.1) > 0.2) R(g, sx + Math.sin(t + i) * 6 - i, 100 + i * 4, 6 + i, 1, `rgba(255,240,200,${(0.6 - i * 0.05).toFixed(2)})`);
  const ix = 100 - ((t * 3) % 180);
  R(g, ix, 92, 34, 6, nuit ? '#141420' : '#4E5E4A'); R(g, ix + 6, 88, 18, 5, nuit ? '#1A1A28' : '#3E5E3A');
  R(g, ix + 12, 76, 2, 14, '#D9482E'); R(g, ix + 22, 76, 2, 14, '#D9482E'); R(g, ix + 9, 76, 18, 2, '#2F2A26'); R(g, ix + 11, 80, 14, 1, '#D9482E');
  motif(g, 0, 148, 240, 68, (px, py) => { const ly = py - 148; if (ly < 6) return ly === 0 ? '#E8E4DC' : trame(['#C9C2B5', '#A8A49A'], ly / 6, px, py); return (px * 7 + py * 3) % 23 === 0 ? '#B8A880' : trame(['#E0D0A8', '#D0BC90', '#C0AC80'], (ly - 6) / 62, px, py); });
  for (let k = 0; k < 4; k++) { const u = ((t * 1.1 + k / 4) % 1), x = 140 - u * 200, y = 170 + u * 40; R(g, x, y, 4 + u * 8, 2 + u * 3, '#A89878'); }
  // les tétrapodes sur la digue
  for (let k = 0; k < 5; k++) { const u = ((t * 0.8 + k / 5) % 1), x = 150 - u * 160 + u * u * 10, y = 112 + u * u * 50, s = 2 + u * 9; R(g, x, y, s * 2, s, '#A8A49A'); R(g, x + s * 0.6, y - s * 0.6, s * 0.8, s * 1.6, '#8C8478'); }
  // les collines, les maisons du port, le linge qui sèche
  motif(g, 140, 64, W - 140, 152, (px, py) => { const ly = py - 64, bord = 30 - (px - 140) * 0.06 + Math.sin(px * 0.07) * 5 + Math.max(0, 50 - (px - 140)) ** 2 / 40; if (ly < bord) return null; return trame(nuit ? ['#1A2A1E', '#0E1810'] : ['#9DBB5E', '#6E9440', '#4B6E2E'], (ly - bord) / 60, px, py); });
  for (let i = 0; i < 4; i++) { const x = 250 + ((i * 47 - t * 5) % 160 + 160) % 160, y = 86 + (i % 2) * 6; R(g, x, y, 18, 10, nuit ? '#3A3644' : '#E8DCC0'); R(g, x - 2, y - 4, 22, 4, '#3A3F4A'); if (nuit) R(g, x + 6, y + 3, 4, 3, '#FFD98A'); else { R(g, x + 2, y + 2, 14, 1, '#8C8478'); for (let k = 0; k < 3; k++) R(g, x + 3 + k * 5, y + 3, 3, 3, ['#F2F2EE', '#8AC8F0', '#F7C6D2'][k]); } }
  // la route, la ligne, le garde-corps qui défile
  motif(g, 0, 96, W, 120, (px, py) => { const ly = py - 96, cx = 228, l = 8 + ly * 1.5; if (Math.abs(px - cx) > l) return null; if (Math.abs(px - (cx - l + 6)) < 1.2 && ly > 8) return '#F2F2EE'; if (Math.abs(px - cx) < 1 && ((ly + Math.floor(t * 60)) % 16) < 8) return '#F2F2EE'; return trame(['#7A7A80', '#5E5E66'], ly / 120, px, py); });
  for (let k = 0; k < 8; k++) { const u = ((t * 1.1 + k / 8) % 1), ly = u * u * 120, x = 228 - (8 + ly * 1.5) - 1 - u * 3; R(g, x, 96 + ly - 4 - u * 18, 1 + u * 3, 4 + u * 18, '#C9CDD4'); R(g, x, 96 + ly - 4 - u * 18, 1 + u * 3, 1, '#F4F6F8'); }
  for (let k = 0; k < 3; k++) { const u = ((t * 0.7 + k / 3) % 1), ly = u * u * 120, x = 228 + 8 + ly * 1.5 + 10 + u * 20; R(g, x, 96 + ly - 20 - u * 80, 2 + u * 4, 20 + u * 80, '#6E5A48'); R(g, x - 6 - u * 10, 96 + ly - 24 - u * 84, 14 + u * 20, 2, '#4A4E58'); }
  // un distributeur de boissons au bord de la route, qui passe
  { const u = ((t * 0.7 + 0.5) % 1), ly = u * u * 120, x = 228 + 14 + ly * 1.7, s = 1 + u * 7; if (u > 0.15) { R(g, x, 96 + ly - s * 7, s * 4, s * 7, nuit ? '#E8E4DC' : '#C0342A'); R(g, x + s * 0.5, 96 + ly - s * 6, s * 3, s * 2.5, '#8AC8F0'); if (nuit) halo(g, x + s * 2, 96 + ly - s * 4, s * 8, '220,240,255', 0.35); } }
  // le guidon, le panier (des poireaux qui dépassent), la sonnette, l'ombre de la roue
  const tr = Math.sin(t * 5) * 1.2;
  for (let x = 60; x < 324; x++) { const y = 178 + Math.round(((x - 192) / 132) ** 2 * -10 + tr * ((x - 192) / 132)); R(g, x, y, 1, 4, '#A8ACB4'); R(g, x, y, 1, 1, '#E8ECF0'); }
  R(g, 52, 168, 20, 12, '#2A2A30'); R(g, 312, 168, 20, 12, '#2A2A30'); R(g, 52, 168, 20, 2, '#4A4A52'); R(g, 312, 168, 20, 2, '#4A4A52');
  motif(g, 150, 184, 84, 32, (px, py) => { const lx = px - 150, ly = py - 184; if (lx < ly * 0.2 || lx > 84 - ly * 0.2) return null; if (ly < 2) return '#8A8E96'; return (lx + ly) % 5 === 0 || (lx - ly + 100) % 5 === 0 ? '#B8BCC4' : null; });
  for (const [x, h] of [[170, 26], [176, 30], [182, 24]]) { R(g, x, 184 - h + 10, 3, h - 6, '#F2F2EE'); R(g, x, 184 - h + 4, 3, 6, '#6E9440'); R(g, x - 1, 184 - h + 2, 2, 4, '#4B6E2E'); }
  R(g, 256, 170, 10, 6, '#D8DCE4'); R(g, 256, 170, 10, 2, '#F4F6F8'); R(g, 259, 176, 4, 3, '#8A8E96');
}

// ═════════════════════════════════════════════ Le taxi, la nuit ═════════════════════════════════════════════
function taxi(g, moment, t) {
  const nuit = nuitOuSoir(moment);
  // la ville : des immeubles aux fenêtres allumées, les enseignes verticales, les lanternes rouges d'une ruelle
  degrade(g, 0, 0, W, 120, nuit ? ['#0A0818', '#1E1446', '#3A1E5E'] : ['#7E8A9C', '#A8B2C0', '#C9CFD8']);
  const ville = enCache(`tx-ville|${nuit ? 1 : 0}`, W * 2, 120, (gg) => {
    for (let i = 0; i < 40; i++) {
      const x = i * 19 + bruit(i) * 8, h = 30 + bruit(i + 4) * 80;
      R(gg, x, 120 - h, 18, h, nuit ? (bruit(i + 9) > 0.5 ? '#141028' : '#1A1432') : (bruit(i + 9) > 0.5 ? '#6E7480' : '#5E6470'));
      for (let y = 120 - h + 4; y < 116; y += 6) for (let k = 0; k < 3; k++) if (hash(i * 7 + k, y) > (nuit ? 0.55 : 0.9)) R(gg, x + 2 + k * 5, y, 3, 3, hash(i, y + k) > 0.8 ? '#8AC8F0' : '#FFE0A0'); else if (!nuit) R(gg, x + 2 + k * 5, y, 3, 3, '#4A5060');
      if (i % 3 === 0) { const c = ['#E8467C', '#4FD8E8', '#F0A030', '#60E080'][i % 4]; R(gg, x + 13, 120 - h + 10, 6, Math.min(60, h - 14), '#0E0A1A'); for (let k = 0; k < 6; k++) R(gg, x + 14, 120 - h + 12 + k * 8, 4, 5, c); }
    }
  });
  if (ville) g.drawImage(ville, -((t * 10) % W), 0);
  for (let i = 0; i < 8; i++) { const x = 30 + i * 44 + Math.sin(t + i) * 0.5; R(g, x, 98, 1, 6, '#2A2430'); R(g, x - 3, 104, 7, 8, '#E8463C'); R(g, x - 3, 106, 7, 1, '#2A1418'); halo(g, x, 108, 10, '255,90,70', 0.35); }
  motif(g, 0, 120, W, 96, (px, py) => { const ly = py - 120, l = ly * 4; return Math.abs(px - 192) < l / 2 + 8 ? trame(['#2A2A32', '#1A1A20'], ly / 96, px, py) : trame(['#3A3448', '#22202C'], ly / 96, px, py); });
  // les reflets des néons sur la chaussée mouillée
  for (let i = 0; i < 12; i++) { const x = (i * 37 + 11) % W; g.globalAlpha = 0.25; R(g, x, 124 + (i % 4) * 6, 2, 10 + (i % 3) * 6, ['#E8467C', '#4FD8E8', '#F0A030'][i % 3]); g.globalAlpha = 1; }
  for (let k = 0; k < 6; k++) { const u = ((t * 1.6 + k / 6) % 1), y = 120 + u * u * 96, l = 2 + u * 10; R(g, 192 - l / 4, y, l / 2, 2 + u * 6, '#E8E4DC'); }
  for (let k = 0; k < 4; k++) for (const c of [-1, 1]) { const u = ((t * 1.2 + k / 4) % 1), x = 192 + c * (10 + u * u * 260), y = 120 - u * u * 90; R(g, x, y, 1 + u * 3, 90 * u * u + 2, '#5E5A70'); halo(g, x, y, 4 + u * 20, '255,220,150', 0.5); }
  // un feu de croisement, et des passants sous leurs parapluies
  R(g, 300, 70, 3, 50, '#2A2430'); R(g, 294, 64, 16, 7, '#14121A'); halo(g, 306, 67, 8, '96,224,128', 0.6); R(g, 304, 66, 3, 3, '#60E080');
  for (let i = 0; i < 3; i++) { const x = 60 + ((t * 6 + i * 26) % 120); R(g, x, 112, 3, 9, '#14121A'); R(g, x - 4, 108, 11, 3, ['#E8E4DC', '#2C4A7E', '#A3302A'][i]); R(g, x + 1, 108, 1, 5, '#8C8478'); }
  // la pluie sur le pare-brise, l'essuie-glace qui balaie lentement
  for (let i = 0; i < 40; i++) { const x = (bruit(i) * W + i * 13) % W, y = (bruit(i + 3) * 170 + t * (12 + bruit(i) * 8)) % 170; g.globalAlpha = 0.5; R(g, x, y, 1, 2, '#C9D4E0'); R(g, x, y + 2, 1, 1, '#8C98B0'); g.globalAlpha = 1; }
  const a = Math.sin(t * 1.4) * 0.8 - 0.4; g.strokeStyle = '#0A0A0E'; g.lineWidth = 3; g.beginPath(); g.moveTo(130, 172); g.lineTo(130 + Math.cos(a - Math.PI / 2) * 130, 172 + Math.sin(a - Math.PI / 2) * 130); g.stroke();
  // l'intérieur : tableau de bord, compteur, housses de dentelle, gants blancs du chauffeur (le volant est à droite)
  motif(g, 0, 170, W, 46, (px, py) => (py < 174 ? '#3A3440' : trame(['#2A2430', '#1A1620'], (py - 170) / 46, px, py)));
  R(g, 150, 182, 64, 18, '#0E0C12'); texte(g, '730', 160, 188, '#60E080'); R(g, 190, 186, 18, 6, '#E8463C'); R(g, 192, 187, 14, 4, '#FFD0C8');
  g.strokeStyle = '#1A1620'; g.lineWidth = 5; g.beginPath(); g.ellipse(300, 196, 40, 18, 0, Math.PI, Math.PI * 2); g.stroke();
  for (const x of [266, 326]) { R(g, x, 186, 9, 7, '#F4F2EC'); R(g, x + 1, 186, 7, 1, '#FFFFFF'); }
  for (const x of [14, W - 64]) {
    motif(g, x, 128, 50, 48, (px, py) => { const lx = px - x, ly = py - 128, c = Math.abs(lx - 25);
      if (ly < 28) { // l'appuie-tête, aux coins arrondis, sous sa housse de dentelle
        if (c > 16 - Math.max(0, 5 - ly, ly - 23)) return null;
        const feston = 15 + (Math.floor(lx / 3) % 2 ? 2 : 0);
        if (ly > feston) return trame(['#3A3444', '#24202C'], (ly - 15) / 13, px, py);
        return (lx % 4 === 1 && ly % 4 === 1) ? '#B8B2A6' : (lx + ly) % 7 === 0 ? '#FFFFFF' : ly === feston ? '#C8C2B6' : '#ECE8DE';
      }
      if (ly < 34) return Math.abs(c - 8) < 1.5 ? '#8C9098' : null; // les tiges
      if (c > 25 - Math.max(0, 40 - ly)) return null; // le haut du dossier, arrondi
      return trame(['#3A3444', '#22202A'], (ly - 34) / 14, px, py); });
  }
  R(g, 160, 0, 64, 14, '#2A2430'); R(g, 164, 2, 56, 9, '#5E6E8E');
  motif(g, 0, 0, W, H, (px, py) => (py < 8 || px < 6 || px > W - 7 ? '#14121A' : null));
  void moment;
}

// ═════════════════════════════════════════════ L'avion ═════════════════════════════════════════════
function avion(g, moment, t) {
  const nuit = nuitOuSoir(moment), cx = 192, cy = 98, rx = 66, ry = 80;
  // la cabine : parois arrondies, hublots voisins, le siège devant, la tablette
  motif(g, 0, 0, W, H, (px, py) => trame(['#EEEAE2', '#E0DCD2', '#D2CCC0'], (Math.abs(px - 192) / 192) * 0.6 + py / H * 0.4, px, py));
  for (const x of [40, 344]) { g.fillStyle = '#C9C2B5'; g.beginPath(); g.ellipse(x, cy, 22, 30, 0, 0, Math.PI * 2); g.fill(); g.fillStyle = nuit ? '#141236' : '#8AB4DC'; g.beginPath(); g.ellipse(x, cy, 16, 24, 0, 0, Math.PI * 2); g.fill(); }
  g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.clip();
  degrade(g, cx - rx, cy - ry, rx * 2, ry * 2, nuit ? ['#06051A', '#141236', '#2A2858'] : moment === 'soir' ? ['#3A3E7A', '#C06A6A', '#F0A070'] : ['#3E7EC4', '#6FA7DC', '#A8CCEC', '#E3EEEC']);
  if (nuit) for (let i = 0; i < 30; i++) R(g, cx - rx + bruit(i) * rx * 2, cy - ry + bruit(i + 1) * ry * 0.8, 1, 1, bruit(i + 2) > 0.7 ? '#FFFFFF' : '#8E8CC0');
  // le sol, tout en bas, par une trouée : un damier de champs et une rivière, ou la nuit, les lumières des villes
  const sol = enCache(`av-sol|${nuit ? 1 : 0}`, 300, 60, (gg) => motif(gg, 0, 0, 300, 60, (px, py) => {
    if (nuit) return hash(px >> 1, py >> 1) > 0.93 ? (hash(px, py) > 0.5 ? '#FFD98A' : '#F0A030') : (Math.abs(py - 30 - Math.sin(px / 30) * 10) < 1 ? '#3A3A60' : '#0A0A18');
    if (Math.abs(py - 30 - Math.sin(px / 30) * 10) < 1.5) return '#5E94AC';
    const c = Math.floor(px / 14 + py / 9) % 4; return ['#9DBB5E', '#C8B478', '#6E9440', '#B4C890'][c];
  }));
  if (sol) g.drawImage(sol, cx - rx - ((t * 6) % 120), cy + 34);
  // la mer de nuages, éclairée par-dessus ; le Fuji qui dépasse, au loin
  const fx = cx + rx - ((t * 5) % (rx * 2 + 100)) + 40;
  R(g, fx - 1, cy - 10, 2, 2, '#FFFFFF'); for (let k = 0; k < 22; k++) R(g, fx - k, cy - 10 + k * 0.7, k * 2, 1, k < 6 ? '#F4F6FA' : nuit ? '#2A2C4A' : '#7E8EA8');
  for (let i = 0; i < 9; i++) {
    const x = cx + rx - ((t * (24 + (i % 3) * 10) + i * 47) % (rx * 2 + 140)) + 70, y = cy + 6 + (i % 3) * 14;
    g.fillStyle = nuit ? 'rgba(70,72,120,0.85)' : moment === 'soir' ? 'rgba(255,214,190,0.95)' : 'rgba(255,255,255,0.95)'; g.beginPath(); g.ellipse(x, y, 34 + (i % 4) * 6, 9 + (i % 2) * 4, 0, 0, Math.PI * 2); g.fill();
    g.fillStyle = nuit ? 'rgba(40,42,80,0.6)' : 'rgba(200,210,226,0.7)'; g.beginPath(); g.ellipse(x + 4, y + 5, 30 + (i % 4) * 6, 5, 0, 0, Math.PI * 2); g.fill();
  }
  // l'aile, ses volets, le feu de position (qui s'allume et s'éteint en fondu)
  g.fillStyle = nuit ? '#4A4E66' : '#C9CDD4'; g.beginPath(); g.moveTo(cx - rx, cy + 28); g.lineTo(cx + 26, cy + 50); g.lineTo(cx + 34, cy + 40); g.lineTo(cx + 36, cy + 58); g.lineTo(cx - rx, cy + 64); g.fill();
  g.strokeStyle = nuit ? '#2A2E44' : '#A8ACB4'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx - rx, cy + 52); g.lineTo(cx + 20, cy + 58); g.stroke();
  const f = Math.max(0, Math.sin(t * 1.6)); if (nuit || moment === 'soir') { halo(g, cx + 34, cy + 42, 10, '255,80,70', 0.6 * f); R(g, cx + 33, cy + 41, 3, 3, f > 0.5 ? '#FF6050' : '#8E2A24'); }
  g.restore();
  g.strokeStyle = '#A8A49A'; g.lineWidth = 6; g.beginPath(); g.ellipse(cx, cy, rx + 3, ry + 3, 0, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = '#F4F0E8'; g.lineWidth = 3; g.beginPath(); g.ellipse(cx, cy, rx + 8, ry + 8, 0, 0, Math.PI * 2); g.stroke();
  R(g, cx - 30, cy - ry - 6, 60, 5, '#D8D2C6'); R(g, cx - 30, cy - ry - 2, 60, 1, '#B8B2A6'); // le volet du hublot, relevé
  // le dossier du siège devant, l'écran, la tablette repliée
  R(g, 0, 196, 284, 20, '#5E5A52'); R(g, 0, 196, 284, 2, '#8C8478');
  R(g, 284, 138, 100, 78, '#2C3448'); R(g, 284, 138, 100, 3, '#3E4A66'); R(g, 284, 138, 3, 78, '#3E4A66'); R(g, 296, 150, 72, 40, '#14161C'); R(g, 298, 152, 68, 36, nuit ? '#1A2A4A' : '#2A4A6E');
  for (let k = 0; k < 6; k++) R(g, 302 + k * 10, 178 - Math.round(Math.sin(k * 1.3) * 4), 6, 1, '#8AC8F0'); texte(g, 'TOKYO', 312, 158, '#E8E4DC');
  R(g, 284, 200, 100, 2, '#1A2030');
}

/** Le trajet `sens` au moment `moment`, `t` secondes après le départ. */
export function trajetMisEnScene(g, sens, moment, t) {
  ({ train, bus, velo, taxi, avion })[sens]?.(g, moment, t);
}
export const TRAJETS_MIS_EN_SCENE = Object.freeze(['train', 'bus', 'velo', 'taxi', 'avion']);
