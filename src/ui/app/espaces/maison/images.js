// KOTONOHA 2 · images en pixel art des échoppes et de la maison (16 × 16, sauf mention). Palette : pixel.js.
// Dessins originaux. Un test vérifie que chaque ligne d'une image a la même largeur et n'emploie que la palette.

/** Pièce 文 (mon) : sou d'Edo, rond, percé d'un trou carré. 10 × 10. */
export const PIECE = ['...YYYY...', '.YYyyyyYY.', '.YyYYYYyY.', 'YyYYkkYYyY', 'YyYk..kYyY', 'YyYk..kYyY', 'YyYYkkYYyY', '.YyYYYYyY.', '.YYyyyyYY.', '...YYYY...'];

/** Devanture d'échoppe (32 × 20) ; Q = couleur du noren de la ville. */
export const ECHOPPE = [
  '....GGGGGGGGGGGGGGGGGGGGGGGG....',
  '...GgGgGgGgGgGgGgGgGgGgGgGgGG...',
  '..GGGGGGGGGGGGGGGGGGGGGGGGGGGG..',
  '.GgGgGgGgGgGgGgGgGgGgGgGgGgGgGG.',
  'GGGGGGGGGGGGGGGGGGGGGGGGGGGGGGGG',
  '..NNNNNNNNNNNNNNNNNNNNNNNNNNNN..',
  '..NCCCCCCCNwwwwwwwwwwNCCCCCCCN..',
  '..NCCCCCCCNwwkkwwkkwwNCCCCCCCN..',
  '..NNNNNNNNNNNNNNNNNNNNNNNNNNNN..',
  '..NQQQQQQQQQQQQQQQQQQQQQQQQQQN..',
  '..NQQQQQQQQQQQQQQQQQQQQQQQQQQN..',
  '..NQQQQQQ.QQQQQQ.QQQQQQ.QQQQQN..',
  '..NQQQQQQ.QQQQQQ.QQQQQQ.QQQQQN..',
  '..NLLLLLLLLLLLLLLLLLLLLLLLLLLN..',
  '..NLLYYLLLLLLLLLLLLLLLLLLLOOLN..',
  '..NnnnnnnnnnnnnnnnnnnnnnnnnnnN..',
  '..NNNNNNNNNNNNNNNNNNNNNNNNNNNN..',
  '..NnnnnnnnnnnnnnnnnnnnnnnnnnnN..',
  '..NNNNNNNNNNNNNNNNNNNNNNNNNNNN..',
  'ssssssssssssssssssssssssssssssss',
];

/** Images génériques des lectures et des carnets de recommandations. */
export const GENERIQUES = Object.freeze({
  livre: ['................', '................', '...XXXXXXXXXX...', '...XYYYYYYYYXw..', '...XXXXXXXXXXw..', '...XXwwwwwwXXw..', '...XXwLLLLwXXw..', '...XXwwwwwwXXw..', '...XXXXXXXXXXw..', '...XXXXXXXXXXw..', '...XXXXXXXXXXw..', '...XXXXXXXXXXw..', '...XYYYYYYYYXw..', '...XXXXXXXXXXw..', '....wwwwwwwwww..', '................'],
  rouleau: ['................', '................', '................', '..NNNNNNNNNNNN..', '...wwwwwwwwww...', '...wLLwwLLLww...', '...wwwwwwwwww...', '...wLLLwwLLww...', '...wwwwwwwwww...', '...wLLwwwLLLw...', '...wwwwwwwwww...', '...wwwwwwwXww...', '..NNNNNNNNNNNN..', '................', '................', '................'],
  clap: ['................', '................', '...kWWkkWWkkWW..', '..kkWWkkWWkkWk..', '..kkkkkkkkkkkk..', '..kLLLLLLLLLLk..', '..kLWWWWWWWWLk..', '..kLLLLLLLLLLk..', '..kLWWWWWLLLLk..', '..kLLLLLLLLLLk..', '..kLWWWWWWLLLk..', '..kLLLLLLLLLLk..', '..kkkkkkkkkkkk..', '................', '................', '................'],
  tele: ['................', '................', '................', '......k...k.....', '.......k.k......', '..NNNNNNNNNNNN..', '..NLLLLLLLLNsN..', '..NLbbbbbbLNSN..', '..NLbuubbbLNsN..', '..NLbbbbbbLNSN..', '..NLLLLLLLLNNN..', '..NNNNNNNNNNNN..', '...N........N...', '................', '................', '................'],
});

