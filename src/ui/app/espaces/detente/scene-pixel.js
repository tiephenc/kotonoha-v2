// KOTONOHA 2 · salle lofi : la maison de campagne en pixel art, qui change avec le moment (matin, jour, soir, nuit) et la saison
// (printemps : pétales ; été : lucioles et papillons ; automne : érables et feuilles ; hiver : neige). Palette lofi limitée
// demandée par l'utilisateur (orange #BC6C25 à la place du rouge, olive #606C38, sable #DDA15E, crème #FEFAE0, vert forêt #283618
// pour les traits sombres) et ses mélanges ;
// la lumière du moment assombrit tout, sauf ce qui éclaire (fenêtres, lanternes, réverbère, étoiles).
// Canvas 384 × 216 agrandi sans lissage ; décor seulement (aria-hidden). Les lanternes battent la mesure quand la boucle joue.
// Mouvement réduit : une image fixe, redessinée seulement quand le thème ou la saison change. Aucun contenu japonais, aucun son.
const W = 384, H = 216;
let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const STARS = [...Array(70)].map(() => [rnd(), rnd() * .5]), FLIES = [...Array(22)].map(() => [rnd(), rnd(), rnd() * 6]), DROPS = [...Array(80)].map(() => [rnd(), rnd()]);
const CHUTES = [...Array(46)].map(() => [rnd(), rnd(), rnd() * 6, rnd()]);

/** La palette lofi (image de référence de l'utilisateur). */
export const LOFI = Object.freeze({ rouge: '#BC6C25', vert: '#606C38', tendre: '#DDA15E', creme: '#FEFAE0', brun: '#283618' });
export const MOMENTS = Object.freeze(['matin', 'jour', 'soir', 'nuit']);
export const SAISONS_SCENE = Object.freeze(['printemps', 'ete', 'automne', 'hiver']);

const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
/** Mélange de deux couleurs (t = part de b). */
export const melange = (a, b, t) => { const x = hex(a), y = hex(b); return `#${x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('')}`; };
const ENCRE = '#160C0A';
/** Lumière ambiante du moment (1 : plein jour). */
const LUMIERE = { matin: .9, jour: 1, soir: .68, nuit: .3 };

/** Couleurs de la scène pour un moment et une saison. */
export function paletteScene(moment, saison) {
  const { rouge: R, vert: G, tendre: T, creme: C, brun: B } = LOFI, l = LUMIERE[moment] ?? 1;
  const ombre = (c) => melange(c, ENCRE, (1 - l) * .82);
  const ciel = {
    matin: [melange(T, C, .45), melange(C, R, .12)],
    jour: [melange(T, C, .25), C],
    soir: [melange(B, R, .55), melange(R, C, .55)],
    nuit: [melange(B, ENCRE, .6), melange(G, B, .55)],
  }[moment];
  const feuillage = { printemps: melange(R, C, .55), ete: G, automne: R, hiver: melange(G, B, .35) }[saison];
  const feuillage2 = { printemps: melange(R, C, .7), ete: melange(G, T, .35), automne: melange(R, B, .3), hiver: melange(G, B, .5) }[saison];
  const sol = saison === 'hiver' ? C : saison === 'automne' ? melange(T, B, .35) : T;
  return {
    ciel, l,
    m1: ombre(melange(T, C, saison === 'hiver' ? .75 : .4)), m2: ombre(melange(G, T, .45)), m3: ombre(G),
    sol: ombre(sol), sol2: ombre(melange(sol, G, .3)), eau: ombre(saison === 'hiver' ? melange(C, T, .25) : melange(T, C, .5)),
    feuillage: ombre(feuillage), feuillage2: ombre(feuillage2), tronc: ombre(B), cedre: ombre(saison === 'hiver' ? melange(G, B, .4) : G),
    mur: ombre(C), poutre: ombre(B), toit: ombre(G), toitL: ombre(melange(G, T, .3)), chemin: ombre(melange(C, B, .35)),
    neige: ombre(C), rouge: ombre(R), lumiere: melange(C, '#FFFFFF', .1), vitre: moment === 'jour' || moment === 'matin' ? ombre(melange(T, C, .55)) : melange(C, R, .08),
  };
}

