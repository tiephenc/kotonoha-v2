// KOTONOHA 2 · salle lofi : scène pixel art de l'izakaya de campagne, jour et nuit (reprise de la scène de la V1, app/lofi.js).
// Canvas 384 × 216 agrandi sans lissage ; décor seulement (aria-hidden). Les lanternes battent la mesure quand la boucle joue.
// Mouvement réduit : une image fixe, redessinée seulement quand le thème change. Aucun contenu japonais, aucun son.
const W = 384, H = 216;
let seed = 3; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const STARS = [...Array(70)].map(() => [rnd(), rnd() * .55]), FLIES = [...Array(18)].map(() => [rnd(), rnd(), rnd() * 6]), DROPS = [...Array(80)].map(() => [rnd(), rnd()]);
const P = {
  jour: { sky: ['#9FC3D6', '#E8E2C8'], m1: '#8FA6A8', m2: '#6E8C6A', m3: '#4F6B3B', paddy: '#7FA35A', water: '#B9D2D0', wood: '#6B4528', woodD: '#4A2E19', roof: '#3E4550', roofL: '#5A6270', paper: '#EFE6CF', path: '#B79B72', tree: '#2F4A22', trunk: '#4A2E19' },
  nuit: { sky: ['#0E1430', '#2A2340'], m1: '#1E2440', m2: '#182030', m3: '#121A14', paddy: '#1C2A16', water: '#26304A', wood: '#2E1E12', woodD: '#1E140C', roof: '#14171E', roofL: '#232833', paper: '#F2B860', path: '#3A2E22', tree: '#0D150B', trunk: '#1A120A' },
};
/** Dessine une image de la scène. opt : {nuit, pluie, joue, battement (instant du dernier pas, ms)}. */
export function dessinerScene(g, t, opt) {
  const night = opt.nuit, C = P[night ? 'nuit' : 'jour'], R = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(x | 0, y | 0, w | 0, h | 0); };
  const pulse = opt.joue ? Math.max(0, 1 - (performance.now() - (opt.battement || 0)) / 420) : 0;
  const sky = g.createLinearGradient(0, 0, 0, 120); sky.addColorStop(0, C.sky[0]); sky.addColorStop(1, C.sky[1]); g.fillStyle = sky; g.fillRect(0, 0, W, 130);
  if (night) { STARS.forEach(([a, b], i) => { if ((i + Math.floor(t / 700)) % 9) R(a * W, b * 110, 1, 1, i % 5 ? '#E8DCC0' : '#9FB3E0'); }); R(318, 22, 12, 12, '#F2E6C4'); R(322, 22, 8, 8, C.sky[0]); }
  else { R(52, 28, 14, 14, '#F7EFC8'); for (let k = 0; k < 3; k++) { const x = ((t / 90 + k * 140) % (W + 80)) - 60, y = 18 + k * 14; R(x, y, 40, 6, 'rgba(255,255,255,.75)'); R(x + 8, y - 4, 22, 6, 'rgba(255,255,255,.75)'); }
    for (let k = 0; k < 2; k++) { const x = ((t / 40 + k * 70) % (W + 40)) - 20, y = 40 + k * 8 + Math.sin(t / 300 + k) * 2; R(x, y, 3, 1, '#2A2A2A'); R(x + 3, y - 1, 3, 1, '#2A2A2A'); } }
  // Montagnes en trois plans
  for (let x = 0; x < W; x++) {
    const h1 = 58 + Math.sin(x / 40) * 14 + Math.sin(x / 13) * 4, h2 = 40 + Math.sin(x / 27 + 2) * 10 + Math.sin(x / 9) * 3, h3 = 24 + Math.sin(x / 19 + 4) * 6;
    R(x, 130 - h1, 1, h1, C.m1); R(x, 130 - h2, 1, h2, C.m2); R(x, 132 - h3, 1, h3, C.m3);
  }
  // Rizières en terrasses et reflets
  for (let y = 130; y < H; y += 12) { R(0, y, W, 12, C.paddy); R(0, y + 2, W, 7, C.water); R(0, y, W, 2, C.m3);
    for (let x = (y * 7) % 9; x < W; x += 9) R(x, y + 3, 1, 4, C.paddy); }
  if (night) { R(300, 133, 30, 2, 'rgba(242,180,96,.35)'); R(304, 145, 22, 2, 'rgba(242,180,96,.22)'); }
  // Chemin de pierres
  for (let k = 0; k < 7; k++) R(150 + k * 14, 206 - k * 9, 12, 4, C.path);
  // Grands cèdres
  [[24, 70], [44, 54], [342, 64], [366, 80]].forEach(([x, h]) => { R(x - 1, 130 - 8, 3, 10, C.trunk); for (let k = 0; k < h; k += 4) { const w = (h - k) * .35 + 2; R(x - w / 2, 126 - k, w, 4, C.tree); } });
  // L'izakaya : murs, porte coulissante, toit de tuiles
  const hx = 190, hy = 92, hw = 116, hh = 44;
  R(hx, hy, hw, hh, C.wood); for (let x = hx; x < hx + hw; x += 6) R(x, hy, 1, hh, C.woodD);
  R(hx + 8, hy + 10, 30, 22, C.paper); for (let x = hx + 8; x <= hx + 38; x += 10) R(x, hy + 10, 1, 22, C.woodD); R(hx + 8, hy + 21, 30, 1, C.woodD);
  const dx = hx + 52; R(dx, hy + 8, 36, hh - 8, C.paper); R(dx + 17, hy + 8, 2, hh - 8, C.woodD); for (let y = hy + 16; y < hy + hh; y += 8) R(dx, y, 36, 1, C.woodD);
  if (night) { g.fillStyle = 'rgba(246,180,90,.18)'; g.fillRect(dx - 10, hy + hh, 56, 10); }
  R(hx - 12, hy - 4, hw + 24, 6, C.roof); for (let k = 0; k < 4; k++) R(hx - 8 + k * 3, hy - 10 - k * 4, hw + 16 - k * 6, 6, k % 2 ? C.roofL : C.roof); R(hx + 10, hy - 26, hw - 20, 3, C.roofL);
  for (let x = hx - 12; x < hx + hw + 12; x += 5) R(x, hy + 1, 2, 2, C.roofL);
  // Noren de l'entrée
  R(dx - 2, hy + 8, 40, 14, '#24345A'); R(dx + 8, hy + 8, 1, 14, '#1A2440'); R(dx + 18, hy + 8, 1, 14, '#1A2440'); R(dx + 28, hy + 8, 1, 14, '#1A2440'); R(dx + 14, hy + 12, 8, 6, '#F4EAD6');
  // Lanternes rouges à l'entrée et guirlande sous l'avant-toit
  const lamp = (x, y, w, h, i) => { const fl = night ? .75 + .25 * Math.sin(t / 360 + i * 1.9) + pulse * .6 : pulse * .5;
    if (fl > .05) { g.fillStyle = `rgba(246,160,80,${(night ? .16 : .1) * fl})`; g.beginPath(); g.arc(x + w / 2, y + h / 2, w * 2.2, 0, 7); g.fill(); }
    R(x + 1, y - 1, w - 2, 1, '#241A13'); R(x, y, w, h, night ? '#E8553C' : '#C8402E'); R(x + 1, y + h, w - 2, 1, '#241A13'); R(x, y + h / 3, w, 1, 'rgba(0,0,0,.25)'); R(x, y + 2 * h / 3, w, 1, 'rgba(0,0,0,.25)');
    if (night || pulse > .2) R(x + 2, y + 2, 1, h - 4, `rgba(255,225,160,${Math.min(1, .5 * fl + pulse * .4)})`); };
  lamp(dx - 12, hy + 8, 7, 11, 0); lamp(dx + 41, hy + 8, 7, 11, 1);
  for (let k = 0; k < 9; k++) { const x = hx - 6 + k * 15, y = hy + 3 + Math.sin(k * 1.3) * 1.5; R(x, hy + 2, 15, 1, '#241A13'); lamp(x + 5, y + 2, 4, 5, k + 2); }
  // Enseigne, banc, tonneaux de saké, cheminée qui fume
  R(hx + 96, hy + 12, 12, 20, '#E9DCC0'); for (let k = 0; k < 3; k++) R(hx + 100, hy + 15 + k * 5, 4, 3, '#241A13');
  R(hx + 8, hy + hh - 4, 30, 3, C.woodD); R(hx + 10, hy + hh - 1, 2, 4, C.woodD); R(hx + 34, hy + hh - 1, 2, 4, C.woodD);
  [[hx - 22, 0], [hx - 13, 0], [hx - 18, 1]].forEach(([x, up]) => { const y = hy + hh - 10 - up * 9; R(x, y, 9, 10, '#C9A06A'); R(x, y + 2, 9, 1, '#5A3B22'); R(x, y + 7, 9, 1, '#5A3B22'); R(x + 2, y + 4, 5, 2, '#A3302A'); });
  R(hx + hw - 18, hy - 34, 6, 14, C.woodD);
  for (let k = 0; k < 4; k++) { const a = ((t / 60 + k * 22) % 88), x = hx + hw - 15 + Math.sin(t / 500 + k) * 3 + a * .25, y = hy - 36 - a * .5; g.fillStyle = `rgba(230,230,225,${.35 * (1 - a / 88)})`; g.fillRect(x, y, 3 + a / 30, 2); }
  // Notes de musique qui s'échappent quand on joue
  if (opt.joue) for (let k = 0; k < 3; k++) { const a = ((performance.now() / 22 + k * 40) % 120), x = dx + 18 + Math.sin(a / 14 + k) * 10 + a * .3, y = hy - a * .6; g.fillStyle = `rgba(${night ? '246,200,120' : '60,40,25'},${.8 * (1 - a / 120)})`; g.fillRect(x, y, 2, 2); g.fillRect(x + 1, y - 4, 1, 4); }
  // Lucioles (nuit) ou papillons (jour)
  FLIES.forEach(([a, b, ph], i) => { const x = a * W + Math.sin(t / 900 + ph) * 8, y = 150 + b * 60 + Math.cos(t / 700 + ph) * 4;
    if (night) { if (Math.sin(t / 400 + ph * 3) > -.2) { R(x, y, 1, 1, '#E8F59A'); g.fillStyle = 'rgba(232,245,154,.18)'; g.fillRect(x - 1, y - 1, 3, 3); } } else if (i < 4) R(x, y - 30, 2, 1, '#F2D27A'); });
  // Pluie
  if (opt.pluie) { g.fillStyle = night ? 'rgba(170,190,230,.5)' : 'rgba(90,110,130,.45)'; DROPS.forEach(([a, b]) => { const y = (b * H + t * .18) % H, x = (a * W + y * .25) % W; g.fillRect(x, y, 1, 4); }); }
}

