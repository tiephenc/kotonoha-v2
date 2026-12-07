// KOTONOHA 2 · catalogue des échoppes du voyage et de la maison. Une échoppe par destination ; chaque objet sert dans la maison :
// avatar (tenue, coiffure, coiffe, accessoire, compagnon), décoration (un objet par emplacement), souvenir (étagère, avec sa fiche),
// lecture (bibliothèque : histoire ou fiche culture), carnet de recommandations (coin cinéma). Prix en 文 (mon), croissants le long
// de l'itinéraire. Les objets gratuits (prix 0, sans ville) sont fournis avec la maison.
// Textes : français, mots japonais avec furigana « 漢字{かな} » ; faits culturels vérifiés, relus avant publication. Les
// recommandations ne donnent que titre, auteur, année et intérêt pour l'apprentissage (aucun extrait, aucune image d'œuvre).

/** Types d'objets, avec leur rangement dans la maison. */
export const TYPES = Object.freeze({
  souvenir: { nom: 'Souvenir', lieu: 'Étagère aux souvenirs' },
  tenue: { nom: 'Tenue', lieu: 'Garde-robe' },
  coiffure: { nom: 'Coiffure', lieu: 'Garde-robe' },
  coiffe: { nom: 'Coiffe', lieu: 'Garde-robe' },
  accessoire: { nom: 'Accessoire', lieu: 'Garde-robe' },
  compagnon: { nom: 'Compagnon', lieu: 'Garde-robe' },
  deco: { nom: 'Décoration', lieu: 'Décor de la maison' },
  histoire: { nom: 'Histoire', lieu: 'Bibliothèque' },
  fiche: { nom: 'Fiche culture', lieu: 'Bibliothèque' },
  recos: { nom: 'Carnet de recommandations', lieu: 'Cinéma ou bibliothèque' },
  piece: { nom: 'Clé', lieu: 'Trousseau de la maison' },
});

/** Emplacements de décoration de la maison. */
export const EMPLACEMENTS = Object.freeze({
  fenetre: 'Fenêtre', mur: 'Alcôve (tokonoma)', plafond: 'Plafond', sol: 'Pied de l’alcôve', lampe: 'Lampe', table: 'Table',
});

/** Couleur du noren de chaque échoppe (caractère de la palette). */
export const NOREN = Object.freeze({ tokyo: 'B', kamakura: 'G', nikko: 'X', hakone: 'U', kyoto: 'V', nara: 'n', osaka: 'R', kanazawa: 'y', kumano: 'E', hiroshima: 'B', miyajima: 'X', matsushima: 'G', hakodate: 'U', sapporo: 'V' });

const it = (o) => Object.freeze(o);

/** Objets fournis avec la maison (gratuits). */
export const GRATUITS = Object.freeze([
  it({ id: 'tenue-lin', type: 'tenue', cle: 'lin', nom: 'Kimono de lin', prix: 0, resume: 'Une tenue simple pour la maison.' }),
  it({ id: 'coiffure-courts', type: 'coiffure', cle: 'courts', nom: 'Cheveux courts', prix: 0, resume: '' }),
  it({ id: 'coiffure-longs', type: 'coiffure', cle: 'longs', nom: 'Cheveux longs', prix: 0, resume: '' }),
  it({ id: 'coiffure-chignon', type: 'coiffure', cle: 'chignon', nom: 'Chignon', prix: 0, resume: '' }),
  it({ id: 'compagnon-chat', type: 'compagnon', cle: 'chat', nom: 'Chat roux de la maison', prix: 0, resume: 'Il dormait sur le rebord de la fenêtre ; il vous suit maintenant.' }),
  it({ id: 'deco-table', type: 'deco', emplacement: 'table', cle: 'table', nom: 'Table basse', prix: 0, resume: 'La table basse de la pièce.' }),
]);