/** Dessine une image de la scène. opt : {moment, saison, pluie, joue, battement (instant du dernier pas, ms)} (ou {nuit} hérité). */
export function dessinerScene(g, t, opt) {
  const moment = MOMENTS.includes(opt.moment) ? opt.moment : opt.nuit ? 'nuit' : 'jour';
  const saison = SAISONS_SCENE.includes(opt.saison) ? opt.saison : 'ete';
  const C = paletteScene(moment, saison), { rouge: Rg, creme: Cr } = LOFI;
  const sombre = moment === 'soir' || moment === 'nuit', nuit = moment === 'nuit';
  const R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
  const halo = (x, y, r, a) => { g.fillStyle = `rgba(244,240,187,${a})`; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); };
  const pulse = opt.joue ? Math.max(0, 1 - (performance.now() - (opt.battement || 0)) / 420) : 0;
  // Ciel
  const sky = g.createLinearGradient(0, 0, 0, 125); sky.addColorStop(0, C.ciel[0]); sky.addColorStop(1, C.ciel[1]); g.fillStyle = sky; g.fillRect(0, 0, W, 132);
  if (nuit) { STARS.forEach(([a, b], i) => { if ((i + Math.floor(t / 700)) % 9) R(a * W, b * 110, 1, 1, i % 6 ? Cr : LOFI.tendre); }); R(318, 22, 12, 12, Cr); R(322, 22, 8, 8, C.ciel[0]); }
  else if (moment === 'soir') { halo(70, 104, 30, .25); R(58, 92, 24, 24, melange(Rg, Cr, .35)); R(56, 98, 28, 2, C.ciel[0]); R(56, 104, 28, 2, C.ciel[0]); }
  else { R(moment === 'matin' ? 60 : 52, moment === 'matin' ? 60 : 26, 14, 14, melange(Cr, '#FFFFFF', .5));
    for (let k = 0; k < 3; k++) { const x = ((t / 90 + k * 140) % (W + 80)) - 60, y = 18 + k * 14; R(x, y, 40, 6, 'rgba(255,255,240,.7)'); R(x + 8, y - 4, 22, 6, 'rgba(255,255,240,.7)'); } }
  // Montagnes en trois plans (crêtes enneigées l'hiver)
  for (let x = 0; x < W; x++) {
    const h1 = 58 + Math.sin(x / 40) * 14 + Math.sin(x / 13) * 4, h2 = 40 + Math.sin(x / 27 + 2) * 10 + Math.sin(x / 9) * 3, h3 = 24 + Math.sin(x / 19 + 4) * 6;
    R(x, 130 - h1, 1, h1, C.m1); if (saison === 'hiver') R(x, 130 - h1, 1, 4, C.neige);
    R(x, 130 - h2, 1, h2, C.m2); R(x, 132 - h3, 1, h3, C.m3);
  }
  // Terrasses et reflets (gelées l'hiver)
  for (let y = 130; y < H; y += 12) { R(0, y, W, 12, C.sol); R(0, y + 2, W, 7, C.eau); R(0, y, W, 2, C.sol2);
    if (saison !== 'hiver') for (let x = (y * 7) % 9; x < W; x += 9) R(x, y + 3, 1, 4, C.sol); }
  if (sombre) { g.fillStyle = 'rgba(244,240,187,.22)'; g.fillRect(300, 133, 30, 2); g.fillRect(304, 145, 22, 2); }
  // Chemin de pierres
  for (let k = 0; k < 7; k++) R(150 + k * 14, 206 - k * 9, 12, 4, C.chemin);
  // Arbres : cèdres aux bords, deux arbres de saison près de la maison (cerisiers, érables, arbres nus)
  [[22, 70], [42, 54], [350, 66], [370, 82]].forEach(([x, h]) => { R(x - 1, 122, 3, 10, C.tronc); for (let k = 0; k < h; k += 4) { const w = (h - k) * .35 + 2; R(x - w / 2, 126 - k, w, 4, C.cedre); if (saison === 'hiver' && k % 8 === 0) R(x - w / 2, 126 - k, w, 1, C.neige); } });
  const arbre = (x, y) => {
    R(x - 1, y, 3, 22, C.tronc); R(x - 6, y + 4, 6, 2, C.tronc); R(x + 2, y + 2, 7, 2, C.tronc);
    if (saison === 'hiver') { R(x - 7, y + 3, 6, 1, C.neige); R(x + 2, y + 1, 7, 1, C.neige); return; }
    for (const [dx, dy, w] of [[-14, -6, 28], [-18, -1, 36], [-12, -12, 24], [-15, 4, 30]]) R(x + dx, y + dy, w, 6, C.feuillage);
    for (const [dx, dy] of [[-10, -9], [4, -4], [-14, 2], [8, 3], [-2, -12], [12, -2]]) R(x + dx, y + dy, 4, 3, C.feuillage2);
  };
  arbre(150, 104); arbre(330, 106);
  // La maison : murs de plâtre, poutres, fenêtres, porte coulissante, toit de tuiles vertes
  const hx = 190, hy = 92, hw = 116, hh = 44;
  R(hx, hy, hw, hh, C.mur); for (let x = hx; x <= hx + hw; x += 29) R(x, hy, 2, hh, C.poutre); R(hx, hy + hh - 3, hw, 3, C.poutre);
  // Fenêtre douillette : lueur le soir et la nuit, une plante et un chat endormi dans l'embrasure
  const fx = hx + 8, fy = hy + 10;
  if (sombre) halo(fx + 15, fy + 11, 22, nuit ? .16 : .1);
  R(fx, fy, 30, 22, C.vitre); for (let x = fx; x <= fx + 30; x += 10) R(x, fy, 1, 22, C.poutre); R(fx, fy + 11, 30, 1, C.poutre);
  R(fx - 2, fy + 22, 34, 2, C.poutre);
  R(fx + 3, fy + 16, 4, 6, C.rouge); R(fx + 3, fy + 12, 4, 4, melange(LOFI.vert, ENCRE, sombre ? .4 : 0));
  R(fx + 20, fy + 17, 8, 5, sombre ? melange(LOFI.brun, ENCRE, .3) : C.poutre); R(fx + 26, fy + 15, 2, 2, sombre ? melange(LOFI.brun, ENCRE, .3) : C.poutre);
  const dx = hx + 52; R(dx, hy + 8, 36, hh - 11, sombre ? melange(Cr, Rg, .1) : C.vitre); R(dx + 17, hy + 8, 2, hh - 11, C.poutre); for (let y = hy + 16; y < hy + hh - 3; y += 8) R(dx, y, 36, 1, C.poutre);
  if (sombre) { g.fillStyle = `rgba(244,240,187,${nuit ? .2 : .12})`; g.fillRect(dx - 10, hy + hh, 56, 10); }
  // Toit
  R(hx - 12, hy - 4, hw + 24, 6, C.toit); for (let k = 0; k < 4; k++) R(hx - 8 + k * 3, hy - 10 - k * 4, hw + 16 - k * 6, 6, k % 2 ? C.toitL : C.toit); R(hx + 10, hy - 26, hw - 20, 3, C.toitL);
  for (let x = hx - 12; x < hx + hw + 12; x += 5) R(x, hy + 1, 2, 2, C.toitL);
  if (saison === 'hiver') { R(hx - 12, hy - 6, hw + 24, 3, C.neige); for (let k = 0; k < 4; k++) R(hx - 8 + k * 3, hy - 11 - k * 4, hw + 16 - k * 6, 2, C.neige); R(hx + 10, hy - 28, hw - 20, 2, C.neige); }
  // Noren rouge de l'entrée
  R(dx - 2, hy + 8, 40, 14, C.rouge); for (const k of [10, 20, 30]) R(dx - 2 + k, hy + 8, 1, 14, melange(C.rouge, ENCRE, .35)); R(dx + 14, hy + 12, 8, 6, C.mur);
  // Lanternes rouges et guirlande sous l'avant-toit
  const lamp = (x, y, w, h, i) => { const fl = sombre ? .75 + .25 * Math.sin(t / 360 + i * 1.9) + pulse * .6 : pulse * .5;
    if (fl > .05) { g.fillStyle = `rgba(218,44,56,${(sombre ? .18 : .1) * fl})`; g.beginPath(); g.arc(x + w / 2, y + h / 2, w * 2.2, 0, 7); g.fill(); }
    R(x + 1, y - 1, w - 2, 1, LOFI.brun); R(x, y, w, h, sombre ? melange(Rg, Cr, .15) : Rg); R(x + 1, y + h, w - 2, 1, LOFI.brun); R(x, y + h / 3, w, 1, 'rgba(0,0,0,.25)'); R(x, y + 2 * h / 3, w, 1, 'rgba(0,0,0,.25)');
    if (sombre || pulse > .2) R(x + 2, y + 2, 1, h - 4, `rgba(244,240,187,${Math.min(1, .5 * fl + pulse * .4)})`); };
  lamp(dx - 12, hy + 8, 7, 11, 0); lamp(dx + 41, hy + 8, 7, 11, 1);
  for (let k = 0; k < 9; k++) { const x = hx - 6 + k * 15, y = hy + 3 + Math.sin(k * 1.3) * 1.5; R(x, hy + 2, 15, 1, LOFI.brun); lamp(x + 5, y + 2, 4, 5, k + 2); }
  // Banc, pots, cheminée qui fume
  R(hx + 92, hy + hh - 8, 20, 3, C.poutre); R(hx + 94, hy + hh - 5, 2, 5, C.poutre); R(hx + 108, hy + hh - 5, 2, 5, C.poutre);
  [[hx - 22, 0], [hx - 13, 0], [hx - 18, 1]].forEach(([x, up]) => { const y = hy + hh - 10 - up * 9; R(x, y, 9, 10, C.poutre); R(x, y + 2, 9, 1, C.mur); R(x + 2, y + 4, 5, 2, C.rouge); });
  R(hx + hw - 18, hy - 34, 6, 14, C.poutre);
  for (let k = 0; k < 4; k++) { const a = ((t / 60 + k * 22) % 88), x = hx + hw - 15 + Math.sin(t / 500 + k) * 3 + a * .25, y = hy - 36 - a * .5; g.fillStyle = `rgba(244,240,187,${.4 * (1 - a / 88)})`; g.fillRect(x, y, 3 + a / 30, 2); }
  // Réverbère au bord du chemin (allumé le soir et la nuit)
  const rx = 128, ry = 150;
  R(rx, ry, 2, 52, LOFI.brun); R(rx - 3, ry + 50, 8, 3, LOFI.brun); R(rx - 2, ry - 2, 6, 2, LOFI.brun);
  if (sombre) { halo(rx + 1, ry + 4, 18, nuit ? .2 : .12); g.fillStyle = `rgba(244,240,187,${nuit ? .1 : .06})`; g.beginPath(); g.moveTo(rx - 2, ry + 6); g.lineTo(rx - 16, ry + 54); g.lineTo(rx + 18, ry + 54); g.lineTo(rx + 4, ry + 6); g.fill(); }
  R(rx - 2, ry, 6, 6, sombre ? C.lumiere : melange(Cr, LOFI.brun, .35)); R(rx - 3, ry - 1, 8, 1, LOFI.brun);
  // Notes de musique qui s'échappent quand on joue
  if (opt.joue) for (let k = 0; k < 3; k++) { const a = ((performance.now() / 22 + k * 40) % 120), x = dx + 18 + Math.sin(a / 14 + k) * 10 + a * .3, y = hy - a * .6; g.fillStyle = sombre ? `rgba(244,240,187,${.85 * (1 - a / 120)})` : `rgba(67,41,31,${.8 * (1 - a / 120)})`; g.fillRect(x, y, 2, 2); g.fillRect(x + 1, y - 4, 1, 4); }
  // Vie de la saison : lucioles et papillons (été), pétales (printemps), feuilles (automne), flocons (hiver)
  if (saison === 'ete') FLIES.forEach(([a, b, ph], i) => { const x = a * W + Math.sin(t / 900 + ph) * 8, y = 150 + b * 60 + Math.cos(t / 700 + ph) * 4;
    if (sombre) { if (Math.sin(t / 400 + ph * 3) > -.2) { R(x, y, 1, 1, LOFI.tendre); g.fillStyle = 'rgba(221,161,94,.22)'; g.fillRect(x - 1, y - 1, 3, 3); } } else if (i < 5) { R(x, y - 30, 2, 1, Rg); R(x + 2, y - 31, 1, 1, Rg); } });
  else {
    const coul = saison === 'printemps' ? [melange(Rg, Cr, .6), melange(Rg, Cr, .75)] : saison === 'automne' ? [Rg, melange(Rg, LOFI.brun, .3)] : [Cr, '#FFFFFF'];
    const vitesse = saison === 'hiver' ? .03 : .045, n = saison === 'hiver' ? CHUTES.length : 26;
    CHUTES.slice(0, n).forEach(([a, b, ph, s], i) => {
      const y = (b * H + t * vitesse * (0.6 + s)) % H, x = (a * W + Math.sin(t / 700 + ph) * 10 + y * (saison === 'hiver' ? .05 : .3)) % W;
      g.fillStyle = sombre && saison !== 'hiver' ? melange(coul[i % 2], ENCRE, .35) : coul[i % 2];
      g.fillRect(x, y, saison === 'hiver' ? (s > .6 ? 2 : 1) : 2, saison === 'hiver' ? (s > .6 ? 2 : 1) : 1);
    });
  }
  // Pluie
  if (opt.pluie) { g.fillStyle = sombre ? 'rgba(244,240,187,.35)' : 'rgba(34,111,84,.4)'; DROPS.forEach(([a, b]) => { const y = (b * H + t * .18) % H, x = (a * W + y * .25) % W; g.fillRect(x, y, 1, 4); }); }
}

