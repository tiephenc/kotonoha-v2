// KOTONOHA 2 · géométrie des pièces de la maison (pixels du canvas 384 × 216), sans dessin : où l'on marche, où l'on pose, où
// sont les meubles fixes. Module pur, partagé par l'état (bornage des poses), le moteur et les tests.

export const W = 384, H = 216;

/**
 * Pièces : `sol` = rectangle où se posent les pieds (avatar, compagnons) ; `surfaces` = où l'on pose un objet (sol, mur :
 * point d'ancrage en bas au centre ; plafond : en haut au centre, `y` fixe) ; `obstacles` = ellipses où l'on ne marche pas ;
 * `meubles` = éléments fixes que l'on touche (zone, point d'accès, coin, action ou passage). Un passage (escalier, échelle, trappe,
 * porte) mène à une autre pièce : `vers` (la pièce), `entree` (le passage par lequel on y arrive), `sortie` (le point où l'avatar
 * disparaît, hors du sol) et `sens` (haut, bas, porte, train, taxi, avion, bus ou vélo : la transition entre les deux pièces).
 * Un passage `aller` ne va que dans un sens (toboggan, porte dérobée) : on revient par un autre chemin.
 * Un passage à `choix` (train, avion) demande d'abord la destination ; un passage `retour` (escale) ramène là d'où l'on vient (gare ou aéroport).
 */
