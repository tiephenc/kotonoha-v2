// KOTONOHA 2 · HISTOIRE DU JAPON (#/histoire) : données. Chapitres courts, rédigés pour KOTONOHA (texte original : aucun passage
// des ouvrages cités n'est reproduit), recoupés entre les sources de SOURCES. Format :
//  - `texte` : paragraphes en français ; le japonais en ligne s'écrit avec ses furigana (漢字{かんじ}) ; `⟦n⟧` renvoie au point
//    discuté n (1 = premier élément de `discute`) ;
//  - `discute` : points datés ou interprétés différemment selon les sources, chacun avec son symbole (SYMBOLES) ;
//  - `vocab` : [mot avec furigana, sens en français] ; la lecture lue à voix haute est tirée des furigana ;
//  - `sources` : clés de SOURCES avec lesquelles le chapitre a été recoupé.
// Comment actualiser : corriger le chapitre, garder les symboles cohérents, mettre à jour META.misAJour.
export const META = Object.freeze({ misAJour: '2026-12-09' });

export const SYMBOLES = Object.freeze({
  '◇': 'Date ou bornes discutées : les sources ne donnent pas les mêmes.',
  '※': 'Interprétation débattue entre historiens.',
  '△': 'Tradition légendaire, ou fait connu par une seule source.',
});

export const SOURCES = Object.freeze({
  siary: 'Gérard Siary, Histoire du Japon, des origines à nos jours, Tallandier, 2020.',
  calvet: 'Robert Calvet, Histoire du Japon, Armand Colin.',
  souyri: 'Pierre-François Souyri, Histoire du Japon médiéval. Le monde à l’envers, Perrin, coll. « Tempus », 2013.',
  vie: 'Michel Vié, Histoire du Japon des origines à Meiji, PUF, coll. « Que sais-je ? ».',
  wfr: 'Wikipédia en français, « Histoire du Japon ».',
  wen: 'Wikipédia en anglais, « History of Japan ».',
});

export const LIENS = Object.freeze({
  wfr: 'https://fr.wikipedia.org/wiki/Histoire_du_Japon',
  wen: 'https://en.wikipedia.org/wiki/History_of_Japan',
});

/** Grandes parties du sommaire, dans l'ordre. */
export const PARTIES = Object.freeze([
  { id: 'origines', titre: 'Aux origines', ja: '原始{げんし}・古代{こだい}' },
  { id: 'cour', titre: 'Le temps de la cour', ja: '古代{こだい}' },
  { id: 'guerriers', titre: 'Le temps des guerriers', ja: '中世{ちゅうせい}' },
  { id: 'edo', titre: 'L’unification et la paix d’Edo', ja: '近世{きんせい}' },
  { id: 'empire', titre: 'Le Japon moderne', ja: '近代{きんだい}' },
  { id: 'apres', titre: 'Depuis 1945', ja: '現代{げんだい}' },
]);

