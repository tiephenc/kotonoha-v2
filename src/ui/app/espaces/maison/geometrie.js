// KOTONOHA 2 · géométrie des pièces de la maison (pixels du canvas 384 × 216), sans dessin : où l'on marche, où l'on pose, où
// sont les meubles fixes. Module pur, partagé par l'état (bornage des poses), le moteur et les tests.

export const W = 384, H = 216;

/**
 * Pièces : `sol` = rectangle où se posent les pieds (avatar, compagnons) ; `surfaces` = où l'on pose un objet (sol, mur :
 * point d'ancrage en bas au centre ; plafond : en haut au centre, `y` fixe) ; `obstacles` = ellipses où l'on ne marche pas ;
 * `meubles` = éléments fixes que l'on touche (zone, point d'accès, coin, action ou passage). Un passage (escalier, échelle, trappe,
 * porte) mène à une autre pièce : `vers` (la pièce), `entree` (le passage par lequel on y arrive), `sortie` (le point où l'avatar
 * disparaît, hors du sol) et `sens` (haut, bas ou porte : la transition entre les deux pièces).
 */
export const GEOMETRIE = Object.freeze({
  salon: {
    sol: { x0: 20, x1: 364, y0: 160, y1: 210 },
    surfaces: { sol: { x0: 16, x1: 368, y0: 150, y1: 212 }, mur: { x0: 106, x1: 336, y0: 40, y1: 140 }, plafond: { x0: 20, x1: 364, y: 10 } },
    obstacles: [],
    meubles: [
      { id: 'escalier', nom: 'Escalier vers la chambre', x: 6, y: 12, w: 92, h: 138, acces: [104, 166], passage: { vers: 'chambre', entree: 'escalier-bas', sortie: [64, 118], sens: 'haut' } },
      { id: 'etagere', nom: 'Étagère aux souvenirs', x: 106, y: 28, w: 54, h: 116, acces: [134, 166], coin: 'etagere' },
      { id: 'bibliotheque', nom: 'Bibliothèque', x: 306, y: 36, w: 32, h: 108, acces: [322, 168], coin: 'bibliotheque' },
      { id: 'porte-jardin', nom: 'Porte du jardin', x: 344, y: 26, w: 34, h: 124, acces: [358, 166], passage: { vers: 'jardin', entree: 'porte-salon', sortie: [362, 150], sens: 'porte' } },
      { id: 'tele', nom: 'Coin cinéma', x: 296, y: 156, w: 44, h: 44, acces: [318, 206], coin: 'cinema' },
      { id: 'coffre', nom: 'Coffre aux trésors', x: 18, y: 164, w: 44, h: 36, acces: [72, 196], coin: 'coffre' },
      { id: 'fenetre', nom: 'Fenêtre', x: 166, y: 18, w: 84, h: 84, acces: [206, 164], coin: 'vue' },
    ],
  },
  chambre: {
    sol: { x0: 20, x1: 364, y0: 162, y1: 210 },
    surfaces: { sol: { x0: 16, x1: 368, y0: 152, y1: 212 }, mur: { x0: 262, x1: 376, y0: 30, y1: 140 }, plafond: { x0: 20, x1: 364, y: 8 } },
    obstacles: [{ cx: 320, cy: 188, rx: 50, ry: 12 }],
    meubles: [
      { id: 'fuji', nom: 'Fenêtre sur le Fuji', x: 24, y: 16, w: 228, h: 112, acces: [138, 168], coin: 'vue' },
      { id: 'platine', nom: 'Platine à disques', x: 20, y: 124, w: 48, h: 40, acces: [52, 172], coin: 'musique' },
      { id: 'escalier-bas', nom: 'Escalier vers le salon', x: 256, y: 120, w: 42, h: 42, acces: [277, 170], passage: { vers: 'salon', entree: 'escalier', sortie: [279, 150], sens: 'bas' } },
      { id: 'echelle', nom: 'Échelle du toit', x: 350, y: 0, w: 28, h: 160, acces: [362, 168], passage: { vers: 'toit', entree: 'trappe', sortie: [364, 112], sens: 'haut' } },
      { id: 'tansu-fixe', nom: 'Commode (garde-robe)', x: 300, y: 96, w: 46, h: 58, acces: [322, 166], coin: 'garde-robe' },
      { id: 'futon', nom: 'Futon', x: 266, y: 172, w: 108, h: 32, acces: [262, 196], action: 'futon' },
    ],
  },
  jardin: {
    sol: { x0: 10, x1: 374, y0: 136, y1: 210 },
    surfaces: { sol: { x0: 8, x1: 376, y0: 140, y1: 212 } },
    obstacles: [{ cx: 112, cy: 172, rx: 64, ry: 22 }],
    meubles: [
      { id: 'bassin', nom: 'Bassin aux carpes', x: 48, y: 150, w: 128, h: 44, acces: [112, 200], action: 'koi' },
      { id: 'lanterne', nom: 'Lanterne de pierre', x: 196, y: 102, w: 24, h: 48, acces: [208, 156], action: 'lanterne' },
      { id: 'porte-salon', nom: 'Porte du salon', x: 304, y: 32, w: 40, h: 84, acces: [324, 156], passage: { vers: 'salon', entree: 'porte-jardin', sortie: [324, 122], sens: 'porte' } },
      { id: 'engawa', nom: 'Engawa (jeux)', x: 262, y: 116, w: 122, h: 34, acces: [300, 156], coin: 'jouer' },
    ],
  },
  toit: {
    sol: { x0: 14, x1: 296, y0: 162, y1: 210 },
    surfaces: { sol: { x0: 10, x1: 298, y0: 156, y1: 212 }, mur: { x0: 304, x1: 380, y0: 80, y1: 140 } },
    obstacles: [{ cx: 98, cy: 168, rx: 22, ry: 8 }, { cx: 254, cy: 173, rx: 24, ry: 7 }],
    meubles: [
      { id: 'trappe', nom: 'Trappe vers la chambre', x: 230, y: 150, w: 48, h: 30, acces: [254, 192], passage: { vers: 'chambre', entree: 'echelle', sortie: [254, 176], sens: 'bas' } },
      { id: 'telescope', nom: 'Télescope', x: 188, y: 120, w: 30, h: 46, acces: [214, 172], coin: 'telescope' },
      { id: 'distributeur', nom: 'Distributeur de boissons', x: 330, y: 104, w: 34, h: 56, acces: [300, 172], action: 'distributeur' },
      { id: 'citerne', nom: 'Château d’eau', x: 8, y: 66, w: 56, h: 88, acces: [44, 172], action: 'citerne' },
    ],
  },
});

