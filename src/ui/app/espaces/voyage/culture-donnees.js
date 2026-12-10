// KOTONOHA 2 · données de l'éphéméride (CULTURE), séparées du calcul pour pouvoir être ACTUALISÉES sans toucher au code.
// Ce module est daté (META) ; chaque entrée porte sa source. Reprises de la V1 (app/culture.js) : sources, équinoxes publiées 2026-2028,
// coutumes et fêtes, pleines lunes de mi-automne. Ajouts V2 : les 24 sekki, des jalons historiques, l'ère Reiwa.
//
// Comment actualiser :
//  1. Équinoxes : le calcul (culture-calendrier.js) donne la date par la formule de l'Observatoire astronomique national, valable
//     jusqu'en 2099 ; ajouter l'année à EQUINOXES_PUBLIEES dès que l'Observatoire la publie (février de l'année précédente).
//  2. Coutumes à date variable (节分, 中秋の名月) : ajouter une ligne dans COUTUMES (`annees`) ou dans PLEINES_LUNES.
//  3. Mettre à jour META.misAJour et META.couvertureVerifiee.
export const META = Object.freeze({
  misAJour: '2026-11-29',
  /** Années pour lesquelles toutes les entrées de ce module ont été relues. Au-delà, le calcul des jours fériés reste valable
   *  (jusqu'en 2099) mais les coutumes à date variable peuvent manquer : l'écran le dit. */
  couvertureVerifiee: Object.freeze([2026, 2028]),
  premiereAnneeCalcul: 2020,
  derniereAnneeCalcul: 2099,
});

export const SOURCES = Object.freeze({
  cao: Object.freeze(['Cabinet Office · 国民の祝日について', 'https://www8.cao.go.jp/chosei/shukujitsu/gaiyou.html']),
  nao: Object.freeze(['国立天文台 · 暦要項', 'https://eco.mtk.nao.ac.jp/koyomi/yoko/']),
  naoSekki: Object.freeze(['国立天文台 · 二十四節気', 'https://eco.mtk.nao.ac.jp/koyomi/faq/24sekki.html']),
  wiki: (t) => Object.freeze(['Wikipedia (ja) · ' + t, 'https://ja.wikipedia.org/wiki/' + encodeURIComponent(t)]),
});

/** Équinoxes publiées par l'Observatoire (V1) : année → [printemps, automne] au format « MM-JJ ». */
export const EQUINOXES_PUBLIEES = Object.freeze({ 2026: ['03-20', '09-23'], 2027: ['03-21', '09-23'], 2028: ['03-20', '09-22'] });

/** Pleines lunes de mi-automne (中秋の名月), année → « MM-JJ » (V1). */
export const PLEINES_LUNES = Object.freeze({ 2026: '09-25', 2027: '09-15' });

/**
 * Fêtes et coutumes (年中行事), dates usuelles (V1). `annees` : [première, dernière] année relue pour cette entrée (ligne à date mobile).
 * `j` : japonais avec furigana ; `f` : explication ; `wiki` : titre de l'article source.
 */
export const COUTUMES = Object.freeze([
  { d: '02-03', j: '節分{せつぶん}', f: 'Veille du printemps (立春{りっしゅん}) : on lance des haricots en criant 「鬼{おに}は外{そと}、福{ふく}は内{うち}」.', wiki: '節分', annees: [2026, 2028] },
  { d: '03-03', j: 'ひな祭{まつ}り', f: 'Fête des filles : on expose des poupées (雛人形{ひなにんぎょう}).', wiki: '雛祭り' },
  { d: '05-05', j: '端午{たんご}の節句{せっく}', f: 'Fête des garçons, devenue こどもの日 ; casques et carpes en tissu.', wiki: '端午' },
  { d: '07-07', j: '七夕{たなばた}', f: 'Fête des étoiles : on accroche des vœux écrits sur des bandes de papier (短冊{たんざく}).', wiki: '七夕' },
  { d: '08-13', j: 'お盆{ぼん}（〜16日{にち}）', f: 'On accueille les esprits des ancêtres ; dans certaines régions, en juillet.', wiki: '盆' },
  { d: '11-15', j: '七五三{しちごさん}', f: 'Les enfants de 3, 5 et 7 ans sont conduits au sanctuaire.', wiki: '七五三' },
  { d: '12-31', j: '大晦日{おおみそか}', f: 'Dernier jour de l’année : soba et cloches des temples (除夜{じょや}の鐘{かね}).', wiki: '大晦日' },
]);
export const PLEINE_LUNE = Object.freeze({ j: '中秋{ちゅうしゅう}の名月{めいげつ}', f: 'Pleine lune de mi-automne : on admire la lune (お月見{つきみ}) avec des dango.' });