export const GEOMETRIE = Object.freeze({
  salon: {
    sol: { x0: 20, x1: 364, y0: 160, y1: 210 },
    surfaces: { sol: { x0: 16, x1: 368, y0: 150, y1: 212 }, mur: { x0: 106, x1: 336, y0: 40, y1: 140 }, plafond: { x0: 20, x1: 364, y: 10 } },
    obstacles: [],
    meubles: [
      { id: 'latte', nom: 'Une latte du plancher', x: 68, y: 184, w: 28, h: 12, acces: [82, 196], action: 'indice' },
      { id: 'escalier', nom: 'Escalier vers la chambre', x: 6, y: 12, w: 92, h: 138, acces: [104, 166], passage: { vers: 'chambre', entree: 'escalier-bas', sortie: [64, 118], sens: 'haut' } },
      { id: 'etagere', nom: 'Étagère aux souvenirs', x: 106, y: 28, w: 54, h: 116, acces: [134, 166], coin: 'etagere' },
      { id: 'porte-entree', nom: 'Entrée : sortir dans le quartier', x: 304, y: 30, w: 36, h: 120, acces: [322, 166], passage: { vers: 'rue', entree: 'porte-maison', sortie: [322, 150], sens: 'porte' } },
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
      { id: 'fissure', nom: 'Une fissure du mur', x: 266, y: 38, w: 22, h: 44, acces: [278, 166], action: 'indice' },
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
      { id: 'pied-lanterne', nom: 'Le pied de la lanterne', x: 194, y: 140, w: 28, h: 12, acces: [208, 156], action: 'indice' },
      { id: 'bassin', nom: 'Bassin aux carpes', x: 48, y: 150, w: 128, h: 44, acces: [112, 200], action: 'koi' },
      { id: 'lanterne', nom: 'Lanterne de pierre', x: 196, y: 102, w: 24, h: 48, acces: [208, 156], action: 'lanterne' },
      { id: 'porte-salon', nom: 'Porte du salon', x: 304, y: 32, w: 40, h: 84, acces: [324, 156], passage: { vers: 'salon', entree: 'porte-jardin', sortie: [324, 122], sens: 'porte' } },
      { id: 'bas-toboggan', nom: 'Le bas du toboggan', x: 222, y: 92, w: 34, h: 56, acces: [240, 160], arrivee: [240, 140], action: 'toboggan' },
      { id: 'portillon', nom: 'Un panneau de la palissade, mal fermé…', x: 64, y: 70, w: 22, h: 46, acces: [76, 142], passage: { vers: 'rue', entree: 'porte-maison', sortie: [76, 118], sens: 'porte', aller: true } },
      { id: 'engawa', nom: 'Engawa (jeux)', x: 262, y: 116, w: 122, h: 34, acces: [300, 156], coin: 'jouer' },
    ],
  },
  toit: {
    sol: { x0: 14, x1: 296, y0: 162, y1: 210 },
    surfaces: { sol: { x0: 10, x1: 298, y0: 156, y1: 212 }, mur: { x0: 304, x1: 380, y0: 80, y1: 140 } },
    obstacles: [{ cx: 98, cy: 168, rx: 22, ry: 8 }, { cx: 254, cy: 173, rx: 24, ry: 7 }],
    meubles: [
      { id: 'trappe', nom: 'Trappe vers la chambre', x: 230, y: 150, w: 48, h: 30, acces: [254, 192], passage: { vers: 'chambre', entree: 'echelle', sortie: [254, 176], sens: 'bas' } },
      { id: 'toboggan', nom: 'Le toboggan : descendre au jardin', x: 120, y: 118, w: 30, h: 42, acces: [136, 166], passage: { vers: 'jardin', entree: 'bas-toboggan', sortie: [136, 150], sens: 'bas', aller: true } },
      { id: 'telescope', nom: 'Télescope', x: 188, y: 120, w: 30, h: 46, acces: [214, 172], coin: 'telescope' },
      { id: 'distributeur', nom: 'Distributeur de boissons', x: 330, y: 104, w: 34, h: 56, acces: [300, 172], action: 'distributeur' },
      { id: 'citerne', nom: 'Château d’eau', x: 8, y: 66, w: 56, h: 88, acces: [44, 172], action: 'citerne' },
    ],
  },
  // ——— Le quartier ———
  rue: {
    sol: { x0: 8, x1: 376, y0: 158, y1: 186 },
    surfaces: {},
    obstacles: [],
    meubles: [
      { id: 'pied-distributeur', nom: 'Sous le distributeur', x: 52, y: 148, w: 26, h: 10, acces: [64, 166], action: 'indice' },
      { id: 'avis-poteau', nom: 'Le poteau électrique', x: 144, y: 62, w: 14, h: 24, acces: [152, 166], action: 'indice' },
      { id: 'porte-maison', nom: 'La maison', x: 10, y: 92, w: 40, h: 62, acces: [30, 166], passage: { vers: 'salon', entree: 'porte-entree', sortie: [30, 152], sens: 'porte' } },
      { id: 'porte-cinema', nom: 'Le cinéma', x: 84, y: 98, w: 44, h: 56, acces: [106, 166], passage: { vers: 'cinema', entree: 'porte-rue', sortie: [106, 152], sens: 'porte' } },
      { id: 'velo', nom: 'Le vélo rouge : partir au cap', x: 156, y: 136, w: 22, h: 20, acces: [168, 166], passage: { vers: 'port', entree: 'velo-retour', sortie: [168, 152], sens: 'velo' } },
      { id: 'vieux', nom: 'Le vieil homme de l’arrêt de bus', x: 236, y: 132, w: 14, h: 26, acces: [246, 168], action: 'pnj' },
      { id: 'arret-bus', nom: 'L’arrêt du bus de montagne', x: 222, y: 96, w: 14, h: 60, acces: [230, 166], passage: { vers: 'foret', entree: 'bus-retour', sortie: [230, 152], sens: 'bus' } },
      { id: 'porte-bibliotheque', nom: 'La bibliothèque', x: 174, y: 98, w: 38, h: 56, acces: [193, 166], passage: { vers: 'bibliotheque', entree: 'porte-rue', sortie: [193, 152], sens: 'porte' } },
      { id: 'porte-musee', nom: 'Le musée', x: 254, y: 98, w: 40, h: 56, acces: [274, 166], passage: { vers: 'musee', entree: 'porte-rue', sortie: [274, 152], sens: 'porte' } },
      { id: 'escalier-gare', nom: 'La gare', x: 320, y: 88, w: 62, h: 68, acces: [350, 166], passage: { vers: 'gare', entree: 'sortie-gare', sortie: [352, 152], sens: 'bas' } },
      { id: 'taxi', nom: 'Taxi pour la boîte de nuit', x: 136, y: 180, w: 92, h: 34, acces: [182, 184], passage: { vers: 'club', entree: 'taxi-retour', sortie: [182, 196], sens: 'taxi' } },
      { id: 'jihanki', nom: 'Distributeur de boissons', x: 54, y: 112, w: 22, h: 44, acces: [64, 166], action: 'distributeur' },
    ],
  },
  cinema: {
    sol: { x0: 16, x1: 368, y0: 154, y1: 190 },
    surfaces: {},
    obstacles: [],
    meubles: [
      { id: 'cabine', nom: 'La lucarne de la cabine', x: 362, y: 0, w: 22, h: 12, acces: [340, 166], action: 'indice' },
      { id: 'siege-f13', nom: 'Un fauteuil du rang F', x: 130, y: 196, w: 24, h: 20, acces: [142, 172], action: 'indice' },
      { id: 'porte-rue', nom: 'Sortie vers la rue', x: 4, y: 72, w: 36, h: 82, acces: [26, 166], passage: { vers: 'rue', entree: 'porte-cinema', sortie: [22, 152], sens: 'porte' } },
      { id: 'dvd', nom: 'Présentoir à DVD', x: 44, y: 78, w: 34, h: 76, acces: [62, 166], coin: 'cinema' },
      { id: 'ecran', nom: 'L’écran', x: 86, y: 10, w: 212, h: 100, acces: [192, 160], coin: 'cinema' },
      { id: 'popcorn', nom: 'Stand de pop-corn', x: 308, y: 84, w: 66, h: 70, acces: [326, 166], action: 'popcorn' },
    ],
  },
  bibliotheque: {
    sol: { x0: 16, x1: 368, y0: 156, y1: 208 },
    surfaces: {},
    obstacles: [{ cx: 192, cy: 184, rx: 52, ry: 10 }],
    meubles: [
      { id: 'haut-echelle', nom: 'Le haut de l’échelle', x: 258, y: 8, w: 24, h: 18, acces: [300, 166], action: 'indice' },
      { id: 'fichier', nom: 'Le fichier des lecteurs', x: 156, y: 126, w: 34, h: 28, acces: [172, 166], action: 'indice' },
      { id: 'porte-rue', nom: 'Sortie vers la rue', x: 4, y: 70, w: 36, h: 84, acces: [26, 166], passage: { vers: 'rue', entree: 'porte-bibliotheque', sortie: [22, 154], sens: 'porte' } },
      { id: 'rayons', nom: 'Rayon des contes et fiches', x: 44, y: 16, w: 106, h: 138, acces: [100, 166], coin: 'bibliotheque' },
      { id: 'manga', nom: 'Rayon manga et romans', x: 236, y: 16, w: 140, h: 138, acces: [300, 166], coin: 'bibliotheque' },
      { id: 'table', nom: 'Table de lecture', x: 136, y: 160, w: 112, h: 30, acces: [192, 200], action: 'lecture' },
    ],
  },
  musee: {
    sol: { x0: 16, x1: 368, y0: 160, y1: 208 },
    surfaces: {},
    obstacles: [{ cx: 192, cy: 188, rx: 34, ry: 7 }],
    meubles: [
      { id: 'coin-or', nom: 'Le coin du paravent', x: 226, y: 74, w: 14, h: 14, acces: [220, 166], action: 'indice' },
      { id: 'cartel-grue', nom: 'Le cartel de la grue', x: 174, y: 92, w: 38, h: 11, acces: [192, 166], action: 'indice' },
      { id: 'tableau-encre', nom: 'Paysage à l’encre', x: 30, y: 26, w: 72, h: 62, acces: [66, 166], action: 'tableau' },
      { id: 'tableau-grue', nom: 'Grue sur fond d’or', x: 146, y: 22, w: 92, h: 66, acces: [192, 166], action: 'tableau' },
      { id: 'tableau-vagues', nom: 'Étoffe aux vagues', x: 282, y: 26, w: 60, h: 62, acces: [312, 166], action: 'tableau' },
      { id: 'vitrines', nom: 'Vitrines des souvenirs', x: 22, y: 104, w: 316, h: 52, acces: [192, 170], coin: 'etagere' },
      { id: 'porte-rue', nom: 'Sortie vers la rue', x: 346, y: 70, w: 36, h: 86, acces: [360, 168], passage: { vers: 'rue', entree: 'porte-musee', sortie: [362, 156], sens: 'porte' } },
    ],
  },
  gare: {
    sol: { x0: 10, x1: 330, y0: 160, y1: 206 },
    surfaces: {},
    obstacles: [],
    meubles: [
      { id: 'objets-trouves', nom: 'Le panneau des objets trouvés', x: 226, y: 32, w: 30, h: 24, acces: [240, 166], action: 'indice' },
      { id: 'train', nom: 'Le train', x: 0, y: 64, w: 316, h: 92, acces: [160, 164], passage: { vers: 'escale', entree: 'retour', sortie: [150, 150], sens: 'train', choix: 'train' } },
      { id: 'panneau', nom: 'Tableau des départs', x: 120, y: 4, w: 96, h: 28, acces: [168, 170], coin: 'departs' },
      { id: 'sortie-gare', nom: 'Escalier vers la rue', x: 330, y: 92, w: 54, h: 96, acces: [326, 178], passage: { vers: 'rue', entree: 'escalier-gare', sortie: [356, 132], sens: 'haut' } },
    ],
  },
  aeroport: {
    sol: { x0: 10, x1: 374, y0: 160, y1: 208 },
    surfaces: {},
    obstacles: [],
    meubles: [
      { id: 'navette', nom: 'Navette pour la gare', x: 4, y: 82, w: 40, h: 76, acces: [26, 168], passage: { vers: 'gare', entree: 'train', sortie: [22, 156], sens: 'train' } },
      { id: 'tableau-vols', nom: 'Tableau des vols', x: 52, y: 18, w: 96, h: 58, acces: [100, 166], coin: 'departs' },
      { id: 'embarquement', nom: 'Porte d’embarquement', x: 296, y: 56, w: 80, h: 100, acces: [334, 166], passage: { vers: 'escale', entree: 'retour', sortie: [336, 154], sens: 'avion', choix: 'avion' } },
    ],
  },
  club: {
    sol: { x0: 16, x1: 368, y0: 160, y1: 208 },
    surfaces: {},
    obstacles: [],
    meubles: [
      { id: 'flyer', nom: 'Un vieux flyer', x: 98, y: 84, w: 16, h: 20, acces: [104, 166], action: 'indice' },
      { id: 'taxi-retour', nom: 'Sortie : taxi pour rentrer', x: 4, y: 76, w: 38, h: 82, acces: [26, 168], passage: { vers: 'rue', entree: 'taxi', sortie: [22, 156], sens: 'taxi' } },
      { id: 'dj', nom: 'Platines du DJ', x: 140, y: 86, w: 104, h: 64, acces: [192, 166], action: 'dj' },
      { id: 'bar', nom: 'Le bar', x: 300, y: 92, w: 80, h: 62, acces: [330, 168], action: 'bar' },
    ],
  },
  // ——— Excursions : le temple de la forêt (bus), son onsen, le port du cap (vélo) ———
  foret: {
    sol: { x0: 8, x1: 376, y0: 158, y1: 210 },
    surfaces: {},
    obstacles: [],
    meubles: [
      { id: 'ema', nom: 'Le portique aux ema', x: 96, y: 106, w: 38, h: 40, acces: [114, 166], action: 'indice' },
      { id: 'omikuji', nom: 'Le coffret des oracles', x: 258, y: 112, w: 20, h: 24, acces: [268, 166], action: 'omikuji' },
      { id: 'jizo', nom: 'Les trois jizō', x: 346, y: 140, w: 38, h: 22, acces: [362, 170], action: 'jizo' },
      { id: 'cerf', nom: 'Une biche', x: 262, y: 140, w: 30, h: 28, acces: [250, 174], action: 'cerf' },
      { id: 'moine', nom: 'Le moine', x: 96, y: 146, w: 36, h: 28, acces: [136, 178], action: 'pnj' },
      { id: 'cloche', nom: 'La cloche du temple', x: 18, y: 36, w: 78, h: 94, acces: [58, 166], action: 'cloche' },
      { id: 'chozuya', nom: 'Le bassin d’ablutions', x: 312, y: 124, w: 34, h: 30, acces: [328, 166], action: 'chozuya' },
      { id: 'hondo', nom: 'Le pavillon principal', x: 150, y: 28, w: 152, h: 108, acces: [226, 162], action: 'priere' },
      { id: 'bus-retour', nom: 'L’arrêt du bus : redescendre en ville', x: 0, y: 92, w: 22, h: 66, acces: [16, 166], passage: { vers: 'rue', entree: 'arret-bus', sortie: [8, 154], sens: 'bus' } },
      { id: 'sentier-onsen', nom: 'Le sentier de l’onsen, derrière le grand cèdre', x: 340, y: 20, w: 44, h: 118, acces: [366, 166], passage: { vers: 'onsen', entree: 'sentier-temple', sortie: [380, 154], sens: 'porte' } },
    ],
  },
  onsen: {
    sol: { x0: 8, x1: 376, y0: 152, y1: 210 },
    surfaces: {},
    obstacles: [{ cx: 190, cy: 178, rx: 100, ry: 23 }],
    meubles: [
      { id: 'saru', nom: 'Le singe des neiges', x: 254, y: 164, w: 24, h: 18, acces: [300, 196], action: 'saru' },
      { id: 'lait', nom: 'Les bouteilles de lait au café', x: 300, y: 110, w: 22, h: 20, acces: [310, 160], action: 'lait' },
      { id: 'obaasan', nom: 'La vieille dame du banc', x: 318, y: 104, w: 24, h: 34, acces: [332, 160], action: 'pnj' },
      { id: 'bain', nom: 'Le bain en plein air', x: 96, y: 158, w: 190, h: 40, acces: [190, 204], action: 'bain' },
      { id: 'sentier-temple', nom: 'Le portillon : retour au temple', x: 12, y: 90, w: 36, h: 62, acces: [30, 160], passage: { vers: 'foret', entree: 'sentier-onsen', sortie: [29, 148], sens: 'porte' } },
    ],
  },
  port: {
    sol: { x0: 8, x1: 376, y0: 158, y1: 210 },
    surfaces: {},
    obstacles: [{ cx: 309, cy: 170, rx: 20, ry: 7 }, { cx: 353, cy: 192, rx: 24, ry: 6 }],
    meubles: [
      { id: 'autel-jetee', nom: 'Le petit autel de la jetée', x: 8, y: 126, w: 30, h: 28, acces: [24, 166], action: 'indice' },
      { id: 'chat-port', nom: 'Le chat des casiers', x: 296, y: 142, w: 20, h: 10, acces: [282, 168], action: 'chat' },
      { id: 'pecheur', nom: 'Le pêcheur', x: 186, y: 112, w: 40, h: 42, acces: [200, 166], action: 'pnj' },
      { id: 'velo-retour', nom: 'Le vélo : rentrer en ville', x: 228, y: 150, w: 34, h: 24, acces: [246, 182], passage: { vers: 'rue', entree: 'velo', sortie: [246, 214], sens: 'velo' } },
      { id: 'phare', nom: 'Le phare du cap', x: 310, y: 0, w: 32, h: 74, acces: [326, 166], action: 'phare' },
      { id: 'bateau', nom: 'Le bateau de pêche', x: 40, y: 100, w: 90, h: 50, acces: [90, 166], action: 'bateau' },
    ],
  },
  // ——— L'escale (le lieu change selon la destination choisie) ———
  escale: {
    sol: { x0: 10, x1: 374, y0: 160, y1: 208 },
    surfaces: {},
    obstacles: [],
    meubles: [
      { id: 'retour', nom: 'Rentrer', x: 4, y: 96, w: 52, h: 62, acces: [34, 170], passage: { vers: 'gare', entree: 'train', sortie: [26, 158], sens: 'train', retour: true } },
      { id: 'paysage', nom: 'Le paysage', x: 70, y: 10, w: 310, h: 140, acces: [220, 168], coin: 'vue' },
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