/**
 * Crée la scène : un <canvas> décoratif et son animation.
 * @param {{theme: () => 'jour'|'nuit', pluie?: () => boolean, joue?: () => boolean, battement?: () => number, reduit?: () => boolean}} src
 * @returns {{element: HTMLCanvasElement, arreter: () => void, redessiner: () => void}}
 */
export function creerSceneIzakaya(src) {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H; cv.className = 'sd-pixel'; cv.setAttribute('aria-hidden', 'true');
  const g = cv.getContext('2d');
  let id = 0, vivant = true;
  const opts = () => ({ nuit: src.theme() === 'nuit', pluie: !!src.pluie?.(), joue: !!src.joue?.(), battement: src.battement?.() ?? 0 });
  const dessiner = (t) => { if (g) dessinerScene(g, t, opts()); };
  const reduit = () => !!src.reduit?.();
  const boucle = (t) => { if (!vivant) return; dessiner(t); id = reduit() ? 0 : requestAnimationFrame(boucle); };
  const obs = typeof MutationObserver === 'function' ? new MutationObserver(() => { if (reduit()) dessiner(0); }) : null;
  obs?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  boucle(0);
  return { element: cv, redessiner: () => dessiner(reduit() ? 0 : performance.now()), arreter: () => { vivant = false; if (id) cancelAnimationFrame(id); obs?.disconnect(); } };
}
