// KOTONOHA 2 · ce qui rôde quand on poursuit l'enquête du carnet. Tout part d'un quartier ordinaire, et la tension monte par
// paliers (`tension`, de 0 à 5) : d'abord une silhouette au loin, qu'on n'est pas sûr d'avoir vue ; puis quelqu'un près de la
// maison, derrière la palissade, une ombre qui passe derrière la fenêtre, une silhouette dans le bus ou au bord de la route ;
// puis des traces dans la maison, des lumières qui faiblissent ; enfin la maison forcée : vitre fêlée, vase renversé, un
// compagnon disparu. Une fois l'enquête résolue, tout s'apaise. Règles : rien de gore, aucun flash rapide (tout passe en
// fondus lents), et beaucoup de choses ne se voient qu'un instant, à l'entrée d'une pièce ou dans un coin de l'image.
const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
const nuitDe = (m) => m === 'soir' || m === 'nuit';
/** Petit hasard reproductible. */
const h32 = (n) => { n = Math.imul(n ^ (n >>> 15), 0x2c1b3c6d); n = Math.imul(n ^ (n >>> 12), 0x297a2d39); return ((n ^ (n >>> 15)) >>> 0) / 4294967296; };

/** La tension de 0 à 5 : le chapitre atteint, la peur (fausses pistes, choix sombres). Rien si l'enquête est close ou pas commencée. */
export function tension(A) {
  if (!A || !A.actif || A.resolu) return 0;
  return Math.min(5, (A.ch ?? 0) + (A.nb >= 3 ? 1 : 0) + (A.peur >= 2 ? 1 : 0));
}
/** Le compagnon qui disparaît la nuit où la vitre se fêle (le premier, dans l'ordre), ou null. Il revient quand tout s'apaise. */
export const compagnonDisparu = (A, ids) => (A && !A.resolu && A.ev?.[7] && ids.length ? [...ids].sort()[0] : null);

// ——— l'entrée dans une pièce : beaucoup d'apparitions ne durent que les premières secondes ———
let ENTREE = { piece: null, t: 0, n: 0 };
function entree(piece) {
  if (ENTREE.piece !== piece) ENTREE = { piece, t: performance.now(), n: ENTREE.n + 1 };
  return { depuis: (performance.now() - ENTREE.t) / 1000, n: ENTREE.n };
}
/** Une silhouette debout, sans visage : `x` le milieu, `b` les pieds, `h` la taille. */
function silhouette(g, x, b, h, c = '#0A080C', a = 1) {
  g.globalAlpha = a;
  const w = Math.max(2, Math.round(h / 4));
  R(g, x - w / 2, b - h * 0.82, w, h * 0.82, c); R(g, x - w / 2 + 1, b - h, w - 2, h * 0.2, c);
  R(g, x - w / 2 - 1, b - h * 0.78, 1, h * 0.4, c); R(g, x + w / 2, b - h * 0.78, 1, h * 0.4, c);
  g.globalAlpha = 1;
}
/** Un fondu doux d'un instant : 0 → 1 → 0 entre `a` et `b` secondes. */
const fondu = (t, a, b) => (t < a || t > b ? 0 : Math.min(1, (t - a) / 0.8, (b - t) / 0.8));

/** Dans la pièce, sous l'éclairage (les ombres sont dans la nuit de la pièce). */
export function ombresPiece(g, s, t, A) {
  const T = tension(A), nuit = nuitDe(s.moment); if (!T) return;
  const { depuis, n } = entree(s.piece), tt = t || 0;
  switch (s.piece) {
    case 'rue':
      // au bout de la rue, sous le réverbère : quelqu'un, qui n'est plus là quand on revient
      if (nuit && T >= 1 && h32(n * 7) < 0.5) silhouette(g, 352, 150, 18, '#0C0A10', fondu(depuis, 1, 9));
      if (T >= 3 && nuit) silhouette(g, 236, 151, 20, '#08060A', 0.85 * fondu(depuis, 0, 4));
      break;
    case 'jardin':
      // derrière la palissade : une tête qui dépasse, immobile ; plus tard, deux
      if (nuit && T >= 2) { const x = 40 + Math.floor(h32(n * 13) * 150); g.globalAlpha = 0.95; R(g, x, 64, 6, 7, '#0A080C'); R(g, x + 1, 62, 4, 2, '#0A080C'); g.globalAlpha = 1; if (T >= 4) { R(g, x + 30, 65, 6, 6, '#0A080C'); } }
      if (A.ev?.[7]) { // le panier vide du compagnon, la clochette tombée sur l'engawa
        R(g, 288, 140, 14, 5, '#8A5A36'); R(g, 289, 139, 12, 1, '#B8865A'); R(g, 296, 146, 2, 2, '#E9C46A'); R(g, 297, 145, 1, 1, '#A3302A');
      }
      break;
    case 'salon':
      if (T >= 3) for (let k = 0; k < 6; k++) { const x = 316 - k * 22, y = 186 + (k % 2) * 6; R(g, x, y, 3, 2, '#4A3A28'); R(g, x + 1, y - 2, 1, 1, '#4A3A28'); } // des pas de boue, depuis l'entrée
      if (T >= 4) { // le vase renversé, l'eau répandue
        R(g, 270, 150, 12, 4, '#2C4A7E'); R(g, 270, 150, 12, 1, '#4E72A8'); R(g, 262, 154, 26, 2, 'rgba(120,150,190,0.45)');
        for (const [x, y] of [[258, 157], [292, 156], [276, 158]]) R(g, x, y, 3, 1, '#E8E4DC');
      }
      break;
    case 'chambre':
      if (T >= 5 && nuit) { g.globalAlpha = 0.22; for (const [x, y] of [[150, 60], [158, 58], [166, 62], [174, 59]]) { R(g, x, y, 5, 7, '#5A1410'); R(g, x + 1, y + 7, 1, 4, '#5A1410'); } g.globalAlpha = 1; }
      if (T >= 2 && nuit && depuis < 6 && h32(n * 3) < 0.6) silhouette(g, 330, 164, 26, '#08060A', fondu(depuis, 0, 2.6)); // près de la commode, à l'arrivée
      break;
    case 'gare': case 'club': case 'bibliotheque': case 'musee': case 'cinema': case 'escale':
      if (nuit && T >= 3 && h32(n * 11 + s.piece.length) < 0.4) silhouette(g, 40 + h32(n) * 300, 160, 22, '#0A080C', 0.9 * fondu(depuis, 2, 7));
      break;
    default: break;
  }
  void tt;
}

