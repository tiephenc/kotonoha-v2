// KOTONOHA 2 · images en pixel art des objets à poser dans la maison (plantes, instruments, meubles, objets des films et des
// trophées, toit) et des nouveaux compagnons. Dessins originaux, palette de pixel.js. Taille libre (16 × 16 le plus souvent) :
// un test vérifie que chaque image est rectangulaire et n'emploie que la palette.

/** Image calculée : w × h, chaque pixel donné par f(x, y) (un caractère de la palette ou « . »). */
const gen = (w, h, f) => Array.from({ length: h }, (_, y) => Array.from({ length: w }, (_, x) => f(x, y)).join(''));

export const PLANTES = Object.freeze({
  monstera: [
    '.....E....E.....', '...EEEe..eEEE...', '..EEeEEe.EEeEE..', '..EE.EEEeEE.EE..', '.EEEE.EEEE.EEEE.', '.EeEEE.EE.EEeEE.',
    '..EEEEE..EEEEE..', '...EEE.ee.EEE...', '.......ee.......', '.......ee.......', '....nnnnnnnn....', '....RRRRRRRR....',
    '.....RRRRRR.....', '.....rRRRRr.....', '.....rrrrrr.....', '................'],
  pothos: [
    '.......kk.......', '.......k........', '......k.k.......', '.....k...k......', '....nnnnnnn.....', '....RRRRRRR.....',
    '...eERRRRRREe...', '..eE.eRRRe..Ee..', '..E...eEe....E..', '.eE....E.....eE.', '.E.....e......E.', 'eE.....E......e.',
    'E......e.......E', 'e......E.......e', '.......e........', '................'],
  cactus: [
    '................', '.......GG.......', '......GgGG......', '......GgGG..G...', '..G...GgGG.GG...', '..GG..GgGGGgG...',
    '..GgG.GgGGGG....', '...GGGGgGG......', '.....GGgGG......', '.....GGgGG......', '....OOOOOOOO....', '....RRRRRRRR....',
    '.....RRRRRR.....', '.....RRrrRR.....', '.....rrrrrr.....', '................'],
  bambou: [
    '.....e....E.....', '....eEe..EeE....', '.....g..e.g.....', '.....g.eEeg.....', '.....G...gG.....', '....eGe..gG.....',
    '...eE.G..GeE....', '.....GG..G......', '.....G...G......', '.....g...g......', '.....G...G......', '....wwwwwwww....',
    '....ssssssss....', '....sSSSSSSs....', '.....ssssss.....', '................'],
  sansevieria: [
    '................', '......E...E.....', '.....EE..EE.....', '.....EeE.Ee..E..', '..E..EeE.EeE.E..', '..EE.EeEEEeE.E..',
    '..EeEEeEEEeEEE..', '...EeEeEeEeEE...', '...EEEeEEEeEE...', '....EEEEEEEE....', '....TTTTTTTT....', '....tTTTTTTt....',
    '.....TTTTTT.....', '.....TTTTTT.....', '.....tttttt.....', '................'],
  orchidee: [
    '..........PPP...', '.........PWpWP..', '....PPP...PWP...', '...PWpWP..gP....', '....PWP..g......', '.....g..g.......',
    '......g.g.......', '.......gg.......', '.......g........', '....EE.g.EE.....', '...EEEEgEEEE....', '....wwwwwwww....',
    '....wWWWWWWw....', '.....WWWWWW.....', '.....wwwwww.....', '................'],
  fougere: [
    '................', '..e.....e....e..', '...e...eEe..e...', '.e.Ee.eE.Ee.Ee..', '..EeEeE...EeE.e.', '.e.EEEe.e.EEEe..',
    '..eEeEEeEeEEeEe.', '...EEeEEEEeEE...', '....EEEEEEEE....', '......EEEE......', '....yyyyyyyy....', '....YYYYYYYY....',
    '.....YyYYyY.....', '.....YYYYYY.....', '.....yyyyyy.....', '................'],
  jardiniere: [
    '................', '................', '................', '................', '................', '..e.E..e..E.e...',
    '.eEeEEeEeEEeEe..', '..EEeEPEEeEPE...', '.eEEEEEEEEEEEe..', '.oooooooooooooo.', '.olllllllllllll.', '.olllllllllllll.',
    '.oooooooooooooo.', '..o..........o..', '................', '................'],
});

