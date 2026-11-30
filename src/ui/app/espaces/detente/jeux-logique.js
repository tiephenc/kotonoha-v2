// KOTONOHA 2 · jeux de détente : logique pure (sans DOM, testable). Rizières (canaux toujours solubles), ricochets (trajectoire
// d'un galet), souffle (phases de respiration). Aucun score, aucune pénalité : ces fonctions ne mesurent rien de l'apprenant.

// ------------------------------------------------------------------------------------------------- rizières
export const N = 1, E = 2, S = 4, O = 8;
export const DX = { [N]: 0, [E]: 1, [S]: 0, [O]: -1 }, DY = { [N]: -1, [E]: 0, [S]: 1, [O]: 0 };
export const OPPOSE = { [N]: S, [E]: O, [S]: N, [O]: E };
export const TAILLES_RIZIERES = Object.freeze([4, 5, 6]);

/** Tourne un masque de canaux d'un quart de tour dans le sens horaire (N→E→S→O→N). */
export const tourner = (m, quarts = 1) => { let r = m & 15; for (let i = 0; i < (((quarts % 4) + 4) % 4); i++) r = ((r << 1) | (r >> 3)) & 15; return r; };
export const nbCanaux = (m) => ((m & 1) + ((m >> 1) & 1) + ((m >> 2) & 1) + ((m >> 3) & 1));

/** Arbre couvrant aléatoire (parcours en profondeur) : chaque case reliée par un chemin unique, donc grille toujours soluble. */
export function genererRizieres(n, rng = Math.random) {
  const base = new Array(n * n).fill(0), vu = new Array(n * n).fill(false);
  const pile = [Math.floor(rng() * n * n)]; vu[pile[0]] = true;
  while (pile.length) {
    const i = pile[pile.length - 1], x = i % n, y = Math.floor(i / n);
    const voisins = [N, E, S, O].filter((d) => { const nx = x + DX[d], ny = y + DY[d]; return nx >= 0 && ny >= 0 && nx < n && ny < n && !vu[ny * n + nx]; });
    if (!voisins.length) { pile.pop(); continue; }
    const d = voisins[Math.floor(rng() * voisins.length)], j = (y + DY[d]) * n + (x + DX[d]);
    base[i] |= d; base[j] |= OPPOSE[d]; vu[j] = true; pile.push(j);
  }
  const source = Math.floor(rng() * n * n);
  const rot = base.map(() => Math.floor(rng() * 4));
  const g = { n, base, rot, source };
  // jamais déjà résolue au départ
  if (resolu(g)) { const i = base.findIndex((m, k) => tourner(m, 1) !== m && k !== source); if (i >= 0) g.rot[i] = 1; }
  return g;
}
export const masque = (g, i) => tourner(g.base[i], g.rot[i]);
/** Cases atteintes par l'eau depuis la source. */
export function eauAtteinte(g) {
  const { n } = g, eau = new Set([g.source]), file = [g.source];
  while (file.length) {
    const i = file.shift(), m = masque(g, i), x = i % n, y = Math.floor(i / n);
    for (const d of [N, E, S, O]) {
      if (!(m & d)) continue;
      const nx = x + DX[d], ny = y + DY[d]; if (nx < 0 || ny < 0 || nx >= n || ny >= n) continue;
      const j = ny * n + nx;
      if (!eau.has(j) && (masque(g, j) & OPPOSE[d])) { eau.add(j); file.push(j); }
    }
  }
  return eau;
}
export const resolu = (g) => eauAtteinte(g).size === g.n * g.n;
/** Tourne une case d'un quart de tour (nouvelle grille). */
export const pivoter = (g, i) => ({ ...g, rot: g.rot.map((r, k) => (k === i ? (r + 1) % 4 : r)) });
/** Coup de pouce : remet dans le bon sens la première case (en partant de la source) dont le canal est faux. Rend { grille, case } ou null. */
export function aider(g) {
  const { n } = g, vu = new Set([g.source]), file = [g.source];
  while (file.length) {
    const i = file.shift();
    if (masque(g, i) !== g.base[i]) return { grille: { ...g, rot: g.rot.map((r, k) => (k === i ? 0 : r)) }, case: i };
    const x = i % n, y = Math.floor(i / n);
    for (const d of [N, E, S, O]) { if (!(g.base[i] & d)) continue; const j = (y + DY[d]) * n + (x + DX[d]); if (!vu.has(j)) { vu.add(j); file.push(j); } }
  }
  return null;
}
/** Phrase décrivant les canaux d'une case (accessibilité). */
export function decrireCanaux(m) {
  const noms = [[N, 'haut'], [E, 'droite'], [S, 'bas'], [O, 'gauche']].filter(([b]) => m & b).map(([, t]) => t);
  return noms.length ? `canal vers ${noms.join(' et ')}` : 'sans canal';
}

