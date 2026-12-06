// KOTONOHA 2 · l'avatar de la maison, en pixel art (16 × 24) : un corps, puis des calques superposés (tenue, coiffure, coiffe,
// accessoire). Le corps et les mains sont peints en « F » et les cheveux en « H » : la teinte de peau et la couleur des cheveux
// choisies remplacent ces caractères. Les tenues sont des modèles (forme longue ou courte) teints par objet.
import { superposer, teinter } from './pixel.js';

/** Teintes de peau et couleurs de cheveux proposées (aucune n'est vendue : elles sont toutes libres). */
export const PEAUX = Object.freeze([['F', 'Claire'], ['f', 'Mate'], ['d', 'Foncée']]);
export const CHEVEUX = Object.freeze([['L', 'Noirs'], ['N', 'Châtains'], ['r', 'Roux'], ['S', 'Gris']]);

const CORPS = [
  '................', '................', '................',
  '.....FFFFFF.....', '....FFFFFFFF....', '....FFFFFFFF....', '....FkFFFFkF....', '....FFFFFFFF....', '....PFFrrFFP....',
  '.....FFFFFF.....', '......FFFF......',
  '................', '................', '................', '................', '................', '................',
  '................', '................', '................', '................', '................', '................', '................',
];

/** Tenue longue (kimono, yukata, haori) : A teinte, a ombre, Z ceinture, z nœud. */
const LONGUE = [
  '................', '................', '................', '................', '................', '................',
  '................', '................', '................', '................', '................',
  '....AAaFFaAA....', '...AAAAaaAAAA...', '..AAAAAAAAAAAA..', '..AAAAAAAAAAAA..', '..AAAZZZZZZAAA..', '..FAAZZzzZZAAF..',
  '....AAAaAAAA....', '....AAAaAAAA....', '....AAAaAAAA....', '....AAAaAAAA....', '....aaaaaaaa....', '.....NN..NN.....', '.....kk..kk.....',
];
/** Tenue courte (happi, jinbei, hanten) : veste à la taille, D pantalon ou short. */
const COURTE = [
  '................', '................', '................', '................', '................', '................',
  '................', '................', '................', '................', '................',
  '....AAaFFaAA....', '...AAAAaaAAAA...', '..AAAAAAAAAAAA..', '..AAAAAAAAAAAA..', '..AAAZZZZZZAAA..', '..FAAAAaaAAAAF..',
  '....AAAaaAAA....', '....DDDDDDDD....', '....DDD..DDD....', '....DDD..DDD....', '....FFF..FFF....', '.....NN..NN.....', '.....kk..kk.....',
];
/** Motif semé sur une tenue (M). */
const MOTIF = [
  '................', '................', '................', '................', '................', '................',
  '................', '................', '................', '................', '................', '................',
  '................', '...M......M.....', '.......M.....M..', '................', '................', '.....M..........',
  '.........M......', '....M...........', '..........M.....', '................', '................', '................',
];

const vide = (n) => Array.from({ length: n }, () => '................');
const calque = (haut, lignes) => [...vide(haut), ...lignes, ...vide(24 - haut - lignes.length)];

/** Coiffures (H = couleur des cheveux). */
export const COIFFURES = Object.freeze({
  courts: calque(2, ['.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHHHH...', '...HHH.HH.HHH...', '...H........H...']),
  longs: calque(2, ['.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHHHH...', '...HHHHHHHHHH...', '...HH......HH...', '...HH......HH...', '...HH......HH...', '...HHH....HHH...', '...HHH....HHH...', '...HH......HH...', '...H........H...']),
  chignon: calque(0, ['......HHHH......', '......HHHH......', '.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHHHH...', '...HH......HH...', '...H........H...']),
  couettes: calque(2, ['.....HHHHHH.....', '....HHHHHHHH....', '...HHHHHHHHHH...', '..HHH.HHHH.HHH..', '.HHH........HHH.', '.HH..........HH.', '.HH..........HH.', '..H..........H..']),
});

/** Coiffes (sur la tête) et accessoires (sur le corps). */
export const COIFFES = Object.freeze({
  hachimaki: calque(4, ['...WWWWXXWWWW...', '..WW............', '...W............']),
  kitsune: calque(2, ['...........W.W..', '..........WWWWW.', '..........WXWXW.', '..........WWWWW.', '...........WXW..', '............W...']),
  sugegasa: calque(0, ['.......OO.......', '.....OOOOOO.....', '...OOOnOOnOOO...', '.OOOOOOOOOOOOOO.', 'nnnnnnnnnnnnnnnn']),
});
export const ACCESSOIRES = Object.freeze({
  maekake: calque(15, ['....BBBBBBBB....', '....BBBWWBBB....', '....BBBBBBBB....', '....BBBBBBBB....', '....BBBBBBBB....', '....BBBBBBBB....', '....bbbbbbbb....']),
  echarpe: calque(9, ['....XXXXXXXX....', '...XXXXXXXXXX...', '...xX...........', '...xX...........', '...xX...........']),
});

