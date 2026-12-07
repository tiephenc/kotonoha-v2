// KOTONOHA 2 · ce que lit le lecteur du cinéma de la maison : pour chaque film ou série des carnets, une bande-annonce publiée
// sur YouTube (version originale sous-titrée en français quand on en a trouvé une, sinon la version officielle), un court
// résumé rédigé pour le site et la page Wikipédia de l'œuvre. Relevé du 7 décembre 2026 : une vidéo peut être retirée par
// la chaîne qui l'a publiée ; le lecteur propose alors le résumé et la page Wikipédia.
// `yt` : identifiant de la vidéo ; `version` : ce qu'on entend et lit ; `chaine` : qui l'a publiée.
export const BANDES_ANNONCES = Object.freeze({
  'Mon voisin Totoro': { yt: '92a7Hj0ijLs', version: 'bande-annonce officielle, en anglais', chaine: 'Crunchyroll Store Australia',
    wiki: 'https://fr.wikipedia.org/wiki/Mon_voisin_Totoro',
    resume: 'Satsuki et sa petite sœur Mei s’installent avec leur père à la campagne, pour être près de leur mère hospitalisée. Dans la forêt voisine, elles rencontrent des esprits que les adultes ne voient pas.' },
  'Voyage à Tokyo': { yt: 'tzJl4Hr1zXw', version: 'VOST', chaine: 'Jean Ruissan',
    wiki: 'https://fr.wikipedia.org/wiki/Voyage_%C3%A0_Tokyo',
    resume: 'Un couple âgé quitte Onomichi pour rendre visite à ses enfants, à Tokyo. Trop occupés, ceux-ci les accueillent mal ; seule Noriko, leur belle-fille devenue veuve, prend vraiment soin d’eux.' },
  'Les Délices de Tokyo': { yt: 'SatVc-md5eM', version: 'VOST', chaine: 'Pathé Cinémas',
    wiki: 'https://fr.wikipedia.org/wiki/Les_D%C3%A9lices_de_Tokyo',
    resume: 'Sentarō tient une petite échoppe de dorayaki. Tokue, une vieille dame, lui apprend à préparer une pâte de haricots rouges délicieuse ; la boutique prospère, jusqu’à ce que le passé de Tokue rattrape la clientèle.' },
  'Une affaire de famille': { yt: 'FJAl5VE22UE', version: 'VOSTFR', chaine: 'Arthings',
    wiki: 'https://fr.wikipedia.org/wiki/Une_affaire_de_famille_(film,_2018)',
    resume: 'Une famille modeste de Tokyo vit de petits boulots et de petits larcins. Un soir d’hiver, elle recueille une fillette laissée seule dans le froid.' },
  'Midnight Diner': { yt: 'LUe-qaKDsB0', version: 'bande-annonce officielle de la saison Netflix, en japonais', chaine: 'Netflix Japan',
    wiki: 'https://fr.wikipedia.org/wiki/La_Cantine_de_minuit',
    resume: 'Le « Maître » tient un petit restaurant ouvert de minuit à sept heures du matin. Il prépare ce que les clients lui demandent, et chacun arrive avec son histoire.' },
  'Le Gourmet solitaire': { yt: 'UXODT44KKkg', version: 'premier épisode, mis en ligne par la chaîne qui produit la série', chaine: 'TV TOKYO',
    wiki: 'https://fr.wikipedia.org/wiki/Le_Gourmet_solitaire',
    resume: 'Gorō Inogashira, importateur, entre seul dans de petits restaurants entre deux rendez-vous, commande et savoure, en silence ou presque.' },
  'Chibi Maruko-chan': { yt: 'QgBr3ga1ryQ', version: 'générique officiel', chaine: 'chaîne officielle de la série',
    wiki: 'https://fr.wikipedia.org/wiki/Chibi_Maruko-chan',
    resume: 'Momoko Sakura, dite Maruko, écolière de neuf ans, vit avec ses parents, sa grande sœur et ses grands-parents à Shimizu, dans les années 1970.' },
  'Le Voyage de Chihiro': { yt: '5-cro68n7CE', version: 'VOST', chaine: 'Digital Ciné',
    wiki: 'https://fr.wikipedia.org/wiki/Le_Voyage_de_Chihiro',
    resume: 'En route vers sa nouvelle maison, Chihiro, dix ans, entre avec ses parents dans un monde d’esprits. Ses parents changés en cochons, elle travaille aux bains de la sorcière Yubaba pour les sauver.' },
  'Dans un recoin de ce monde': { yt: 'QZ9WY65MOPE', version: 'VOSTFR', chaine: 'cine-asie.fr',
    wiki: 'https://fr.wikipedia.org/wiki/Dans_un_recoin_de_ce_monde',
    resume: 'Suzu, jeune femme rêveuse de Hiroshima, se marie en 1944 et part vivre à Kure, grand port militaire. La guerre gagne peu à peu son quotidien.' },
  'Your Name': { yt: 'joG0oBJnzVc', version: 'VOST', chaine: 'Eurozoom',
    wiki: 'https://fr.wikipedia.org/wiki/Your_Name',
    resume: 'Mitsuha, lycéenne d’un village de montagne, et Taki, lycéen de Tokyo, échangent leurs corps pendant leur sommeil. Au même moment, une comète approche de la Terre.' },
  'Les Enfants loups, Ame et Yuki': { yt: 'XjUsQj0mHhs', version: 'bande-annonce', chaine: 'Crunchyroll Extras FR',
    wiki: 'https://fr.wikipedia.org/wiki/Les_Enfants_loups,_Ame_et_Yuki',
    resume: 'Hana tombe amoureuse d’un homme-loup. Après sa mort, elle élève seule leurs deux enfants, Ame et Yuki, mi-humains mi-loups, à la campagne.' },
});

/** L'adresse d'intégration de la vidéo (domaine sans cookie de YouTube, lancée après le geste de l'utilisateur). */
export const adresseVideo = (id) => `https://www.youtube-nocookie.com/embed/${encodeURIComponent(id)}?autoplay=1&rel=0&hl=fr&cc_lang_pref=fr`;
/** La page de la vidéo sur YouTube (si l'intégration est refusée par la chaîne). */
export const pageVideo = (id) => `https://www.youtube.com/watch?v=${encodeURIComponent(id)}`;