/** @typedef {{id: string, partie: string, titre: string, ja: string, bornes: string, texte: string[], discute: {s: string, t: string}[], vocab: [string, string][], sources: string[]}} Chapitre */
/** @type {readonly Chapitre[]} */
export const CHAPITRES = Object.freeze([
  {
    id: 'lire', partie: 'origines', titre: 'Lire l’histoire du Japon', ja: '日本史{にほんし}', bornes: 'Repères',
    texte: [
      'L’histoire du Japon se découpe en époques, 時代{じだい}, qui portent souvent le nom du lieu du pouvoir : Nara, Heian (l’ancien nom de Kyōto), Kamakura, Muromachi (un quartier de Kyōto), Edo (l’ancien nom de Tōkyō). Depuis 1868, on compte plutôt par règnes : Meiji, Taishō, Shōwa, Heisei, Reiwa.',
      'Les Japonais datent encore les documents officiels avec ces noms d’ère, 元号{げんごう} : l’année 2026 est « Reiwa 8 ». Le calendrier occidental se dit 西暦{せいれき}.',
      'Pour les débuts, deux familles de sources se croisent. Les annales chinoises décrivent l’archipel de l’extérieur dès le Ier siècle. Les deux premières chroniques japonaises, le Kojiki (712) et le Nihon shoki (720), racontent la naissance du pays depuis les dieux : elles servaient à légitimer la maison impériale, et l’historien les lit avec prudence ⟦1⟧. L’archéologie, très active au Japon, corrige souvent ces récits.',
      'Les dates de la préhistoire bougent au fil des fouilles et des datations au carbone 14 : d’un livre à l’autre, les bornes d’une même époque peuvent varier de plusieurs siècles. Ce sont ces écarts que signalent les petits symboles.',
    ],
    discute: [
      { s: '※', t: 'La part d’histoire et de mythe dans le Kojiki et le Nihon shoki se discute chapitre par chapitre ; les récits des premiers souverains sont tenus pour légendaires.' },
    ],
    vocab: [['時代{じだい}', 'époque'], ['歴史{れきし}', 'histoire'], ['元号{げんごう}', 'nom d’ère'], ['西暦{せいれき}', 'année du calendrier occidental'], ['世紀{せいき}', 'siècle'], ['史料{しりょう}', 'document historique, source'], ['考古学{こうこがく}', 'archéologie']],
    sources: ['siary', 'calvet', 'vie', 'wfr'],
  },
  {
    id: 'paleolithique', partie: 'origines', titre: 'Les premiers habitants de l’archipel', ja: '旧石器時代{きゅうせっきじだい}', bornes: 'vers 38 000 – vers 14 000 av. J.-C. ◇',
    texte: [
      'Pendant la dernière glaciation, le niveau des mers était bien plus bas : l’archipel était relié ou presque au continent, et des groupes humains ont pu y passer. La présence d’Homo sapiens est attestée depuis environ 38 000 ans ⟦1⟧.',
      'Ces chasseurs nomades suivaient le gibier et taillaient la pierre. Ils ont laissé des milliers de sites, et des haches à tranchant poli parmi les plus anciennes du monde.',
      'Cette période a connu un scandale célèbre : en 2000, un archéologue amateur réputé fut filmé en train d’enfouir lui-même des outils qu’il « découvrait » ensuite. Des dizaines de sites, que l’on croyait très anciens, ont dû être rayés des manuels ⟦2⟧.',
    ],
    discute: [
      { s: '◇', t: 'Date du premier peuplement : les estimations vont d’environ 38 000 à un peu plus de 40 000 ans selon les sites et les auteurs ; des datations plus hautes ont été proposées sans faire consensus.' },
      { s: '※', t: 'L’affaire de 2000 (旧石器捏造事件{きゅうせっきねつぞうじけん}) a rendu les chercheurs très prudents sur toutes les dates antérieures à 40 000 ans.' },
    ],
    vocab: [['石器{せっき}', 'outil de pierre'], ['氷河期{ひょうがき}', 'période glaciaire'], ['列島{れっとう}', 'archipel'], ['遺跡{いせき}', 'site archéologique'], ['発掘{はっくつ}', 'fouille'], ['大陸{たいりく}', 'continent']],
    sources: ['siary', 'calvet', 'wfr', 'wen'],
  },
  {
    id: 'jomon', partie: 'origines', titre: 'Jōmon, chasseurs et potiers', ja: '縄文時代{じょうもんじだい}', bornes: 'vers 14 000 – vers 800 ou 400 av. J.-C. ◇',
    texte: [
      'Les habitants de l’archipel fabriquent alors l’une des plus anciennes céramiques du monde ⟦1⟧. Son décor imprimé à la cordelette a donné son nom à l’époque : jōmon signifie « motif de corde ».',
      'Ces chasseurs, pêcheurs et cueilleurs deviennent peu à peu sédentaires sans pratiquer une véritable agriculture. Ils vivent dans des maisons semi-enterrées, 竪穴住居{たてあなじゅうきょ}, et laissent de grands amas de coquillages, 貝塚{かいづか}. Le site de Sannai-Maruyama, près d’Aomori, a abrité un gros village pendant plus d’un millénaire.',
      'Les figurines d’argile, 土偶{どぐう}, souvent féminines et volontairement brisées, laissent deviner des rites dont le sens nous échappe.',
      'La population aurait culminé à quelques centaines de milliers d’habitants, surtout dans l’est de l’archipel ⟦2⟧. Le lien entre ces populations et les Japonais d’aujourd’hui reste une question ouverte ⟦3⟧.',
    ],
    discute: [
      { s: '◇', t: 'Début de l’époque : vers 14 000 av. J.-C. pour Siary (céramiques les plus anciennes), vers 10 500 pour Calvet ; fin vers 800-500 pour Siary, vers 400 pour Calvet.' },
      { s: '◇', t: 'Les chiffres de population sont des estimations fondées sur le nombre de sites ; ils varient selon les méthodes.' },
      { s: '※', t: 'Peut-on parler d’une culture « japonaise » à cette époque ? Les études génétiques suggèrent que les Aïnous et les habitants des Ryūkyū ont davantage hérité des populations Jōmon que les Japonais du centre.' },
    ],
    vocab: [['縄{なわ}', 'corde'], ['土器{どき}', 'poterie'], ['土偶{どぐう}', 'figurine d’argile'], ['貝塚{かいづか}', 'amas coquillier'], ['狩{か}り', 'chasse'], ['村{むら}', 'village']],
    sources: ['siary', 'calvet', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'yayoi', partie: 'origines', titre: 'Yayoi, le riz et le métal', ja: '弥生時代{やよいじだい}', bornes: 'vers 800 ou 400 av. J.-C. – vers 250 ou 300 ◇',
    texte: [
      'La riziculture irriguée arrive du continent par la péninsule coréenne, d’abord dans le nord de Kyūshū ⟦1⟧. Avec elle viennent le bronze et le fer. L’époque doit son nom au quartier de Tōkyō où sa poterie fut identifiée en 1884.',
      'Les rizières, 水田{すいでん}, exigent un travail collectif, des réserves et un partage de l’eau : la société se hiérarchise. Des villages s’entourent de fossés, comme Yoshinogari, dans la préfecture de Saga, et les sépultures distinguent désormais des chefs.',
      'Des cloches de bronze, 銅鐸{どうたく}, servaient sans doute aux cultes agraires. Les violences entre communautés se multiplient.',
      'Ces nouveautés sont apportées en partie par des immigrants venus du continent, 渡来人{とらいじん}, qui se mêlent aux populations Jōmon ⟦2⟧.',
    ],
    discute: [
      { s: '◇', t: 'Début de Yayoi : la date traditionnelle est vers 400-300 av. J.-C. (Calvet : 400) ; des datations au carbone 14 publiées en 2003 la reculent vers le Xe siècle ; Siary retient 800/500. La « controverse de datation de Yayoi » n’est pas close.' },
      { s: '※', t: 'Part des migrants et des populations locales : le modèle d’une « double origine » des Japonais est largement admis, mais les proportions restent discutées.' },
    ],
    vocab: [['稲作{いなさく}', 'culture du riz'], ['水田{すいでん}', 'rizière irriguée'], ['米{こめ}', 'riz'], ['青銅{せいどう}', 'bronze'], ['鉄{てつ}', 'fer'], ['渡来人{とらいじん}', 'immigrant du continent (Antiquité)']],
    sources: ['siary', 'calvet', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'himiko', partie: 'origines', titre: 'Le pays de Wa et la reine Himiko', ja: '邪馬台国{やまたいこく}', bornes: 'Ier – IIIe siècle',
    texte: [
      'Les Chinois appellent l’archipel 倭{わ}, le pays de Wa. Au Ier siècle, une chronique des Han le dit divisé en plus d’une centaine de petits pays. En 57, le roi de Na envoie une ambassade et reçoit un sceau ; un sceau d’or portant cette dédicace a été retrouvé en 1784 au nord de Kyūshū ⟦1⟧.',
      'À la fin du IIIe siècle, la Chronique des Wei décrit une reine, Himiko, qui règne sur le pays de Yamatai et sur une trentaine de pays alliés. Vivant retirée, elle « sert les esprits » et communique par son frère. En 239, elle envoie des tributs à la cour des Wei et reçoit le titre de « roi de Wa ami des Wei ».',
      'Où se trouvait Yamatai ? C’est l’un des plus vieux débats de l’histoire japonaise ⟦2⟧. Himiko n’apparaît pas dans les chroniques japonaises ⟦3⟧.',
    ],
    discute: [
      { s: '※', t: 'Le sceau d’or (金印{きんいん}) est généralement tenu pour authentique, mais quelques chercheurs l’ont contesté.' },
      { s: '※', t: 'Yamatai se trouvait-il dans le Kinai, autour de Nara (les fouilles de Makimuku vont dans ce sens), ou au nord de Kyūshū ? Les deux thèses ont leurs défenseurs.' },
      { s: '△', t: 'Tout ce que l’on sait de Himiko vient de sources chinoises. Les rapprochements avec des figures des chroniques japonaises sont des hypothèses.' },
    ],
    vocab: [['女王{じょおう}', 'reine'], ['使者{ししゃ}', 'envoyé, émissaire'], ['国{くに}', 'pays'], ['金印{きんいん}', 'sceau d’or'], ['記録{きろく}', 'archive, récit écrit'], ['中国{ちゅうごく}', 'Chine']],
    sources: ['siary', 'calvet', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'kofun', partie: 'origines', titre: 'Les grands tumulus et le royaume de Yamato', ja: '古墳時代{こふんじだい}', bornes: 'vers 250 ou 300 – 538 ou vers 600 ◇',
    texte: [
      'D’immenses tombes en trou de serrure, 前方後円墳{ぜんぽうこうえんふん}, couvrent la plaine de Nara et d’Ōsaka ⟦1⟧. La plus grande, à Sakai, mesure près de 500 mètres ; on l’attribue traditionnellement à l’empereur Nintoku ⟦2⟧. Des figurines de terre cuite, 埴輪{はにわ}, en garnissent les pentes.',
      'Ces tombes montrent la puissance d’une confédération de clans, 氏{うじ}, dominée par les souverains de Yamato, appelés 大王{おおきみ}, « grands rois ». Une épée retrouvée à Inariyama porte une inscription, datée en général de 471, qui nomme l’un d’eux.',
      'Au Ve siècle, les « cinq rois de Wa » envoient des ambassades en Chine. Yamato entretient des liens étroits avec la péninsule coréenne, d’où arrivent artisans, lettrés et techniques.',
      'Selon le Nihon shoki, le premier empereur, Jinmu, aurait fondé le pays en 660 av. J.-C. ⟦3⟧.',
    ],
    discute: [
      { s: '◇', t: 'Bornes de l’époque : 300-538 pour Siary, 250-600 pour Calvet ; d’autres découpages regroupent les époques Kofun et Asuka sous le nom de « période Yamato ».' },
      { s: '※', t: 'Les attributions des grands kofun à tel ou tel empereur, fixées par l’Agence de la maison impériale, sont contestées, et les fouilles y sont très limitées.' },
      { s: '△', t: 'Jinmu et la date de 660 av. J.-C. relèvent de la légende : aucun archéologue ne les retient.' },
    ],
    vocab: [['古墳{こふん}', 'tumulus'], ['埴輪{はにわ}', 'figurine funéraire'], ['豪族{ごうぞく}', 'clan puissant'], ['王{おう}', 'roi'], ['墓{はか}', 'tombe'], ['朝鮮半島{ちょうせんはんとう}', 'péninsule coréenne']],
    sources: ['siary', 'calvet', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'asuka', partie: 'origines', titre: 'Asuka : le bouddhisme et le prince Shōtoku', ja: '飛鳥時代{あすかじだい}', bornes: '538 ou 592 – 710 ◇',
    texte: [
      'Au VIe siècle, le royaume coréen de Baekje envoie à Yamato une statue du Bouddha et des sūtra ⟦1⟧. Faut-il accepter ce dieu étranger ? Le clan Soga, favorable, l’emporte en 587 sur le clan Mononobe.',
      'Sous l’impératrice Suiko, le prince Shōtoku et les Soga gouvernent. On leur attribue une hiérarchie de douze rangs (603), une « constitution en dix-sept articles » (604) qui prône l’harmonie et le respect du bouddhisme, et des ambassades en Chine, 遣隋使{けんずいし} ⟦2⟧. Une lettre adressée à l’empereur de Chine parle du « fils du Ciel du pays où le soleil se lève ».',
      'Le temple Hōryū-ji, près de Nara, conserve parmi les plus anciennes constructions en bois du monde.',
    ],
    discute: [
      { s: '◇', t: 'Introduction du bouddhisme : 538 selon des sources de temples, 552 selon le Nihon shoki. Le début de l’époque varie donc : 538, ou 592 (début du règne de Suiko).' },
      { s: '※', t: 'Le rôle réel du prince Shōtoku, et même l’authenticité de la constitution de 604, sont discutés : une partie des historiens y voit une figure grandie par la tradition.' },
    ],
    vocab: [['仏教{ぶっきょう}', 'bouddhisme'], ['寺{てら}', 'temple bouddhique'], ['憲法{けんぽう}', 'constitution'], ['皇子{おうじ}', 'prince impérial'], ['女帝{じょてい}', 'impératrice régnante'], ['遣隋使{けんずいし}', 'ambassade envoyée chez les Sui']],
    sources: ['siary', 'calvet', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'taika', partie: 'origines', titre: 'La grande réforme et l’État des codes', ja: '大化{たいか}の改新{かいしん}', bornes: '645 – 710',
    texte: [
      'En 645, le prince Naka no Ōe et Nakatomi no Kamatari assassinent Soga no Iruka en plein palais. L’année suivante, un édit annonce la « grande réforme », 大化{たいか}の改新{かいしん} : terres et paysans relèveraient désormais du souverain, recensés et imposés selon le modèle chinois ⟦1⟧.',
      'En 663, une flotte envoyée au secours de Baekje est écrasée par la Chine des Tang et le royaume coréen de Silla. Le pays se fortifie et accélère sa centralisation. Après une guerre de succession en 672, l’empereur Tenmu renforce le pouvoir royal ; c’est vers cette époque qu’apparaissent le titre de 天皇{てんのう} et le nom de 日本{にほん} ⟦2⟧.',
      'En 701, le code de Taihō fixe l’organisation de l’État : ministères, provinces, registres de population, 戸籍{こせき}, et répartition des rizières. On parle de « système des codes », 律令{りつりょう}.',
    ],
    discute: [
      { s: '※', t: 'Portée de la réforme de 646 : le texte de l’édit, connu seulement par le Nihon shoki (720), emploie des termes plus tardifs ; des tablettes de bois (木簡{もっかん}) ont montré que certaines mesures ne datent que de la fin du siècle. On date la réforme de 645 (le coup de force) ou de 646 (l’édit).' },
      { s: '◇', t: 'Date d’adoption du titre de tennō et du nom de Nihon : sous Tenmu ou sous l’impératrice Jitō, à la fin du VIIe siècle, selon les auteurs.' },
    ],
    vocab: [['改新{かいしん}', 'réforme, rénovation'], ['律令{りつりょう}', 'codes (pénal et administratif)'], ['戸籍{こせき}', 'registre d’état civil'], ['税{ぜい}', 'impôt'], ['天皇{てんのう}', 'empereur du Japon'], ['法律{ほうりつ}', 'loi']],
    sources: ['siary', 'calvet', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'nara', partie: 'cour', titre: 'Nara, la capitale à la chinoise', ja: '奈良時代{ならじだい}', bornes: '710 – 784 ou 794 ◇',
    texte: [
      'En 710, la cour s’installe à Heijō-kyō, l’actuelle Nara, une capitale en damier copiée sur Chang’an, la capitale des Tang. Pour la première fois, la capitale ne change plus à chaque règne.',
      'Pour affirmer sa légitimité, la cour fait écrire l’histoire du pays : le Kojiki (712) et le Nihon shoki (720). Le Man’yōshū, première grande anthologie de poèmes japonais, 和歌{わか}, est compilé à la fin du siècle.',
      'L’empereur Shōmu fait du bouddhisme une religion d’État : un temple dans chaque province (741), et à Nara le Grand Bouddha du Tōdai-ji, 大仏{だいぶつ}, inauguré en 752. Les ambassades vers la Chine, 遣唐使{けんとうし}, rapportent livres, techniques et objets.',
      'En 743, une loi permet de posséder à jamais les terres nouvellement défrichées : elle ouvre la voie aux grands domaines privés qui ruineront le système des codes.',
    ],
    discute: [
      { s: '◇', t: 'Fin de l’époque : 784 pour certains auteurs (départ vers Nagaoka-kyō), 794 pour la plupart des manuels (fondation de Heian-kyō).' },
    ],
    vocab: [['都{みやこ}', 'capitale'], ['大仏{だいぶつ}', 'grand bouddha'], ['和歌{わか}', 'poème japonais classique'], ['遣唐使{けんとうし}', 'ambassade envoyée chez les Tang'], ['貴族{きぞく}', 'aristocrate'], ['土地{とち}', 'terre, terrain']],
    sources: ['siary', 'calvet', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'heian-debut', partie: 'cour', titre: 'Heian, la capitale de la paix', ja: '平安京{へいあんきょう}', bornes: '794 – milieu du IXe siècle',
    texte: [
      'L’empereur Kanmu quitte Nara, où les grands monastères pèsent trop sur la politique. Après un essai à Nagaoka, il fonde en 794 Heian-kyō, la « capitale de la paix et de la tranquillité » : Kyōto restera la capitale impériale jusqu’en 1868.',
      'Kanmu envoie aussi des armées contre les Emishi, 蝦夷{えみし}, peuples du nord-est qui résistent à la cour ; le chef de ces armées porte le titre de « grand général qui soumet les barbares », 征夷大将軍{せいいたいしょうぐん}, d’où vient le mot shōgun.',
      'Deux moines rentrés de Chine en 805-806 fondent de nouvelles écoles bouddhiques : Saichō (Tendai, au mont Hiei) et Kūkai (Shingon, au mont Kōya). Kūkai est aussi un calligraphe et un lettré célèbre.',
      'En 894, la cour renonce aux ambassades vers une Chine des Tang en crise. On a longtemps dit que la culture japonaise s’était alors « nationalisée » ⟦1⟧.',
    ],
    discute: [
      { s: '※', t: 'La notion de « culture nationale » (国風文化{こくふうぶんか}) après 894 est nuancée par les historiens : les échanges marchands et religieux avec le continent continuent.' },
    ],
    vocab: [['平安{へいあん}', 'paix, tranquillité'], ['将軍{しょうぐん}', 'général, shōgun'], ['僧{そう}', 'moine bouddhiste'], ['山{やま}', 'montagne'], ['書道{しょどう}', 'calligraphie'], ['京都{きょうと}', 'Kyōto']],
    sources: ['siary', 'calvet', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'fujiwara', partie: 'cour', titre: 'Les Fujiwara et la culture de cour', ja: '摂関政治{せっかんせいじ}', bornes: '858 – 1086 ◇',
    texte: [
      'Le clan Fujiwara marie ses filles aux empereurs puis gouverne au nom de ses petits-fils : comme régent, 摂政{せっしょう}, pendant l’enfance du souverain, puis comme chancelier, 関白{かんぱく} ⟦1⟧. À son apogée, Fujiwara no Michinaga (966-1028) écrit un poème où il compare son pouvoir à la pleine lune.',
      'La cour invente une écriture propre : les kana, 仮名{かな}, tirés de caractères chinois simplifiés. Les femmes de la cour, à qui le chinois savant était peu enseigné, s’en emparent. Vers l’an 1000 naissent les Notes de chevet de Sei Shōnagon et le Dit du Genji de Murasaki Shikibu, souvent présenté comme le premier roman du monde.',
      'L’anthologie impériale Kokinshū (905) fixe les règles du 和歌{わか}. À la fin de l’époque, la croyance en un « âge de la fin de la Loi » bouddhique (on la date de 1052) pousse vers la dévotion au Bouddha Amida, dont témoigne le pavillon du Phénix du Byōdō-in (1053).',
    ],
    discute: [
      { s: '◇', t: 'Fujiwara no Yoshifusa exerce la régence de fait dès 858 et en reçoit le titre en 866 : selon les auteurs, l’emprise des Fujiwara commence à l’une ou l’autre date. Elle s’efface avec le gouvernement des empereurs retirés, à partir de 1086.' },
    ],
    vocab: [['摂政{せっしょう}', 'régent'], ['関白{かんぱく}', 'chancelier impérial'], ['仮名{かな}', 'kana (écriture syllabique)'], ['物語{ものがたり}', 'récit, roman'], ['日記{にっき}', 'journal intime'], ['宮廷{きゅうてい}', 'cour impériale']],
    sources: ['siary', 'calvet', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'genpei', partie: 'cour', titre: 'Empereurs retirés et guerre des Genpei', ja: '源平合戦{げんぺいかっせん}', bornes: '1086 – 1185',
    texte: [
      'En 1086, l’empereur Shirakawa abdique… pour mieux gouverner depuis sa retraite : c’est le « gouvernement des empereurs retirés », 院政{いんせい}, qui contourne les Fujiwara.',
      'Pendant ce temps, les grands domaines, 荘園{しょうえん}, se multiplient et échappent à l’impôt. Pour les protéger, nobles et monastères s’appuient sur des guerriers, 武士{ぶし}, organisés autour de deux grands clans d’origine impériale : les Taira (Heike) et les Minamoto (Genji).',
      'Les troubles de Hōgen (1156) et de Heiji (1159) laissent Taira no Kiyomori maître de la cour. Il marie sa fille à l’empereur et devient grand ministre. En 1180, les Minamoto se soulèvent : c’est la guerre de Genpei. Elle s’achève en 1185 par la bataille navale de Dan-no-ura, où le jeune empereur Antoku, petit-fils de Kiyomori, se noie.',
      'Le Dit des Heike, chanté par des moines aveugles, a fait de cette chute une méditation bouddhique sur l’impermanence.',
    ],
    discute: [],
    vocab: [['武士{ぶし}', 'guerrier'], ['侍{さむらい}', 'samouraï'], ['荘園{しょうえん}', 'domaine, seigneurie'], ['院政{いんせい}', 'gouvernement d’un empereur retiré'], ['合戦{かっせん}', 'bataille'], ['無常{むじょう}', 'impermanence']],
    sources: ['siary', 'calvet', 'souyri', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'kamakura', partie: 'guerriers', titre: 'Kamakura, le premier gouvernement guerrier', ja: '鎌倉時代{かまくらじだい}', bornes: '1185 ou 1192 – 1333 ◇',
    texte: [
      'Vainqueur, Minamoto no Yoritomo ne s’installe pas à Kyōto. Il gouverne depuis Kamakura, à l’est, avec sa propre administration : le 幕府{ばくふ}, « gouvernement sous la tente ». Il place dans les provinces des gouverneurs militaires, 守護{しゅご}, et des intendants de domaines, 地頭{じとう} ⟦1⟧.',
      'Le lien entre le shōgun et ses vassaux, 御家人{ごけにん}, repose sur un échange : le seigneur protège et récompense, 御恩{ごおん} ; le vassal le sert, 奉公{ほうこう}. On parle souvent de féodalité japonaise ⟦2⟧.',
      'Après la mort de Yoritomo, le pouvoir passe à la famille de sa veuve, les Hōjō, qui gouvernent comme régents, 執権{しっけん}. En 1221, ils écrasent une tentative de l’empereur retiré Go-Toba pour reprendre la main. En 1232, ils publient un code propre aux guerriers.',
      'L’époque voit aussi naître des bouddhismes accessibles à tous : la récitation du nom d’Amida (Hōnen, Shinran), le culte du Sūtra du Lotus (Nichiren), et le zen, 禅{ぜん}, qui séduit les guerriers.',
    ],
    discute: [
      { s: '◇', t: 'Début de l’époque : 1192, quand Yoritomo reçoit le titre de shōgun (date longtemps enseignée), ou 1185, quand il obtient le droit de nommer shugo et jitō (date retenue aujourd’hui par la plupart des manuels japonais).' },
      { s: '※', t: 'Le mot « féodalité », emprunté à l’Europe, est commode mais discuté : des historiens du Moyen Âge japonais, dont Souyri, soulignent combien les pouvoirs de la cour, des monastères et des guerriers restent enchevêtrés.' },
    ],
    vocab: [['幕府{ばくふ}', 'shogunat, gouvernement militaire'], ['執権{しっけん}', 'régent du shogunat'], ['御家人{ごけにん}', 'vassal direct du shōgun'], ['守護{しゅご}', 'gouverneur militaire'], ['地頭{じとう}', 'intendant de domaine'], ['禅{ぜん}', 'zen']],
    sources: ['siary', 'calvet', 'souyri', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'mongols', partie: 'guerriers', titre: 'Les invasions mongoles et la chute de Kamakura', ja: '元寇{げんこう}', bornes: '1274 – 1336',
    texte: [
      'Kubilai Khan, maître de la Chine, exige la soumission du Japon. Ses flottes, chargées de soldats mongols, chinois et coréens, débarquent dans le nord de Kyūshū en 1274 puis en 1281. Les guerriers japonais résistent, un mur de défense est construit, et les tempêtes détruisent une grande partie des navires : ce sont les « vents divins », 神風{かみかぜ} ⟦1⟧.',
      'Victoire coûteuse : il n’y a aucune terre conquise pour récompenser les vassaux, qui s’endettent. En 1297, le shogunat annule même certaines dettes.',
      'L’empereur Go-Daigo veut rendre le pouvoir à la cour. Avec l’appui de guerriers mécontents, comme Ashikaga Takauji et Nitta Yoshisada, il renverse les Hōjō : Kamakura tombe en 1333. Mais sa « restauration de Kenmu » déçoit les guerriers et ne dure que trois ans.',
    ],
    discute: [
      { s: '※', t: 'La part des tempêtes dans les deux échecs mongols est discutée, surtout pour 1274 ; l’idée d’un Japon protégé par les dieux a été largement exploitée plus tard, jusqu’en 1945.' },
    ],
    vocab: [['元{げん}', 'la dynastie mongole des Yuan'], ['神風{かみかぜ}', 'vent divin'], ['台風{たいふう}', 'typhon'], ['借金{しゃっきん}', 'dette'], ['防{ふせ}ぐ', 'se défendre, empêcher'], ['船{ふね}', 'bateau']],
    sources: ['siary', 'calvet', 'souyri', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'muromachi', partie: 'guerriers', titre: 'Muromachi et les deux cours', ja: '室町時代{むろまちじだい}', bornes: '1336 ou 1338 – 1573 ◇',
    texte: [
      'Ashikaga Takauji se retourne contre Go-Daigo, installe un autre empereur à Kyōto et devient shōgun ⟦1⟧. Go-Daigo s’enfuit à Yoshino, au sud : pendant près de soixante ans, deux cours impériales rivales coexistent, 南北朝{なんぼくちょう}.',
      'Le troisième shōgun, Ashikaga Yoshimitsu, réunifie les deux cours en 1392 et règne depuis son palais du quartier de Muromachi, à Kyōto. Il construit le Pavillon d’or, 金閣{きんかく}, et ouvre en 1404 un commerce officiel avec la Chine des Ming, dans lequel il accepte le titre de « roi du Japon » ⟦2⟧.',
      'Dans les provinces, les gouverneurs militaires deviennent de véritables seigneurs, 守護大名{しゅごだいみょう}. Sur les mers, des pirates, les 倭寇{わこう}, pillent les côtes de Chine et de Corée.',
    ],
    discute: [
      { s: '◇', t: 'Début de l’époque : 1336 (prise de Kyōto, code de Kenmu), 1338 (titre de shōgun) ou même 1333 (chute de Kamakura), selon les découpages. Fin : 1573, quand Oda Nobunaga chasse le dernier shōgun Ashikaga.' },
      { s: '※', t: 'Le titre de « roi du Japon » accepté par Yoshimitsu, qui reconnaît la suzeraineté chinoise, a été jugé humiliant par les historiens nationalistes ; on y voit aujourd’hui surtout un calcul commercial.' },
    ],
    vocab: [['南北朝{なんぼくちょう}', 'les cours du Nord et du Sud'], ['大名{だいみょう}', 'seigneur, daimyō'], ['貿易{ぼうえき}', 'commerce extérieur'], ['海賊{かいぞく}', 'pirate'], ['金閣寺{きんかくじ}', 'le Pavillon d’or'], ['明{みん}', 'la dynastie Ming']],
    sources: ['siary', 'calvet', 'souyri', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'muromachi-culture', partie: 'guerriers', titre: 'Nō, zen et cérémonie du thé', ja: '東山文化{ひがしやまぶんか}', bornes: 'XIVe – XVIe siècle',
    texte: [
      'C’est sous les Ashikaga que naissent bien des arts que l’on tient aujourd’hui pour « typiquement japonais ». Kan’ami et son fils Zeami, protégés par Yoshimitsu, donnent sa forme au théâtre nō, 能{のう}, avec ses masques, sa lenteur et sa poésie ; le kyōgen, comique, l’accompagne.',
      'Les grands monastères zen de Kyōto et de Kamakura sont des foyers de culture chinoise : poésie, peinture à l’encre, 水墨画{すいぼくが}, dont Sesshū est le maître, et jardins secs de pierres et de sable, comme celui du Ryōan-ji.',
      'À la fin du XVe siècle, le shōgun Ashikaga Yoshimasa, retiré à Higashiyama, fait construire le Pavillon d’argent. Ses salles à tatamis, 畳{たたみ}, avec leur alcôve, annoncent la maison japonaise. On y développe l’art du thé, 茶道{さどう}, que Sen no Rikyū portera à sa perfection au siècle suivant, et l’art floral, 生{い}け花{ばな}.',
    ],
    discute: [],
    vocab: [['能{のう}', 'théâtre nō'], ['茶道{さどう}', 'voie du thé'], ['庭{にわ}', 'jardin'], ['水墨画{すいぼくが}', 'peinture à l’encre'], ['生{い}け花{ばな}', 'art floral'], ['畳{たたみ}', 'tatami']],
    sources: ['siary', 'calvet', 'souyri', 'wfr'],
  },
  {
    id: 'sengoku', partie: 'guerriers', titre: 'Les provinces en guerre', ja: '戦国時代{せんごくじだい}', bornes: '1467 ou 1493 – 1568, 1573 ou 1590 ◇',
    texte: [
      'Une querelle de succession chez les Ashikaga et chez deux grands seigneurs déclenche la guerre d’Ōnin (1467-1477). Kyōto est ravagée. Le shōgun ne contrôle plus rien : c’est le début de l’« époque des provinces en guerre » ⟦1⟧.',
      'Des seigneurs nouveaux, les daimyō de l’époque Sengoku, s’imposent souvent aux dépens de leurs maîtres : c’est le 下剋上{げこくじょう}, « le bas renverse le haut » ⟦2⟧. Ils recensent leurs terres, édictent leurs propres lois et bâtissent des châteaux, 城{しろ}, autour desquels naissent des villes.',
      'Paysans, moines et marchands s’organisent aussi en ligues, 一揆{いっき}. Dans la province de Kaga, une ligue de fidèles de l’école bouddhique Jōdo shin gouverne pendant près d’un siècle. Des villes marchandes, comme Sakai, s’administrent elles-mêmes.',
    ],
    discute: [
      { s: '◇', t: 'Début : 1467 (guerre d’Ōnin) ou 1493 (coup d’État qui écarte le shōgun). Fin : 1568 (entrée de Nobunaga à Kyōto), 1573 (fin des Ashikaga) ou 1590 (unification par Hideyoshi). Les sources consultées ne s’accordent pas.' },
      { s: '※', t: 'Souyri, qui a consacré un livre au « monde à l’envers », montre que le gekokujō est aussi un bouillonnement social et pas seulement un chaos.' },
    ],
    vocab: [['戦国{せんごく}', 'pays en guerre'], ['下剋上{げこくじょう}', 'renversement des supérieurs'], ['城{しろ}', 'château'], ['城下町{じょうかまち}', 'ville au pied du château'], ['一揆{いっき}', 'ligue, soulèvement'], ['乱{らん}', 'troubles, guerre civile']],
    sources: ['siary', 'calvet', 'souyri', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'europeens', partie: 'guerriers', titre: 'Les « barbares du Sud » : fusils et chrétiens', ja: '南蛮{なんばん}', bornes: '1543 – fin du XVIe siècle ◇',
    texte: [
      'Des Portugais, à bord d’une jonque chinoise, échouent sur l’île de Tanegashima ⟦1⟧. Ils apportent l’arquebuse, 鉄砲{てっぽう}, aussitôt copiée par les forgerons japonais. En quelques décennies, elle change la façon de faire la guerre.',
      'En 1549, le jésuite François Xavier débarque à Kagoshima. Les missionnaires, 宣教師{せんきょうし}, convertissent des centaines de milliers de Japonais, dont plusieurs daimyō de Kyūshū, attirés aussi par le commerce. En 1580, l’un d’eux confie le port de Nagasaki aux jésuites.',
      'Les Japonais appellent ces étrangers les « barbares du Sud », 南蛮{なんばん}, car ils arrivent par le sud. Des paravents peints montrent leurs grands navires et leurs pantalons bouffants. Des mots portugais sont restés en japonais : パン (pain), タバコ (tabac).',
    ],
    discute: [
      { s: '◇', t: 'Arrivée des Portugais : 1543 dans la plupart des sources, d’après les chroniques japonaises ; 1542 selon certains récits portugais.' },
    ],
    vocab: [['鉄砲{てっぽう}', 'arquebuse, arme à feu'], ['南蛮{なんばん}', 'Européens (époque Momoyama)'], ['宣教師{せんきょうし}', 'missionnaire'], ['キリスト教{きょう}', 'christianisme'], ['商人{しょうにん}', 'marchand'], ['港{みなと}', 'port']],
    sources: ['siary', 'calvet', 'souyri', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'nobunaga', partie: 'edo', titre: 'Oda Nobunaga, le premier unificateur', ja: '織田信長{おだのぶなが}', bornes: '1560 – 1582',
    texte: [
      'Petit seigneur de la province d’Owari, Oda Nobunaga se fait connaître en 1560 en battant, à Okehazama, une armée bien plus nombreuse. En 1568, il entre à Kyōto avec Ashikaga Yoshiaki, qu’il fait nommer shōgun, puis qu’il chasse en 1573.',
      'Nobunaga est impitoyable envers les puissances religieuses armées : il incendie les temples du mont Hiei en 1571 et combat dix ans les ligues de fidèles. En 1575, à Nagashino, ses arquebusiers défont la cavalerie des Takeda ⟦1⟧.',
      'Il bâtit le château d’Azuchi, au bord du lac Biwa, et supprime péages et monopoles pour attirer les marchands (marchés libres, 楽市{らくいち}). En 1582, alors qu’il loge au temple Honnō-ji à Kyōto, il est attaqué par l’un de ses généraux, Akechi Mitsuhide, et se donne la mort ⟦2⟧.',
    ],
    discute: [
      { s: '※', t: 'Les fameux tirs par rangs successifs à Nagashino viennent de récits postérieurs ; leur réalité et leur rôle décisif sont discutés.' },
      { s: '※', t: 'Les raisons de la trahison d’Akechi Mitsuhide restent inconnues : rancune, ambition, complot… les hypothèses abondent.' },
    ],
    vocab: [['天下{てんか}', 'le pays, l’empire (« sous le ciel »)'], ['統一{とういつ}', 'unification'], ['謀反{むほん}', 'trahison, rébellion'], ['武将{ぶしょう}', 'chef de guerre'], ['市場{いちば}', 'marché'], ['焼{や}く', 'brûler']],
    sources: ['siary', 'calvet', 'souyri', 'vie', 'wfr'],
  },
  {
    id: 'hideyoshi', partie: 'edo', titre: 'Toyotomi Hideyoshi, de fantassin à maître du pays', ja: '豊臣秀吉{とよとみひでよし}', bornes: '1582 – 1598',
    texte: [
      'Fils de paysan devenu général de Nobunaga, Hideyoshi venge son maître, puis soumet un à un les daimyō. Nommé chancelier impérial en 1585, il achève l’unification du pays en 1590.',
      'Il fige la société. Il fait mesurer toutes les terres, 検地{けんち}, et confisque les armes des paysans par la « chasse aux sabres », 刀狩{かたながり} (1588). Un édit de 1591 sépare guerriers, paysans et marchands, chacun dans son 身分{みぶん}.',
      'Méfiant envers les chrétiens, il ordonne l’expulsion des missionnaires en 1587, puis fait exécuter vingt-six chrétiens à Nagasaki en 1597.',
      'Il rêve de conquérir la Chine et envahit la Corée en 1592 puis en 1597. Ces guerres dévastent la péninsule. L’armée japonaise se retire à sa mort, en 1598. C’est aussi l’époque fastueuse de Momoyama : château d’Ōsaka, paravents à fond d’or, cérémonie du thé de Sen no Rikyū.',
    ],
    discute: [],
    vocab: [['検地{けんち}', 'arpentage des terres'], ['刀狩{かたながり}', 'confiscation des sabres'], ['身分{みぶん}', 'statut social'], ['農民{のうみん}', 'paysan'], ['出兵{しゅっぺい}', 'expédition militaire'], ['茶{ちゃ}の湯{ゆ}', 'cérémonie du thé']],
    sources: ['siary', 'calvet', 'souyri', 'vie', 'wfr'],
  },
  {
    id: 'ieyasu', partie: 'edo', titre: 'Tokugawa Ieyasu et la fondation d’Edo', ja: '関{せき}ヶ原{はら}の戦{たたか}い', bornes: '1600 – 1615 ◇',
    texte: [
      'À la mort de Hideyoshi, son fils n’a que cinq ans. Tokugawa Ieyasu, le plus puissant des régents, s’oppose aux fidèles des Toyotomi. Le 21 octobre 1600, à Sekigahara, il remporte la bataille qui décide du sort du pays.',
      'En 1603, l’empereur le nomme shōgun ⟦1⟧. Ieyasu gouverne depuis Edo, petite ville de l’est qui deviendra Tōkyō. Il distingue les seigneurs alliés de longue date, 譜代{ふだい}, et ceux qui ne se sont ralliés qu’après Sekigahara, 外様{とざま}, tenus à distance.',
      'En 1614-1615, il assiège Ōsaka et anéantit les derniers Toyotomi. La même année, un code fixe les devoirs des seigneurs. Commence une paix de deux siècles et demi.',
    ],
    discute: [
      { s: '◇', t: 'Début de l’époque d’Edo : 1600 (Sekigahara) ou 1603 (titre de shōgun) ; certains auteurs attendent 1615 et la chute d’Ōsaka.' },
    ],
    vocab: [['戦{たたか}い', 'bataille, combat'], ['徳川{とくがわ}', 'Tokugawa'], ['江戸{えど}', 'Edo (ancien nom de Tōkyō)'], ['藩{はん}', 'fief, domaine seigneurial'], ['外様{とざま}', 'seigneur « extérieur »'], ['平和{へいわ}', 'paix']],
    sources: ['siary', 'calvet', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'edo-ordre', partie: 'edo', titre: 'L’ordre d’Edo : contrôler les seigneurs et les mers', ja: '鎖国{さこく}', bornes: '1615 – 1720 environ',
    texte: [
      'Le pays compte environ 260 fiefs, 藩{はん}, gouvernés par leurs daimyō sous la tutelle du shogunat. Depuis 1635, chaque seigneur doit résider un an sur deux à Edo et y laisser sa famille : c’est le 参勤交代{さんきんこうたい}. Ces cortèges coûteux enrichissent les routes et les villes.',
      'Le christianisme est interdit à partir de 1612-1614. Après la révolte de Shimabara (1637-1638), menée par des paysans en partie chrétiens, les Portugais sont chassés. Les Hollandais, seuls Européens admis, sont confinés à partir de 1641 sur l’îlot de Dejima, à Nagasaki.',
      'On appelle cette politique 鎖国{さこく}, « pays fermé » ⟦1⟧. En réalité, le Japon commerce par quatre portes : Nagasaki (Chinois et Hollandais), Tsushima (Corée), Satsuma (royaume des Ryūkyū) et Matsumae (Aïnous).',
      'La société est divisée en statuts héréditaires : guerriers, paysans, artisans, marchands, sans compter les exclus ⟦2⟧.',
    ],
    discute: [
      { s: '※', t: 'Le mot sakoku n’apparaît qu’en 1801, dans une traduction. Beaucoup d’historiens parlent aujourd’hui d’un commerce extérieur contrôlé plutôt que d’une fermeture. Les présentations générales insistent plus ou moins sur l’isolement.' },
      { s: '※', t: 'Le schéma « guerriers, paysans, artisans, marchands » (士農工商{しのうこうしょう}) est jugé trop simple depuis les années 1990 : les manuels japonais l’ont presque abandonné.' },
    ],
    vocab: [['鎖国{さこく}', 'fermeture du pays'], ['参勤交代{さんきんこうたい}', 'résidence alternée des seigneurs'], ['禁止{きんし}', 'interdiction'], ['出島{でじま}', 'Dejima'], ['武家{ぶけ}', 'famille de guerriers'], ['身分{みぶん}', 'statut social']],
    sources: ['siary', 'calvet', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'edo-societe', partie: 'edo', titre: 'Les villes d’Edo : marchands, théâtre et estampes', ja: '町人文化{ちょうにんぶんか}', bornes: 'XVIIe – XIXe siècle',
    texte: [
      'La paix fait grandir les villes. Edo devient au XVIIIe siècle l’une des plus grandes villes du monde ⟦1⟧ ; Ōsaka est la « cuisine du pays », où se négocie le riz. Les citadins, 町人{ちょうにん}, marchands et artisans, s’enrichissent alors que bien des guerriers s’endettent.',
      'Leur culture s’épanouit vers 1700, à l’ère Genroku : le poète Bashō et ses haïkus, le romancier Saikaku, le dramaturge Chikamatsu, qui écrit pour les marionnettes du bunraku et pour le kabuki, 歌舞伎{かぶき}. Les estampes, 浮世絵{うきよえ}, montrent les acteurs, les courtisanes puis les paysages : Hokusai et Hiroshige au XIXe siècle.',
      'Beaucoup d’enfants apprennent à lire dans de petites écoles de quartier, 寺子屋{てらこや} ⟦2⟧. Des lettrés étudient les classiques japonais, d’autres la médecine et les sciences hollandaises, 蘭学{らんがく}.',
      'L’époque connaît aussi de graves famines, 飢饉{ききん}, et des révoltes paysannes, auxquelles le shogunat répond par des réformes d’économie (ères Kyōhō, Kansei, Tenpō).',
    ],
    discute: [
      { s: '◇', t: 'La population d’Edo, souvent estimée à environ un million d’habitants au XVIIIe siècle, est une reconstitution : il n’existe pas de recensement des guerriers.' },
      { s: '※', t: 'Le taux d’alphabétisation de la fin d’Edo, souvent présenté comme exceptionnel, est difficile à mesurer et varie beaucoup selon les régions et les sexes.' },
    ],
    vocab: [['町人{ちょうにん}', 'citadin, bourgeois'], ['歌舞伎{かぶき}', 'kabuki'], ['浮世絵{うきよえ}', 'estampe'], ['俳句{はいく}', 'haïku'], ['寺子屋{てらこや}', 'petite école (Edo)'], ['飢饉{ききん}', 'famine']],
    sources: ['siary', 'calvet', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'bakumatsu', partie: 'edo', titre: 'Les « navires noirs » et la fin du shogunat', ja: '幕末{ばくまつ}', bornes: '1853 – 1868',
    texte: [
      'En juillet 1853, le commodore américain Perry entre dans la baie d’Edo avec ses « navires noirs », 黒船{くろふね}, et exige l’ouverture du pays. Il revient en 1854 : le shogunat signe le traité de Kanagawa. En 1858, des traités de commerce sont imposés : les étrangers sont jugés par leurs consuls et le Japon ne fixe plus ses droits de douane. On les appellera les « traités inégaux ».',
      'Le shogunat paraît céder. Le mot d’ordre « vénérer l’empereur, chasser les barbares », 尊王攘夷{そんのうじょうい}, rassemble jeunes samouraïs et opposants. Le régent Ii Naosuke, qui a fait signer les traités et réprimé ses adversaires, est assassiné en 1860.',
      'Les fiefs de Satsuma et de Chōshū, bombardés par des flottes occidentales, comprennent qu’il faut se moderniser. Ils s’allient en 1866. Le dernier shōgun, Tokugawa Yoshinobu, remet le pouvoir à l’empereur fin 1867, puis la guerre de Boshin (1868-1869) achève la résistance de ses partisans ⟦1⟧.',
    ],
    discute: [
      { s: '◇', t: 'Date de la « restauration » : remise du pouvoir par le shōgun (novembre 1867), proclamation du gouvernement impérial (janvier 1868) ou nouvelle ère Meiji (octobre 1868). Au sens large, la « rénovation » couvre les années 1853 à 1871 environ.' },
    ],
    vocab: [['黒船{くろふね}', 'les navires noirs'], ['開国{かいこく}', 'ouverture du pays'], ['条約{じょうやく}', 'traité'], ['尊王攘夷{そんのうじょうい}', 'vénérer l’empereur, chasser les barbares'], ['外国人{がいこくじん}', 'étranger'], ['維新{いしん}', 'restauration, rénovation']],
    sources: ['siary', 'calvet', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'meiji', partie: 'empire', titre: 'Meiji : un État moderne en une génération', ja: '明治維新{めいじいしん}', bornes: '1868 – 1889',
    texte: [
      'Le jeune empereur Meiji s’installe à Edo, rebaptisé Tōkyō, « capitale de l’Est ». Les fiefs sont supprimés en 1871 et remplacés par des préfectures, 県{けん}. Les statuts sont abolis : les samouraïs perdent leurs pensions et, en 1876, le droit de porter le sabre.',
      'En 1872, l’école devient obligatoire ; en 1873, la conscription, 徴兵{ちょうへい}, et un impôt foncier en argent sont instaurés. La mission Iwakura parcourt les États-Unis et l’Europe (1871-1873) pour étudier les institutions occidentales. Les mots d’ordre sont « pays riche, armée forte », 富国強兵{ふこくきょうへい}, et « civilisation et lumières », 文明開化{ぶんめいかいか}.',
      'Les mécontents se révoltent : la rébellion de Satsuma, menée par Saigō Takamori, est écrasée en 1877. Un mouvement réclame des droits et un parlement. En 1889, l’empereur « accorde » une Constitution inspirée de la Prusse ; la Diète, 議会{ぎかい}, se réunit en 1890 ⟦1⟧.',
    ],
    discute: [
      { s: '※', t: 'Révolution venue d’en haut, restauration ou modernisation autoritaire ? Le sens de la « restauration de Meiji » est discuté. La Constitution de 1889 fait de l’empereur un souverain sacré et réserve la succession aux hommes.' },
    ],
    vocab: [['明治{めいじ}', 'ère Meiji'], ['県{けん}', 'préfecture'], ['徴兵{ちょうへい}', 'conscription'], ['義務教育{ぎむきょういく}', 'instruction obligatoire'], ['議会{ぎかい}', 'parlement, Diète'], ['文明開化{ぶんめいかいか}', 'civilisation et lumières']],
    sources: ['siary', 'calvet', 'vie', 'wfr', 'wen'],
  },
  {
    id: 'empire', partie: 'empire', titre: 'Industrie, guerres et colonies', ja: '日清{にっしん}・日露戦争{にちろせんそう}', bornes: '1879 – 1912',
    texte: [
      'Le Japon étend d’abord ses frontières : le royaume des Ryūkyū devient la préfecture d’Okinawa en 1879 ; Hokkaidō est colonisé et les Aïnous assimilés de force.',
      'La guerre contre la Chine (1894-1895) lui donne Taïwan. La guerre contre la Russie (1904-1905), gagnée sur terre en Mandchourie et sur mer à Tsushima, stupéfie le monde : pour la première fois, une puissance d’Asie bat une puissance européenne. La Corée devient un protectorat en 1905, puis est annexée en 1910, 併合{へいごう}.',
      'Le pays s’industrialise. L’État lance usines et chemins de fer, puis les revend à de grands groupes familiaux, les 財閥{ざいばつ} : Mitsui, Mitsubishi. Les filatures de soie emploient de très jeunes ouvrières. La révision des traités inégaux s’achève en 1911.',
      'L’empereur Meiji meurt en 1912.',
    ],
    discute: [],
    vocab: [['戦争{せんそう}', 'guerre'], ['植民地{しょくみんち}', 'colonie'], ['併合{へいごう}', 'annexion'], ['工業{こうぎょう}', 'industrie'], ['財閥{ざいばつ}', 'conglomérat familial'], ['鉄道{てつどう}', 'chemin de fer']],
    sources: ['siary', 'calvet', 'wfr', 'wen'],
  },
  {
    id: 'taisho', partie: 'empire', titre: 'Taishō, la démocratie fragile', ja: '大正{たいしょう}デモクラシー', bornes: '1912 – 1926',
    texte: [
      'Le règne du fragile empereur Taishō commence par une crise : en 1913, des manifestations font tomber un gouvernement. La Première Guerre mondiale enrichit le pays, qui récupère les possessions allemandes en Chine et dans le Pacifique et présente en 1915 ses « vingt et une demandes » à la Chine.',
      'L’inflation provoque en 1918 les émeutes du riz, 米騒動{こめそうどう}. La même année, Hara Takashi forme le premier gouvernement fondé sur un parti politique, 政党{せいとう}. On parle de « démocratie de Taishō » ⟦1⟧.',
      'Le 1er septembre 1923, le grand séisme du Kantō, 関東大震災{かんとうだいしんさい}, et les incendies qui suivent font plus de 100 000 morts. Des milliers de Coréens sont massacrés sur la foi de rumeurs.',
      'En 1925, tous les hommes de plus de vingt-cinq ans obtiennent le droit de vote ; la même année, une « loi de préservation de la paix » permet de réprimer communistes et opposants.',
    ],
    discute: [
      { s: '※', t: 'L’ampleur de la « démocratie de Taishō » est discutée : vraie démocratisation, ou parenthèse limitée à une élite urbaine ?' },
    ],
    vocab: [['政党{せいとう}', 'parti politique'], ['選挙{せんきょ}', 'élection'], ['地震{じしん}', 'séisme'], ['米騒動{こめそうどう}', 'émeutes du riz'], ['投票{とうひょう}', 'vote'], ['首相{しゅしょう}', 'Premier ministre']],
    sources: ['siary', 'calvet', 'wfr', 'wen'],
  },
  {
    id: 'guerre', partie: 'empire', titre: 'Du militarisme à la défaite', ja: '昭和{しょうわ}の戦争{せんそう}', bornes: '1926 – 1945',
    texte: [
      'La crise de 1929 frappe durement les campagnes. L’armée gagne en influence. En septembre 1931, des officiers provoquent l’incident de Mandchourie ; le Japon crée l’État fantoche du Mandchoukouo (1932) et quitte la Société des Nations (1933). Des officiers assassinent un Premier ministre en 1932 et tentent un putsch en 1936.',
      'En 1937 commence la guerre totale contre la Chine. À la prise de Nankin, l’armée japonaise massacre prisonniers et civils ⟦1⟧. Le pays se met en économie de guerre.',
      'Allié à l’Allemagne et à l’Italie (1940), visé par un embargo américain, le Japon attaque Pearl Harbor le 7 décembre 1941 (le 8 au Japon) et conquiert l’Asie du Sud-Est. L’occupation est dure pour les populations : travail forcé, système des « femmes de réconfort » ⟦2⟧.',
      'Après la bataille de Midway (1942), le reflux commence. Les villes sont bombardées, 空襲{くうしゅう} : Tōkyō le 10 mars 1945. Okinawa devient un champ de bataille. Les bombes atomiques, 原爆{げんばく}, frappent Hiroshima le 6 août et Nagasaki le 9 août ; l’URSS entre en guerre. Le 15 août, l’empereur annonce la capitulation à la radio ⟦3⟧.',
    ],
    discute: [
      { s: '※', t: 'Le nombre de victimes de Nankin fait l’objet d’estimations très différentes, de plusieurs dizaines de milliers à plus de 300 000 selon les sources ; les tentatives de nier le massacre, elles, sont rejetées par les historiens.' },
      { s: '※', t: 'L’ampleur et le caractère contraint du système des « femmes de réconfort » sont établis par les historiens mais restent l’objet d’un vif débat politique entre le Japon et ses voisins.' },
      { s: '※', t: 'Le rôle personnel de l’empereur Shōwa (Hirohito) dans la guerre est discuté : souverain sans pouvoir réel, ou acteur informé des décisions ?' },
    ],
    vocab: [['軍{ぐん}', 'armée'], ['満州{まんしゅう}', 'Mandchourie'], ['空襲{くうしゅう}', 'bombardement aérien'], ['原爆{げんばく}', 'bombe atomique'], ['終戦{しゅうせん}', 'fin de la guerre'], ['降伏{こうふく}', 'capitulation']],
    sources: ['siary', 'calvet', 'wfr', 'wen'],
  },
  {
    id: 'occupation', partie: 'apres', titre: 'L’Occupation et la nouvelle Constitution', ja: '占領{せんりょう}', bornes: '1945 – 1952',
    texte: [
      'Pour la première fois de son histoire, le Japon est occupé, 占領{せんりょう}, par les forces alliées, en pratique américaines, dirigées par le général MacArthur. Le pays est démilitarisé ; des dirigeants sont jugés au procès de Tōkyō (1946-1948).',
      'Les réformes sont profondes : les femmes votent dès 1946, une réforme agraire donne la terre aux fermiers, les syndicats sont autorisés, les grands groupes financiers démantelés. La nouvelle Constitution, en vigueur le 3 mai 1947, fait de l’empereur le « symbole » de l’État, 象徴{しょうちょう}, et son article 9 renonce à la guerre.',
      'Avec le début de la guerre froide, les Américains changent de priorité : lutter contre le communisme et relancer l’économie ⟦1⟧. La guerre de Corée (1950-1953) dope l’industrie japonaise.',
      'Le traité de San Francisco, signé en 1951, met fin à l’occupation en 1952 ⟦2⟧. Okinawa reste sous administration américaine jusqu’en 1972.',
    ],
    discute: [
      { s: '※', t: 'Ce « changement de cap » (逆{ぎゃく}コース) de 1947-1948 est apprécié diversement : réalisme stratégique, ou abandon d’une partie des réformes démocratiques ?' },
      { s: '◇', t: 'Le traité est signé le 8 septembre 1951 et entre en vigueur le 28 avril 1952 ; les deux dates sont citées selon les sources.' },
    ],
    vocab: [['占領{せんりょう}', 'occupation'], ['憲法{けんぽう}', 'constitution'], ['象徴{しょうちょう}', 'symbole'], ['改革{かいかく}', 'réforme'], ['選挙権{せんきょけん}', 'droit de vote'], ['平和主義{へいわしゅぎ}', 'pacifisme']],
    sources: ['siary', 'calvet', 'wfr', 'wen'],
  },
  {
    id: 'croissance', partie: 'apres', titre: 'Le « miracle » économique', ja: '高度経済成長{こうどけいざいせいちょう}', bornes: '1952 – 1989',
    texte: [
      'À partir de 1955, le Parti libéral-démocrate gouverne presque sans interruption. En 1960, le renouvellement du traité de sécurité avec les États-Unis provoque les plus grandes manifestations de l’après-guerre.',
      'Le pays connaît ensuite une croissance spectaculaire, 高度経済成長{こうどけいざいせいちょう}. Le gouvernement promet de doubler les revenus en dix ans. En 1964, le premier train à grande vitesse, 新幹線{しんかんせん}, est inauguré juste avant les Jeux olympiques de Tōkyō ; en 1970, Ōsaka accueille l’Exposition universelle. Télévision, réfrigérateur et machine à laver entrent dans les foyers.',
      'Cette croissance a un prix : maladies de la pollution, 公害{こうがい}, comme à Minamata, logements exigus, longues heures de travail. Les chocs pétroliers des années 1970 la ralentissent sans l’arrêter.',
      'Dans les années 1980, le Japon devient la deuxième économie du monde. Après les accords du Plaza (1985), une spéculation effrénée gonfle les prix des actions et des terrains : la « bulle ». L’empereur Shōwa meurt le 7 janvier 1989.',
    ],
    discute: [],
    vocab: [['経済{けいざい}', 'économie'], ['成長{せいちょう}', 'croissance'], ['新幹線{しんかんせん}', 'shinkansen'], ['公害{こうがい}', 'pollution (maladies, nuisances)'], ['輸出{ゆしゅつ}', 'exportation'], ['会社員{かいしゃいん}', 'employé de bureau']],
    sources: ['siary', 'calvet', 'wfr', 'wen'],
  },
  {
    id: 'heisei', partie: 'apres', titre: 'Heisei : crises et catastrophes', ja: '平成{へいせい}', bornes: '1989 – 2019',
    texte: [
      'La bulle éclate au début des années 1990. Commence une longue période de croissance faible et de prix stagnants, les « années perdues » ⟦1⟧. Le Parti libéral-démocrate perd le pouvoir en 1993, puis de nouveau de 2009 à 2012.',
      'L’année 1995 est terrible : le séisme de Kōbe fait plus de 6 000 morts en janvier, et la secte Aum commet un attentat au gaz sarin dans le métro de Tōkyō en mars. La même année, le Premier ministre Murayama présente des excuses officielles pour les souffrances causées par la colonisation et la guerre.',
      'Le 11 mars 2011, un séisme de magnitude 9 et un tsunami, 津波{つなみ}, dévastent le nord-est : près de 20 000 morts et disparus, et l’accident nucléaire de Fukushima. Le pays vieillit, 少子高齢化{しょうしこうれいか} : sa population baisse depuis la fin des années 2000.',
      'L’empereur Akihito abdique le 30 avril 2019, une première depuis deux siècles.',
    ],
    discute: [
      { s: '◇', t: 'On parle de « décennie perdue » (années 1990) ou de « décennies perdues » (jusqu’aux années 2010), selon les auteurs.' },
    ],
    vocab: [['不景気{ふけいき}', 'récession'], ['震災{しんさい}', 'catastrophe sismique'], ['津波{つなみ}', 'tsunami'], ['原発{げんぱつ}', 'centrale nucléaire'], ['少子高齢化{しょうしこうれいか}', 'baisse de la natalité et vieillissement'], ['退位{たいい}', 'abdication']],
    sources: ['siary', 'calvet', 'wfr', 'wen'],
  },
  {
    id: 'reiwa', partie: 'apres', titre: 'Reiwa, l’ère en cours', ja: '令和{れいわ}', bornes: 'depuis le 1er mai 2019',
    texte: [
      'L’empereur Naruhito monte sur le trône le 1er mai 2019. Le nom de l’ère, Reiwa, « belle harmonie », est le premier tiré non d’un classique chinois mais d’un recueil japonais, le Man’yōshū.',
      'La pandémie de covid-19 fait reporter d’un an les Jeux olympiques de Tōkyō, finalement disputés à l’été 2021, presque sans public. L’ancien Premier ministre Abe Shinzō est assassiné en juillet 2022. Fin 2022, le gouvernement annonce un doublement progressif du budget de la défense, rompant avec des décennies de retenue.',
      'Le 1er janvier 2024, un séisme frappe la péninsule de Noto. À l’automne 2025, Takaichi Sanae devient la première femme Première ministre du pays.',
      'Le vieillissement de la population, l’arrivée de travailleurs étrangers et la place du Japon face à la Chine et aux États-Unis comptent parmi les grandes questions du moment. Ce chapitre est arrêté à la date de rédaction.',
    ],
    discute: [],
    vocab: [['令和{れいわ}', 'ère Reiwa'], ['即位{そくい}', 'intronisation'], ['感染症{かんせんしょう}', 'maladie infectieuse'], ['防衛{ぼうえい}', 'défense'], ['人口{じんこう}', 'population'], ['外国人労働者{がいこくじんろうどうしゃ}', 'travailleur étranger']],
    sources: ['wfr', 'wen'],
  },
]);