/** Souvenirs (étagère). */
export const SOUVENIRS = Object.freeze({
  manekineko: ['................', '..K.........K...', '..KCK......KCKK.', '..KCCKKKKKKCKCK.', '.KCCCCCCCCCCKCK.', '.KCkCCCCCCkCKCK.', '.KCCCCPCCCCCKK..', '.KCCCCCCCCCCCK..', '..KXXXXYXXXXK...', '..KCCCCyCCCCK...', '.KCCCCCCCCCCCK..', '.KCCYYCCCCCCCK..', '.KCCYYCCCCCCCK..', '.KCCCCCCCCCCCK..', '..KKKKKKKKKKK...', '................'],
  omamori: ['................', '.......kk.......', '......k..k......', '.......kk.......', '.....XXXXXX.....', '....XXYYYYXX....', '....XYXXXXYX....', '....XYXYYXYX....', '....XYXYYXYX....', '....XYXXXXYX....', '....XXYYYYXX....', '....XXXXXXXX....', '....XXXXXXXX....', '....XXXXXXXX....', '....rrrrrrrr....', '................'],
  sansaru: ['................', '................', '................', '.nnn..nnn..nnn..', 'nFFFnNFFFNnFFFn.', 'nNNNnNkFkNnkFkn.', 'nFrFnnFrFnnNNNn.', '.nnn..nnn..nnn..', '.nnn..nnn..nnn..', 'nnnnnnnnnnnnnnn.', 'nnnnnnnnnnnnnnn.', '.n.n..n.n..n.n..', 'SSSSSSSSSSSSSSS.', 'ssssssssssssssss', 'SSSSSSSSSSSSSSSS', '................'],
  yosegi: ['................', '................', '..KKKKKKKKKKKK..', '..KOnTOnTOnTOK..', '..KnTOnTOnTOnK..', '..KTOnTOnTOnTK..', '..KKKKKKKKKKKK..', '..KCOCOCOCOCOK..', '..KOCOCOCOCOCK..', '..KnNnNnNnNnNK..', '..KNnNnNnNnNnK..', '..KOTOTOTOTOTK..', '..KTOTOTOTOTOK..', '..KKKKKKKKKKKK..', '................', '................'],
  sensu: ['................', '................', '.X............X.', '.XXX........XXX.', '..XXYX....XYXX..', '..XYXXYXXYXXYX..', '...XXYXYYXYXX...', '...XYXXYYXXYX...', '....XXYXXYXX....', '.....XYXXYX.....', '......NNNN......', '.......NN.......', '.......NN.......', '.......kk.......', '................', '................'],
  sumi: ['................', '..........kkk...', '.........kkYk...', '........kkkk....', '.......kkkk.....', '......kYkk......', '.....kkkk.......', '................', '..SSSSSSSSSSSS..', '..SssssssssssS..', '..SsLLLLLLLLsS..', '..SsLLLLLLLLsS..', '..SsLLLLLLLLsS..', '..SssssssssssS..', '..SSSSSSSSSSSS..', '................'],
  sampuru: ['................', '................', '................', '...OOO..OOO.....', '..OrrrOOrrrO....', '..OrOrOOrOrO.OO.', '..OOgOOOOgOOOrrO', '...OOO..OOO.OgrO', '.....OOOO....OO.', '....OrrrrO......', '....OrgrrO......', '.....OOOO.......', '.nnnnnnnnnnnnnn.', '..nnnnnnnnnnnn..', '................', '................'],
  kinpaku: ['................', '..wwwwwwwwwwww..', '..wYYYYYYYYYYw..', '..wYWYYYYyYYYw..', '..wYYYYYYYYYYw..', '..wYYyYYYYYYYw..', '..wYYYYYYWYYYw..', '..wYYYYYYYYYYw..', '..wYYYYyYYYYYw..', '..wYWYYYYYYYYw..', '..wYYYYYYYYyYw..', '..wYYYYYYYYYYw..', '..wwwwwwwwwwww..', '...ssssssssss...', '................', '................'],
  yatagarasu: ['................', '.....YYYYYY.....', '...YYYYYYYYYY...', '..YYYYkkYYYYYY..', '..YYYkkkkYYYYY..', '.YYkkkkkkkkYYYY.', '.YYYkkkkkkkkkYY.', '.YYYYkkkkkYYYYY.', '.YYYYYkkkYYYYYY.', '.YYYYYkYkYkYYYY.', '..YYYYkYkYkYYY..', '..YYYYYYYYYYYY..', '...YYYYYYYYYY...', '.....YYYYYY.....', '................', '................'],
  orizuru: ['................', '................', '........x.......', '.......xx.......', '......xxx.......', '.x....xxx.....x.', '.xx..xxxxx...xx.', '..xxxxxxxxxxxx..', '...xxxXXXxxxx...', '....xxXXXxxx....', '.....xXXXxx.....', '......XXXx......', '.......XX.......', '................', '................', '................'],
  shamoji: ['................', '......nnnn......', '.....nOOOOn.....', '....nOOOOOOn....', '....nOOOOOOn....', '....nOOrOOOn....', '....nOOOOOOn....', '.....nOOOOn.....', '......nOOn......', '.......On.......', '.......On.......', '.......On.......', '.......On.......', '.......On.......', '.......nn.......', '................'],
  kokeshi: ['................', '.....LLLLLL.....', '....LLLLLLLL....', '....LwwwwwwL....', '....wwkwwkww....', '....wwwxwwww....', '.....wwwwww.....', '......XXXX......', '.....XXwwXX.....', '.....XwXXwX.....', '.....XXwwXX.....', '.....XwXXwX.....', '.....XXwwXX.....', '.....XwXXwX.....', '.....nnnnnn.....', '................'],
  goryokaku: ['bbbbbbbbbbbbbbbb', 'bbbbbbbEEbbbbbbb', 'bbbbbbEggEbbbbbb', 'bbbbbbEggEbbbbbb', 'bEEEEEEggEEEEEEb', 'bbEggggggggggEbb', 'bbbEggggwgggEbbb', 'bbbbEggggggEbbbb', 'bbbEgggEEgggEbbb', 'bbEggEEbbEEggEbb', 'bEgEEbbbbbbEEgEb', 'bEEbbbbbbbbbbEEb', 'bbbbbbbbbbbbbbbb', 'nnnnnnnnnnnnnnnn', 'NNNNNNNNNNNNNNNN', '................'],
  kuma: ['................', '................', '................', '...NN...........', '..NNNNN.........', 'ppkNNNNNNNNNNN..', 'pp.NNNNNNNNNNNN.', '...NNnNNNNNnNNN.', '...NNNNNNNNNNNN.', '...NN.NN..NN.NN.', '...NN.NN..NN.NN.', '..nnnnnnnnnnnnn.', '..NNNNNNNNNNNNN.', '................', '................', '................'],
});