/** Par-dessus la pièce : les fenêtres, les lumières qui faiblissent, la vitre fêlée. */
export function hantise(g, s, t, A, W, H) {
  const T = tension(A), nuit = nuitDe(s.moment); if (!T) return;
  const { depuis, n } = entree(s.piece), tt = t || 0;
  if (s.piece === 'salon') {
    // derrière la fenêtre : une ombre qui passe, lentement ; plus tard, deux mains sur la vitre
    if (nuit && T >= 2) { const u = ((tt + n * 17) % 40) / 40; if (u < 0.25) { const x = 165 + (u / 0.25) * 84; g.globalAlpha = 0.55 * Math.sin((u / 0.25) * Math.PI); R(g, x - 5, 40, 10, 60, '#06050A'); R(g, x - 3, 32, 6, 8, '#06050A'); g.globalAlpha = 1; } }
    if (T >= 5 && nuit) { g.globalAlpha = 0.35; for (const x of [190, 214]) { R(g, x, 60, 7, 8, '#2A1A1A'); for (let d = 0; d < 4; d++) R(g, x + d * 2, 54, 1, 6, '#2A1A1A'); } g.globalAlpha = 1; }
    if (A.ev?.[7]) { // la vitre fêlée (le rendez-vous de la vitre)
      g.globalAlpha = 0.85; g.strokeStyle = '#F2F2F4'; g.lineWidth = 1; g.beginPath();
      for (const [a, l] of [[0.3, 30], [1.4, 26], [2.5, 22], [3.6, 34], [4.7, 18], [5.6, 28]]) { g.moveTo(206, 58); g.lineTo(206 + Math.cos(a) * l, 58 + Math.sin(a) * l * 0.8); }
      g.stroke(); g.globalAlpha = 1;
    }
  }
  if (s.piece === 'chambre' && nuit && T >= 3) { // le visage au carreau, le temps d'un battement de cœur, à l'arrivée
    const a = fondu(depuis, 1.2, 3.4) * 0.8; if (a > 0) { g.globalAlpha = a; R(g, 214, 70, 9, 11, '#C8C4BC'); R(g, 216, 74, 2, 2, '#0A080C'); R(g, 220, 74, 2, 2, '#0A080C'); R(g, 217, 78, 3, 1, '#0A080C'); g.globalAlpha = 1; }
  }
  // les lumières de la maison faiblissent (lentement), la nuit, quand la peur est là
  if (nuit && T >= 3 && ['salon', 'chambre', 'jardin'].includes(s.piece)) {
    const k = Math.max(0, Math.sin(tt * 0.37 + n) * Math.sin(tt * 0.11)); if (k > 0.2) { g.globalAlpha = (k - 0.2) * 0.4; R(g, 0, 0, W, H, '#05040A'); g.globalAlpha = 1; }
  }
}

/** Pendant les trajets (bus, train, taxi, vélo) : quelqu'un qui ne devrait pas être là. `t` : secondes du trajet. */
export function apparitionTrajet(g, sens, t, A, moment) {
  const T = tension(A); if (!T) return;
  const nuit = nuitDe(moment);
  if (sens === 'bus' && T >= 1) {
    // au fond du bus, dans le rétroviseur : une silhouette assise ; elle n'y est plus ensuite
    const a = fondu(t, 1.2, 3.2); if (a > 0) { R(g, 160, 0, 64, 12, '#22262E'); R(g, 163, 2, 58, 8, nuit ? '#1A1C2A' : '#5E6E8E'); silhouette(g, 196, 10, 7, '#06050A', a); }
    if (T >= 3) { const u = Math.max(0, Math.min(1, (t - 2) / 2.5)); if (u > 0 && u < 1) silhouette(g, 300 - u * 40, 110 + u * 50, 12 + u * 60, '#08060A', Math.sin(u * Math.PI) * 0.9); } // au bord de la route
  } else if (sens === 'taxi' && T >= 2) {
    // sur la banquette arrière, dans le rétroviseur
    const a = fondu(t, 1.5, 3.6); if (a > 0) { g.globalAlpha = a; R(g, 186, 3, 12, 8, '#06050A'); R(g, 189, 1, 6, 3, '#06050A'); g.globalAlpha = 1; }
  } else if (sens === 'velo' && T >= 1) {
    // au bord de la route, près d'un poteau, quelqu'un qui regarde passer
    const u = Math.max(0, Math.min(1, (t - 1.5) / 2.2)); if (u > 0 && u < 1) silhouette(g, 250 + u * 110, 120 + u * 40, 8 + u * 50, '#0A080C', Math.sin(u * Math.PI) * 0.9);
  } else if (sens === 'train' && T >= 2) {
    // dans la vitre, le reflet d'un voyageur debout derrière soi
    const a = fondu(t, 1, 3.2) * 0.5; if (a > 0) silhouette(g, 230, 132, 60, '#14121C', a);
  }
}