/** Objets des échoppes, par destination (premier fonds). */
const FONDS = Object.freeze({
  tokyo: [
    it({ id: 'manekineko', type: 'souvenir', cle: 'manekineko', nom: 'Maneki-neko', ja: '招{まね}き猫{ねこ}', prix: 30, resume: 'Le chat qui invite les clients, patte levée.',
      texte: ['Le maneki-neko, « le chat qui invite », lève la patte pour faire signe d’entrer. On le pose à l’entrée des boutiques et des restaurants pour attirer les clients et la chance.', 'Au Japon, on fait signe de venir la main tournée vers le bas, en ramenant les doigts : c’est ce geste que fait le chat, et non un salut.'],
      mots: [['招{まね}く', 'inviter d’un geste'], ['猫{ねこ}', 'chat'], ['お客{きゃく}さん', 'client'], ['商売{しょうばい}', 'commerce']] }),
    it({ id: 'happi', type: 'tenue', cle: 'happi', nom: 'Happi', ja: '法被{はっぴ}', prix: 40, resume: 'La veste courte des fêtes de quartier.' }),
    it({ id: 'furin', type: 'deco', emplacement: 'fenetre', cle: 'furin', nom: 'Fūrin', ja: '風鈴{ふうりん}', prix: 25, resume: 'Une clochette de verre qui tinte au vent, à la fenêtre.' }),
    it({ id: 'fiche-train', type: 'fiche', cle: 'rouleau', nom: 'Prendre le train à Tokyo', prix: 30, resume: 'Quais, correspondances et dernier train.',
      texte: ['À Tokyo, presque tout se fait en train ou en métro. On franchit le 改札{かいさつ} (le portillon) avec un billet, le 切符{きっぷ}, ou plus souvent avec une carte rechargeable que l’on pose sur le lecteur.', 'Les annonces indiquent la voie : « 3番線{ばんせん} », voie 3. Un 各駅停車{かくえきていしゃ} s’arrête à toutes les gares ; un 快速{かいそく} en saute. Pour changer de ligne, on fait un 乗{の}り換{か}え.', 'Dans la voiture, on parle bas et on ne téléphone pas. Le soir, gare au 終電{しゅうでん}, le dernier train : après lui, il reste le taxi ou l’attente du premier train.'],
      mots: [['駅{えき}', 'gare'], ['切符{きっぷ}', 'billet'], ['改札{かいさつ}', 'portillon d’accès'], ['〜番線{ばんせん}', 'voie n°…'], ['乗{の}り換{か}え', 'correspondance'], ['終電{しゅうでん}', 'dernier train']] }),
    it({ id: 'recos-films', type: 'recos', rayon: 'cinema', cle: 'clap', nom: 'Carnet : films du quotidien', prix: 40, resume: 'Quatre films où l’on parle comme tous les jours.',
      recos: [
        { titre: 'Mon voisin Totoro', ja: 'となりのトトロ', auteur: 'Miyazaki Hayao', annee: 1988, genre: 'Animation', pourquoi: 'Deux sœurs à la campagne : un japonais familial, simple et chaleureux, idéal dès le N5.' },
        { titre: 'Voyage à Tokyo', ja: '東京物語{とうきょうものがたり}', auteur: 'Ozu Yasujirō', annee: 1953, genre: 'Film', pourquoi: 'Des parents rendent visite à leurs enfants : phrases polies, lentes et claires, formules de la vie de famille.' },
        { titre: 'Les Délices de Tokyo', ja: 'あん', auteur: 'Kawase Naomi', annee: 2015, genre: 'Film', pourquoi: 'Une petite boutique de dorayaki : un vocabulaire de la cuisine et des échanges entre générations.' },
        { titre: 'Une affaire de famille', ja: '万引{まんび}き家族{かぞく}', auteur: 'Kore-eda Hirokazu', annee: 2018, genre: 'Film', pourquoi: 'Palme d’or 2018 : la langue familière d’une famille, à revoir quand on vise le N3.' },
      ] }),
  ],
  kamakura: [
    it({ id: 'omamori', type: 'souvenir', cle: 'omamori', nom: 'Omamori', ja: 'お守{まも}り', prix: 35, resume: 'Un porte-bonheur de sanctuaire, dans sa pochette de brocart.',
      texte: ['L’omamori est un petit porte-bonheur vendu dans les sanctuaires et les temples. Chacun a son vœu : réussite aux examens, sécurité sur la route, santé.', 'On ne l’ouvre pas. Au bout d’un an environ, on le rapporte au sanctuaire, qui le brûle avec respect, et l’on en prend un nouveau.'],
      mots: [['守{まも}る', 'protéger'], ['合格{ごうかく}', 'réussite (à un examen)'], ['神社{じんじゃ}', 'sanctuaire shintō'], ['お寺{てら}', 'temple bouddhique']] }),
    it({ id: 'hachimaki', type: 'coiffe', cle: 'hachimaki', nom: 'Hachimaki', ja: '鉢巻{はちまき}', prix: 30, resume: 'Le bandeau de la détermination, pour les grands efforts.' }),
    it({ id: 'bonsai', type: 'deco', emplacement: 'sol', cle: 'bonsai', nom: 'Bonsaï', ja: '盆栽{ぼんさい}', prix: 45, resume: 'Un petit pin taillé, au pied de l’alcôve.' }),
    it({ id: 'histoire-urashima', type: 'histoire', cle: 'livre', nom: 'Urashima Tarō', ja: '浦島太郎{うらしまたろう}', prix: 40, resume: 'Le pêcheur qui visita le palais sous la mer.',
      texte: ['Un jeune pêcheur, Urashima Tarō, voit des enfants maltraiter une tortue sur la plage. Il la sauve et la remet à la mer.', 'Quelques jours plus tard, la tortue revient le chercher et l’emmène sous les flots, au palais du Dragon, le 竜宮城{りゅうぐうじょう}. La princesse Otohime l’y accueille ; les jours passent en fêtes et en danses de poissons.', 'Pris de nostalgie, Tarō veut revoir sa mère. La princesse lui confie une boîte laquée, le 玉手箱{たまてばこ}, en lui demandant de ne jamais l’ouvrir.', 'De retour au village, il ne reconnaît plus rien : des centaines d’années ont passé. Désemparé, il ouvre la boîte. Une fumée blanche s’en échappe, et Tarō devient un vieillard.', 'Le conte se raconte aux enfants depuis des siècles. Il a laissé une expression : 玉手箱{たまてばこ}, pour un coffret précieux ou un trésor que l’on garde secret, et, par jeu, pour une boîte pleine de surprises.'],
      mots: [['亀{かめ}', 'tortue'], ['海{うみ}', 'mer'], ['助{たす}ける', 'sauver, aider'], ['開{あ}ける', 'ouvrir'], ['昔話{むかしばなし}', 'conte d’autrefois']] }),
    it({ id: 'compagnon-shiba', type: 'compagnon', cle: 'shiba', nom: 'Shiba', ja: '柴犬{しばいぬ}', prix: 60, resume: 'Un petit chien japonais à la queue en boucle.' }),
  ],
  nikko: [
    it({ id: 'sansaru', type: 'souvenir', cle: 'sansaru', nom: 'Les trois singes', ja: '三猿{さんざる}', prix: 45, resume: 'Ne pas voir, ne pas entendre, ne pas dire.',
      texte: ['Au sanctuaire Tōshō-gū de Nikkō, une sculpture de l’écurie sacrée montre trois singes : l’un se cache les yeux, l’autre les oreilles, le troisième la bouche.', 'Leur devise joue sur les mots : 見{み}ざる、聞{き}かざる、言{い}わざる. La terminaison ざる est une ancienne négation (« ne pas »), et elle sonne comme 猿{さる}, le singe.'],
      mots: [['猿{さる}', 'singe'], ['見{み}る', 'voir'], ['聞{き}く', 'entendre'], ['言{い}う', 'dire']] }),
    it({ id: 'coiffure-couettes', type: 'coiffure', cle: 'couettes', nom: 'Couettes', prix: 40, resume: 'Deux couettes nouées pour les jours de fête.' }),
    it({ id: 'kakejiku', type: 'deco', emplacement: 'mur', cle: 'kakejiku', nom: 'Kakejiku', ja: '掛{か}け軸{じく}', prix: 50, resume: 'Un rouleau peint à l’encre, pour l’alcôve.' }),
    it({ id: 'fiche-zaru', type: 'fiche', cle: 'rouleau', nom: 'Les singes et la négation', prix: 45, resume: 'Ce que ざる dit de l’ancien japonais.',
      texte: ['En japonais moderne, on dit 見{み}ない pour « ne pas voir ». L’ancienne langue disait 見{み}ず, et devant un nom, 見{み}ざる.', 'Cette négation ず survit dans des tournures que vous rencontrerez au N3 et au N2 : 〜ずに (« sans faire »), comme dans 朝{あさ}ご飯{はん}を食{た}べずに出{で}かけた, « je suis sorti sans prendre de petit-déjeuner ».', 'On la retrouve aussi dans 〜ざるを得{え}ない, « ne pas pouvoir faire autrement que… » : 行{い}かざるを得{え}ない, « je suis obligé d’y aller ».'],
      mots: [['〜ずに', 'sans faire…'], ['〜ざるを得{え}ない', 'ne pas pouvoir faire autrement que…, être obligé de…'], ['得{え}る', 'obtenir'], ['昔{むかし}の言葉{ことば}', 'langue ancienne']] }),
  ],
  hakone: [
    it({ id: 'yosegi', type: 'souvenir', cle: 'yosegi', nom: 'Boîte à secret', ja: '秘密箱{ひみつばこ}', prix: 55, resume: 'Une boîte en marqueterie de Hakone, qui ne s’ouvre qu’en faisant glisser ses panneaux dans le bon ordre.',
      texte: ['Le 寄木細工{よせぎざいく} de Hakone assemble des bois de couleurs naturelles différentes en motifs géométriques. C’est un artisanat traditionnel de la région.', 'La boîte à secret, 秘密箱{ひみつばこ}, n’a ni serrure ni clé : il faut faire glisser ses panneaux dans un ordre précis, parfois en dizaines de gestes.'],
      mots: [['秘密{ひみつ}', 'secret'], ['箱{はこ}', 'boîte'], ['木{き}', 'bois, arbre'], ['開{ひら}く', 's’ouvrir']] }),
    it({ id: 'yukata', type: 'tenue', cle: 'yukata', nom: 'Yukata', ja: '浴衣{ゆかた}', prix: 60, resume: 'Le kimono de coton léger, pour l’été et les auberges thermales.' }),
    it({ id: 'oke', type: 'deco', emplacement: 'sol', cle: 'oke', nom: 'Baquet de bain', ja: '湯桶{ゆおけ}', prix: 50, resume: 'Un baquet de bois et sa serviette, souvenir des bains de Hakone.' }),
    it({ id: 'fiche-onsen', type: 'fiche', cle: 'rouleau', nom: 'Aux bains : l’onsen', ja: '温泉{おんせん}', prix: 50, resume: 'Les gestes du bain thermal.',
      texte: ['Un 温泉{おんせん} est un bain alimenté par une source chaude naturelle. Hakone en compte de nombreux, à une heure et demie de Tokyo.', 'On se lave entièrement avant d’entrer dans le bain : le bassin sert à se détendre, pas à se laver. On commence par la かけ湯{ゆ}, de l’eau versée sur le corps.', 'La petite serviette ne va pas dans l’eau : on la pose à côté, ou sur la tête. Le bain en plein air s’appelle 露天風呂{ろてんぶろ}. Certains établissements refusent encore les tatouages : mieux vaut se renseigner.'],
      mots: [['温泉{おんせん}', 'source chaude, bain thermal'], ['お湯{ゆ}', 'eau chaude'], ['お風呂{ふろ}', 'bain'], ['露天風呂{ろてんぶろ}', 'bain en plein air'], ['気持{きも}ちいい', 'ça fait du bien']] }),
    it({ id: 'recos-series', type: 'recos', rayon: 'cinema', cle: 'tele', nom: 'Carnet : séries du quotidien', prix: 55, resume: 'Trois séries où le japonais est celui de tous les jours.',
      recos: [
        { titre: 'Midnight Diner', ja: '深夜食堂{しんやしょくどう}', auteur: 'd’après le manga d’Abe Yarō', annee: 2009, genre: 'Série', pourquoi: 'Un petit restaurant ouvert la nuit : des épisodes courts, des dialogues calmes et des noms de plats à chaque histoire.' },
        { titre: 'Le Gourmet solitaire', ja: '孤独{こどく}のグルメ', auteur: 'd’après Kusumi Masayuki et Taniguchi Jirō', annee: 2012, genre: 'Série', pourquoi: 'Un homme commande seul, au restaurant : le vocabulaire des menus, et beaucoup de pensées dites à voix haute.' },
        { titre: 'Chibi Maruko-chan', ja: 'ちびまる子{こ}ちゃん', auteur: 'Sakura Momoko', annee: 1990, genre: 'Animation', pourquoi: 'Une écolière et sa famille : la langue familière des enfants et des parents, dans des histoires courtes.' },
      ] }),
  ],
  kyoto: [
    it({ id: 'sensu', type: 'souvenir', cle: 'sensu', nom: 'Éventail de Kyoto', ja: '扇子{せんす}', prix: 65, resume: 'Un éventail pliant, fait à la main.',
      texte: ['Le 扇子{せんす}, éventail pliant, serait né au Japon. Kyoto en reste un grand centre de fabrication : le 京扇子{きょうせんす} passe par de nombreuses mains, du bambou des brins au papier peint.', 'On s’en sert pour se rafraîchir, mais aussi au théâtre, dans la danse ou dans le récit comique 落語{らくご}, où il devient tour à tour baguettes, pinceau ou pipe.'],
      mots: [['扇子{せんす}', 'éventail pliant'], ['うちわ', 'éventail rond'], ['暑{あつ}い', 'il fait chaud'], ['落語{らくご}', 'récit comique']] }),
    it({ id: 'kitsune', type: 'coiffe', cle: 'kitsune', nom: 'Masque de renard', ja: '狐面{きつねめん}', prix: 70, resume: 'Le masque blanc du messager d’Inari, porté sur le côté.' }),
    it({ id: 'andon', type: 'deco', emplacement: 'lampe', cle: 'andon', nom: 'Andon', ja: '行灯{あんどん}', prix: 65, resume: 'Une lampe de papier à la lumière douce.' }),
    it({ id: 'histoire-kaguya', type: 'histoire', cle: 'livre', nom: 'La princesse Kaguya', ja: 'かぐや姫{ひめ}', prix: 65, resume: 'La princesse venue de la lune, dans un bambou.',
      texte: ['Un vieux coupeur de bambous trouve, dans une tige qui brille, une fillette haute d’une dizaine de centimètres. Il la ramène chez lui ; dès lors, il trouve de l’or dans les bambous qu’il coupe.', 'La fillette grandit très vite et devient d’une beauté sans égale : on l’appelle Kaguya-hime, « la princesse lumineuse ». Cinq nobles la demandent en mariage. Elle exige de chacun un objet introuvable, et tous échouent.', 'L’empereur lui-même s’éprend d’elle. Mais chaque soir, Kaguya regarde la lune en pleurant : elle vient de là-bas, et doit y retourner.', 'À la pleine lune, des êtres célestes descendent la chercher. Avant de partir, elle laisse à l’empereur une lettre et un élixir d’immortalité. Sans elle, il ne veut pas vivre éternellement : il fait brûler l’élixir au sommet de la plus haute montagne du pays.', 'C’est le 竹取物語{たけとりものがたり}, l’un des plus anciens récits japonais (vers le Xe siècle). On dit que la fumée monte encore du mont Fuji.'],
      mots: [['竹{たけ}', 'bambou'], ['月{つき}', 'lune'], ['姫{ひめ}', 'princesse'], ['光{ひか}る', 'briller'], ['物語{ものがたり}', 'récit']] }),
    it({ id: 'compagnon-renard', type: 'compagnon', cle: 'renard', nom: 'Renard', ja: '狐{きつね}', prix: 90, resume: 'Le renard, messager des sanctuaires d’Inari.' }),
  ],
  nara: [
    it({ id: 'sumi', type: 'souvenir', cle: 'sumi', nom: 'Bâton d’encre de Nara', ja: '墨{すみ}', prix: 70, resume: 'L’encre de la calligraphie, et sa pierre à encre.',
      texte: ['Nara fabrique la plus grande part de l’encre de calligraphie du Japon. Le bâton de 墨{すみ} est fait de suie et de colle animale, moulé puis séché lentement.', 'On le frotte avec un peu d’eau sur la pierre à encre, le 硯{すずり}. Ce temps de préparation sert aussi à calmer l’esprit avant d’écrire.'],
      mots: [['墨{すみ}', 'encre (en bâton)'], ['書道{しょどう}', 'calligraphie'], ['筆{ふで}', 'pinceau'], ['硯{すずり}', 'pierre à encre']] }),
    it({ id: 'jinbei', type: 'tenue', cle: 'jinbei', nom: 'Jinbei', ja: '甚平{じんべい}', prix: 70, resume: 'Veste et short de coton, la tenue des soirs d’été.' }),
    it({ id: 'ecritoire', type: 'deco', emplacement: 'table', cle: 'ecritoire', nom: 'Écritoire', ja: '文机{ふづくえ}', prix: 80, resume: 'Une table basse d’écriture, avec papier, pinceau et pierre à encre.' }),
    it({ id: 'fiche-ojigi', type: 'fiche', cle: 'rouleau', nom: 'Les cerfs et la révérence', ja: 'お辞儀{じぎ}', prix: 65, resume: 'Saluer en s’inclinant.',
      texte: ['À Nara, les cerfs du parc inclinent souvent la tête quand on leur tend des galettes, les 鹿{しか}せんべい. Ils imitent, dit-on, les visiteurs qui les saluent.', 'Chez les humains, la révérence, お辞儀{じぎ}, varie selon la situation. Un léger signe de tête (会釈{えしゃく}) pour croiser un collègue ; une inclinaison plus marquée (敬礼{けいれい}) pour accueillir un client ; la plus profonde (最敬礼{さいけいれい}) pour remercier ou s’excuser vivement.', 'On s’incline le dos droit, les yeux baissés, sans parler pendant le geste.'],
      mots: [['鹿{しか}', 'cerf'], ['お辞儀{じぎ}', 'révérence'], ['挨拶{あいさつ}', 'salutation'], ['失礼{しつれい}します', 'formule de politesse (en entrant, en partant)']] }),
    it({ id: 'compagnon-faon', type: 'compagnon', cle: 'faon', nom: 'Faon de Nara', ja: '子鹿{こじか}', prix: 90, resume: 'Un jeune cerf tacheté, qui salue en baissant la tête.' }),
  ],
  osaka: [
    it({ id: 'sampuru', type: 'souvenir', cle: 'sampuru', nom: 'Takoyaki en résine', ja: '食品{しょくひん}サンプル', prix: 75, resume: 'Une assiette de takoyaki plus vraie que nature, en résine.',
      texte: ['Les vitrines des restaurants japonais exposent des plats en résine, les 食品{しょくひん}サンプル, fabriqués à la main pour ressembler aux vrais.', 'Celui-ci montre des たこ焼{や}き, boulettes de pâte au poulpe, spécialité d’Osaka, avec leur sauce et leurs flocons d’algue. Utile en voyage : on peut montrer du doigt ce que l’on veut commander.'],
      mots: [['たこ焼{や}き', 'boulettes au poulpe'], ['これをください', 'je voudrais ceci'], ['見本{みほん}', 'modèle, échantillon'], ['美味{おい}しそう', 'ça a l’air bon']] }),
    it({ id: 'maekake', type: 'accessoire', cle: 'maekake', nom: 'Tablier de marchand', ja: '前掛{まえか}け', prix: 70, resume: 'Le tablier bleu des commerçants d’autrefois.' }),
    it({ id: 'chochin', type: 'deco', emplacement: 'plafond', cle: 'chochin', nom: 'Grande lanterne', ja: '提灯{ちょうちん}', prix: 80, resume: 'Une lanterne rouge, comme devant les échoppes de Dōtonbori.' }),
    it({ id: 'fiche-kansai', type: 'fiche', cle: 'rouleau', nom: 'Le parler du Kansai', ja: '関西弁{かんさいべん}', prix: 75, resume: 'Les mots d’Osaka que l’on entend partout.',
      texte: ['À Osaka, Kyoto ou Kobe, on parle le 関西弁{かんさいべん}, très présent à la télévision et chez les humoristes. Quelques mots suffisent à le reconnaître.', 'おおきに pour « merci » ; ほんま pour « vraiment » (本当{ほんとう}) ; めっちゃ pour « très » ; あかん pour « ça ne va pas, c’est interdit ». La négation devient 〜へん : 分{わ}からへん, « je ne comprends pas ».', 'Et la réplique la plus célèbre, なんでやねん, « mais enfin, pourquoi ! », lancée par celui qui recadre son partenaire dans les duos comiques du 漫才{まんざい}.'],
      mots: [['おおきに', 'merci (Kansai)'], ['ほんま', 'vraiment'], ['めっちゃ', 'très'], ['あかん', 'ça ne va pas'], ['分{わ}からへん', 'je ne comprends pas']] }),
    it({ id: 'recos-manga', type: 'recos', rayon: 'bibliotheque', cle: 'livre', nom: 'Carnet : mangas pour apprendre', prix: 80, resume: 'Des mangas aux phrases courtes et quotidiennes.',
      recos: [
        { titre: 'Yotsuba&!', ja: 'よつばと！', auteur: 'Azuma Kiyohiko', annee: 2003, genre: 'Manga', pourquoi: 'Une fillette découvre le monde : des phrases simples, beaucoup de furigana, idéal pour une première lecture en japonais.' },
        { titre: 'Chi, une vie de chat', ja: 'チーズスイートホーム', auteur: 'Konami Kanata', annee: 2004, genre: 'Manga', pourquoi: 'Un chaton et sa famille : très peu de texte, des répliques courtes et enfantines.' },
        { titre: 'Shirokuma Café', ja: 'しろくまカフェ', auteur: 'Higa Aloha', annee: 2006, genre: 'Manga', pourquoi: 'Un ours blanc tient un café : des conversations de comptoir et des jeux de mots.' },
        { titre: 'Le Gourmet solitaire', ja: '孤独{こどく}のグルメ', auteur: 'Kusumi Masayuki, Taniguchi Jirō', annee: 1994, genre: 'Manga', pourquoi: 'Le vocabulaire des restaurants populaires, une case après l’autre.' },
      ] }),
  ],
  kanazawa: [
    it({ id: 'kinpaku', type: 'souvenir', cle: 'kinpaku', nom: 'Feuille d’or de Kanazawa', ja: '金箔{きんぱく}', prix: 90, resume: 'Une feuille d’or plus fine qu’un cheveu.',
      texte: ['Kanazawa produit la quasi-totalité de la feuille d’or du Japon, le 金箔{きんぱく}. L’or est battu jusqu’à n’avoir plus qu’environ un dix-millième de millimètre d’épaisseur.', 'On la pose sur les laques, les paravents, les temples, et même sur des glaces que l’on mange dans les rues de la ville.'],
      mots: [['金{きん}', 'or'], ['薄{うす}い', 'fin, mince'], ['伝統{でんとう}', 'tradition'], ['職人{しょくにん}', 'artisan']] }),
    it({ id: 'haori', type: 'tenue', cle: 'haori', nom: 'Haori', ja: '羽織{はおり}', prix: 95, resume: 'La veste longue que l’on porte sur le kimono.' }),
    it({ id: 'kutani', type: 'deco', emplacement: 'mur', cle: 'kutani', nom: 'Assiette de Kutani', ja: '九谷焼{くたにやき}', prix: 90, resume: 'Une assiette aux couleurs vives, à poser dans l’alcôve.' }),
    it({ id: 'fiche-kintsugi', type: 'fiche', cle: 'rouleau', nom: 'Le kintsugi', ja: '金継{きんつ}ぎ', prix: 85, resume: 'Réparer à l’or, sans cacher la cassure.',
      texte: ['Le 金継{きんつ}ぎ répare un bol cassé avec de la laque, l’漆{うるし}, puis souligne les fissures de poudre d’or. La cassure ne disparaît pas : elle devient un motif.', 'On y voit une manière d’accepter les accidents et le passage du temps. L’objet réparé a une histoire de plus.', 'C’est aussi une image pour l’apprentissage : une erreur relevée et corrigée laisse une trace, et cette trace aide à retenir.'],
      mots: [['割{わ}れる', 'se casser'], ['直{なお}す', 'réparer'], ['金{きん}', 'or'], ['漆{うるし}', 'laque']] }),
  ],
  kumano: [
    it({ id: 'yatagarasu', type: 'souvenir', cle: 'yatagarasu', nom: 'Emblème du corbeau', ja: '八咫烏{やたがらす}', prix: 95, resume: 'Le corbeau à trois pattes des sanctuaires de Kumano.',
      texte: ['Le 八咫烏{やたがらす} est le corbeau messager des sanctuaires de Kumano. On le représente avec trois pattes.', 'On le retrouve aujourd’hui sur l’emblème de la fédération japonaise de football, et sur les talismans des pèlerins du Kumano Kodō.'],
      mots: [['烏{からす}', 'corbeau'], ['足{あし}', 'patte, pied'], ['道{みち}', 'chemin'], ['案内{あんない}', 'guide, indication']] }),
    it({ id: 'sugegasa', type: 'coiffe', cle: 'sugegasa', nom: 'Chapeau de pèlerin', ja: '菅笠{すげがさ}', prix: 95, resume: 'Le chapeau conique de paille des marcheurs.' }),
    it({ id: 'kokedama', type: 'deco', emplacement: 'sol', cle: 'kokedama', nom: 'Kokedama', ja: '苔玉{こけだま}', prix: 90, resume: 'Une boule de mousse d’où pousse une petite plante.' }),
    it({ id: 'histoire-yatagarasu', type: 'histoire', cle: 'livre', nom: 'Le corbeau guide', ja: '八咫烏{やたがらす}', prix: 95, resume: 'Le corbeau qui montra le chemin à travers les montagnes.',
      texte: ['Les plus anciennes chroniques du Japon, le Kojiki et le Nihon shoki, racontent l’expédition de Jinmu, que la tradition tient pour le premier empereur.', 'Parti de l’ouest, il veut atteindre la plaine de Yamato. Mais à Kumano, ses troupes se perdent dans des montagnes épaisses, sans route.', 'Les dieux envoient alors un grand corbeau, le 八咫烏{やたがらす}. Volant devant eux, il les guide à travers les forêts jusqu’à Yamato.', 'Depuis, le corbeau est le messager des sanctuaires de Kumano, et le symbole de ceux qui montrent le chemin. Les pèlerins du Kumano Kodō le croisent encore sur leurs talismans.'],
      mots: [['道{みち}に迷{まよ}う', 'se perdre en chemin'], ['山{やま}', 'montagne'], ['森{もり}', 'forêt'], ['導{みちび}く', 'guider']] }),
    it({ id: 'compagnon-tanuki', type: 'compagnon', cle: 'tanuki', nom: 'Tanuki', ja: '狸{たぬき}', prix: 110, resume: 'Le chien viverrin des contes, farceur et bon vivant.' }),
  ],
  hiroshima: [
    it({ id: 'orizuru', type: 'souvenir', cle: 'orizuru', nom: 'Grue de papier', ja: '折{お}り鶴{づる}', prix: 100, resume: 'Une grue pliée, symbole du vœu de paix.',
      texte: ['La grue, 鶴{つる}, est un symbole de longue vie. Plier mille grues de papier, les 千羽鶴{せんばづる}, c’est former un vœu.', 'À Hiroshima, les grues de papier sont devenues un symbole de paix. Des écoles du monde entier en envoient chaque année au parc du Mémorial.'],
      mots: [['折{お}る', 'plier'], ['紙{かみ}', 'papier'], ['鶴{つる}', 'grue'], ['平和{へいわ}', 'paix']] }),
    it({ id: 'senbazuru', type: 'deco', emplacement: 'plafond', cle: 'senbazuru', nom: 'Guirlandes de grues', ja: '千羽鶴{せんばづる}', prix: 105, resume: 'Des fils de grues de couleur, suspendus au plafond.' }),
    it({ id: 'histoire-sadako', type: 'histoire', cle: 'livre', nom: 'Sadako et les mille grues', prix: 100, resume: 'L’histoire d’une enfant de Hiroshima.',
      texte: ['Sasaki Sadako a deux ans le 6 août 1945, quand la bombe atomique tombe sur Hiroshima. Elle survit et grandit ; c’est une enfant vive, qui aime courir.', 'En 1955, à douze ans, elle tombe malade : une leucémie, conséquence des radiations. À l’hôpital, elle se met à plier des grues de papier, avec l’espoir de guérir. Selon sa famille, elle en plie plus de mille.', 'Sadako meurt en octobre 1955. Ses camarades de classe lancent alors une collecte pour élever un monument aux enfants victimes de la bombe.', 'Inauguré en 1958 dans le parc du Mémorial de la paix, le monument des enfants, 原爆{げんばく}の子{こ}の像{ぞう}, montre une jeune fille levant une grue vers le ciel. On y lit : « Voici notre cri, voici notre prière : la paix dans le monde. »'],
      mots: [['平和{へいわ}', 'paix'], ['祈{いの}る', 'prier, souhaiter'], ['願{ねが}い', 'vœu'], ['記念碑{きねんひ}', 'monument commémoratif']] }),
    it({ id: 'recos-animation', type: 'recos', rayon: 'cinema', cle: 'clap', nom: 'Carnet : films d’animation', prix: 105, resume: 'Quatre films d’animation à voir et revoir en japonais.',
      recos: [
        { titre: 'Le Voyage de Chihiro', ja: '千{せん}と千尋{ちひろ}の神隠{かみかく}し', auteur: 'Miyazaki Hayao', annee: 2001, genre: 'Animation', pourquoi: 'Un monde de bains et d’esprits : la politesse du travail (はい、分{わ}かりました) et beaucoup de vocabulaire du quotidien.' },
        { titre: 'Dans un recoin de ce monde', ja: 'この世界{せかい}の片隅{かたすみ}に', auteur: 'Katabuchi Sunao', annee: 2016, genre: 'Animation', pourquoi: 'La vie d’une jeune femme à Hiroshima et Kure pendant la guerre, dans le parler de la région.' },
        { titre: 'Your Name', ja: '君{きみ}の名{な}は。', auteur: 'Shinkai Makoto', annee: 2016, genre: 'Animation', pourquoi: 'Deux lycéens, la ville et la campagne : on y entend les pronoms 俺{おれ}, 私{わたし}, 僕{ぼく} et ce qu’ils disent de chacun.' },
        { titre: 'Les Enfants loups, Ame et Yuki', ja: 'おおかみこどもの雨{あめ}と雪{ゆき}', auteur: 'Hosoda Mamoru', annee: 2012, genre: 'Animation', pourquoi: 'Une mère élève ses enfants à la campagne : un japonais familial et posé.' },
      ] }),
  ],
  miyajima: [
    it({ id: 'shamoji', type: 'souvenir', cle: 'shamoji', nom: 'Spatule à riz', ja: 'しゃもじ', prix: 110, resume: 'La spatule en bois, souvenir traditionnel de Miyajima.',
      texte: ['Miyajima est célèbre pour ses しゃもじ, spatules de bois à servir le riz. On dit que l’île en a fait l’un de ses premiers souvenirs de pèlerinage.', 'Le mot sert aussi de jeu de mots : la spatule « ramasse » le riz, comme on voudrait ramasser la victoire. On en voit, géantes, dans les rues de l’île.'],
      mots: [['ご飯{はん}', 'riz cuit, repas'], ['お土産{みやげ}', 'souvenir rapporté'], ['島{しま}', 'île'], ['木{き}', 'bois']] }),
    it({ id: 'kimono', type: 'tenue', cle: 'kimono', nom: 'Kimono de fête', ja: '着物{きもの}', prix: 140, resume: 'Un kimono garance semé de fleurs, avec sa ceinture dorée.' }),
    it({ id: 'momiji', type: 'deco', emplacement: 'sol', cle: 'momiji', nom: 'Branche d’érable', ja: '紅葉{もみじ}', prix: 110, resume: 'Une branche d’érable rouge dans un vase bleu.' }),
    it({ id: 'fiche-torii', type: 'fiche', cle: 'rouleau', nom: 'Torii et sanctuaires', ja: '鳥居{とりい}', prix: 110, resume: 'Comment on visite un sanctuaire shintō.',
      texte: ['Le 鳥居{とりい} marque l’entrée d’un espace sacré : celui d’un sanctuaire shintō, le 神社{じんじゃ}. Le grand torii d’Itsukushima, posé dans la mer, tient debout par son propre poids.', 'On passe le torii en saluant d’un léger signe de tête, et l’on marche plutôt sur les côtés de l’allée : le centre est réservé aux dieux.', 'Au bassin, on se rince les mains et la bouche. Devant le sanctuaire, on salue selon l’usage le plus courant : deux révérences, deux battements de mains, une révérence (二礼二拍手一礼{にれいにはくしゅいちれい}).'],
      mots: [['鳥居{とりい}', 'portique de sanctuaire'], ['神社{じんじゃ}', 'sanctuaire shintō'], ['お参{まい}り', 'visite de prière'], ['手{て}を合{あ}わせる', 'joindre les mains']] }),
  ],
  matsushima: [
    it({ id: 'kokeshi', type: 'souvenir', cle: 'kokeshi', nom: 'Kokeshi', ja: 'こけし', prix: 120, resume: 'La poupée de bois tourné du Tōhoku.',
      texte: ['La こけし est une poupée de bois tourné, sans bras ni jambes, peinte à la main. Elle vient des villages thermaux du Tōhoku, où on la vendait aux curistes.', 'Chaque région a son style : forme de la tête, motifs de fleurs, couleurs. Celle-ci vient de la préfecture de Miyagi, celle de Matsushima.'],
      mots: [['人形{にんぎょう}', 'poupée'], ['木{き}', 'bois'], ['顔{かお}', 'visage'], ['描{か}く', 'peindre, dessiner']] }),
    it({ id: 'hanten', type: 'tenue', cle: 'hanten', nom: 'Hanten', ja: '半纏{はんてん}', prix: 120, resume: 'La veste matelassée des soirs d’hiver.' }),
    it({ id: 'kotatsu', type: 'deco', emplacement: 'table', cle: 'kotatsu', nom: 'Kotatsu', ja: '炬燵{こたつ}', prix: 150, resume: 'La table chauffante et sa couette, avec des mandarines.' }),
    it({ id: 'fiche-haiku', type: 'fiche', cle: 'rouleau', nom: 'Bashō et le haïku', ja: '俳句{はいく}', prix: 120, resume: 'Le poème court en 5, 7 et 5 sons.',
      texte: ['Le 俳句{はいく} compte dix-sept sons, en trois temps : 5, 7 et 5. Il contient d’ordinaire un mot de saison, le 季語{きご}.', 'Le poète Matsuo Bashō passe à Matsushima en 1689, lors du voyage qu’il raconte dans La Sente étroite du Bout-du-Monde (奥{おく}の細道{ほそみち}). Il y admire la baie, mais n’y écrit pas de haïku.', 'Le vers célèbre 松島{まつしま}や　ああ松島{まつしま}や　松島{まつしま}や, qu’on lui prête souvent, est en fait d’un poète plus tardif. Un haïku bien de Bashō : 古池{ふるいけ}や　蛙飛{かわずと}びこむ　水{みず}の音{おと}, « Le vieil étang ; une grenouille plonge : le bruit de l’eau ».'],
      mots: [['季語{きご}', 'mot de saison'], ['旅{たび}', 'voyage'], ['池{いけ}', 'étang'], ['音{おと}', 'bruit, son']] }),
  ],
  hakodate: [
    it({ id: 'goryokaku', type: 'souvenir', cle: 'goryokaku', nom: 'Maquette de Goryōkaku', ja: '五稜郭{ごりょうかく}', prix: 130, resume: 'Le fort en étoile de Hakodate, entouré d’eau.',
      texte: ['Goryōkaku est une forteresse à cinq branches, bâtie à Hakodate au milieu du XIXe siècle sur le modèle des forts européens.', 'Son nom dit sa forme : 五{ご} « cinq », 稜{りょう} « arête », 郭{かく} « enceinte ». Au printemps, ses douves se bordent de cerisiers en fleurs.'],
      mots: [['五{ご}', 'cinq'], ['星{ほし}', 'étoile'], ['城{しろ}', 'château'], ['桜{さくら}', 'cerisier']] }),
    it({ id: 'echarpe', type: 'accessoire', cle: 'echarpe', nom: 'Écharpe d’hiver', ja: 'マフラー', prix: 120, resume: 'Une écharpe rouge pour le vent du nord.' }),
    it({ id: 'isaribi', type: 'deco', emplacement: 'plafond', cle: 'isaribi', nom: 'Lampes de pêcheur', ja: '漁火{いさりび}', prix: 130, resume: 'Les lampes des bateaux qui pêchent le calmar la nuit.' }),
    it({ id: 'fiche-hiver', type: 'fiche', cle: 'rouleau', nom: 'L’hiver au Japon', ja: '冬{ふゆ}', prix: 125, resume: 'Se réchauffer : kotatsu, nabe et bain au yuzu.',
      texte: ['Dans le nord, l’hiver est long et enneigé. À la maison, on se glisse sous le こたつ, une table basse chauffante couverte d’une couette, avec des mandarines à portée de main.', 'On mange un 鍋{なべ} : une marmite qui mijote au milieu de la table, où chacun se sert. Le 冬至{とうじ}, jour le plus court de l’année, on prend un bain avec des agrumes, le 柚子湯{ゆずゆ}.', 'Pour dire qu’il fait froid : 寒{さむ}い. Pour la chaleur agréable d’une pièce : 暖{あたた}かい ; d’une boisson : 温{あたた}かい.'],
      mots: [['冬{ふゆ}', 'hiver'], ['雪{ゆき}', 'neige'], ['寒{さむ}い', 'il fait froid'], ['鍋{なべ}', 'marmite, plat mijoté']] }),
    it({ id: 'recos-livres', type: 'recos', rayon: 'bibliotheque', cle: 'livre', nom: 'Carnet : romans japonais', prix: 130, resume: 'Quatre romans, à lire en français puis, un jour, en japonais.',
      recos: [
        { titre: 'Tant que le café est encore chaud', ja: 'コーヒーが冷{さ}めないうちに', auteur: 'Kawaguchi Toshikazu', annee: 2015, genre: 'Roman', pourquoi: 'Le titre est une leçon de grammaire : 〜ないうちに, « avant que… ne… ». Des chapitres courts autour d’un café.' },
        { titre: 'Le Restaurant de l’amour retrouvé', ja: '食堂{しょくどう}かたつむり', auteur: 'Ogawa Ito', annee: 2008, genre: 'Roman', pourquoi: 'Une jeune femme ouvre un restaurant : le vocabulaire de la cuisine, dans une langue douce.' },
        { titre: 'La Fille de la supérette', ja: 'コンビニ人間{にんげん}', auteur: 'Murata Sayaka', annee: 2016, genre: 'Roman', pourquoi: 'Prix Akutagawa : les formules toutes faites du commerce (いらっしゃいませ) au cœur du récit.' },
        { titre: 'Je suis un chat', ja: '吾輩{わがはい}は猫{ねこ}である', auteur: 'Natsume Sōseki', annee: 1905, genre: 'Roman', pourquoi: 'Un classique raconté par un chat : à garder pour après le N2, la langue est ancienne.' },
      ] }),
  ],
  sapporo: [
    it({ id: 'kuma', type: 'souvenir', cle: 'kuma', nom: 'Ours sculpté', ja: '木彫{きぼ}りの熊{くま}', prix: 160, resume: 'L’ours de bois tenant un saumon, souvenir de Hokkaidō.',
      texte: ['L’ours sculpté, 木彫{きぼ}りの熊{くま}, un saumon dans la gueule, est le souvenir le plus connu de Hokkaidō. On en sculpte depuis les années 1920.', 'Hokkaidō est aussi la terre des Aïnous, peuple autochtone, dont la culture accorde une grande place à l’ours.'],
      mots: [['熊{くま}', 'ours'], ['鮭{さけ}', 'saumon'], ['彫{ほ}る', 'sculpter'], ['北海道{ほっかいどう}', 'Hokkaidō']] }),
    it({ id: 'compagnon-enaga', type: 'compagnon', cle: 'enaga', nom: 'Shima-enaga', ja: 'シマエナガ', prix: 180, resume: 'La mésange à longue queue de Hokkaidō, toute blanche, surnommée « la fée des neiges ».' }),
    it({ id: 'glace', type: 'deco', emplacement: 'lampe', cle: 'glace', nom: 'Lanterne de glace', ja: '氷{こおり}のランタン', prix: 150, resume: 'Une lanterne taillée dans la glace, avec sa bougie.' }),
    it({ id: 'recos-ressources', type: 'recos', rayon: 'bibliotheque', cle: 'rouleau', nom: 'Carnet : pour continuer', prix: 150, resume: 'De quoi lire et pratiquer après le parcours.',
      recos: [
        { titre: 'NEWS WEB EASY', ja: 'ニュースウェブイージー', auteur: 'NHK', annee: null, genre: 'Site', pourquoi: 'Des nouvelles du jour réécrites en japonais simple, avec furigana et enregistrement audio.' },
        { titre: 'Aozora Bunko', ja: '青空文庫{あおぞらぶんこ}', auteur: 'Bibliothèque numérique bénévole', annee: null, genre: 'Site', pourquoi: 'Des milliers d’œuvres japonaises du domaine public, gratuites, dont Sōseki et Akutagawa.' },
        { titre: 'Lectures graduées', ja: '多読{たどく}', auteur: 'NPO 多言語多読{たげんごたどく}', annee: null, genre: 'Livres', pourquoi: 'Des petits livres classés par niveau : lire beaucoup, facilement, sans dictionnaire.' },
        { titre: 'Le site officiel du JLPT', ja: '日本語能力試験{にほんごのうりょくしけん}', auteur: 'jlpt.jp', annee: null, genre: 'Site', pourquoi: 'Les dates, les inscriptions et des exemples officiels de questions pour chaque niveau.' },
      ] }),
  ],
});