/**
 * Jours fériés nationaux (国民の祝日), règles de la loi, reprises de la V1. `m` : mois ; `d` : jour, ou { lundi: n } pour le n-ième lundi.
 * `equinoxe` : 'printemps' ou 'automne' (date calculée). Les années 2020 et 2021 ont des déplacements spéciaux (Jeux olympiques), voir
 * culture-calendrier.js.
 */
export const FERIES = Object.freeze([
  { m: 1, d: 1, j: '元日{がんじつ}', f: 'Jour de l’an.' },
  { m: 1, d: { lundi: 2 }, j: '成人{せいじん}の日{ひ}', f: 'Jour de l’entrée dans l’âge adulte : deuxième lundi de janvier ; les communes fêtent les jeunes de 20 ans lors de cérémonies.' },
  { m: 2, d: 11, j: '建国記念{けんこくきねん}の日{ひ}', f: 'Fondation de l’État (date traditionnelle).' },
  { m: 2, d: 23, j: '天皇誕生日{てんのうたんじょうび}', f: 'Anniversaire de l’empereur actuel.' },
  { m: 3, equinoxe: 'printemps', j: '春分{しゅんぶん}の日{ひ}', f: 'Équinoxe de printemps ; période de visite des tombes (お彼岸{ひがん}).' },
  { m: 4, d: 29, j: '昭和{しょうわ}の日{ひ}', f: 'Jour de Shōwa : début de la « Golden Week ».' },
  { m: 5, d: 3, j: '憲法記念日{けんぽうきねんび}', f: 'Anniversaire de la Constitution de 1947.' },
  { m: 5, d: 4, j: 'みどりの日{ひ}', f: 'Jour de la verdure.' },
  { m: 5, d: 5, j: 'こどもの日{ひ}', f: 'Jour des enfants ; on hisse des carpes en tissu (鯉{こい}のぼり).' },
  { m: 7, d: { lundi: 3 }, j: '海{うみ}の日{ひ}', f: 'Jour de la mer.' },
  { m: 8, d: 11, j: '山{やま}の日{ひ}', f: 'Jour de la montagne.' },
  { m: 9, d: { lundi: 3 }, j: '敬老{けいろう}の日{ひ}', f: 'Jour du respect des personnes âgées.' },
  { m: 9, equinoxe: 'automne', j: '秋分{しゅうぶん}の日{ひ}', f: 'Équinoxe d’automne ; on honore les ancêtres.' },
  { m: 10, d: { lundi: 2 }, j: 'スポーツの日{ひ}', f: 'Jour du sport.' },
  { m: 11, d: 3, j: '文化{ぶんか}の日{ひ}', f: 'Jour de la culture.' },
  { m: 11, d: 23, j: '勤労感謝{きんろうかんしゃ}の日{ひ}', f: 'Fête du travail et de la gratitude.' },
]);
export const NOM_FERIE_NATIONAL = Object.freeze({
  kokumin: Object.freeze({ j: '国民{こくみん}の休日{きゅうじつ}', f: 'Jour chômé pris entre deux jours fériés.' }),
  furikae: Object.freeze({ j: '振替休日{ふりかえきゅうじつ}', f: 'Jour de remplacement d’un jour férié tombé un dimanche.' }),
});

/**
 * Les 24 périodes solaires (二十四節気). AJOUT V2 : la V1 n'en avait pas. `d` : date usuelle « MM-JJ », à ±1 jour selon les années (la
 * date exacte est publiée chaque année par l'Observatoire astronomique national) ; les équinoxes sont calculées. À RELIRE par un
 * locuteur avant de s'appuyer sur les traductions.
 */
