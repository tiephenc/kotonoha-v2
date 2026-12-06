// KOTONOHA 2 · intérieur de la maison lofi, en pixel art (canvas 384 × 216) : mur de plâtre et piliers de bois, tatamis, fenêtre
// shōji ouverte sur le ciel du moment et de la saison (palette de la salle lofi), étagère aux souvenirs, alcôve (tokonoma),
// bibliothèque, télévision, coffre, table, lampe et suspension. L'avatar et son compagnon se tiennent au milieu.
// Image fixe : redessinée quand l'état, le thème ou la saison change (aucune animation, donc rien à couper en mouvement réduit).
// Le canvas est décoratif (aria-hidden) : la vue pose par-dessus des boutons nommés pour chaque meuble.
import { peindre } from './pixel.js';
import { melange, paletteScene, MOMENTS, SAISONS_SCENE } from '../detente/scene-pixel.js';
import { GENERIQUES } from './images.js';

export const W = 384, H = 216;
const ENCRE = '#160C0A';

/** Zones des meubles (en pixels du canvas), reprises par les boutons de la vue (en pourcentages). */
export const ZONES = Object.freeze({
  etagere: { x: 10, y: 30, w: 104, h: 104 },
  plafond: { x: 44, y: 0, w: 36, h: 30 },
  fenetre: { x: 138, y: 18, w: 96, h: 80 },
  avatar: { x: 168, y: 104, w: 40, h: 64 },
  compagnon: { x: 208, y: 150, w: 36, h: 24 },
  table: { x: 112, y: 160, w: 52, h: 40 },
  lampe: { x: 244, y: 112, w: 32, h: 44 },
  alcove: { x: 284, y: 22, w: 60, h: 124 },
  bibliotheque: { x: 348, y: 40, w: 32, h: 112 },
  tele: { x: 296, y: 156, w: 44, h: 44 },
  coffre: { x: 18, y: 164, w: 44, h: 36 },
});

/**
 * Dessine la pièce.
 * @param {CanvasRenderingContext2D} g
 * @param {{moment?: string, saison?: string, avatar: string[], compagnon?: string[]|null, decor: Record<string, string[]|null>,
 *   souvenirs: string[][], livres: number, carnets: number}} s
 */