/**
 * Pièces et lieux. Le salon et la chambre sont ouverts ; le jardin et le toit s'ouvrent avec une clé achetée en voyage. Le quartier
 * (`zone`) s'ouvre par la porte d'entrée ; les excursions partent de la rue (bus de montagne, vélo) ; `acces` : on y va en train,
 * en taxi, en bus ou à vélo ; `coin` : le coin ouvert en y arrivant par la liste.
 */
export const PIECES = Object.freeze([
  { id: 'salon', nom: 'Le salon', resume: 'Tatamis, étagère aux souvenirs, bibliothèque et coin cinéma.' },
  { id: 'chambre', nom: 'La chambre du Fuji', resume: 'Une grande fenêtre sur le mont Fuji, le futon et la platine.' },
  { id: 'jardin', nom: 'Le jardin', resume: 'Bambous, bassin aux carpes, lanterne de pierre et engawa.', cle: 'cle-jardin' },
  { id: 'toit', nom: 'Le toit', resume: 'Tokyo au loin, néons, distributeur et télescope.', cle: 'cle-toit' },
  { id: 'rue', nom: 'La rue du quartier', zone: 'quartier', resume: 'Devant la maison : le cinéma, la bibliothèque, le musée, la gare et la station de taxis.' },
  { id: 'cinema', nom: 'Le cinéma', zone: 'quartier', coin: 'cinema', resume: 'Une petite salle de quartier et son présentoir à DVD.' },
  { id: 'bibliotheque', nom: 'La bibliothèque', zone: 'quartier', coin: 'bibliotheque', resume: 'Contes, fiches culture, mangas et romans.' },
  { id: 'musee', nom: 'Le musée', zone: 'quartier', coin: 'etagere', resume: 'Peintures, étoffes, et vos souvenirs de voyage en vitrine.' },
  { id: 'gare', nom: 'La gare', zone: 'quartier', coin: 'departs', resume: 'Les trains pour Kamakura, Hakone, Nikkō, et la navette de l’aéroport.' },
  { id: 'aeroport', nom: 'L’aéroport', zone: 'quartier', coin: 'departs', acces: 'train', resume: 'Les vols vers les étapes atteintes du voyage.' },
  { id: 'club', nom: 'La boîte de nuit', zone: 'quartier', acces: 'taxi', resume: 'On y va en taxi : piste lumineuse, boule à facettes et platines.' },
  { id: 'foret', nom: 'Le temple de la forêt', zone: 'excursion', acces: 'bus', coin: 'vue', resume: 'Au bout du bus de montagne : un vieux temple sous les cèdres, sa cloche, ses lanternes de pierre et ses biches.' },
  { id: 'onsen', nom: 'L’onsen du temple', zone: 'excursion', acces: 'bus', coin: 'vue', resume: 'Derrière le grand cèdre, un bain chaud en plein air, sous un érable.' },
  { id: 'port', nom: 'Le port du cap', zone: 'excursion', acces: 'velo', coin: 'vue', resume: 'À vélo par la route de la mer : le quai, les bateaux de pêche et le phare.' },
  { id: 'escale', nom: 'L’escale', zone: 'escale', coin: 'vue', resume: 'Le lieu où le train ou l’avion vous a déposé.' },
]);
/** Pièces de la maison elle-même (où l'on pose ses objets et où vivent les compagnons). */
export const PIECES_MAISON = Object.freeze(PIECES.filter((p) => !p.zone));
export const PIECE_ID = Object.freeze(Object.fromEntries(PIECES.map((p) => [p.id, p])));

