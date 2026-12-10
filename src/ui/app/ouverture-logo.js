// KOTONOHA 2 · logo « soleil 言の葉 » (style néon des années 70) : géométrie partagée par l'ouverture animée (ouverture.js) et par
// l'icône (icones/icone.svg, recopiée à la main). Emblème : soleil garance, anneaux concentriques garance → crème, feuille rayée qui
// déborde du soleil. Mot : KOTONOHA en capitales géométriques d'un seul trait, filets et 言の葉 en dessous.
export const NOIR = '#0D0A08';
export const COULEURS = { garance: '#A3302A', vermillon: '#D9542B', ambre: '#E8A33D', or: '#F2C14E', creme: '#F7F0E0', flash: '#FFE07A' };

// Emblème dans un carré 260 × 260, centre (130, 130).
export const ANNEAUX = [[72, COULEURS.vermillon], [84, COULEURS.ambre], [96, COULEURS.or], [108, COULEURS.creme]];
export const SOLEIL = 60;
export const FEUILLE = 'M56 207C56 115 110 63 204 53C198 147 148 201 56 207Z';
export const TIGE = 'M58 205L38 230';
// Bandes parallèles à la nervure (axe bas-gauche → haut-droite), décalées perpendiculairement de k unités.
const bande = (k) => { const c = 130, u = 120 / Math.SQRT2, n = k / Math.SQRT2; return [c + n - u, c + n + u, c + n + u, c + n - u]; };
export const NERVURE = bande(0);
export const RAIES = [-28, -14, 14, 28].map(bande);

// Mot : lettres d'un trait (hauteur 80), dans un repère 640 × 140 ; filets et sous-titre sous la ligne.
export const LETTRES = [
  'M0 0V80M46 0L8 44M14 36L50 80', // K
  'M104 0A40 40 0 1 0 104.1 0Z', // O
  'M160 0H220M190 0V80', // T
  'M276 0A40 40 0 1 0 276.1 0Z', // O
  'M330 80V0L380 80V0', // N
  'M436 0A40 40 0 1 0 436.1 0Z', // O
  'M490 0V80M540 0V80M490 40H540', // H
  'M558 80L586 0L614 80M568 54H604', // A
];
export const FILETS = [[0, 214], [400, 614]];
export const LIGNE_FILETS = 120;