/** Décorations (icônes ; la maison dessine les plus grandes à sa façon). */
export const DECOS = Object.freeze({
  furin: ['................', '.......kk.......', '......uuuu......', '.....uWuuuu.....', '....uuXuuXuu....', '....uuuuuuuu....', '....uuuuuuuu....', '.......kk.......', '.......k........', '......www.......', '......wXw.......', '......www.......', '......wXw.......', '......www.......', '................', '................'],
  bonsai: ['................', '................', '....EEE..EEEE...', '...EEeEE.EeEEE..', '..EEEEEE..EEEE..', '....EEE.N.EE....', '......NNN.......', '........N.......', '.......N........', '......NN........', '.......N........', '...rrrrrrrrrr...', '....rRRRRRRr....', '....rRRRRRRr....', '.....rr..rr.....', '................'],
  kakejiku: ['......kkkk......', '.....k....k.....', '..NNNNNNNNNNNN..', '...wwwwwwwwww...', '...wwwwwwwwww...', '...wwwwLwwwww...', '...wwwwLLwwww...', '...wwwLLLLwww...', '...wwLLLLLLww...', '...wwwwwwwwww...', '...wwwwwwXwww...', '...wwwwwwwwww...', '...gggggggggg...', '..NNNNNNNNNNNN..', '..k..........k..', '................'],
  oke: ['................', '................', '.....w..w..w....', '....w..w..w.....', '.....w..w..w....', '.....wwwww......', '...nnnnnnnnnn...', '..nNnnnnnnnnNn..', '..nuuuuuuuuuun..', '..NnnnnnnnnnnN..', '..nnnnnnnnnnnn..', '..yyyyyyyyyyyy..', '...nnnnnnnnnn...', '...nnnnnnnnnn...', '...yyyyyyyyyy...', '................'],
  andon: ['....NNNNNNNN....', '....NCCCCCCN....', '....NCYYYYCN....', '....NCYYYYCN....', '....NNNNNNNN....', '....NCYYYYCN....', '....NCYYYYCN....', '....NCCCCCCN....', '....NNNNNNNN....', '.....N....N.....', '.....N....N.....', '....NNNNNNNN....', '....N......N....', '....N......N....', '...NN......NN...', '................'],
  ecritoire: ['................', '................', '................', '................', '................', '................', '....wwwwww......', '....wwLwww..kk..', '....wwLLww.kk...', '....wwwwww.SSS..', '.nnnnnnnnnnnnnn.', '.NNNNNNNNNNNNNN.', '..N..........N..', '..N..........N..', '................', '................'],
  chochin: ['......kkkk......', '.....kXXXXk.....', '....XXXXXXXX....', '...XXXXXXXXXX...', '...XrXXXXXXrX...', '...XXXXwwXXXX...', '...XrXXwwXXrX...', '...XXXXwwXXXX...', '...XrXXXXXXrX...', '...XXXXXXXXXX...', '....XXXXXXXX....', '.....kXXXXk.....', '......kkkk......', '.......YY.......', '.......YY.......', '................'],
  kutani: ['................', '.....wwwwww.....', '...wwEEEEEEww...', '..wEEYYYYYYEEw..', '.wEYYVVVVVVYYEw.', '.wEYVVBBBBVVYEw.', 'wEYVVBYYYYBVVYEw', 'wEYVBYYEEYYBVYEw', 'wEYVBYYEEYYBVYEw', 'wEYVVBYYYYBVVYEw', '.wEYVVBBBBVVYEw.', '.wEYYVVVVVVYYEw.', '..wEEYYYYYYEEw..', '...wwEEEEEEww...', '.....wwwwww.....', '................'],
  kokedama: ['................', '................', '......e.e.......', '.....eEeEe......', '....eEEeEEe.....', '.....eEeEe......', '.......N........', '......EEEE......', '.....EEgEEE.....', '....EEEEgEEE....', '....EgEEEEEE....', '.....EEEgEE.....', '......EEEE......', '...SSSSSSSSSS...', '....ssssssss....', '................'],
  senbazuru: ['kkkkkkkkkkkkkkkk', '..k...k...k...k.', '.xxx.bbb.YYY.eee', '..k...k...k...k.', '.PPP.eee.xxx.bbb', '..k...k...k...k.', '.YYY.xxx.bbb.PPP', '..k...k...k...k.', '.bbb.PPP.eee.YYY', '..k...k...k...k.', '.eee.YYY.PPP.xxx', '..k...k...k...k.', '..Y...Y...Y...Y.', '..Y...Y...Y...Y.', '................', '................'],
  momiji: ['..R.....x.......', '.RRR...xxx..R...', '..R.N...x..RRR..', '....N..N....R...', '.x...N.N..N.....', 'xxx...NN.N...x..', '.x.....NN...xxx.', '.......N.....x..', '......UUU.......', '.....UuuuU......', '....UuuuuuU.....', '....UuuuuuU.....', '....UuuuuuU.....', '.....UuuuU......', '......UUU.......', '................'],
  kotatsu: ['................', '................', '................', '................', '................', '......RR..RR....', '..nnnnnnnnnnnn..', '.NNNNNNNNNNNNNN.', '.OOOOOOOOOOOOOO.', 'OOROOROOROOROORO', 'OOOOOOOOOOOOOOOO', 'OROOROOROOROOROO', 'OOOOOOOOOOOOOOOO', '.rrrrrrrrrrrrrr.', '................', '................'],
  isaribi: ['kkkkkkkkkkkkkkkk', '..k...k...k...k.', '..k...k...k...k.', '.SSS.SSS.SSS.SSS', '.WYW.WYW.WYW.WYW', '.YCY.YCY.YCY.YCY', '.WYW.WYW.WYW.WYW', '..Y...Y...Y...Y.', '................', '................', '................', '................', '................', '................', '................', '................'],
  glace: ['................', '................', '................', '................', '...uuuuuuuuuu...', '...uWuuuuuuWu...', '...uuuuYuuuuu...', '...uuuYYYuuuu...', '...uuuYCYuuuu...', '...uuuuwuuuuu...', '...uuuuwuuuuu...', '...uWuuuuuuuu...', '...uuuuuuuuuu...', '..WWWWWWWWWWWW..', '...WWWWWWWWWW...', '................'],
  table: ['................', '................', '................', '................', '................', '................', '................', '..nnnnnnnnnnnn..', '.NNNNNNNNNNNNNN.', '..N..........N..', '..N..........N..', '..N..........N..', '................', '................', '................', '................'],
});