export const SEKKI = Object.freeze([
  { d: '01-05', j: '小寒', r: 'しょうかん', fr: 'Petit froid', saison: 'hiver' },
  { d: '01-20', j: '大寒', r: 'だいかん', fr: 'Grand froid', saison: 'hiver' },
  { d: '02-04', j: '立春', r: 'りっしゅん', fr: 'Début du printemps', saison: 'printemps' },
  { d: '02-19', j: '雨水', r: 'うすい', fr: 'Eaux de pluie', saison: 'printemps' },
  { d: '03-06', j: '啓蟄', r: 'けいちつ', fr: 'Éveil des insectes', saison: 'printemps' },
  { d: '03-21', j: '春分', r: 'しゅんぶん', fr: 'Équinoxe de printemps', saison: 'printemps', equinoxe: 'printemps' },
  { d: '04-05', j: '清明', r: 'せいめい', fr: 'Pureté et clarté', saison: 'printemps' },
  { d: '04-20', j: '穀雨', r: 'こくう', fr: 'Pluies pour les grains', saison: 'printemps' },
  { d: '05-06', j: '立夏', r: 'りっか', fr: 'Début de l’été', saison: 'été' },
  { d: '05-21', j: '小満', r: 'しょうまん', fr: 'Petite plénitude', saison: 'été' },
  { d: '06-06', j: '芒種', r: 'ぼうしゅ', fr: 'Grains à barbes', saison: 'été' },
  { d: '06-21', j: '夏至', r: 'げし', fr: 'Solstice d’été', saison: 'été' },
  { d: '07-07', j: '小暑', r: 'しょうしょ', fr: 'Petite chaleur', saison: 'été' },
  { d: '07-23', j: '大暑', r: 'たいしょ', fr: 'Grande chaleur', saison: 'été' },
  { d: '08-08', j: '立秋', r: 'りっしゅう', fr: 'Début de l’automne', saison: 'automne' },
  { d: '08-23', j: '処暑', r: 'しょしょ', fr: 'Fin de la chaleur', saison: 'automne' },
  { d: '09-08', j: '白露', r: 'はくろ', fr: 'Rosée blanche', saison: 'automne' },
  { d: '09-23', j: '秋分', r: 'しゅうぶん', fr: 'Équinoxe d’automne', saison: 'automne', equinoxe: 'automne' },
  { d: '10-08', j: '寒露', r: 'かんろ', fr: 'Rosée froide', saison: 'automne' },
  { d: '10-23', j: '霜降', r: 'そうこう', fr: 'Descente du givre', saison: 'automne' },
  { d: '11-07', j: '立冬', r: 'りっとう', fr: 'Début de l’hiver', saison: 'hiver' },
  { d: '11-22', j: '小雪', r: 'しょうせつ', fr: 'Petite neige', saison: 'hiver' },
  { d: '12-07', j: '大雪', r: 'たいせつ', fr: 'Grande neige', saison: 'hiver' },
  { d: '12-22', j: '冬至', r: 'とうじ', fr: 'Solstice d’hiver', saison: 'hiver' },
]);

/**
 * Jalons historiques datés (faits). AJOUT V2 : quelques dates d'histoire du Japon moderne, attestées, avec leur source. Rien n'est une
 * légende ni une tradition ici ; les traditions (date de fondation de l'État, etc.) figurent dans les jours fériés.
 */
export const JALONS = Object.freeze([
  { d: '02-11', an: 1889, f: 'Promulgation de la Constitution de l’empire du Japon (dite constitution Meiji).', src: SOURCES.wiki('大日本帝国憲法') },
  { d: '11-03', an: 1946, f: 'Promulgation de la Constitution du Japon, entrée en vigueur le 3 mai 1947.', src: SOURCES.wiki('日本国憲法') },
  { d: '05-03', an: 1947, f: 'Entrée en vigueur de la Constitution du Japon.', src: SOURCES.wiki('日本国憲法') },
  { d: '08-06', an: 1945, f: 'Bombardement atomique de Hiroshima, première bombe atomique utilisée contre une population ; Nagasaki est frappée le 9 août.', src: SOURCES.wiki('広島市への原子爆弾投下') },
  { d: '08-09', an: 1945, f: 'Bombardement atomique de Nagasaki.', src: SOURCES.wiki('長崎市への原子爆弾投下') },
  { d: '10-01', an: 1964, f: 'Mise en service du Tōkaidō Shinkansen entre Tokyo et Osaka, première ligne à grande vitesse du monde.', src: SOURCES.wiki('東海道新幹線') },
  { d: '03-11', an: 2011, f: 'Séisme et tsunami du Tōhoku (東日本大震災), qui frappent durement la côte nord-est de Honshū.', src: SOURCES.wiki('東日本大震災') },
]);