export const MUSIQUE = Object.freeze({
  shamisen: [
    '.......kk.......', '......kNNk......', '.......NN.......', '.......NN.......', '.......NN.......', '.......NN.......',
    '.......NN.......', '.......NN.......', '.......NN.......', '.....NNNNNN.....', '....NwwwwwwN....', '....NwwkwwwN....',
    '....NwwwwwwN....', '....NwwwwwwN....', '.....NNNNNN.....', '................'],
  taiko: [
    '................', '..k..........k..', '...k........k...', '....k......k....', '....wwwwwwww....', '...wsssssssw....',
    '...RRRRRRRRRR...', '..RrRRRRRRRRrR..', '..RyRRRRRRRRyR..', '..RrRRRRRRRRrR..', '..RRRRRRRRRRRR..', '...RRRRRRRRRR...',
    '....NN....NN....', '...NN......NN...', '..NN........NN..', '................'],
  radio: [
    '................', '................', '..........k.....', '...........k....', '..LLLLLLLLLLLL..', '..LssssssssssL..',
    '..LsLLLsLLLLsL..', '..LLLLLLLLLLLL..', '..LwkkwLLwkkwL..', '..LwkkwLLwkkwL..', '..LLwwLLLLwwLL..', '..LLLLLLLLLLLL..',
    '...k........k...', '................', '................', '................'],
  koto: [
    '........................', '..nnnnnnnnnnnnnnnnnnnn..', '.nOOOOOOOOOOOOOOOOOOOOn.', '.nOwOwOwOwOwOwOwOwOwOOn.',
    '.nOOOOOOOOOOOOOOOOOOOOn.', '..nnnnnnnnnnnnnnnnnnnn..', '..N..................N..', '........................'],
});

/** Paravent doré à six feuilles, montagne et soleil (24 × 20). */
const BYOBU = gen(24, 20, (x, y) => {
  if (y === 0 || y === 19 || x % 4 === 0 || x === 23) return 'N';
  const montagne = y > 18 - Math.max(0, 9 - Math.abs(x - 15)) - (x < 9 ? Math.max(0, 5 - Math.abs(x - 4)) : 0);
  if (montagne) return y % 3 === 0 ? 'g' : 'G';
  if ((x - 7) ** 2 + (y - 6) ** 2 <= 5) return 'X';
  return (x + y) % 7 === 0 ? 'y' : 'Y';
});
/** Affiche : ciel de nuit traversé par une comète (16 × 20). */
const AFFICHE_COMETE = gen(16, 20, (x, y) => {
  if (x === 0 || x === 15 || y === 0 || y === 19) return 'w';
  if (y > 15) return y === 16 ? 'B' : 'k';
  const sur = Math.abs((y - 2) - (x - 2) * 0.9) < 0.8 && x > 2 && x < 13;
  if (sur) return x > 10 ? 'W' : x > 7 ? 'u' : 'b';
  if ((x * 7 + y * 13) % 23 === 0) return 'C';
  return y < 6 ? 'v' : y < 11 ? 'V' : 'B';
});