export function dessinerInterieur(g, s) {
  const moment = MOMENTS.includes(s.moment) ? s.moment : 'jour', saison = SAISONS_SCENE.includes(s.saison) ? s.saison : 'ete';
  const P = paletteScene(moment, saison), l = P.l;
  const sombre = (c) => melange(c, ENCRE, (1 - l) * .62);
  const R = (x, y, w, h, c) => { g.fillStyle = sombre(c); g.fillRect(x, y, w, h); };
  const img = (im, x, y, e = 1, propre = false) => im && peindre(g, im, x, y, { e, teinte: propre ? (c) => c : sombre });
  g.clearRect(0, 0, W, H);

  // Mur de plâtre, piliers et poutres
  R(0, 0, W, 150, '#EFE6CF'); R(0, 0, W, 8, '#6B4226'); R(0, 8, W, 2, '#4A3B30'); R(0, 142, W, 8, '#6B4226');
  for (const x of [0, 124, 276, 378]) { R(x, 0, 6, 150, '#9C6B3F'); R(x + 4, 0, 2, 150, '#6B4226'); }
  R(0, 98, 124, 4, '#9C6B3F');

  // Fenêtre shōji : ciel du moment, montagne lointaine, croisillons
  const f = ZONES.fenetre;
  const ciel = g.createLinearGradient(0, f.y, 0, f.y + f.h);
  ciel.addColorStop(0, P.ciel[0]); ciel.addColorStop(1, P.ciel[1]);
  g.fillStyle = ciel; g.fillRect(f.x, f.y, f.w, f.h);
  g.fillStyle = P.m1; for (let x = 0; x < f.w; x++) { const hm = 18 + Math.round(10 * Math.sin((x + 8) / 14)); g.fillRect(f.x + x, f.y + f.h - hm, 1, hm); }
  g.fillStyle = P.m3; for (let x = 0; x < f.w; x++) { const hm = 8 + Math.round(4 * Math.sin(x / 7)); g.fillRect(f.x + x, f.y + f.h - hm, 1, hm); }
  if (saison === 'hiver') { g.fillStyle = P.neige; g.fillRect(f.x, f.y + f.h - 4, f.w, 4); }
  if (moment === 'nuit') { g.fillStyle = '#FEFAE0'; [[12, 10], [40, 6], [70, 14], [86, 8], [26, 22]].forEach(([a, b]) => g.fillRect(f.x + a, f.y + b, 1, 1)); g.fillRect(f.x + 62, f.y + 8, 6, 6); }
  else if (moment === 'soir') { g.fillStyle = melange('#BC6C25', '#FEFAE0', .35); g.fillRect(f.x + 64, f.y + 36, 10, 10); }
  else { g.fillStyle = melange('#FEFAE0', '#FFFFFF', .5); g.fillRect(f.x + 70, f.y + 10, 8, 8); }
  R(f.x - 4, f.y - 4, f.w + 8, 4, '#6B4226'); R(f.x - 4, f.y + f.h, f.w + 8, 4, '#6B4226'); R(f.x - 4, f.y, 4, f.h, '#6B4226'); R(f.x + f.w, f.y, 4, f.h, '#6B4226');
  R(f.x + f.w / 2 - 1, f.y, 2, f.h, '#9C6B3F');
  for (const k of [1, 2, 3]) R(f.x, f.y + (f.h / 4) * k, f.w, 1, '#9C6B3F');
  img(s.decor.fenetre, f.x + 8, f.y, 2);

  // Tatamis (bandes de bordure vertes)
  R(0, 150, W, 66, '#C9B97A');
  for (let y = 152; y < H; y += 3) R(0, y, W, 1, '#BBA968');
  R(0, 150, W, 2, '#606C38'); R(0, 182, W, 2, '#606C38'); for (const x of [96, 192, 288]) R(x, 150, 2, 66, '#606C38');

  // Étagère aux souvenirs (3 rangs de 5)
  const e = ZONES.etagere;
  R(e.x, e.y, e.w, e.h, '#6B4226'); R(e.x + 3, e.y + 3, e.w - 6, e.h - 6, '#4A3B30');
  for (let r = 0; r < 3; r++) R(e.x, e.y + 32 + r * 34, e.w, 3, '#9C6B3F');
  s.souvenirs.slice(0, 15).forEach((im, i) => img(im, e.x + 4 + (i % 5) * 20, e.y + 14 + Math.floor(i / 5) * 34));

  // Alcôve (tokonoma) : mur (rouleau, assiette) et pied (plante, objet posé)
  const a = ZONES.alcove;
  R(a.x, a.y, a.w, a.h, '#9C6B3F'); R(a.x + 4, a.y + 4, a.w - 8, a.h - 12, '#E2D6B8'); R(a.x, a.y + a.h - 10, a.w, 10, '#6B4226'); R(a.x + 2, a.y + a.h - 10, a.w - 4, 2, '#9C6B3F');
  img(s.decor.mur, a.x + 14, a.y + 12, 2);
  img(s.decor.sol, a.x + 14, a.y + a.h - 10 - 32, 2);

  // Bibliothèque : un dos de livre par lecture possédée
  const b = ZONES.bibliotheque;
  R(b.x, b.y, b.w, b.h, '#6B4226'); R(b.x + 2, b.y + 2, b.w - 4, b.h - 4, '#4A3B30');
  for (let r = 0; r < 4; r++) R(b.x, b.y + 26 + r * 27, b.w, 2, '#9C6B3F');
  const dos = ['#A3302A', '#2C4A7E', '#606C38', '#B8862B', '#5B3A6E', '#3B6E8C', '#BC6C25'];
  for (let i = 0; i < Math.min(s.livres, 24); i++) { const r = Math.floor(i / 6), c = i % 6; R(b.x + 3 + c * 4.4, b.y + 6 + r * 27 + (c % 2), 3, 20 - (c % 2), dos[i % dos.length]); }

  // Plafond (suspension), lampe, table, télévision, coffre
  img(s.decor.plafond, ZONES.plafond.x + 2, ZONES.plafond.y, 2, true);
  img(s.decor.lampe, ZONES.lampe.x, ZONES.lampe.y + 10, 2, true);
  img(s.decor.table, ZONES.table.x + 2, ZONES.table.y + 4, 3);
  img(GENERIQUES.tele, ZONES.tele.x + 6, ZONES.tele.y + 6, 2);
  if (s.carnets) for (let i = 0; i < Math.min(s.carnets, 6); i++) R(ZONES.tele.x + 6 + i * 6, ZONES.tele.y + 40, 5, 3, dos[(i + 2) % dos.length]);
  const c = ZONES.coffre;
  R(c.x, c.y + 8, c.w, c.h - 8, '#8E4A16'); R(c.x, c.y, c.w, 10, '#BC6C25'); R(c.x, c.y + 10, c.w, 2, '#4A3B30');
  R(c.x + 4, c.y, 3, c.h, '#4A3B30'); R(c.x + c.w - 7, c.y, 3, c.h, '#4A3B30'); R(c.x + c.w / 2 - 3, c.y + 8, 6, 7, '#E9C46A');

  // Avatar et compagnon
  img(s.avatar, ZONES.avatar.x + 4, ZONES.avatar.y + 16, 2);
  if (s.compagnon) img(s.compagnon, ZONES.compagnon.x + 2, ZONES.compagnon.y + 2, 2);

  // Pénombre du soir et de la nuit : la lampe et la suspension éclairent.
  if (l < .9) {
    const halo = (x, y, r) => { const gr = g.createRadialGradient(x, y, 2, x, y, r); gr.addColorStop(0, 'rgba(254,250,224,.28)'); gr.addColorStop(1, 'rgba(254,250,224,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); };
    if (s.decor.lampe) halo(ZONES.lampe.x + 16, ZONES.lampe.y + 26, 70);
    if (s.decor.plafond) halo(ZONES.plafond.x + 18, ZONES.plafond.y + 18, 56);
  }
}

/**
 * Crée l'intérieur : un <canvas> décoratif, redessiné à la demande et quand le thème ou la saison du site change.
 * @param {() => Parameters<typeof dessinerInterieur>[1]} etat
 */
export function creerInterieur(etat) {
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H; cv.className = 'mai-toile'; cv.setAttribute('aria-hidden', 'true');
  const g = cv.getContext('2d');
  const dessiner = () => { if (!g) return; const s = etat(); cv.dataset.moment = s.moment ?? ''; dessinerInterieur(g, s); };
  const obs = typeof MutationObserver === 'function' ? new MutationObserver(dessiner) : null;
  obs?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-saison'] });
  dessiner();
  return { element: cv, redessiner: dessiner, arreter: () => obs?.disconnect() };
}