const dans = (v, a, b) => Math.min(b, Math.max(a, v));

/** Borne un point d'ancrage à une surface d'une pièce. Rend null si la pièce n'a pas cette surface. */
export function borner(piece, surface, x, y) {
  const s = GEOMETRIE[piece]?.surfaces[surface];
  if (!s) return null;
  const X = Math.round(dans(Number(x) || 0, s.x0, s.x1));
  return { x: X, y: surface === 'plafond' ? s.y : Math.round(dans(Number(y) || 0, s.y0, s.y1)) };
}

/** Le point est-il dans un obstacle de la pièce ? */
export const dansObstacle = (piece, x, y) => (GEOMETRIE[piece]?.obstacles ?? []).some((o) => ((x - o.cx) / o.rx) ** 2 + ((y - o.cy) / o.ry) ** 2 < 1);

/** Point où marcher pour atteindre (x, y) : borné au sol, et poussé hors des obstacles (bassin, futon…). */
export function destination(piece, x, y) {
  const g = GEOMETRIE[piece];
  let X = dans(x, g.sol.x0, g.sol.x1), Y = dans(y, g.sol.y0, g.sol.y1);
  for (const o of g.obstacles) {
    const dx = (X - o.cx) / o.rx, dy = (Y - o.cy) / o.ry, d = Math.hypot(dx, dy);
    if (d < 1) {
      const k = 1.08 / (d || 1), nx = d ? dx : 0, ny = d ? dy : 1;
      X = o.cx + nx * k * o.rx; Y = o.cy + ny * k * o.ry;
      if (Y > g.sol.y1 || Y < g.sol.y0) { Y = dans(Y, g.sol.y0, g.sol.y1); X = X < o.cx ? o.cx - o.rx * 1.08 : o.cx + o.rx * 1.08; }
      X = dans(X, g.sol.x0, g.sol.x1);
    }
  }
  return { x: Math.round(X), y: Math.round(Y) };
}

/**
 * Chemin de a vers b : en ligne droite, ou en contournant par-dessous un obstacle que la ligne traverse (deux points d'étape).
 * @returns {{x: number, y: number}[]} étapes après a, b compris
 */
export function chemin(piece, a, b) {
  const g = GEOMETRIE[piece];
  for (const o of g.obstacles) {
    let traverse = false;
    for (let i = 1; i < 24 && !traverse; i++) { const t = i / 24; traverse = dansObstacle(piece, a.x + (b.x - a.x) * t, a.y + (b.y - a.y) * t); }
    if (!traverse) continue;
    const y = Math.min(g.sol.y1, o.cy + o.ry + 6), cote = (x) => (x < o.cx ? o.cx - o.rx * 0.8 : o.cx + o.rx * 0.8);
    return [{ x: Math.round(cote(a.x)), y }, { x: Math.round(cote(b.x)), y }, b];
  }
  return [b];
}

/** Meuble fixe sous un point, ou null. */
export const meubleEn = (piece, x, y) => (GEOMETRIE[piece]?.meubles ?? []).find((m) => x >= m.x && x < m.x + m.w && y >= m.y && y < m.y + m.h) ?? null;

/** Les passages d'une pièce. */
export const passages = (piece) => (GEOMETRIE[piece]?.meubles ?? []).filter((m) => m.passage);
/** Le passage d'une pièce qui mène à une autre, s'il y en a un. */
export const passageVers = (piece, vers) => passages(piece).find((m) => m.passage.vers === vers) ?? null;
/** Sens inverse d'une transition (on redescend l'escalier que l'on a monté). */
export const inverse = (sens) => (sens === 'haut' ? 'bas' : sens === 'bas' ? 'haut' : sens);