// ------------------------------------------------------------------------------------------------- ricochets
export const EAU = 0.62; // niveau de l'eau (part de la hauteur de scène)
export const SCENE_R = { largeur: 800, hauteur: 500, departX: 70 };

/**
 * Simule le lancer d'un galet. angle en radians (0,02 → 0,9, rasant = petit), puissance 0,1 → 1.
 * Rend { points: [{x, y, rebond?}], rebonds, fin: 'plouf'|'rive' } ; unités de la scène (SCENE_R).
 */
export function simulerLancer(angle, puissance, { largeur = SCENE_R.largeur, hauteur = SCENE_R.hauteur, departX = SCENE_R.departX } = {}) {
  const eau = hauteur * EAU, a = Math.min(0.9, Math.max(0.02, angle)), p = Math.min(1, Math.max(0.1, puissance));
  let x = departX, y = eau - 10, vx = Math.cos(a) * (6 + p * 10), vy = -Math.sin(a) * (6 + p * 10), rebonds = 0, fin = 'plouf';
  const points = [{ x, y }];
  for (let k = 0; k < 2000; k++) {
    vy += 0.22; x += vx; y += vy;
    if (y >= eau && vy > 0) {
      const rasant = vy < vx * 0.75 && vx > 2.2;
      if (rasant) { rebonds++; vy = -vy * 0.55; vx *= 0.82; y = eau; points.push({ x, y, rebond: true }); continue; }
      points.push({ x, y: eau, rebond: true }); fin = 'plouf'; return { points, rebonds, fin };
    }
    if (x > largeur + 20) { fin = 'rive'; break; }
    points.push({ x, y: Math.min(y, eau) });
  }
  return { points, rebonds, fin };
}

// ------------------------------------------------------------------------------------------------- souffle
export const MOTIFS_SOUFFLE = Object.freeze({
  '4-4': { nom: 'Doux 4 · 4', phases: [['Inspirez', 4, 'monte'], ['Expirez', 4, 'descend']] },
  '4-6': { nom: 'Long 4 · 6', phases: [['Inspirez', 4, 'monte'], ['Expirez', 6, 'descend']] },
  '5-5': { nom: 'Lent 5 · 5', phases: [['Inspirez', 5, 'monte'], ['Expirez', 5, 'descend']] },
  carre: { nom: 'Carré 4 · 4 · 4 · 4', phases: [['Inspirez', 4, 'monte'], ['Retenez', 4, 'haut'], ['Expirez', 4, 'descend'], ['Attendez', 4, 'bas']] },
});
export const dureeCycle = (motif) => MOTIFS_SOUFFLE[motif].phases.reduce((t, p) => t + p[1], 0);
const lisse = (t) => t * t * (3 - 2 * t);
/** État de la respiration `ms` millisecondes après le début : { phase, libelle, restant (s, entier), echelle (0..1) }. */
export function etatSouffle(motif, ms) {
  const m = MOTIFS_SOUFFLE[motif] ?? MOTIFS_SOUFFLE['4-4'], cycle = dureeCycle(motif in MOTIFS_SOUFFLE ? motif : '4-4');
  let t = (((ms / 1000) % cycle) + cycle) % cycle;
  for (let i = 0; i < m.phases.length; i++) {
    const [libelle, d, mode] = m.phases[i];
    if (t < d) {
      const u = t / d;
      const echelle = mode === 'monte' ? lisse(u) : mode === 'descend' ? 1 - lisse(u) : mode === 'haut' ? 1 : 0;
      return { phase: i, libelle, restant: Math.ceil(d - t), echelle, mode };
    }
    t -= d;
  }
  return { phase: 0, libelle: m.phases[0][0], restant: m.phases[0][1], echelle: 0, mode: 'monte' };
}