/** Surfaces où l'on pose un objet : sol (posé), mur (accroché), plafond (suspendu). */
export const SURFACES = Object.freeze({ sol: 'Au sol', mur: 'Au mur', plafond: 'Au plafond' });
/** Surface des décorations du premier fonds, d'après leur ancien emplacement. */
const SURFACE_EMPLACEMENT = { fenetre: 'plafond', mur: 'mur', plafond: 'plafond', sol: 'sol', lampe: 'sol', table: 'sol' };
/** Surface d'une décoration. */
export const surfaceDe = (o) => o.surface ?? SURFACE_EMPLACEMENT[o.emplacement] ?? 'sol';

/** Effets animés de quelques objets : lueur (le soir), balance (au vent), vapeur, poissons, notes (joue la musique), néon. */
export const EFFETS = Object.freeze({
  furin: 'balance', chochin: 'balance', isaribi: 'balance', senbazuru: 'balance', teru: 'balance',
  andon: 'lueur', toro: 'lueur', glace: 'lueur', kotatsu: 'lueur',
  tetsubin: 'vapeur', oke: 'vapeur', tonjiru: 'vapeur', tasse: 'vapeur',
  kingyo: 'poissons', radio: 'notes', shamisen: 'notes', koto: 'notes', taiko: 'notes', neon: 'neon',
});