/** Teintes des tenues : forme, couleurs (A, a, Z, z, D, M). */
export const TENUES = Object.freeze({
  lin: { forme: 'longue', c: { A: 'w', a: 's', Z: 'n', z: 'N' } },
  happi: { forme: 'courte', c: { A: 'B', a: 'U', Z: 'W', z: 'W', D: 'L' } },
  yukata: { forme: 'longue', c: { A: 'b', a: 'U', Z: 'R', z: 'r', M: 'W' } },
  jinbei: { forme: 'courte', c: { A: 'g', a: 'G', Z: 'G', z: 'G', D: 'g' } },
  haori: { forme: 'longue', c: { A: 'T', a: 'k', Z: 'Y', z: 'y', M: 'y' } },
  kimono: { forme: 'longue', c: { A: 'X', a: 'r', Z: 'Y', z: 'y', M: 'P' } },
  hanten: { forme: 'courte', c: { A: 'R', a: 'r', Z: 'N', z: 'N', D: 'T', M: 'O' } },
});

/** Compagnons (16 × 10). */
export const COMPAGNONS = Object.freeze({
  chat: ['..R...R.........', '..RR.RR.........', '..ROOOR.......R.', '..OkOkO.......R.', '..OOPOO......R..', '...OOOOOOOOOR...', '...OOROOROOO....', '...OOOOOOOOO....', '...O.O...O.O....', '...k.k...k.k....'],
  shiba: ['..O..O..........', '..OOOO..........', '..OkOkO.....OO..', '..OCCCO....O..O.', '..OCkCO.....OO..', '...OOOOOOOOOO...', '...OCCCOOOOOO...', '...OOOOOOOOOO...', '...O.O....O.O...', '...k.k....k.k...'],
  renard: ['..R..R..........', '..RRRR..........', '..RkRkR.........', '..CRRRC.....RR..', '...CkC.....RRRR.', '...RRRRRRRRRRRC.', '...RCCRRRRRR.CC.', '...RRRRRRRRR....', '...R.R....R.R...', '...k.k....k.k...'],
  faon: ['..n.n...........', '..nnn...........', '..nkn...........', '..nnnn..........', '...nn...........', '...nnnnnnnnn....', '...nCnnCnnCn....', '...nnnnnnnnn....', '...n.n...n.n....', '...k.k...k.k....'],
  tanuki: ['..T....T........', '..TTTTTT........', '..TkkTkkT.......', '..TCkTkCT.......', '...TTkTT....TT..', '...TTTTTTTTTkT..', '...TsssTTTTTT...', '...TsssTTTTTT...', '...T.T....T.T...', '...k.k....k.k...'],
  enaga: ['................', '................', '....WWWW........', '...WWkWkW.......', '...WWWyWW.......', '...WWWWWWsss....', '....WWWWsssKKKK.', '.....WWWsK......', '......y.y.......', '................'],
});

/**
 * Image de l'avatar (16 × 24) pour une tenue complète.
 * @param {{peau?: string, cheveux?: string, coiffure?: string, tenue?: string, coiffe?: string|null, accessoire?: string|null}} a
 */
export function imageAvatar(a = {}) {
  const t = TENUES[a.tenue] ?? TENUES.lin;
  const forme = t.forme === 'courte' ? COURTE : LONGUE;
  const tenue = teinter(t.c.M ? superposer(forme, MOTIF.map((l, y) => [...l].map((ch, x) => (ch === 'M' && forme[y][x] === 'A' ? 'M' : '.')).join(''))) : forme, { A: t.c.A, a: t.c.a, Z: t.c.Z, z: t.c.z, D: t.c.D ?? 'L', M: t.c.M ?? t.c.A });
  const img = superposer(CORPS, tenue, a.accessoire ? ACCESSOIRES[a.accessoire] : null, COIFFURES[a.coiffure] ?? COIFFURES.courts, a.coiffe ? COIFFES[a.coiffe] : null);
  const peau = PEAUX.some(([c]) => c === a.peau) ? a.peau : 'F', cheveux = CHEVEUX.some(([c]) => c === a.cheveux) ? a.cheveux : 'L';
  return teinter(img, { F: peau, H: cheveux });
}