/**
 * Crée la scène : un <canvas> décoratif et son animation.
 * @param {{moment?: () => string, saison?: () => string, theme?: () => 'jour'|'nuit', pluie?: () => boolean, joue?: () => boolean, battement?: () => number, reduit?: () => boolean}} src
 * @returns {{element: HTMLCanvasElement, arreter: () => void, redessiner: () => void}}
 */
export function creerSceneMaison(src) {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H; cv.className = 'sd-pixel'; cv.setAttribute('aria-hidden', 'true');
  const g = cv.getContext('2d');
  let id = 0, vivant = true;
  const opts = () => ({ moment: src.moment?.(), saison: src.saison?.(), nuit: src.theme?.() === 'nuit', pluie: !!src.pluie?.(), joue: !!src.joue?.(), battement: src.battement?.() ?? 0 });
  const dessiner = (t) => { if (g) { const o = opts(); cv.dataset.moment = o.moment ?? (o.nuit ? 'nuit' : 'jour'); cv.dataset.saison = o.saison ?? ''; dessinerScene(g, t, o); } };
  const reduit = () => !!src.reduit?.();
  const boucle = (t) => { if (!vivant) return; dessiner(t); id = reduit() ? 0 : requestAnimationFrame(boucle); };
  const obs = typeof MutationObserver === 'function' ? new MutationObserver(() => { if (reduit()) dessiner(0); }) : null;
  obs?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-saison'] });
  boucle(0);
  return { element: cv, redessiner: () => dessiner(reduit() ? 0 : performance.now()), arreter: () => { vivant = false; if (id) cancelAnimationFrame(id); obs?.disconnect(); } };
}
/** Nom historique (izakaya de la V1). */
export const creerSceneIzakaya = creerSceneMaison;