export const MEUBLES = Object.freeze({
  zabuton: [
    '................', '................', '................', '................', '................', '................',
    '................', '................', '................', '..XXXXXXXXXXXX..', '.XxXXXXXXXXXXxX.', '.XXXXXXyyXXXXXX.',
    '.XXXXXXXXXXXXXX.', '..XXXXXXXXXXXX..', '..rrrrrrrrrrrr..', '................'],
  byobu: BYOBU,
  tansu: [
    '................', '.NNNNNNNNNNNNNN.', '.NnnnnnnnnnnnnN.', '.NnnnnnYYnnnnnN.', '.NNNNNNNNNNNNNN.', '.NnnnnnnnnnnnnN.',
    '.NnnYnnnnnnYnnN.', '.NNNNNNNNNNNNNN.', '.NnnnnnnnnnnnnN.', '.NnnYnnnnnnYnnN.', '.NNNNNNNNNNNNNN.', '.NnnnnnnnnnnnnN.',
    '.NnnnnnYYnnnnnN.', '.NNNNNNNNNNNNNN.', '.k............k.', '................'],
  horloge: [
    '.....NNNNNN.....', '....NwwwwwwN....', '...NwwwkwwwwN...', '...NwwwkwwwwN...', '...NwwwkkkwwN...', '...NwwwwwwwwN...',
    '....NwwwwwwN....', '.....NNNNNN.....', '.....NyyyyN.....', '.....Ny..yN.....', '.....Ny..yN.....', '.....N.YY.N.....',
    '.....N.YY.N.....', '.....Nyyy.N.....', '.....NNNNNN.....', '................'],
  kingyo: [
    '................', '................', '.....bbbbbb.....', '....b......b....', '...buuuuuuuub...', '..buuuuuuuuuub..',
    '..buuuuuuuuuub..', '..buuuuuuuuuub..', '..buuuuuuuuuub..', '...buuueeuuub...', '....bbbbbbbb....', '.....nnnnnn.....',
    '....nNNNNNNn....', '................', '................', '................'],
  tetsubin: [
    '................', '................', '................', '.....LLLLLL.....', '....L......L....', '....LLLLLLLL....',
    '...LLtLLtLLLL...', 'LL.LLLLLLLLLL...', '.LLLLtLLtLLLL...', '..LLLLLLLLLLL...', '...LLLLLLLLL....', '....LLLLLLL.....',
    '................', '................', '................', '................'],
  teru: [
    '.......k........', '.......k........', '.....WWWWW......', '....WWWWWWW.....', '....WkWWWkW.....', '....WWWkWWW.....',
    '.....WWWWW......', '......XXX.......', '....WWWWWWW.....', '...WWWWWWWWW....', '..WWWWWWWWWWW...', '..W.W.W.W.W.W...',
    '................', '................', '................', '................'],
  toro: [
    '......ss........', '....ssssss......', '..ssssssssss....', '....sSSSSs......', '....sYYYYs......', '....sYccYs......',
    '....sSSSSs......', '...ssssssss.....', '.....sSSs.......', '.....sSSs.......', '.....sSSs.......', '....ssssss......',
    '...sSSSSSSs.....', '................', '................', '................'],
  chaise: [
    '................', '................', '................', '................', '................', '................',
    '................', '..........UU....', '.........UuU....', '........UuU.....', '.UUUUUUUUuU.....', '.UuuuuuuuuU.....',
    '.UUUUUUUUUU.....', '.s.......s......', '.s.......s......', '................'],
  neon: [
    '..h..........h..', '..hh........hh..', '..h.h......h.h..', '..h..hhhhhh..h..', '..h..........h..', '..h..j....j..h..',
    '..h..........h..', '...h...hh...h...', '....h......h....', '.....h....h.....', '......hhhh......', '................',
    '..jjj..jj..jjj..', '................', '................', '................'],
});

