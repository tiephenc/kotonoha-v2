// KOTONOHA 2 · éclairage des pièces de la maison. Une carte de lumière est calculée pixel par pixel (lumière ambiante du moment,
// occlusion des coins, lampes, flaques de soleil ou de lune projetées par les fenêtres sur le sol), puis quantifiée en paliers
// tramés (matrice de Bayer) pour rester dans l'esprit du pixel art. Elle se compose en deux temps :
//  - `mul` multiplie la pièce (avatar, objets et compagnons compris) : la nuit assombrit tout, sauf autour des lampes ;
//  - `add` ajoute la lumière qui « déborde » (au-delà du blanc) : halos des lampes, éclat des flaques de soleil.
// Module pur pour le calcul (`calculerLumiere`), le canvas n'est touché que par `creerEclairage`.
import { bayer } from './rendu.js';

const PALIERS = 10;

/**
 * Lumière en un point. `def` : { ambiant: [r, g, b] (0–1), ao?: {haut, cotes, sol?}, lampes?: [{x, y, r, c: [r,g,b], i, ry?, bas?}],
 * flaques?: [{x, y, w, h, sol, dx, k, c, i, meneaux?: {v: number[], h: number[]}}] }.
 * @returns {[number, number, number]}
 */
export function lumiereEn(def, x, y, W) {
  const a = def.ambiant;
  let f = 1;
  if (def.ao) {
    const d = Math.min(x, W - 1 - x);
    f -= Math.max(0, 1 - y / 40) * (def.ao.haut ?? 0) + Math.max(0, 1 - d / 60) * (def.ao.cotes ?? 0);
    if (def.ao.sol !== undefined && y >= def.ao.sol && y < def.ao.sol + 10) f -= (1 - (y - def.ao.sol) / 10) * 0.12;
  }
  let r = a[0] * f, g = a[1] * f, b = a[2] * f;
  for (const L of def.lampes ?? []) {
    const dx = x - L.x, dy = (y - L.y) / (L.ry ?? 1), d2 = (dx * dx + dy * dy) / (L.r * L.r);
    if (d2 >= 1) continue;
    let k = (1 - d2); k *= k * L.i;
    if (L.bas && y < L.y) k *= Math.max(0, 1 + (y - L.y) / (L.r * 0.35));
    r += L.c[0] * k; g += L.c[1] * k; b += L.c[2] * k;
  }
  for (const F of def.flaques ?? []) {
    if (y < F.sol) continue;
    const u = y - F.sol, wy = F.y + F.h - u / F.k, wx = x - u * F.dx;
    if (wy < F.y || wx < F.x || wx >= F.x + F.w) continue;
    const m = F.meneaux;
    if (m && (m.v.some((v) => Math.abs(wx - v) < 1.2) || m.h.some((v) => Math.abs(wy - v) < 1.2))) continue;
    const k = F.i * (1 - u / (F.h / F.k + 1)) ** 0.6;
    r += F.c[0] * k; g += F.c[1] * k; b += F.c[2] * k;
  }
  return [r, g, b];
}

/** Paliers tramés : une valeur continue devient l'un des PALIERS niveaux, la trame dosant les deux voisins. */
const palier = (v, x, y) => Math.floor(v * PALIERS + bayer(x, y)) / PALIERS;

/** Remplit les données d'image `mul` et `add` (W × H × 4). Rend true si la lumière est neutre (plein jour sans effet). */
export function calculerLumiere(def, W, H, mul, add) {
  if (!def || (!def.lampes?.length && !def.flaques?.length && !def.ao && def.ambiant.every((v) => v >= 0.999))) return true;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const [r, g, b] = lumiereEn(def, x, y, W), i = (y * W + x) * 4;
    const pr = palier(r, x, y), pg = palier(g, x, y), pb = palier(b, x, y);
    mul[i] = Math.min(255, pr * 255); mul[i + 1] = Math.min(255, pg * 255); mul[i + 2] = Math.min(255, pb * 255); mul[i + 3] = 255;
    add[i] = Math.max(0, pr - 1) * 150; add[i + 1] = Math.max(0, pg - 1) * 150; add[i + 2] = Math.max(0, pb - 1) * 150; add[i + 3] = 255;
  }
  return false;
}

/** Éclairage d'une scène W × H : `appliquer(cible, calque, def)` compose le calque éclairé sur la cible. */
export function creerEclairage(W, H) {
  const toile = () => { const c = document.createElement('canvas'); c.width = W; c.height = H; return c; };
  const cm = toile(), ca = toile(), tmp = toile(), gm = cm.getContext('2d'), ga = ca.getContext('2d'), gt = tmp.getContext('2d');
  if (!gm || !ga || !gt) return { appliquer: (g, calque) => g.drawImage(calque, 0, 0), oublier() {} };
  const im = gm.createImageData(W, H), ia = ga.createImageData(W, H);
  let cle = null, neutre = true;
  return {
    /** Compose `calque` (la pièce, transparente là où l'on voit le ciel) éclairé selon `def` ; `cleDef` évite de recalculer. */
    appliquer(g, calque, def, cleDef) {
      if (cleDef !== cle) { cle = cleDef; neutre = calculerLumiere(def, W, H, im.data, ia.data); if (!neutre) { gm.putImageData(im, 0, 0); ga.putImageData(ia, 0, 0); } }
      if (neutre) { g.drawImage(calque, 0, 0); return; }
      gt.globalCompositeOperation = 'source-over'; gt.clearRect(0, 0, W, H); gt.drawImage(calque, 0, 0);
      gt.globalCompositeOperation = 'multiply'; gt.drawImage(cm, 0, 0);
      gt.globalCompositeOperation = 'destination-in'; gt.drawImage(calque, 0, 0);
      gt.globalCompositeOperation = 'source-over';
      g.drawImage(tmp, 0, 0);
      g.save(); g.globalCompositeOperation = 'lighter'; g.drawImage(ca, 0, 0); g.restore();
    },
    oublier() { cle = null; },
  };
}