const deco = (o) => it({ type: 'deco', ...o });

/** Objets ajoutés aux échoppes : plantes, instruments, meubles et clés des pièces. */
const AJOUTS = Object.freeze({
  tokyo: [
    deco({ id: 'monstera', cle: 'monstera', surface: 'sol', nom: 'Monstera', ja: 'モンステラ', prix: 35, resume: 'Une grande plante aux feuilles découpées, pour un coin lumineux.' }),
    it({ id: 'cle-toit', type: 'piece', cle: 'cle', piece: 'toit', nom: 'Clé du toit', ja: '屋上{おくじょう}の鍵{かぎ}', prix: 60, resume: 'Donne accès à l’escalier du toit : Tokyo au loin, les néons et un télescope.' }),
  ],
  kamakura: [
    deco({ id: 'cactus', cle: 'cactus', surface: 'sol', nom: 'Cactus en pot', ja: 'サボテン', prix: 30, resume: 'Il ne demande presque rien, sinon un peu de soleil.' }),
    deco({ id: 'zabuton', cle: 'zabuton', surface: 'sol', nom: 'Zabuton', ja: '座布団{ざぶとん}', prix: 35, resume: 'Le coussin plat sur lequel on s’assoit à même le tatami.' }),
  ],
  nikko: [
    deco({ id: 'fougere', cle: 'fougere', surface: 'plafond', nom: 'Fougère suspendue', ja: 'シダ', prix: 40, resume: 'Une fougère en panier, comme dans les sous-bois de Nikkō.' }),
    deco({ id: 'teru', cle: 'teru', surface: 'plafond', nom: 'Teru teru bōzu', ja: 'てるてる坊主{ぼうず}', prix: 40, resume: 'La petite poupée de tissu qu’on suspend pour demander du beau temps.' }),
  ],
  hakone: [
    deco({ id: 'tetsubin', cle: 'tetsubin', surface: 'sol', nom: 'Bouilloire en fonte', ja: '鉄瓶{てつびん}', prix: 55, resume: 'Une bouilloire de fonte noire, toujours un peu fumante.' }),
    deco({ id: 'sansevieria', cle: 'sansevieria', surface: 'sol', nom: 'Sansevieria', ja: 'サンスベリア', prix: 50, resume: 'De longues feuilles droites, rayées de vert clair.' }),
  ],
  kyoto: [
    deco({ id: 'shamisen', cle: 'shamisen', surface: 'mur', nom: 'Shamisen', ja: '三味線{しゃみせん}', prix: 75, resume: 'Le luth à trois cordes. Touchez-le dans la maison pour lancer la musique.' }),
    it({ id: 'cle-jardin', type: 'piece', cle: 'cle', piece: 'jardin', nom: 'Clé du jardin', ja: '庭{にわ}の鍵{かぎ}', prix: 90, resume: 'Ouvre la porte du jardin : bambous, bassin aux carpes et lanterne de pierre.' }),
  ],
  nara: [
    deco({ id: 'orchidee', cle: 'orchidee', surface: 'sol', nom: 'Orchidée', ja: '蘭{らん}', prix: 70, resume: 'Une orchidée en pot, qui fleurit longtemps.' }),
    deco({ id: 'tansu', cle: 'tansu', surface: 'sol', nom: 'Tansu', ja: '箪笥{たんす}', prix: 80, resume: 'La commode japonaise en bois, aux poignées de métal.' }),
  ],
  osaka: [
    deco({ id: 'radio', cle: 'radio', surface: 'sol', nom: 'Radio d’époque', ja: 'ラジオ', prix: 80, resume: 'Une vieille radio : touchez-la pour lancer la musique.' }),
    deco({ id: 'neon', cle: 'neon', surface: 'mur', nom: 'Néon en forme de chat', ja: 'ネオン', prix: 85, resume: 'Une enseigne au néon, comme celles des ruelles de Dōtonbori.' }),
  ],
  kanazawa: [
    deco({ id: 'byobu', cle: 'byobu', surface: 'sol', nom: 'Paravent doré', ja: '屏風{びょうぶ}', prix: 100, resume: 'Six feuilles dorées, une montagne et le soleil.' }),
    deco({ id: 'horloge', cle: 'horloge', surface: 'mur', nom: 'Horloge murale', ja: '柱時計{はしらどけい}', prix: 90, resume: 'Une horloge à balancier, accrochée au pilier.' }),
  ],
  kumano: [
    deco({ id: 'bambou', cle: 'bambou', surface: 'sol', nom: 'Bambou en pot', ja: '竹{たけ}', prix: 90, resume: 'Quelques tiges de bambou, droites comme sur les chemins de Kumano.' }),
    deco({ id: 'toro', cle: 'toro', surface: 'sol', nom: 'Lanterne de pierre', ja: '灯籠{とうろう}', prix: 100, resume: 'La lanterne des jardins et des sanctuaires ; elle s’allume le soir.' }),
  ],
  hiroshima: [
    deco({ id: 'pothos', cle: 'pothos', surface: 'plafond', nom: 'Pothos retombant', ja: 'ポトス', prix: 100, resume: 'Une plante grimpante dont les tiges retombent en cascade.' }),
  ],
  miyajima: [
    deco({ id: 'jardiniere', cle: 'jardiniere', surface: 'sol', nom: 'Jardinière fleurie', ja: 'プランター', prix: 110, resume: 'Une longue jardinière de fleurs, pour un rebord ou une terrasse.' }),
    deco({ id: 'chaise', cle: 'chaise', surface: 'sol', nom: 'Banquette bleue', ja: 'ソファ', prix: 115, resume: 'Une petite banquette pour lire ou regarder dehors.' }),
  ],
  matsushima: [
    deco({ id: 'kingyo', cle: 'kingyo', surface: 'sol', nom: 'Bocal à poissons rouges', ja: '金魚鉢{きんぎょばち}', prix: 125, resume: 'Deux poissons rouges, souvenir des fêtes d’été.' }),
  ],
});