/** Objets qui rappellent les œuvres des carnets, et récompenses de trophées. */
export const SOUVENIRS_MAISON = Object.freeze({
  parapluie: [
    '.......k........', '.....LLLLL......', '...LLLLLLLLL....', '..LLLLLLLLLLL...', '.LLLLLLLLLLLLL..', '.L.L.L.L.L.L.L..',
    '.......n........', '.......n........', '.......n........', '.......n........', '.......n........', '.......n........',
    '.......n........', '.....n.n........', '.....nnn........', '................'],
  dorayaki: [
    '................', '................', '................', '................', '................', '................',
    '....OOOOOOOO....', '...OORRRRRROO...', '...OOOOOOOOOO...', '....OOOOOOOO....', '...OORRRRRROO...', '...OOOOOOOOOO...',
    '..wwwwwwwwwwww..', '.wsssssssssssw..', '..wwwwwwwwwwww..', '................'],
  tonjiru: [
    '................', '................', '................', '................', '................', '................',
    '..XXXXXXXXXXXX..', '..XORRnOOROOOX..', '..XXXXXXXXXXXX..', '...XXXXXXXXXX...', '....XXXXXXXX....', '.....XXXXXX.....',
    '......kkkk......', '................', '................', '................'],
  ours: [
    '................', '...WW......WW...', '..WwwW....WwwW..', '..WWWWWWWWWWWW..', '...WWWWWWWWWW...', '...WWkWWWWkWW...',
    '...WWWWkkWWWW...', '....WWWWWWWW....', '...WWWWWWWWWW...', '..WWWWWWWWWWWW..', '..WWwWWWWWWwWW..', '..WWWWWWWWWWWW..',
    '...WWWW..WWWW...', '...wwww..wwww...', '................', '................'],
  pelote: [
    '................', '................', '................', '................', '................', '................',
    '................', '.....PPPPP......', '....PpPPPpP.....', '...PPpPPPpPP....', '...PPPpPpPPP....', '...PPpPPPpPP....',
    '....PpPPPpP.....', '.....PPPPP.pp...', '...........ppp..', '................'],
  kumihimo: [
    '................', '......XXXX......', '....XX....XX....', '...X........X...', '...x........x...', '...X........X...',
    '...x........x...', '....XX....XX....', '......XXXX......', '.......Yy.......', '.......YY.......', '......Y..Y......',
    '......y..y......', '................', '................', '................'],
  comete: AFFICHE_COMETE,
  tasse: [
    '................', '................', '................', '................', '................', '................',
    '................', '................', '....wwwwwww.....', '....wNNNNNwww...', '....wwwwwwww.w..', '....wwwwwwwww...',
    '....wwwwwww.....', '...ssssssssss...', '................', '................'],
  daruma: [
    '................', '.....XXXXXX.....', '....XXXXXXXX....', '...XXWWWWWWXX...', '...XWkWWWWWWX...', '...XWWWkkWWWX...',
    '...XXWWWWWWXX...', '..XXXXXXXXXXXX..', '..XXXYYXXYYXXX..', '..XXXXYYYYXXXX..', '..XXXXXXXXXXXX..', '...XXXXXXXXXX...',
    '....XXXXXXXX....', '.....rrrrrr.....', '................', '................'],
  kakizome: [
    '.......k........', '....NNNNNNNN....', '.....wwwwww.....', '.....wwkkww.....', '.....wkkkkw.....', '.....wwkkww.....',
    '.....wkwwkw.....', '.....wwkkww.....', '.....wkkwkw.....', '.....wwkkww.....', '.....wwwwXw.....', '.....wwwwww.....',
    '....NNNNNNNN....', '................', '................', '................'],
  livres: [
    '................', '................', '................', '................', '................', '................',
    '...BBBBBBBBB....', '...BwwwwwwwB....', '....XXXXXXXXXX..', '....XwwwwwwwwX..', '..GGGGGGGGGG....', '..GwwwwwwwwG....',
    '...YYYYYYYYYY...', '...YwwwwwwwwY...', '................', '................'],
  cle: [
    '................', '................', '....YYYY........', '...Y....Y.......', '...Y.kk.Y.......', '...Y....Y.......',
    '....YYYYYYYYYYY.', '.........Y.Y.Y..', '.........Y...Y..', '................', '................', '................',
    '................', '................', '................', '................'],
});

/** Compagnons supplémentaires (16 × 10), tête à gauche comme les premiers. */
export const COMPAGNONS_PLUS = Object.freeze({
  lapin: ['..WW............', '..WPW...........', '...WPW..........', '..WWWWW.........', '..WkWWW.........', '..PWWWWWWWW.....', '...WWWWWWWWWW...', '...WWWWWWWWWWWW.', '....WW....WWW...', '....ss....sss...'],
  hibou: ['...N....N.......', '...NNNNNN.......', '..NYYNNYYN......', '..NYkNNkYN......', '..NNNONNNN......', '..NnnnnnnN......', '..NnCnCnnN......', '..NnnnnnnN......', '...NNNNNN.......', '....O..O........'],
  tortue: ['................', '................', '................', '.....EEEEEE.....', '....EeEEeEEE....', '...EEEeEEEeEE...', '.ggEEEEEEEEEEE..', 'gkggGGGGGGGGGGg.', '.gg..gg...gg....', '................'],
  chatnoir: ['..L...L.........', '..LL.LL.........', '..LLLLL.......L.', '..LYLYL.......L.', '..LLPLL......L..', '...LLLLLLLLLL...', '...LLLLLLLLL....', '...LLLLLLLLL....', '...L.L...L.L....', '...k.k...k.k....'],
});