/** Objets des échoppes, par destination. */
export const ECHOPPES = Object.freeze(Object.fromEntries(Object.entries(FONDS).map(([v, l]) => [v, Object.freeze([...l, ...(AJOUTS[v] ?? [])])])));

/**
 * Récompenses : elles ne s'achètent pas. `succes` : un trophée obtenu en étudiant (voir core/jeu.js) ; `film` : un carnet de
 * recommandations possédé, dont l'objet rappelle une œuvre (sans en reprendre l'image).
 */
export const RECOMPENSES = Object.freeze([
  deco({ id: 'daruma', cle: 'daruma', surface: 'sol', succes: 'lecon-1', nom: 'Daruma', ja: '達磨{だるま}', prix: 0, resume: 'On peint un œil en se fixant un but, l’autre quand il est atteint. Le premier est peint.' }),
  deco({ id: 'kakizome', cle: 'kakizome', surface: 'mur', succes: 'verif-1', nom: 'Kakizome', ja: '書{か}き初{ぞ}め', prix: 0, resume: 'La première calligraphie de l’année, accrochée au mur.' }),
  deco({ id: 'livres', cle: 'livres', surface: 'sol', succes: 'mots-50', nom: 'Pile de livres', prix: 0, resume: 'Les premiers mots appris, et ceux qui suivront.' }),
  deco({ id: 'koto', cle: 'koto', surface: 'sol', succes: 'lecon-50', nom: 'Koto', ja: '琴{こと}', prix: 0, resume: 'La longue cithare à treize cordes. Touchez-la pour lancer la musique.' }),
  deco({ id: 'taiko', cle: 'taiko', surface: 'sol', succes: 'mots-250', nom: 'Taiko', ja: '太鼓{たいこ}', prix: 0, resume: 'Le grand tambour des fêtes. Touchez-le pour lancer la musique.' }),
  it({ id: 'compagnon-lapin', type: 'compagnon', cle: 'lapin', succes: 'lecon-10', nom: 'Lapin', ja: '兎{うさぎ}', prix: 0, resume: 'Le lapin de la lune, qui pile le mochi dans les contes.' }),
  it({ id: 'compagnon-hibou', type: 'compagnon', cle: 'hibou', succes: 'niveau-1', nom: 'Hibou', ja: '梟{ふくろう}', prix: 0, resume: 'Son nom, fukurō, rappelle « sans peine » (不苦労) et « le bonheur vient » (福来) : un porte-bonheur.' }),
  it({ id: 'compagnon-tortue', type: 'compagnon', cle: 'tortue', succes: 'kanji-100', nom: 'Tortue', ja: '亀{かめ}', prix: 0, resume: 'Symbole de longévité : « la grue vit mille ans, la tortue dix mille ».' }),
  it({ id: 'compagnon-chatnoir', type: 'compagnon', cle: 'chatnoir', succes: 'fiches-100', nom: 'Chat noir', ja: '黒猫{くろねこ}', prix: 0, resume: 'Au Japon, le chat noir passe plutôt pour porter chance.' }),
  deco({ id: 'parapluie', cle: 'parapluie', surface: 'sol', film: 'recos-films', nom: 'Parapluie à l’arrêt de bus', prix: 0, resume: 'Un parapluie prêté sous la pluie, un soir d’attente : clin d’œil à « Mon voisin Totoro ».' }),
  deco({ id: 'dorayaki', cle: 'dorayaki', surface: 'sol', film: 'recos-films', nom: 'Dorayaki', ja: 'どら焼{や}き', prix: 0, resume: 'Deux petites galettes moelleuses fourrées de pâte de haricots rouges : clin d’œil aux « Délices de Tokyo ».' }),
  deco({ id: 'tonjiru', cle: 'tonjiru', surface: 'sol', film: 'recos-series', nom: 'Bol de tonjiru', ja: '豚汁{とんじる}', prix: 0, resume: 'La soupe au porc, seul plat de la carte : clin d’œil à « Midnight Diner ».' }),
  deco({ id: 'ours', cle: 'ours', surface: 'sol', film: 'recos-manga', nom: 'Ours blanc en peluche', prix: 0, resume: 'Le patron d’un café pas comme les autres : clin d’œil à « Shirokuma Café ».' }),
  deco({ id: 'pelote', cle: 'pelote', surface: 'sol', film: 'recos-manga', nom: 'Pelote de laine', prix: 0, resume: 'Le jouet préféré d’un chaton : clin d’œil à « Chi, une vie de chat ».' }),
  deco({ id: 'kumihimo', cle: 'kumihimo', surface: 'mur', film: 'recos-animation', nom: 'Cordon tressé', ja: '組紐{くみひも}', prix: 0, resume: 'Un cordon de soie tressée qui relie les gens et le temps : clin d’œil à « Your Name ».' }),
  deco({ id: 'comete', cle: 'comete', surface: 'mur', film: 'recos-animation', nom: 'Affiche de la comète', prix: 0, resume: 'Une comète qui traverse le ciel de nuit : autre clin d’œil à « Your Name ».' }),
  deco({ id: 'tasse', cle: 'tasse', surface: 'sol', film: 'recos-livres', nom: 'Tasse de café fumante', prix: 0, resume: 'À boire avant qu’il refroidisse : clin d’œil à « Tant que le café est encore chaud ».' }),
]);

/** Tous les objets, avec leur ville. */
export const OBJETS = Object.freeze([
  ...GRATUITS.map((o) => Object.freeze({ ...o, ville: null })),
  ...Object.entries(ECHOPPES).flatMap(([ville, l]) => l.map((o) => Object.freeze({ ...o, ville }))),
  ...RECOMPENSES.map((o) => Object.freeze({ ...o, ville: null })),
]);
export const OBJET = Object.freeze(Object.fromEntries(OBJETS.map((o) => [o.id, o])));
