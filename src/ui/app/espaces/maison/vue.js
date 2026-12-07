// KOTONOHA 2 · LA MAISON (#/maison, #/maison/<pièce>, #/maison/<pièce>/<coin> ; l'ancienne adresse #/maison/<coin> ouvre le salon).
// Quatre pièces en pixel art animé : le salon, la chambre du Fuji, le jardin (clé de Kyoto) et le toit sur Tokyo (clé de Tokyo).
// La porte d'entrée du salon donne sur le quartier : la rue, le cinéma (les carnets de films en DVD), la bibliothèque (contes,
// fiches, mangas, romans), le musée (les souvenirs en vitrine), la boîte de nuit (en taxi), la gare et l'aéroport. Le train et
// l'avion mènent en escale aux étapes atteintes du voyage (Kamakura, Hakone, Nikkō en train ; les autres en avion).
// L'avatar s'y déplace en point & clic ; les compagnons flânent ; les objets se posent et se déplacent librement (« Aménager »).
// Les coins (garde-robe, étagère, bibliothèque, cinéma, musique, télescope, coffre…) s'ouvrent depuis la pièce ou la liste des
// coins, qui suffit pour tout faire au clavier ou au lecteur d'écran. Les objets s'achètent dans les échoppes du voyage avec les
// 文 (mon) gagnés en étudiant ; certains se gagnent avec les trophées des leçons ou les carnets du coin cinéma. Les objets encore
// à découvrir ne sont pas nommés : on n'en donne que le nombre.
import { h, fr, jaFurigana, melange, NB } from '../../dom.js';
import { hashPour } from '../../routeur.js';
import { momentDe } from '../../art/scene.js';
import { saisonDuMois } from '../../theme.js';
import { svgPixel } from './pixel.js';
import { OBJETS, OBJET, ECHOPPES, TYPES, PIECES, PIECES_MAISON, PIECE_ID, RECOMPENSES, SURFACES, EFFETS, surfaceDe } from './catalogue.js';
import { DESTINATIONS } from './voyages.js';
import { tableauEnquete } from './tableau.js';
import { compagnonDisparu } from './horreur.js';
import { LIEUX_NUITS, REPOS, nuitIciMaintenant, nuitVive, commencerNuit, suiteNuit, finirNuit, nuitEchue } from './nuits.js';
import { lireArchive, chercher, noter, rendezVous, choisirEvenement, oublierArchive, recommencerHistoire, lancerSeance, arreterSeance, panneau as carnetArchives, bizarre, parole, SONS as SONS_ARCHIVES, contenu as texteArchives } from './archives.js';
import { AMBIANCE } from './ambiance.js';
import { meteoDe, LIBELLES as METEO_LIB, DEHORS } from './meteo.js';
import { musiquePour } from './rythmes.js';
import { creerSalle } from './jeux-maison.js';
import { ouvrirBoitier, pochetteEl } from './boitier.js';
import { ouvrirLivre } from './livre.js';
import { mouvementReduit } from '../../../pause-jeux.js';
import { REPLIQUES, SALUTS } from './pnj.js';
import { COMPAGNONS, PEAUX, CHEVEUX } from './avatar.js';
import { SOUVENIRS } from './images.js';
import { GEOMETRIE } from './geometrie.js';
import {
  bourse, debloquesDe, possedes, piecesOuvertes, avatarDe, imageDe, imageObjet, posesDe, poser, ranger, compagnonsDe, placerCompagnon, nomCompagnon, nommerCompagnon, nettoyerNom,
  sujetAvatar, reglerPref, AUCUN, reinitialiserMaison,
} from './etat.js';
import { creerScene } from './moteur.js';
import { sauvegardeAutoSiBesoin } from '../../../../app/sauvegarde-auto.js';
import { telescope } from './telescope.js';
import { porteMonnaieEl, montant } from './echoppe.js';
import { etatVoyage, LIEU } from '../voyage/voyage-journal.js';
import { creerRadio, DISQUES, DISQUE_PAR_DEFAUT } from './radio.js';

/** Coins de la maison. `piece` : la pièce où se trouve le meuble (on y va quand on ouvre le coin depuis la liste). */
const COINS = Object.freeze([
  { id: 'garde-robe', titre: 'Garde-robe' },
  { id: 'amenager', titre: 'Aménager' },
  { id: 'compagnons', titre: 'Compagnons' },
  { id: 'etagere', titre: 'Étagère aux souvenirs', piece: 'salon' },
  { id: 'bibliotheque', titre: 'Bibliothèque', piece: 'bibliotheque' },
  { id: 'cinema', titre: 'Cinéma', piece: 'cinema' },
  { id: 'departs', titre: 'Départs', piece: 'gare' },
  { id: 'musique', titre: 'Musique' },
  { id: 'telescope', titre: 'Télescope', piece: 'toit' },
  { id: 'vue', titre: 'Ce lieu' },
  { id: 'coffre', titre: 'Coffre aux trésors', piece: 'salon' },
  { id: 'jouer', titre: 'Jouer' },
  { id: 'carnet', titre: 'Carnet' },
  { id: 'autour', titre: 'Autour de vous' },
  { id: 'options', titre: 'Options' },
]);
/** Les fenêtres à onglets de l'interface du jeu : le sac (inventaire) et les options. */
const ONGLETS = Object.freeze({
  sac: [['garde-robe', 'Tenues'], ['amenager', 'Objets'], ['compagnons', 'Compagnons'], ['coffre', 'Trésors']],
  options: [['options', 'Réglages'], ['musique', 'Musique']],
});
const FENETRE_DE = Object.fromEntries(Object.entries(ONGLETS).flatMap(([f, l]) => l.map(([c]) => [c, f])));
/** Mots japonais affichés pour chaque transport. */
const TRANSPORT = Object.freeze({ train: '電車{でんしゃ}', avion: '飛行機{ひこうき}' });
const COIN = Object.fromEntries(COINS.map((c) => [c.id, c]));
const PARTIES = [['tenue', 'Tenue'], ['coiffure', 'Coiffure'], ['coiffe', 'Coiffe'], ['accessoire', 'Accessoire']];
const SANS = { coiffe: 'Sans coiffe', accessoire: 'Sans accessoire' };
const LUMINEUX = new Set(['chochin', 'isaribi']);
const villeDe = (o) => (o.ville && LIEU[o.ville] ? LIEU[o.ville].name : '');
const pluriel = (n, un, plusieurs = `${un}s`) => `${n}${NB}${n > 1 ? plusieurs : un}`;

/** La vue depuis chaque pièce : quelques lignes et les mots japonais. */
const VUES = Object.freeze({
  salon: { titre: 'Par la fenêtre du salon', texte: ['Le shōji s’ouvre sur les collines. La lumière suit l’heure du site, et le paysage la saison : pétales au printemps, feuilles rouges en automne, neige en hiver.'],
    mots: [['障子{しょうじ}', 'cloison de papier coulissante'], ['窓{まど}', 'fenêtre'], ['季節{きせつ}', 'saison']] },
  chambre: { titre: 'Le Fuji depuis la chambre', texte: ['Par temps calme, le Fuji se reflète dans le lac : on appelle ce reflet 逆{さか}さ富士{ふじ}, « le Fuji à l’envers ». Sur la colline, une pagode à cinq toits.', 'La calotte de neige du Fuji grandit en hiver et fond presque entièrement en été.'],
    mots: [['富士山{ふじさん}', 'le mont Fuji'], ['湖{みずうみ}', 'lac'], ['五重塔{ごじゅうのとう}', 'pagode à cinq étages'], ['雪{ゆき}', 'neige']] },
  jardin: { titre: 'Le jardin', texte: ['Le bambou du 鹿威{ししおど}し se remplit d’eau, bascule et claque contre la pierre : autrefois, ce bruit éloignait les animaux. Les carpes du bassin viennent quand on touche l’eau.'],
    mots: [['鹿威{ししおど}し', 'bambou basculant'], ['錦鯉{にしきごい}', 'carpe koï'], ['灯籠{とうろう}', 'lanterne de pierre'], ['縁側{えんがわ}', 'véranda de bois']] },
  toit: { titre: 'Tokyo depuis le toit', texte: ['Au loin, la tour de Tokyo et la Skytree ; le soir, les fenêtres s’allument et les enseignes clignotent. Par temps clair, le Fuji se devine à l’ouest.'],
    mots: [['屋上{おくじょう}', 'toit-terrasse'], ['夜景{やけい}', 'paysage de nuit'], ['自動販売機{じどうはんばいき}', 'distributeur automatique'], ['望遠鏡{ぼうえんきょう}', 'télescope']] },
  rue: { titre: 'La rue du quartier', texte: ['Une rue calme de quartier : des poteaux électriques et leurs fils, un distributeur où dort un chat, une bande podotactile jaune sur le trottoir. Le cinéma, la bibliothèque et le musée se suivent ; au bout, l’escalier de la gare et la station de taxis.'],
    mots: [['近所{きんじょ}', 'voisinage, quartier'], ['電柱{でんちゅう}', 'poteau électrique'], ['駅{えき}', 'gare'], ['タクシー乗{の}り場{ば}', 'station de taxis']] },
  cinema: { titre: 'Le cinéma du quartier', texte: ['Une petite salle à l’ancienne : rideaux rouges, projecteur qui ronronne, pop-corn à l’entrée. Le présentoir se remplit d’un DVD par film ou série des carnets que vous possédez.'],
    mots: [['映画館{えいがかん}', 'cinéma (la salle)'], ['映画{えいが}', 'film'], ['字幕{じまく}', 'sous-titres'], ['吹{ふ}き替{か}え', 'doublage']] },
  bibliotheque: { titre: 'La bibliothèque', texte: ['Des rayonnages jusqu’au plafond, des lampes vertes sur la table de lecture. Les contes et les fiches culture sont à gauche, les mangas et les romans des carnets à droite.'],
    mots: [['図書館{としょかん}', 'bibliothèque'], ['本{ほん}', 'livre'], ['漫画{まんが}', 'manga'], ['小説{しょうせつ}', 'roman']] },
  musee: { titre: 'Le musée', texte: ['Trois œuvres originales : un paysage à l’encre, une grue sur fond d’or, une étoffe aux vagues. En dessous, les vitrines accueillent les souvenirs rapportés du voyage.'],
    mots: [['美術館{びじゅつかん}', 'musée d’art'], ['水墨画{すいぼくが}', 'peinture à l’encre'], ['鶴{つる}', 'grue (oiseau)'], ['青海波{せいがいは}', 'motif de vagues']] },
  gare: { titre: 'La gare', texte: ['Le train de banlieue attend à quai. Le tableau des départs affiche les lignes ouvertes : Kamakura, Hakone et Nikkō dès que vous les avez atteintes en voyage, et la navette de l’aéroport.'],
    mots: [['電車{でんしゃ}', 'train'], ['ホーム', 'quai'], ['切符{きっぷ}', 'billet'], ['出発{しゅっぱつ}', 'départ']] },
  aeroport: { titre: 'L’aéroport', texte: ['Derrière la baie vitrée, les avions roulent vers la piste. Le tableau des vols annonce les étapes lointaines du voyage que vous avez atteintes.'],
    mots: [['空港{くうこう}', 'aéroport'], ['飛行機{ひこうき}', 'avion'], ['搭乗口{とうじょうぐち}', 'porte d’embarquement'], ['便{びん}', 'vol']] },
  foret: { titre: 'Le temple de la forêt', texte: ['Au bout de la ligne du bus de montagne, un vieux temple bouddhique dort sous les cèdres. Une allée de dalles moussues y mène, entre deux lanternes de pierre. À gauche, le clocher et sa grosse cloche de bronze ; à droite, le bassin d’ablutions, trois petits jizō et le grand cèdre, si vieux qu’on l’a ceint, comme aux sanctuaires voisins, d’une corde de paille.', 'Le matin, la brume traîne au ras de la mousse et la lumière tombe en rayons entre les troncs ; le soir, on allume les lanternes. Derrière le grand cèdre, un sentier mène à l’onsen.'],
    mots: [['お寺{てら}', 'temple bouddhique'], ['杉{すぎ}', 'cèdre du Japon'], ['苔{こけ}', 'mousse'], ['鐘{かね}', 'cloche'], ['絵馬{えま}', 'ex-voto de bois'], ['おみくじ', 'oracle tiré au sort']] },
  onsen: { titre: 'L’onsen du temple', texte: ['Un bain en plein air, 露天風呂{ろてんぶろ}, au milieu des rochers, sous un érable qui rougit à l’automne. La source chaude coule d’un bambou ; un singe des neiges vient souvent s’y prélasser.', 'On se lave avant d’entrer dans l’eau, on n’y trempe pas la petite serviette, et l’on boit un lait au café en sortant.'],
    mots: [['温泉{おんせん}', 'source chaude, bain thermal'], ['露天風呂{ろてんぶろ}', 'bain en plein air'], ['湯気{ゆげ}', 'vapeur'], ['紅葉{もみじ}', 'érable, feuillage rouge d’automne'], ['猿{さる}', 'singe']] },
  port: { titre: 'Le port du cap', texte: ['À vélo par la route du bord de mer, on arrive au petit port du cap : un quai, des casiers et des filets, un bateau de pêche aux fanions colorés, une longue jetée de pierre. Sur la falaise, le phare blanc et la maison du gardien.', 'La nuit, le feu du phare balaie la mer ; au pied de la jetée, il y a un petit autel de bois.'],
    mots: [['港{みなと}', 'port'], ['灯台{とうだい}', 'phare'], ['漁師{りょうし}', 'pêcheur'], ['防波堤{ぼうはてい}', 'jetée, brise-lames'], ['自転車{じてんしゃ}', 'vélo']] },
  club: { titre: 'La boîte de nuit', texte: ['On y vient en taxi. Sur la piste, les dalles s’allument au rythme de la musique, la boule à facettes tourne et le DJ enchaîne les disques. Au bar, on ne sert que des boissons sans alcool.'],
    mots: [['クラブ', 'boîte de nuit'], ['踊{おど}る', 'danser'], ['音楽{おんがく}', 'musique'], ['夜{よる}', 'nuit']] },
});
const BOISSONS =[['お茶', 'un thé vert'], ['缶コーヒー', 'un café en canette'], ['ラムネ', 'une limonade à bille'], ['コーンスープ', 'une soupe de maïs bien chaude']];
const COCKTAILS = [['ジンジャーエール', 'un ginger ale'], ['ゆずソーダ', 'un soda au yuzu'], ['メロンソーダ', 'un soda au melon'], ['ウーロン茶', 'un thé oolong glacé']];
const TABLEAUX = Object.freeze({
  'tableau-encre': 'Paysage à l’encre (水墨画) : quelques traits suffisent pour les montagnes ; la brume fait le reste.',
  'tableau-grue': 'Grue sur fond d’or : la grue (鶴) est un symbole de longue vie.',
  'tableau-vagues': 'Étoffe aux vagues : le motif seigaiha (青海波), « vagues de la mer bleue », souhaite une paix qui dure.',
});
const hasard = (l) => l[Math.floor(Math.random() * l.length)];
const OMIKUJI = [['大吉', 'grande chance', 'Ce que vous révisez aujourd’hui restera.'], ['中吉', 'chance moyenne', 'Un petit pas chaque jour vaut mieux qu’un grand bond.'],
  ['小吉', 'petite chance', 'Relisez vos erreurs : elles vous mènent loin.'], ['吉', 'chance', 'Un mot nouveau vous attend au détour d’une page.'], ['末吉', 'chance à venir', 'Patience : la récompense viendra plus tard.']];
/** Le moment où l'on a sonné la cloche du temple (horloge de la page) ; les sons de la nature, coupés ou non. */
let CLOCHE = 0;
/** Le temple et son onsen se touchent : on passe de l'un à l'autre à pied. */
const ZONE_TEMPLE = new Set(['foret', 'onsen']);

// ——— Musique : elle continue d'une pièce à l'autre, et s'arrête quand on quitte la maison ———
const SON = { radio: null, disque: DISQUE_PAR_DEFAUT };
/** Le volume de la musique (0 à 1), gardé sur l'appareil. */
const CLE_VOLUME_MUSIQUE = 'kotonoha.musique.volume', CLE_AUTO = 'kotonoha.musique.auto';
/** La radio choisit-elle la musique selon le lieu et l'heure ? (oui par défaut ; choisir un disque la met en mode manuel) */
SON.auto = (() => { try { return localStorage.getItem(CLE_AUTO) !== 'non'; } catch { return true; } })();
function reglerAuto(oui) { SON.auto = !!oui; try { localStorage.setItem(CLE_AUTO, oui ? 'oui' : 'non'); } catch { /* gardé pour la session */ } }
let VOLUME_MUSIQUE = (() => { try { const v = Number(localStorage.getItem(CLE_VOLUME_MUSIQUE)); return localStorage.getItem(CLE_VOLUME_MUSIQUE) !== null && Number.isFinite(v) ? Math.min(1, Math.max(0, v)) : 0.8; } catch { return 0.8; } })();
function reglerVolumeMusique(v) {
  VOLUME_MUSIQUE = Math.min(1, Math.max(0, Number(v) || 0)); SON.radio?.volume(VOLUME_MUSIQUE);
  try { localStorage.setItem(CLE_VOLUME_MUSIQUE, String(VOLUME_MUSIQUE)); } catch { /* gardé pour la session */ }
}
const musiqueJoue = () => !!SON.radio?.joue();
function lancerMusique(disque = SON.disque) {
  SON.disque = disque;
  if (!SON.radio) SON.radio = creerRadio();
  SON.radio.volume(VOLUME_MUSIQUE);
  const ok = SON.radio.lancer(disque); AMBIANCE.attenuer(ok); return ok;
}
const arreterMusique = () => { SON.radio?.arreter(); AMBIANCE.attenuer(false); };
/** La musique d'un jeu de la maison pendant la partie ; à la fin (null), la radio reprend comme avant (ou se tait). */
function musiqueJeu(disque) {
  if (disque) {
    if (!SON.jeu) SON.avantJeu = { joue: musiqueJoue(), disque: SON.disque };
    SON.jeu = disque; lancerMusique(disque);
  } else if (SON.jeu) {
    const avant = SON.avantJeu; SON.jeu = null; SON.avantJeu = null;
    if (avant?.joue) lancerMusique(avant.disque); else arreterMusique();
  }
}
let LANTERNE = true;
/** L'escale en cours ({ lieu, par : 'train' | 'avion' }), le temps de la visite ; null hors escale. */
let ESCALE = null;

/** Plein écran de la pièce : l'API Fullscreen quand elle existe, sinon (iPhone) une figure fixée sur tout l'écran. */
const pleinEcranNatif = (el) => el.requestFullscreen ?? el.webkitRequestFullscreen;
const elementPlein = () => document.fullscreenElement ?? document.webkitFullscreenElement ?? null;

export function vue(ctx, r) {
  const args = r?.args ?? [];
  let piece = PIECE_ID[args[0]] ? args[0] : 'salon';
  const coinDemande = PIECE_ID[args[0]] ? args[1] : args[0];
  // `coin` : la fenêtre ouverte par-dessus la scène (null : aucune) ; une adresse avec un coin l'ouvre à l'arrivée
  let coin = COIN[coinDemande] ? coinDemande : null, ongletSac = 'garde-robe';
  let amenager = false, selection = null, vivant = true, tel = null, salle = null, fermerB3 = null, razDemandee = false, histDemandee = false;
  const maintenant = () => (ctx.maintenant ? ctx.maintenant() : Date.now());
  const racine = h('div', { class: 'vue vue-maison' });
  const panneau = h('section', { class: 'mai-panneau' });
  const bourseEl = h('div', { class: 'mai-bourse' });
  const annonce = h('p', { class: 'mai-annonce', role: 'status' });
  // la bulle de dialogue, sur l'image : on la touche pour la fermer ; le lecteur d'écran lit `annonce`
  const annoncePlein = h('p', { class: 'mai-dialogue', 'aria-hidden': 'true', hidden: true, on: { click: () => { annoncePlein.hidden = true; } } });
  // une nuit du carnet, sur l'image : son texte et ses choix (nuits.js)
  const evtEl = h('section', { class: 'mai-evt', hidden: true, 'aria-label': 'Évènement' });
  let minuteurBulle = 0;
  let s = null;

  const momentPiece = () => { const m = momentDe(maintenant()).moment, nuit = document.documentElement.dataset.theme === 'nuit'; return nuit ? (m === 'soir' ? 'soir' : 'nuit') : m === 'nuit' ? 'soir' : m; };
  const meteoPiece = () => meteoDe(maintenant(), saisonPiece(), document.documentElement.dataset.meteo || null);
  const saisonPiece = () => document.documentElement.dataset.saison || saisonDuMois(new Date(maintenant()).getMonth() + 1);

  function etat() {
    const b = bourse(ctx), debloques = debloquesDe(ctx, b.achats), miens = possedes(b.achats, debloques), ouvertes = piecesOuvertes(b.achats);
    const a = avatarDe(ctx, b.achats, debloques);
    let etapes = new Set();
    try { etapes = new Set(etatVoyage(ctx).atteintes.map((e) => e.lieu.id)); } catch { /* voyage indisponible : aucune échoppe ouverte */ }
    const ids = new Set(miens.map((o) => o.id));
    return { b, a, miens, ids, debloques, ouvertes, etapes, arch: lireArchive(ctx.journal), poses: posesDe(ctx, miens, ouvertes), comp: compagnonsDe(ctx, miens, ouvertes), a_moi: (o) => ids.has(o.id) };
  }
  s = etat();
  if (!s.ouvertes.includes(piece) || (piece === 'escale' && !ESCALE)) piece = 'salon';
  if ((coin === 'telescope' && !s.ouvertes.includes('toit')) || (coin === 'carnet' && !s.arch.actif)) coin = null;

  /** Destinations du train et de l'avion, ouvertes quand l'étape du voyage est atteinte. */
  const destinations = (par) => Object.entries(DESTINATIONS).filter(([, d]) => d.par === par).map(([id, d]) => ({ id, ...d, lieu: LIEU[id], ouverte: s.etapes.has(id) }));
  const carnetsDe = (rayon) => OBJETS.filter((o) => o.type === 'recos' && o.rayon === rayon);

  function lireScene() {
    const objets = [];
    for (const [id, p] of s.poses) {
      if (p.piece !== piece) continue;
      const o = OBJET[id];
      objets.push({ id, nom: o.nom, img: imageObjet(o), x: p.x, y: p.y, surface: surfaceDe(o), e: id === 'deco-table' ? 3 : 2,
        effet: EFFETS[o.cle] ?? null, lumineux: LUMINEUX.has(o.cle), action: id === 'deco-table' ? 'jouer' : null });
    }
    return {
      piece, nomPiece: PIECE_ID[piece].nom, moment: momentPiece(), saison: saisonPiece(), meteo: meteoPiece(), avatar: imageDe(s.a),
      compagnons: [...s.comp].filter(([id, p]) => p === piece && id !== compagnonDisparu(s.arch, [...s.comp.keys()])).map(([id]) => ({ id, nom: nomCompagnon(ctx, OBJET[id]), img: COMPAGNONS[OBJET[id].cle] })),
      objets, souvenirs: s.miens.filter((o) => o.type === 'souvenir').map((o) => SOUVENIRS[o.cle]),
      livres: s.miens.filter((o) => o.type === 'histoire' || o.type === 'fiche').length, carnets: s.miens.filter((o) => o.type === 'recos').length,
      musique: musiqueJoue(), lanterne: LANTERNE, amenager, selection, ouvertes: s.ouvertes,
      // quartier : un DVD par œuvre des carnets du cinéma ; un livre par conte, fiche ou œuvre des carnets de la bibliothèque
      dvd: carnetsDe('cinema').filter((o) => s.a_moi(o)).reduce((n, o) => n + o.recos.length, 0),
      lectures: s.miens.filter((o) => o.type === 'histoire' || o.type === 'fiche').length + carnetsDe('bibliotheque').filter((o) => s.a_moi(o)).reduce((n, o) => n + o.recos.length, 0),
      escale: ESCALE, cloche: CLOCHE,
      retour: ESCALE?.par === 'avion' ? { vers: 'aeroport', entree: 'embarquement', sens: 'avion' } : { vers: 'gare', entree: 'train', sens: 'train' },
      departs: [...destinations('train').filter((d) => d.ouverte).map((d) => d.tableau), 'AIRPORT'],
      archive: s.arch.actif ? s.arch : null,
      vols: [...new Set(destinations('avion').filter((d) => d.ouverte).map((d) => d.tableau))],
    };
  }
  const dire = (texte) => {
    annonce.textContent = ''; annonce.textContent = fr(texte); annoncePlein.textContent = annonce.textContent; annoncePlein.hidden = !texte;
    clearTimeout(minuteurBulle); minuteurBulle = setTimeout(() => { annoncePlein.hidden = true; }, 4000 + annonce.textContent.length * 45);
  };
  const scene = creerScene({
    lire: lireScene,
    surCoin: (c, m) => { if (m && secret(m)) return; ouvrir(c); },
    surAction: (action, cible) => { if (action !== 'indice' && secret(cible)) return; agir(action, cible); },
    surPose: (id, x, y) => enregistrer(() => poser(ctx, OBJET[id], piece, x, y), `${OBJET[id].nom} : déplacé.`),
    surSelection: (id) => { selection = id; rendre(); },
    surAnnonce: dire,
    surPassage: (vers, m, p) => { AMBIANCE.passage(m, p?.sens); changerPiece(vers, null, true); },
    surPas: (x) => AMBIANCE.pas(piece, x),
  });

  function agir(action, cible) {
    switch (action) {
      case 'jouer': ouvrir('jouer'); break;
      case 'toboggan': dire('Le bas du toboggan, qui descend du toit en tourbillonnant. Pour remonter, il faut repasser par la maison.'); break;
      case 'musique':
        if (musiqueJoue()) { arreterMusique(); dire('La musique s’arrête.'); }
        else dire(lancerMusique(SON.auto ? disqueIci() : SON.disque) ? `Musique : ${DISQUES[SON.disque].nom}.` : 'Le son n’est pas disponible sur cet appareil.');
        scene.maj(); if (coin === 'musique') rendre();
        break;
      case 'futon': AMBIANCE.effet('futon'); proposerSommeil(etrange('futon')); break;
      case 'koi': AMBIANCE.effet('koi'); dire(etrange('koi') ?? 'Des ronds dans l’eau : les carpes approchent.'); break;
      case 'lanterne': AMBIANCE.effet('lanterne'); LANTERNE = !LANTERNE; dire(LANTERNE ? 'La lanterne de pierre s’allume.' : 'La lanterne de pierre s’éteint.'); scene.maj(); break;
      case 'distributeur': AMBIANCE.effet('distributeur'); { const [ja, fr2] = hasard(BOISSONS); dire(etrange('distributeur') ?? `Gatan ! Le distributeur fait tomber ${fr2} (${ja}).`); break; }
      case 'ferme': {
        const p = PIECES.find((x) => x.id === cible?.passage?.vers), cle = p && OBJET[p.cle];
        const ville = cle ? villeDe(cle) : '';
        dire(cle ? `C’est fermé à clé : il faut la ${cle.nom.toLowerCase()}${ville ? `, en vente à l’échoppe ${/^[aeiouyéèêôœ]/i.test(ville) ? 'd’' : 'de '}${ville}` : ''}.` : 'C’est fermé à clé.');
        break;
      }
      case 'citerne': dire('Le vieux château d’eau du toit ronronne doucement.'); break;
      case 'depart': ouvrir('departs'); break;
      case 'popcorn': AMBIANCE.effet('popcorn'); dire(etrange('popcorn') ?? 'Le pop-corn crépite dans sa cuve : ポップコーン, salé ou caramel.'); break;
      case 'indice': fouille(cible); break;
      case 'lecture': AMBIANCE.effet('page'); dire('Une place libre à la table de lecture, sous la lampe verte.'); ouvrir('bibliotheque'); break;
      case 'tableau': dire(TABLEAUX[cible?.id] ?? 'Une œuvre du musée.'); break;
      case 'dj':
        if (musiqueJoue() && SON.disque === 'club') { arreterMusique(); dire('Le DJ coupe le son : la piste reprend son souffle.'); }
        else dire(lancerMusique('club') ? `Le DJ lance un disque : ${DISQUES.club.nom}.` : 'Le son n’est pas disponible sur cet appareil.');
        scene.maj(); if (coin === 'musique') rendre();
        break;
      case 'bar': AMBIANCE.effet('verre'); { const [ja, fr2] = hasard(COCKTAILS); dire(`Au bar, sans alcool : ${fr2} (${ja}).`); break; }
      // ——— excursions ———
      case 'cloche':
        CLOCHE = performance.now(); majAmbiance(); AMBIANCE.cloche();
        dire(etrange('cloche') ?? 'Vous tirez la corde, la poutre part : la grosse cloche, 梵鐘 (bonshō), résonne longtemps sous les cèdres.');
        break;
      case 'priere': AMBIANCE.effet('piece'); dire('Vous déposez une pièce dans le tronc, vous joignez les mains (合掌, gasshō) et vous inclinez la tête. Au temple, on prie en silence.'); break;
      case 'chozuya': AMBIANCE.effet('eau'); dire('Au bassin d’ablutions (手水舎, chōzuya) : la louche dans la main droite, on rince la main gauche ; on change de main, on rince la droite ; puis on verse un peu d’eau dans la paume gauche pour se rincer la bouche, sans toucher la louche.'); break;
      case 'omikuji': AMBIANCE.effet('omikuji'); { const [ja, sens, conseil] = hasard(OMIKUJI); dire(etrange('omikuji') ?? `Vous tirez un oracle (おみくじ, omikuji) : ${ja}, « ${sens} ». ${conseil}`); break; }
      case 'jizo': dire('Trois petits jizō moussus, un bavoir rouge au cou, veillent sur les voyageurs et les enfants. Leurs moulinets tournent au vent.'); break;
      case 'cerf': dire('La biche lève la tête, vous regarde un long moment, puis se remet à brouter. Autour des vieux temples, les cerfs (鹿, shika) sont chez eux.'); break;
      case 'saru': dire('Le singe ouvre un œil, puis le referme. Il ne partagera pas son bain.'); break;
      case 'bain': AMBIANCE.effet('bain'); dire(etrange('bain') ?? 'Vous vous lavez d’abord, puis vous entrez doucement dans l’eau chaude. 気持ちいい (kimochi ii) : « que c’est bon ». La vapeur monte vers l’érable.'); break;
      case 'lait': AMBIANCE.effet('verre'); dire(etrange('lait') ?? 'Une bouteille de lait au café (コーヒー牛乳, kōhī gyūnyū), bien fraîche : on la boit d’un trait, la main sur la hanche. C’est la tradition, après le bain.'); break;
      case 'chat': dire(nuitIci() ? 'Le chat dort sur les casiers, roulé en boule, au clair de lune.' : 'Le chat des casiers s’étire, bâille, et se rendort au soleil.'); break;
      case 'phare': AMBIANCE.effet('corne'); dire('Le phare du cap, 灯台 (tōdai). Toute la nuit, son feu tourne pour guider les bateaux.'); break;
      case 'bateau': AMBIANCE.effet('coque'); dire('Un petit bateau de pêche ; ses fanions claquent au vent. Entre pêcheurs, on se souhaite 大漁 (tairyō), une belle pêche.'); break;
      case 'pnj': parler(cible?.id); break;
      default: break;
    }
  }

  const nuitIci = () => ['soir', 'nuit'].includes(momentPiece());
  /** La musique du lieu et du moment (mode automatique de la radio). */
  const disqueIci = () => musiquePour(piece, momentPiece(), saisonPiece());
  /** En mode automatique, la musique suit le lieu : le disque change à la fin de la mesure. */
  function suivreLieu() {
    if (!SON.auto || SON.jeu || !musiqueJoue()) return;
    const d = disqueIci();
    if (d !== SON.disque) { SON.disque = d; SON.radio.changer(d); }
  }
  /** Un habitant parle : sa réplique ordinaire, ou autre chose quand on cherche. */
  function parler(id) {
    const qui = id === 'obaasan' || id === 'moine' || id === 'pecheur' || id === 'vieux' ? id : null;
    if (!qui) return;
    const autre = parole(s.arch, qui, nuitIci());
    if (autre) clochette();
    dire(melangeTexte(autre ?? `${SALUTS[momentPiece()] ?? ''} ${hasard(REPLIQUES[qui])}`));
  }
  /** L'ambiance sonore du lieu (ville, maison, gare, forêt…), si on ne l'a pas coupée ; plus basse quand la musique joue. */
  function majAmbiance() {
    AMBIANCE.attenuer(musiqueJoue());
    if (vivant && AMBIANCE.reglage().actif) AMBIANCE.lancer(piece, { moment: momentPiece(), saison: saisonPiece(), meteo: meteoPiece(), dehors: DEHORS.has(piece) });
    else AMBIANCE.arreter();
    majBoutonSons();
  }
  function majBoutonSons() {
    const { actif, volume } = AMBIANCE.reglage();
    sons.textContent = actif ? 'Couper les sons d’ambiance' : 'Sons d’ambiance';
    sons.setAttribute('aria-pressed', actif ? 'true' : 'false');
    volumeSons.value = String(Math.round(volume * 100)); volumeSons.disabled = !actif;
    volumeMusique.value = String(Math.round(VOLUME_MUSIQUE * 100));
  }
  /** Un indice, un évènement, une chose étrange : une clochette de cérémonie, à peine. */
  const clochette = () => AMBIANCE.effet('rituel');
  const etrange = (action) => { const t = bizarre(s.arch, action, nuitIci()); if (!t) return null; clochette(); return melangeTexte(t); };
  const melangeTexte = (t) => t.replace(/{[^}]*}/g, '');
  /* ——— l'enquête du carnet : chaque geste peut faire trouver un papier, à son heure, par son temps ——— */
  const ici = () => ({ piece, moment: momentPiece(), meteo: meteoPiece(), lanterne: LANTERNE, escale: ESCALE?.lieu ?? null });
  const PRESSENTIS = new Set(), SIGNALES = new Set();
  /** Le rappel d'un rendez-vous qui s'ouvre : dit une fois (il reste écrit dans le carnet). */
  function pressentir(i, delai = 0) {
    if (PRESSENTIS.has(i)) return; PRESSENTIS.add(i);
    setTimeout(() => { if (vivant && !nuitVive()) { clochette(); dire(melangeTexte(texteArchives().evenements[i].rappel)); } }, delai);
  }
  /** Après une note : un chapitre qui s'ouvre, un rendez-vous qui se dessine. */
  function suivre(avant, chAvant, delai = 5200) {
    s = etat();
    const nouveau = s.arch.ch > chAvant;
    if (nouveau) setTimeout(() => { if (vivant) dire(`Votre carnet s’ouvre sur un nouveau chapitre : ${texteArchives().chapitres[s.arch.ch].titre}.`); }, delai - 1800);
    const neufs = rendezVous(s.arch).filter((i) => !avant.has(i));
    if (neufs.length) pressentir(neufs[0], delai + (nouveau ? 4500 : 0));
  }
  /** Un papier trouvé : dit, noté dans le carnet. */
  function trouver(r) {
    clochette(); dire(melangeTexte(r.texte));
    const avant = new Set(rendezVous(s.arch)), chAvant = s.arch.ch;
    noter(ctx, s.arch, r.n).then((ok) => {
      if (!ok || !vivant) return;
      rendre();
      if (nuitIci()) SONS_ARCHIVES.cigales();
      suivre(avant, chAvant);
      setTimeout(verifierNuit, 2500);
    });
  }
  /** Un geste ordinaire (un meuble, un habitant, le paysage) peut faire trouver un papier ; true : le geste est pris. */
  function secret(m) {
    if (!m?.id) return false;
    const r = chercher(s.arch, m.id, ici());
    if (!r) return false;
    if (r.nouveau) { trouver(r); return true; }
    const cle = `${piece}:${m.id}`;
    if (r.attente && s.arch.actif && !SIGNALES.has(cle)) { SIGNALES.add(cle); setTimeout(() => { if (vivant) dire(melangeTexte(r.texte)); }, 3400); }
    return false;
  }
  /** Une cachette du décor : un vieux papier, ou rien (pas encore, ou plus rien). */
  function fouille(m) {
    const r = chercher(s.arch, m?.id, ici());
    if (!r) { dire('Vous regardez de plus près. Rien ne retient votre attention.'); return; }
    if (r.nouveau) trouver(r); else dire(melangeTexte(r.texte));
  }

  /* ——— voyages : le train et l'avion mènent en escale ; la navette relie la gare et l'aéroport ——— */
  function voyager(id) {
    const d = DESTINATIONS[id];
    if (!d || !s.etapes.has(id) || scene.sonde?.().trajet) return;
    fermerFenetre();
    ESCALE = { lieu: id, par: d.par };
    const depart = d.par === 'train' ? ['gare', 'train'] : ['aeroport', 'embarquement'];
    dire(`${d.par === 'train' ? 'En train' : 'En avion'} pour ${LIEU[id].name}.`);
    if (piece === depart[0] && scene.partir(depart[1], { vers: 'escale', entree: 'retour', sens: d.par })) return;
    changerPiece('escale', d.par);
  }
  function navette() {
    fermerFenetre();
    if (piece === 'gare' && scene.partir('train', { vers: 'aeroport', entree: 'navette', sens: 'train' })) return;
    changerPiece('aeroport', 'train');
  }

  const sons = h('button', { type: 'button', class: 'btn btn-secondaire mai-sons-btn', 'data-action': 'sons-ambiance', 'aria-pressed': 'true',
    on: { click: () => { const actif = !AMBIANCE.reglage().actif; AMBIANCE.regler({ actif }); majAmbiance(); dire(actif ? 'Les sons d’ambiance reprennent.' : 'Les sons d’ambiance sont coupés.'); } } }, 'Couper les sons d’ambiance');
  const volumeMusique = h('input', { type: 'range', min: '0', max: '100', step: '5', id: 'mai-volume-musique', 'data-action': 'volume-musique',
    on: { input: (e) => reglerVolumeMusique(Number(e.target.value) / 100) } });
  const volumeSons = h('input', { type: 'range', min: '0', max: '100', step: '5', id: 'mai-volume-sons', 'data-action': 'volume-ambiance',
    on: { input: (e) => AMBIANCE.regler({ volume: Number(e.target.value) / 100 }) } });
  /* ——— plein écran ——— */
  /** Un bouton de l'interface du jeu : un signe, et un libellé (masqué à l'œil sur petit écran, toujours lu). */
  const boutonJeu = (props, signe, texte) => h('button', { type: 'button', class: 'mai-jeu-btn', ...props },
    h('span', { class: 'mai-jeu-signe', 'aria-hidden': 'true' }, signe), h('span', { class: 'mai-jeu-txt' }, texte));
  const plein = boutonJeu({ 'data-action': 'plein-ecran', 'aria-pressed': 'false', on: { click: () => basculerPlein() } }, '⛶', 'Plein écran');
  const estPlein = () => elementPlein() === figure || figure.classList.contains('mai-plein');
  function majPlein() {
    const oui = estPlein();
    plein.lastChild.textContent = oui ? 'Quitter le plein écran' : 'Plein écran';
    plein.setAttribute('aria-pressed', oui ? 'true' : 'false');
    document.documentElement.classList.toggle('mai-plein-actif', figure.classList.contains('mai-plein'));
  }
  async function basculerPlein() {
    if (estPlein()) { quitterPlein(); return; }
    const natif = pleinEcranNatif(figure);
    if (natif && (document.fullscreenEnabled ?? document.webkitFullscreenEnabled)) {
      try { await natif.call(figure); try { await screen.orientation?.lock?.('landscape'); } catch { /* orientation libre */ } majPlein(); scene.element.querySelector('canvas')?.focus(); return; } catch { /* repli ci-dessous */ }
    }
    figure.classList.add('mai-plein'); majPlein(); scene.element.querySelector('canvas')?.focus();
  }
  function quitterPlein() {
    if (elementPlein() === figure) (document.exitFullscreen ?? document.webkitExitFullscreen)?.call(document)?.catch?.(() => {});
    figure.classList.remove('mai-plein'); majPlein();
  }
  const surPleinChange = () => majPlein();
  const surEchap = (e) => { if (e.key === 'Escape' && !fenetre.open && figure.classList.contains('mai-plein')) quitterPlein(); };
  document.addEventListener('fullscreenchange', surPleinChange);
  document.addEventListener('webkitfullscreenchange', surPleinChange);
  document.addEventListener('keydown', surEchap);

  /* ——— l'interface du jeu (ATH), posée sur l'image : le lieu, la bourse, Autour, le sac, le carnet, les options ——— */
  const lieuBtn = h('button', { type: 'button', class: 'mai-jeu-lieu', 'data-jeu': 'lieu', on: { click: () => ouvrir('vue') } });
  const carnetBtn = boutonJeu({ 'data-jeu': 'carnet', hidden: true, on: { click: () => ouvrir('carnet') } }, '帳', 'Carnet');
  const modeEl = h('div', { class: 'mai-jeu-mode', hidden: true }, h('span', {}, 'Aménagement : faites glisser un objet.'), ' ',
    h('button', { type: 'button', class: 'mai-jeu-btn', 'data-action': 'main-fin', on: { click: () => { amenager = false; selection = null; rendre(); dire('Déplacement à la main terminé.'); } } }, 'Terminer'));
  const hud = h('div', { class: 'mai-jeu' },
    h('div', { class: 'mai-jeu-haut' }, lieuBtn,
      h('div', { class: 'mai-jeu-outils', role: 'toolbar', 'aria-label': 'Interface du jeu' }, bourseEl,
        boutonJeu({ 'data-jeu': 'autour', on: { click: () => ouvrir('autour') } }, '見', 'Autour'),
        boutonJeu({ 'data-jeu': 'sac', on: { click: () => ouvrir(ongletSac) } }, '袋', 'Sac'),
        carnetBtn,
        boutonJeu({ 'data-jeu': 'options', on: { click: () => ouvrir('options') } }, '設', 'Options'),
        plein)),
    modeEl, evtEl, annoncePlein);
  scene.element.append(hud);

  /* ——— la fenêtre du jeu : s'ouvre par-dessus la scène (inventaire, options, meubles, lectures) ——— */
  const titreFen = h('h2', { id: 'mai-titre-coin', class: 'mai-titre' });
  const ongletsEl = h('div', { class: 'mai-onglets', role: 'group', 'aria-label': 'Onglets' });
  const fenetre = h('dialog', { class: 'mai-fenetre', 'aria-labelledby': 'mai-titre-coin' },
    h('div', { class: 'mai-fen-tete' }, titreFen,
      h('button', { type: 'button', class: 'mai-fen-fermer', 'data-action': 'fermer', 'aria-label': 'Fermer la fenêtre', on: { click: () => fermerFenetre() } }, '×')),
    ongletsEl, panneau);
  fenetre.addEventListener('close', () => { coin = null; tel?.arreter(); tel = null; salle?.pause(); fermerB3?.(); fermerB3 = null; razDemandee = false; histDemandee = false; majAdresse(); });
  // Échap ferme d'abord la vue en 3D d'un DVD ou d'un livre, puis la fenêtre
  fenetre.addEventListener('cancel', (e) => { if (fenetre.querySelector('.b3-voile')) { e.preventDefault(); fermerB3?.(); fermerB3 = null; } });
  fenetre.addEventListener('click', (e) => { if (e.target === fenetre) fermerFenetre(); }); // un clic hors de la fenêtre la ferme
  function fermerFenetre() { if (fenetre.open) fenetre.close(); }

  const figure = h('figure', { class: 'mai-piece', 'aria-label': 'La scène : touchez le sol pour marcher, un meuble ou un passage pour l’utiliser' }, scene.element, fenetre);
  // les navigateurs ne jouent un son qu'après un geste : l'ambiance démarre au premier toucher de la scène
  figure.addEventListener('pointerdown', () => majAmbiance(), { passive: true });
  figure.addEventListener('keydown', () => majAmbiance());
  racine.append(h('h1', { tabindex: '-1' }, 'La maison'),
    h('p', { class: 'chapeau' }, 'Votre maison, en pixel art : elle suit l’heure et la saison du site. Promenez-vous de pièce en pièce, habillez votre avatar, posez et déplacez vos objets, écoutez un disque ou regardez Tokyo du toit. Par la porte d’entrée, le quartier : cinéma, bibliothèque, musée, boîte de nuit, et la gare ; de la rue, le bus monte au vieux temple de la forêt, et un vélo mène au port du cap. Le sac, les options et « Autour » (tout ce qu’on peut toucher ici, utile au clavier) sont sur l’image.'),
    figure, annonce);

  const adresse = () => (coin ? `${hashPour('maison', piece)}/${coin}` : hashPour('maison', piece));
  function majAdresse() {
    try { history.replaceState(history.state, '', adresse()); } catch { /* adresse inchangée */ }
    document.title = `${coin ? `${COIN[coin].titre} · ` : ''}${PIECE_ID[piece].nom} · La maison · KOTONOHA`;
  }
  /**
   * Change de pièce. `trajet` : le transport à montrer pendant la transition (train, taxi, avion) ; `parPassage` : la scène a déjà
   * préparé l'arrivée (porte, escalier). Sans passage (train, avion, navette), on montre le trajet.
   */
  function changerPiece(p, trajet = null, parPassage = false) {
    if (p === piece || !s.ouvertes.includes(p) || (p === 'escale' && !ESCALE)) return;
    if (!parPassage) {
      const t = trajet ?? (p === 'escale' ? ESCALE.par : PIECE_ID[p].acces ?? PIECE_ID[piece].acces ?? (piece === 'escale' ? ESCALE.par : null));
      if (t && !(ZONE_TEMPLE.has(p) && ZONE_TEMPLE.has(piece))) { scene.trajet(t); AMBIANCE.effet(t); }
    }
    const quitte = piece;
    if (quitte === 'cinema') arreterSeance();
    const v = nuitVive(); if (v?.phase === 'appel' && LIEUX_NUITS[v.i].quitter) manquerNuit();
    piece = p; selection = null;
    if (quitte === 'escale') ESCALE = null;
    fermerFenetre();
    suivreLieu();
    majAdresse(); rendre(); majAmbiance();
    setTimeout(verifierNuit, 2500);
    dire(p === 'escale' ? `${LIEU[ESCALE.lieu].name}, en escale : touchez le nom du lieu, en haut, pour lire son histoire.` : `${PIECE_ID[p].nom}.`);
  }
  /* ——— les rendez-vous du carnet, vécus sur place (nuits.js) : on les voit, on choisit sur l'image, ou on les laisse passer ——— */
  /** Un rendez-vous manqué se repose un moment avant de revenir. */
  const REPOS_RDV = new Map();
  function verifierNuit() {
    if (!vivant) return;
    if (nuitEchue()) { manquerNuit(); return; }
    if (nuitVive() || coin || !s.arch.actif || scene.sonde?.().trajet) return;
    const t = performance.now();
    const i = rendezVous(s.arch).find((j) => !(REPOS_RDV.get(j) > t) && nuitIciMaintenant(j, piece, momentPiece()));
    if (i !== undefined) demarrerNuit(i);
  }
  const veilleNuits = setInterval(verifierNuit, 3000);
  // au retour dans la maison, le rendez-vous qu'on attend se rappelle une fois
  setTimeout(() => { if (vivant && s.arch.actif) { const r = rendezVous(s.arch); if (r.length) pressentir(r[0]); } }, 7000);
  // le temps change toutes les trois heures : on le relit chaque minute
  let meteoVue = meteoPiece();
  const veilleMeteo = setInterval(() => { if (!vivant || meteoPiece() === meteoVue) return; meteoVue = meteoPiece(); rendre(); majAmbiance(); }, 60000);
  function cacherEvt() { evtEl.hidden = true; evtEl.replaceChildren(); evtEl.className = 'mai-evt'; }
  function montrerEvt(classe, ...enfants) {
    evtEl.className = `mai-evt ${classe}`; evtEl.replaceChildren(...enfants); evtEl.hidden = false;
    evtEl.querySelector('button')?.focus({ preventScroll: true });
  }
  function demarrerNuit(i) {
    const ev = texteArchives().evenements[i], forme = LIEUX_NUITS[i].forme;
    commencerNuit(i); scene.maj(); clochette();
    if (forme === 'scene') SONS_ARCHIVES.cigales(9);
    if (forme === 'telephone') SONS_ARCHIVES.vibreur();
    if (forme === 'vitre') SONS_ARCHIVES.choc();
    const choix = h('p', { class: 'mai-evt-choix' }, ev.choix.map((ch, k) => h('button', { type: 'button', class: 'mai-evt-btn', 'data-action': `nuit-${i}-${k}`, on: { click: () => choisirIci(i, k) } }, ch.libelle)));
    const corps = forme === 'telephone'
      ? [h('p', { class: 'mai-evt-tete' }, h('span', {}, 'Appel'), h('span', {}, 'Numéro inconnu')), h('p', { class: 'mai-evt-texte' }, melangeTexte(ev.texte)), choix]
      : [h('h3', { class: 'mai-evt-titre' }, ev.titre), h('p', { class: 'mai-evt-texte' }, melangeTexte(ev.texte)), choix];
    const classe = forme === 'telephone' || forme === 'lettre' || forme === 'scene' ? forme : 'scene';
    setTimeout(() => { if (nuitVive()?.i === i && nuitVive().phase === 'appel') { montrerEvt(`mai-evt-${classe}`, ...corps); dire(`${ev.titre}. ${melangeTexte(ev.texte)}`); annoncePlein.hidden = true; } }, forme === 'scene' ? 3500 : forme === 'telephone' ? 600 : 1800);
  }
  /* ——— le futon : dormir sauvegarde la maison, puis la nuit passe et l'on se réveille à l'accueil de KOTONOHA ——— */
  function proposerSommeil(etrangete) {
    if (nuitVive()) { dire(etrangete ?? 'Pas maintenant : quelque chose se passe dans la maison.'); return; }
    dire(etrangete ?? 'Le futon est encore tiède.');
    montrerEvt('mai-evt-futon', h('h3', { class: 'mai-evt-titre' }, 'Dormir ?'),
      h('p', { class: 'mai-evt-texte' }, 'La maison sera sauvegardée, puis vous vous réveillerez à l’accueil de KOTONOHA.'),
      h('p', { class: 'mai-evt-choix' },
        h('button', { type: 'button', class: 'mai-evt-btn', 'data-action': 'futon-dormir', on: { click: dormir } }, 'Dormir'),
        h('button', { type: 'button', class: 'mai-evt-btn', 'data-action': 'futon-rester', on: { click: () => { cacherEvt(); dire('Pas tout de suite : il reste à faire.'); } } }, 'Pas encore')));
  }
  async function dormir() {
    cacherEvt(); arreterMusique(); AMBIANCE.arreter();
    const reduit = mouvementReduit();
    const etoiles = Array.from({ length: 9 }, () => h('span', { class: 'mai-sommeil-etoile', 'aria-hidden': 'true' }));
    const message = h('p', { class: 'mai-sommeil-msg' }, 'Bonne nuit.');
    const voile = h('div', { class: reduit ? 'mai-sommeil mai-sommeil-calme' : 'mai-sommeil', role: 'status' },
      h('div', { class: 'mai-sommeil-ciel', 'aria-hidden': 'true' }, ...etoiles, h('span', { class: 'mai-sommeil-lune' }), h('span', { class: 'mai-sommeil-z' }, 'z'), h('span', { class: 'mai-sommeil-z' }, 'z'), h('span', { class: 'mai-sommeil-z' }, 'z')),
      h('p', { class: 'mai-sommeil-titre', lang: 'ja' }, 'おやすみなさい'), message);
    document.body.append(voile);
    requestAnimationFrame(() => voile.classList.add('mai-sommeil-nuit'));
    // la sauvegarde : le point de restauration du jour sur l'appareil (tout le reste est déjà écrit dans le journal)
    const r = await sauvegardeAutoSiBesoin(ctx.journal, maintenant());
    message.textContent = fr(r.etat === 'faite' || r.etat === 'a-jour' || r.etat === 'vide' ? 'Bonne nuit. La maison est sauvegardée.' : 'Bonne nuit. La sauvegarde n’a pas pu se faire : vos progrès restent sur l’appareil.');
    const nuit = reduit ? 1800 : 5200, aube = reduit ? 900 : 2400, fin = reduit ? 700 : 1400;
    setTimeout(() => {
      location.hash = hashPour('accueil');
      voile.classList.add('mai-sommeil-aube'); message.textContent = fr('Bonjour !');
      setTimeout(() => { voile.classList.add('mai-sommeil-fin'); setTimeout(() => voile.remove(), fin); }, aube);
    }, nuit);
  }
  /** Le rendez-vous passe sans vous : rien n'est noté, il reviendra plus tard. */
  function manquerNuit() {
    const v = nuitVive(); if (!v) return;
    REPOS_RDV.set(v.i, performance.now() + REPOS);
    finirNuit(); cacherEvt(); if (vivant) rendre();
  }
  const phrases = (t) => melangeTexte(t).split(/(?<=[.!?…»])\s+(?=[A-ZÀ-ÖØ-Þ«])/).filter(Boolean);
  /** Dit des phrases l'une après l'autre, à partir de `depart` ms. */
  const raconter = (ph, depart = 0, ecart = 3800) => ph.forEach((p, k) => setTimeout(() => { if (vivant) dire(p); }, depart + k * ecart));
  async function choisirIci(i, k) {
    const ev = texteArchives().evenements[i], ch = ev.choix[k], v = nuitVive();
    if (!v || v.i !== i || v.phase !== 'appel') return;
    s = etat();
    const avant = new Set(rendezVous(s.arch)), chAvant = s.arch.ch;
    if (!(await choisirEvenement(ctx, s.arch, i, k))) return;
    cacherEvt(); suiteNuit(k); scene.maj();
    const ph = phrases(ch.suite), effet = ch.effet ?? '', ailleurs = effet.startsWith('piece:');
    if (effet === 'seance') { finirNuit(); rendre(); suivre(avant, chAvant, 36000); if (!regarderSeance(ch.suite)) raconter(ph); return; }
    if (ailleurs) { const [, p, t] = effet.split(':'); setTimeout(() => { finirNuit(); if (vivant && s.ouvertes.includes(p) && p !== piece) changerPiece(p, t || null); }, 2600); }
    if (ch.indice !== undefined) { // le papier gagné se lit sur place
      const d = texteArchives().indices[ch.indice];
      dire(ph[0] ?? '');
      setTimeout(() => {
        if (!vivant) return;
        montrerEvt('mai-evt-papier', h('h3', { class: 'mai-evt-titre' }, d.titre), ...paragraphes([ch.suite, ...d.long.split('\n')]),
          h('p', { class: 'mai-evt-choix' }, h('button', { type: 'button', class: 'mai-evt-btn', 'data-action': 'papier-ranger', on: { click: () => { cacherEvt(); if (!ailleurs) finirNuit(); SONS_ARCHIVES.boite(); rendre(); suivre(avant, chAvant, 2600); } } }, 'Ranger dans le carnet')));
      }, ailleurs ? 3400 : 1200);
      return;
    }
    raconter(ph);
    setTimeout(() => { if (!ailleurs) finirNuit(); if (vivant) rendre(); suivre(avant, chAvant, 2600); }, Math.max(4000, ph.length * 3800));
  }
  /** Le film de la nuit se regarde au cinéma : on y est emmené, la musique se tait, la séance passe sur l'écran. */
  function regarderSeance(suite) {
    if (!s.ouvertes.includes('cinema')) return false;
    arreterMusique();
    if (piece !== 'cinema') changerPiece('cinema'); else fermerFenetre();
    setTimeout(() => { if (vivant && piece === 'cinema') lancerSeance(suite, { dire: (t) => dire(melangeTexte(t)), redessiner: () => scene.maj() }); }, 1200);
    return true;
  }
  /** Ouvre la fenêtre du jeu sur un coin (ou change d'onglet si elle est déjà ouverte). */
  function ouvrir(c) {
    if (!COIN[c] || (c === 'carnet' && !s.arch.actif) || (c === 'telescope' && !s.ouvertes.includes('toit'))) return;
    if (c !== coin) { fermerB3?.(); fermerB3 = null; }
    coin = c; if (FENETRE_DE[c] === 'sac') ongletSac = c;
    if (c !== 'amenager') { amenager = false; selection = null; }
    majAdresse(); rendre();
    if (!fenetre.open) { try { fenetre.showModal(); } catch { fenetre.setAttribute('open', ''); } }
  }
  const lien = (href, props, ...enfants) => h('a', { href, ...props }, ...enfants);
  const nomLieu = () => (piece === 'escale' && ESCALE ? `${LIEU[ESCALE.lieu].name} · escale` : PIECE_ID[piece].nom);

  /** Ce qu'un nouveau rendu doit garder : l'élément qui a le focus et les fiches ouvertes (le journal peut changer à tout moment). */
  function memoire() {
    const a = document.activeElement, dans = (z) => a && z.contains(a);
    const cle = dans(panneau) ? a.closest('[data-cle]')?.dataset.cle : null;
    const sel = !dans(fenetre) ? null
      : a.dataset.choix ? `[data-choix="${a.dataset.choix}"]` : a.dataset.action ? `[data-action="${a.dataset.action}"]`
        : a.dataset.coin ? `[data-coin="${a.dataset.coin}"]` : a.dataset.piece ? `[data-piece="${a.dataset.piece}"]`
          : cle ? `[data-cle="${cle}"] ${a.tagName.toLowerCase()}` : null;
    return { sel, ouverts: [...panneau.querySelectorAll('details[open][data-cle]')].map((d) => d.dataset.cle) };
  }
  function rendre(focus = null) {
    if (!vivant) return;
    const m = memoire();
    s = etat();
    if (!s.ouvertes.includes(piece) || (piece === 'escale' && !ESCALE)) piece = 'salon';
    if (selection && !s.poses.has(selection)) selection = null;
    scene.maj();
    bourseEl.replaceChildren(porteMonnaieEl(s.b));
    { const [kj, mt] = METEO_LIB[meteoPiece()]; lieuBtn.replaceChildren(h('span', { class: 'mai-lieu-nom' }, nomLieu()), h('span', { class: 'mai-lieu-meteo', lang: 'ja' }, ` · ${kj}`), h('span', { class: 'arch-cache' }, `, ${mt} : en savoir plus sur ce lieu`)); lieuBtn.dataset.meteo = meteoPiece(); }
    carnetBtn.hidden = !s.arch.actif; modeEl.hidden = !amenager;
    majBoutonSons();
    tel?.arreter(); tel = null;
    if (!coin) { panneau.replaceChildren(); ongletsEl.replaceChildren(); return; }
    titreFen.textContent = COIN[coin].titre;
    const groupe = ONGLETS[FENETRE_DE[coin]];
    ongletsEl.hidden = !groupe;
    ongletsEl.replaceChildren(...(groupe ?? []).map(([id, nom]) => h('button', { type: 'button', class: 'mai-onglet', 'data-coin': id, 'aria-pressed': id === coin ? 'true' : 'false', on: { click: () => ouvrir(id) } }, nom)));
    panneau.replaceChildren(...contenu(coin).flat(Infinity).filter(Boolean));
    for (const k of m.ouverts) { const d = panneau.querySelector(`details[data-cle="${k}"]`); if (d) d.open = true; }
    const cible = focus ?? m.sel;
    if (cible) racine.querySelector(cible)?.focus();
  }

  function contenu(id) {
    switch (id) {
      case 'garde-robe': return gardeRobe();
      case 'amenager': return amenagement();
      case 'compagnons': return compagnons();
      case 'etagere': return etagere();
      case 'bibliotheque': return bibliotheque();
      case 'cinema': return cinema();
      case 'departs': return departs();
      case 'carnet': return [tableauEnquete({ h, A: s.arch, C: texteArchives(), ml: (t) => melange(fr(t)), racine: () => panneau, rdv: rendezVous(s.arch) }), ...carnetArchives({ ctx, A: s.arch, h, para: paragraphes, ml: (t) => melange(fr(t)), rendre, dire, moment: momentPiece(), t: maintenant() })];
      case 'musique': return musique();
      case 'telescope': return lunette();
      case 'vue': return laVue();
      case 'coffre': return coffre();
      case 'autour': return autour();
      case 'options': return reglages();
      default: return jouer();
    }
  }

  /** Autour de vous : ce qu'on peut toucher ici, et les passages vers ailleurs. L'avatar s'y rend, puis s'en sert. */
  function autour() {
    const geo = GEOMETRIE[piece], visibles = geo.meubles.filter((m) => m.action !== 'indice');
    const ligne = (m) => h('li', {}, h('button', { type: 'button', class: 'btn btn-secondaire mai-autour-btn', 'data-meuble': m.id,
      on: { click: () => { fermerFenetre(); scene.utiliser(m.id); } } }, m.nom));
    const passages = visibles.filter((m) => m.passage), choses = visibles.filter((m) => !m.passage);
    return [h('p', { class: 'mai-aide' }, 'Votre avatar va jusqu’à la chose choisie et s’en sert, comme si vous l’aviez touchée sur l’image.'),
      choses.length ? [h('h3', {}, 'Ici'), h('ul', { class: 'mai-autour' }, choses.map(ligne))] : null,
      passages.length ? [h('h3', {}, 'Pour aller ailleurs'), h('ul', { class: 'mai-autour' }, passages.map(ligne))] : null];
  }
  /** Les réglages : sons d'ambiance, et comment on joue. */
  function reglages() {
    majBoutonSons();
    return [
      h('h3', {}, 'Son'),
      h('p', {}, sons),
      h('p', { class: 'mai-volume' }, h('label', { for: 'mai-volume-sons' }, 'Volume des ambiances'), volumeSons),
      h('p', { class: 'mai-volume' }, h('label', { for: 'mai-volume-musique' }, 'Volume de la musique'), volumeMusique),
      h('p', { class: 'mai-aide' }, 'Chaque lieu a ses bruits : la rue et ses voitures, le parquet qui craque, la gare, la forêt… et vos pas changent selon le sol. Le réglage est gardé sur cet appareil.'),
      h('p', { class: 'mai-aide' }, 'La musique se choisit dans l’onglet « Musique » ; les instruments posés dans les pièces la lancent aussi.'),
      h('h3', {}, 'Comment jouer'),
      h('ul', { class: 'mai-commandes' },
        h('li', {}, 'Touchez le sol pour marcher, un meuble, un objet ou un habitant pour vous en servir ou lui parler.'),
        h('li', {}, 'Pour changer de lieu, prenez une porte, un escalier, l’échelle, le toboggan, le train, le taxi, le bus ou le vélo. Certains passages sont bien cachés.'),
        h('li', {}, 'Touchez votre avatar pour ouvrir la garde-robe ; le nom du lieu, en haut à gauche, pour en savoir plus.'),
        h('li', {}, 'Au clavier, sur l’image : les flèches pour marcher, Entrée pour utiliser ce qui est le plus proche. « Autour » liste tout ce qu’on peut toucher ici.'),
        h('li', {}, 'Le plein écran se règle avec le bouton ⛶ ; Échap ferme une fenêtre.')),
      relanceHistoire(), remiseAZero()];
  }

  /** Recommencer l'histoire : l'enquête du carnet repart de zéro ; la maison et les achats restent. */
  function relanceHistoire() {
    const titre = h('h3', {}, 'Recommencer l’histoire');
    const aide = h('p', { class: 'mai-aide' }, 'Relance l’enquête du carnet depuis le début : notes, rendez-vous, choix et fins vues sont effacés. La maison, vos achats, vos leçons et votre XP ne changent pas.');
    if (!histDemandee) return h('section', { class: 'mai-raz' }, titre, aide,
      h('p', {}, h('button', { type: 'button', class: 'btn btn-secondaire', 'data-action': 'histoire-demander', on: { click: () => { histDemandee = true; rendre('[data-action="histoire-annuler"]'); } } }, 'Recommencer l’histoire…')));
    return h('section', { class: 'mai-raz', role: 'group', 'aria-label': 'Confirmer la relance de l’histoire' }, titre,
      h('p', { class: 'mai-raz-alerte' }, h('strong', {}, 'Tout reprendre depuis le début ? '), 'L’enquête repart de zéro. Ce n’est pas réversible, sauf en restaurant une sauvegarde faite avant.'),
      h('p', {},
        h('button', { type: 'button', class: 'btn btn-principal', 'data-action': 'histoire-confirmer', on: { click: async () => {
          histDemandee = false; arreterSeance(); salle?.detruire(); salle = null;
          await enregistrer(() => recommencerHistoire(ctx), 'L’histoire repart de zéro.', '[data-action="histoire-demander"]');
        } } }, 'Oui, recommencer'), ' ',
        h('button', { type: 'button', class: 'btn btn-secondaire', 'data-action': 'histoire-annuler', on: { click: () => { histDemandee = false; rendre('[data-action="histoire-demander"]'); } } }, 'Annuler')));
  }

  /** Recommencer la maison : bourse à zéro, achats, objets, avatar, compagnons, archives et jeux effacés ; l'apprentissage reste. */
  function remiseAZero() {
    const titre = h('h3', {}, 'Recommencer la maison');
    const aide = h('p', { class: 'mai-aide' }, 'Efface ce que vous avez fait dans la maison : objets posés, avatar, compagnons, carnet des archives et parties des jeux. Vos achats sont annulés et remboursés : la bourse retrouve toutes les pièces gagnées. Vos leçons, révisions, XP et niveau ne changent pas.');
    if (!razDemandee) return h('section', { class: 'mai-raz' }, titre, aide,
      h('p', {}, h('button', { type: 'button', class: 'btn btn-secondaire', 'data-action': 'raz-demander', on: { click: () => { razDemandee = true; rendre('[data-action="raz-annuler"]'); } } }, 'Recommencer la maison…')));
    return h('section', { class: 'mai-raz', role: 'group', 'aria-label': 'Confirmer la remise à zéro' }, titre,
      h('p', { class: 'mai-raz-alerte' }, h('strong', {}, 'Tout effacer ? '), 'La maison repart de zéro. Ce n’est pas réversible, sauf en restaurant une sauvegarde faite avant.'),
      h('p', {},
        h('button', { type: 'button', class: 'btn btn-principal', 'data-action': 'raz-confirmer', on: { click: async () => {
          razDemandee = false; salle?.detruire(); salle = null; oublierArchive();
          await enregistrer(() => reinitialiserMaison(ctx), 'La maison repart de zéro : achats remboursés, carnets et objets effacés.', '[data-action="raz-demander"]');
        } } }, 'Oui, tout effacer'), ' ',
        h('button', { type: 'button', class: 'btn btn-secondaire', 'data-action': 'raz-annuler', on: { click: () => { razDemandee = false; rendre('[data-action="raz-demander"]'); } } }, 'Annuler')));
  }

  /* ——— écritures ——— */
  async function enregistrer(ecrire, msg, focus = null) {
    try { const res = await ecrire(); ctx.confirmer(res, msg); } catch (e) { ctx.echec(e); return; }
    if (vivant) rendre(focus);
  }
  const choisir = (sujet, valeur, msg, focus) => enregistrer(() => reglerPref(ctx.journal, sujet, valeur), msg, focus);
  const radio = (nom, valeur, coche, libelle, image, quand) => h('label', { class: coche ? 'mai-choix mai-choix-on' : 'mai-choix' },
    h('input', { type: 'radio', name: nom, value: valeur, checked: coche, 'data-choix': `${nom}:${valeur}`, on: { change: quand } }),
    image ? h('span', { class: 'mai-choix-img' }, svgPixel(image)) : null, h('span', { class: 'mai-choix-nom' }, libelle));
  /** Nombre d'objets d'une liste encore à découvrir (sans les nommer). */
  const encore = (liste, ou = 'en voyage') => {
    const n = liste.filter((o) => !s.a_moi(o)).length;
    return n ? h('p', { class: 'mai-a-trouver' }, `${n > 1 ? `${n}${NB}autres restent` : 'Un autre reste'} à découvrir ${ou}.`) : null;
  };

  /* ——— garde-robe ——— */
  function gardeRobe() {
    const apercu = h('div', { class: 'mai-apercu' }, svgPixel(imageDe(s.a), { classe: 'px-img mai-avatar', titre: 'Votre avatar' }));
    const groupes = PARTIES.map(([p, nom]) => {
      const tous = OBJETS.filter((o) => o.type === p), miens = tous.filter((o) => s.a_moi(o));
      const choix = miens.map((o) => radio(`mai-${p}`, o.id, s.a[p] === o.id, o.nom, imageObjet(o), () => choisir(sujetAvatar(p), o.id, `${o.nom} : choisi.`, `[data-choix="mai-${p}:${o.id}"]`)));
      if (SANS[p]) choix.unshift(radio(`mai-${p}`, AUCUN, !s.a[p], SANS[p], null, () => choisir(sujetAvatar(p), AUCUN, `${SANS[p]}.`, `[data-choix="mai-${p}:${AUCUN}"]`)));
      return h('fieldset', { class: 'mai-groupe' }, h('legend', {}, nom), h('div', { class: 'mai-choix-liste' }, choix), encore(tous));
    });
    const teintes = (p, liste, nom) => h('fieldset', { class: 'mai-groupe' }, h('legend', {}, nom), h('div', { class: 'mai-choix-liste' },
      liste.map(([v, , libelle]) => h('label', { class: s.a[p] === v ? 'mai-choix mai-choix-on' : 'mai-choix' },
        h('input', { type: 'radio', name: `mai-${p}`, value: v, checked: s.a[p] === v, 'data-choix': `mai-${p}:${v}`, on: { change: () => choisir(sujetAvatar(p), v, `${nom} : ${libelle.toLowerCase()}.`, `[data-choix="mai-${p}:${v}"]`) } }),
        h('span', { class: `mai-teinte mai-teinte-${p}-${v}`, 'aria-hidden': 'true' }), h('span', { class: 'mai-choix-nom' }, libelle)))));
    return [h('div', { class: 'mai-garde-robe' }, apercu, h('div', { class: 'mai-groupes' }, teintes('peau', PEAUX, 'Teinte de peau'), teintes('cheveux', CHEVEUX, 'Cheveux'), ...groupes)),
      h('p', { class: 'mai-aide' }, 'Les compagnons ont leur coin : ', lien(`${hashPour('maison', piece)}/compagnons`, { on: { click: (e) => { e.preventDefault(); ouvrir('compagnons'); } } }, 'choisir où vit chacun'), '.')];
  }

  /* ——— aménager ——— */
  const surfacesIci = () => Object.keys(GEOMETRIE[piece].surfaces);
  function placeLibre(o) {
    const sf = GEOMETRIE[piece].surfaces[surfaceDe(o)], n = [...s.poses.values()].filter((p) => p.piece === piece).length;
    const x = sf.x0 + 30 + ((n * 47) % Math.max(1, sf.x1 - sf.x0 - 60));
    return { x, y: sf.y ?? Math.round(sf.y0 + (sf.y1 - sf.y0) * (surfaceDe(o) === 'sol' ? 0.6 : 0.5)) };
  }
  function amenagement() {
    if (PIECE_ID[piece].zone) return [h('p', { class: 'mai-vide' }, `On ne pose pas d’objets hors de la maison. Revenez au salon, dans la chambre, au jardin ou sur le toit pour aménager.`)];
    const decos = OBJETS.filter((o) => o.type === 'deco'), miennes = decos.filter((o) => s.a_moi(o));
    const ici = miennes.filter((o) => s.poses.get(o.id)?.piece === piece);
    const ailleurs = miennes.filter((o) => s.poses.has(o.id) && s.poses.get(o.id).piece !== piece);
    const rangees = miennes.filter((o) => !s.poses.has(o.id));
    const fleche = (o, dx, dy, txt, lib) => {
      const p = s.poses.get(o.id), fixe = surfaceDe(o) === 'plafond' && dy;
      return h('button', { type: 'button', class: 'btn btn-secondaire mai-fleche', 'aria-label': `${lib} : ${o.nom}`, 'data-action': `${o.id}-${txt}`, disabled: fixe ? true : null,
        on: { click: () => enregistrer(() => poser(ctx, o, piece, p.x + dx, p.y + dy), `${o.nom} : déplacé.`, `[data-action="${o.id}-${txt}"]`) } }, txt);
    };
    const peutIci = (o) => surfacesIci().includes(surfaceDe(o));
    const carte = (o, actions, detail = null) => h('li', { class: selection === o.id ? 'mai-objet mai-objet-choisi' : 'mai-objet', 'data-cle': o.id },
      h('span', { class: 'mai-inv-img' }, svgPixel(imageObjet(o))),
      h('span', { class: 'mai-objet-corps' }, h('span', { class: 'mai-objet-nom' }, o.nom), h('span', { class: 'mai-objet-detail' }, detail ?? SURFACES[surfaceDe(o)])),
      h('span', { class: 'mai-objet-actions' }, actions));
    const recompenses = RECOMPENSES.filter((o) => o.type === 'deco' && !s.a_moi(o)), parTrophee = recompenses.filter((o) => o.succes).length, parCarnet = recompenses.filter((o) => o.film).length;
    const nDeco = decos.filter((o) => !o.succes && !o.film && !s.a_moi(o)).length;
    return [
      h('p', { class: 'mai-aide' }, `Posez vos objets où vous voulez : au sol, au mur ou au plafond, selon l’objet. Avec la souris ou le doigt, activez le déplacement à la main puis faites glisser l’objet dans la pièce ; au clavier, utilisez les flèches de chaque objet.`),
      h('p', {}, h('button', { type: 'button', class: amenager ? 'btn btn-principal' : 'btn btn-secondaire', 'aria-pressed': amenager ? 'true' : 'false', 'data-action': 'main',
        on: { click: () => { amenager = !amenager; if (!amenager) selection = null; if (amenager) fermerFenetre(); rendre('[data-action="main"]'); if (amenager) scene.element.querySelector('canvas')?.focus(); dire(amenager ? 'Déplacement à la main : faites glisser un objet dans la pièce, puis « Terminer ».' : 'Déplacement à la main terminé.'); } } },
      amenager ? 'Terminer le déplacement à la main' : 'Déplacer les objets à la main')),
      h('h3', {}, `Dans ${PIECE_ID[piece].nom.toLowerCase()}`),
      ici.length ? h('ul', { class: 'mai-objets' }, ici.map((o) => carte(o, [
        fleche(o, -8, 0, '←', 'Vers la gauche'), fleche(o, 0, -8, '↑', 'Vers le haut'), fleche(o, 0, 8, '↓', 'Vers le bas'), fleche(o, 8, 0, '→', 'Vers la droite'),
        h('button', { type: 'button', class: 'btn btn-secondaire', 'data-action': `${o.id}-ranger`, on: { click: () => enregistrer(() => ranger(ctx, o), `${o.nom} : rangé dans le coffre.`, '[data-action="main"]') } }, 'Ranger'),
      ]))) : h('p', { class: 'mai-vide' }, `Rien n’est encore posé ici.`),
      h('h3', {}, 'Rangés dans le coffre'),
      rangees.length ? h('ul', { class: 'mai-objets' }, rangees.map((o) => carte(o, [
        h('button', { type: 'button', class: 'btn btn-principal', 'data-action': `${o.id}-poser`, disabled: peutIci(o) ? null : true,
          on: { click: () => { const p = placeLibre(o); enregistrer(() => poser(ctx, o, piece, p.x, p.y), `${o.nom} : posé dans ${PIECE_ID[piece].nom.toLowerCase()}.`, `[data-action="${o.id}-ranger"]`); } } },
        peutIci(o) ? `Poser ici` : `Pas de ${surfaceDe(o)} ici`),
      ], o.film || o.succes ? o.resume : null))) : h('p', { class: 'mai-vide' }, 'Le coffre ne contient aucune décoration rangée.'),
      ailleurs.length ? [h('h3', {}, 'Dans les autres pièces'), h('ul', { class: 'mai-objets' }, ailleurs.map((o) => carte(o, [
        h('button', { type: 'button', class: 'btn btn-secondaire', 'data-action': `${o.id}-apporter`, disabled: peutIci(o) ? null : true,
          on: { click: () => { const p = placeLibre(o); enregistrer(() => poser(ctx, o, piece, p.x, p.y), `${o.nom} : apporté ici.`, '[data-action="main"]'); } } }, 'Apporter ici'),
      ], `${PIECE_ID[s.poses.get(o.id).piece].nom} · ${SURFACES[surfaceDe(o)].toLowerCase()}`)))] : null,
      h('p', { class: 'mai-a-trouver' }, [
        nDeco ? `${pluriel(nDeco, 'décoration')} à découvrir en voyage` : null,
        parTrophee ? `${pluriel(parTrophee, 'récompense')} à gagner avec les trophées des leçons` : null,
        parCarnet ? `${pluriel(parCarnet, 'clin', 'clins')} d’œil à débloquer avec les carnets du coin cinéma` : null,
      ].filter(Boolean).join(' ; ') + (nDeco || parTrophee || parCarnet ? '.' : 'Toutes les décorations sont à vous.')),
    ];
  }

  /* ——— compagnons ——— */
  function compagnons() {
    const tous = OBJETS.filter((o) => o.type === 'compagnon'), miens = tous.filter((o) => s.a_moi(o));
    const pieces = PIECES_MAISON.filter((p) => s.ouvertes.includes(p.id));
    return [h('p', { class: 'mai-aide' }, 'Chaque compagnon vit dans la pièce de votre choix ; plusieurs peuvent se promener ensemble. Donnez-lui un nom, si vous voulez : il reste sur cet appareil. Touchez-en un dans la pièce pour le saluer.'),
      h('div', { class: 'mai-groupes' }, miens.map((o) => {
        const ou = s.comp.get(o.id) ?? AUCUN, nom = `mai-comp-${o.id}`, appele = nomCompagnon(ctx, o), idNom = `mai-nom-${o.id}`;
        const champ = h('input', { type: 'text', id: idNom, maxlength: '20', autocomplete: 'off', spellcheck: 'false', value: appele === o.nom ? '' : appele, placeholder: o.nom, 'data-nom': o.id });
        const nommer = (e) => {
          e.preventDefault();
          const n = nettoyerNom(champ.value);
          enregistrer(() => nommerCompagnon(ctx, o, n), n ? `${o.nom} s’appelle désormais ${n}.` : `${o.nom} retrouve son nom.`, `[data-nom="${o.id}"]`);
        };
        return h('fieldset', { class: 'mai-groupe mai-groupe-compagnon' }, h('legend', {}, h('span', { class: 'mai-choix-img' }, svgPixel(COMPAGNONS[o.cle])), ' ', appele, appele !== o.nom ? ` (${o.nom.toLowerCase()})` : null, o.ja ? [' · ', jaFurigana(o.ja, 'span', { class: 'mai-ja' })] : null),
          o.succes ? h('p', { class: 'mai-objet-detail' }, o.resume) : null,
          h('form', { class: 'mai-nommer', on: { submit: nommer } }, h('label', { for: idNom }, 'Son nom'), champ, h('button', { type: 'submit', class: 'btn btn-secondaire' }, 'Nommer')),
          h('div', { class: 'mai-choix-liste' }, [...pieces.map((p) => radio(nom, p.id, ou === p.id, p.nom, null, () => enregistrer(() => placerCompagnon(ctx, o, p.id), `${o.nom} : ${p.nom.toLowerCase()}.`, `[data-choix="${nom}:${p.id}"]`))),
            radio(nom, AUCUN, ou === AUCUN, 'Nulle part', null, () => enregistrer(() => placerCompagnon(ctx, o, AUCUN), `${o.nom} se repose.`, `[data-choix="${nom}:${AUCUN}"]`))]));
      })),
      (() => { const n = tous.filter((o) => !s.a_moi(o)), v = n.filter((o) => !o.succes).length, t = n.filter((o) => o.succes).length;
        return n.length ? h('p', { class: 'mai-a-trouver' }, [v ? `${pluriel(v, 'compagnon')} à rencontrer en voyage` : null, t ? `${pluriel(t, 'compagnon')} à gagner avec les trophées des leçons` : null].filter(Boolean).join(' ; ') + '.') : null; })()];
  }

  /* ——— lectures ——— */
  const paragraphes = (t) => (t ?? []).map((p) => h('p', {}, melange(fr(p))));
  const vocabulaire = (mots) => (mots?.length ? [h('h4', { class: 'mai-mots-titre' }, 'Mots à retenir'), h('dl', { class: 'mai-mots' }, mots.flatMap(([j, sens]) => [h('dt', {}, jaFurigana(j)), h('dd', {}, sens)]))] : []);
  const titreObjet = (o) => [o.nom, o.ja ? [' · ', jaFurigana(o.ja, 'span', { class: 'mai-ja' })] : null];
  const vide = (texte) => h('p', { class: 'mai-vide' }, texte, ' ', h('a', { href: hashPour('voyage') }, 'Ouvrir la carte du voyage'), '.');

  function etagere() {
    const tous = OBJETS.filter((o) => o.type === 'souvenir'), miens = tous.filter((o) => s.a_moi(o));
    return [h('p', { class: 'mai-aide' }, `${miens.length} souvenir${miens.length > 1 ? 's' : ''} sur ${tous.length}. Chacun a sa petite fiche.`),
      miens.length ? h('ul', { class: 'mai-souvenirs' }, miens.map((o) => h('li', { class: 'mai-souvenir' },
        h('details', { 'data-cle': o.id }, h('summary', {}, h('span', { class: 'mai-souv-img' }, svgPixel(SOUVENIRS[o.cle])), h('span', { class: 'mai-souv-nom' }, titreObjet(o)), h('span', { class: 'mai-souv-ville' }, villeDe(o))),
          h('div', { class: 'mai-lecture' }, paragraphes(o.texte), vocabulaire(o.mots)))))) : vide('L’étagère est encore vide. Chaque étape du voyage a son échoppe et son souvenir.'),
      encore(tous)];
  }

  /** Un carnet de recommandations : ses œuvres (en boîtiers de DVD au cinéma) et les objets qui leur font un clin d'œil. */
  /** Le DVD ou le livre en 3D, par-dessus la fenêtre ; le focus revient à sa vignette (retrouvée après un nouveau rendu). */
  function voir3d(oeuvre, sorte, action) {
    fermerB3?.();
    const commun = { h, jaFurigana, hote: fenetre, oeuvre, reduit: mouvementReduit, dire, son: (n) => AMBIANCE.effet(n),
      retour: { focus: () => racine.querySelector(`[data-action="${action}"]`)?.focus() } };
    fermerB3 = sorte === 'dvd' ? ouvrirBoitier(commun) : ouvrirLivre({ ...commun, ecrire: (t) => melange(fr(t)) });
  }
  const vignette = (oeuvre, sorte, action) => h('button', { type: 'button', class: 'b3-vignette', 'data-action': action,
    'aria-label': sorte === 'dvd' ? `Voir le DVD « ${oeuvre.titre} » en 3D` : `Lire le livre « ${oeuvre.titre} »`, on: { click: () => voir3d(oeuvre, sorte, action) } }, pochetteEl(h, oeuvre.titre, oeuvre.type));
  function carnet(o, dvd) {
    const clins = RECOMPENSES.filter((x) => x.film === o.id);
    return h('section', { class: dvd ? 'mai-carnet mai-carnet-dvd' : 'mai-carnet', 'data-carnet': o.id }, h('h3', {}, o.nom),
      h('ul', { class: 'mai-recos' }, o.recos.map((x, i) => h('li', { class: dvd ? 'mai-reco mai-dvd mai-reco-ligne' : 'mai-reco mai-reco-ligne' },
        vignette(x, dvd ? 'dvd' : 'livre', `b3-${o.id}-${i}`),
        h('div', {},
          h('p', { class: 'mai-reco-titre' }, h('strong', {}, x.titre), x.ja ? [' · ', jaFurigana(x.ja, 'span', { class: 'mai-ja' })] : null),
          h('p', { class: 'mai-reco-meta' }, [x.genre, x.auteur, x.annee].filter(Boolean).join(' · ')),
          h('p', { class: 'mai-reco-pourquoi' }, melange(fr(x.pourquoi))))))),
      clins.length ? h('div', { class: 'mai-clins' }, h('h4', {}, 'Dans la maison, en clin d’œil'), h('ul', { class: 'mai-objets' }, clins.map((x) => h('li', { class: 'mai-objet', 'data-clin': x.id },
        h('span', { class: 'mai-inv-img' }, svgPixel(imageObjet(x))), h('span', { class: 'mai-objet-corps' }, h('span', { class: 'mai-objet-nom' }, x.nom), h('span', { class: 'mai-objet-detail' }, melange(fr(x.resume)))))))) : null);
  }

  function bibliotheque() {
    const tous = OBJETS.filter((o) => o.type === 'histoire' || o.type === 'fiche'), miens = tous.filter((o) => s.a_moi(o));
    const carnets = carnetsDe('bibliotheque'), mesCarnets = carnets.filter((o) => s.a_moi(o));
    return [h('p', { class: 'mai-aide' }, 'Des contes et des fiches culture, en français, avec les mots japonais utiles ; au rayon manga et romans, les carnets de lectures conseillées. Rien de tout cela n’est nécessaire pour le JLPT : c’est pour le plaisir.'),
      h('h3', {}, 'Contes et fiches culture'),
      miens.length ? h('ul', { class: 'mai-livres' }, miens.map((o) => h('li', { class: 'mai-reco-ligne' },
        vignette({ titre: o.nom, ja: o.ja, genre: TYPES[o.type].nom, type: o.type, resume: o.resume, texte: o.texte, mots: o.mots }, 'livre', `b3-${o.id}`),
        h('details', { class: 'mai-livre', 'data-livre': o.id, 'data-cle': o.id },
        h('summary', {}, h('span', { class: 'mai-livre-type' }, TYPES[o.type].nom), ' ', h('span', { class: 'mai-livre-titre' }, titreObjet(o))),
        h('div', { class: 'mai-lecture' }, paragraphes(o.texte), vocabulaire(o.mots)))))) : vide('Les rayons attendent leurs premiers livres.'),
      encore(tous),
      h('h3', {}, 'Mangas et romans'),
      mesCarnets.length ? mesCarnets.map((o) => carnet(o, false)) : h('p', { class: 'mai-vide' }, 'Aucun carnet de lectures pour l’instant : ils se trouvent dans les échoppes du voyage.'),
      encore(carnets)];
  }

  function cinema() {
    const tous = carnetsDe('cinema'), miens = tous.filter((o) => s.a_moi(o)), n = miens.reduce((k, o) => k + o.recos.length, 0);
    return [h('p', { class: 'mai-aide' }, `Le présentoir du cinéma : un DVD par film ou série des carnets que vous possédez (${pluriel(n, 'DVD', 'DVD')}). Cherchez-les en version originale sous-titrée, puis sans sous-titres quand vous serez prêt. Chaque carnet fait aussi entrer dans la maison un objet qui leur fait un clin d’œil.`),
      miens.length ? miens.map((o) => carnet(o, true)) : vide('Le présentoir attend son premier carnet de films.'),
      encore(tous)];
  }

  /** Les départs : le train (Kamakura, Hakone, Nikkō, la navette de l'aéroport) et l'avion (les étapes lointaines). */
  function departs() {
    const ligne = (d) => h('li', { class: d.ouverte ? 'mai-depart' : 'mai-depart mai-depart-ferme' },
      h('button', { type: 'button', class: 'btn btn-secondaire', 'data-action': `partir-${d.id}`, disabled: d.ouverte ? null : true, on: { click: () => voyager(d.id) } },
        d.lieu?.name ?? d.id),
      d.lieu?.j ? [' ', jaFurigana(d.lieu.j, 'span', { class: 'mai-ja' })] : null,
      h('span', { class: 'mai-objet-detail' }, d.ouverte ? (d.par === 'avion' ? ` · vol pour ${d.aeroport}` : ' · train direct') : ' · étape pas encore atteinte'));
    const trains = destinations('train'), vols = destinations('avion'), ouvertes = [...trains, ...vols].filter((d) => d.ouverte).length;
    return [h('p', { class: 'mai-aide' }, 'Le train et l’avion vous déposent en escale aux étapes du voyage que vous avez atteintes : on y retrouve leur histoire et un peu de culture. On revient par le même chemin.'),
      h('h3', {}, 'Trains · ', jaFurigana(TRANSPORT.train, 'span', { class: 'mai-ja' })),
      h('ul', { class: 'mai-departs' }, trains.map(ligne),
        h('li', { class: 'mai-depart' }, h('button', { type: 'button', class: 'btn btn-secondaire', 'data-action': 'navette', disabled: piece === 'aeroport' ? true : null, on: { click: navette } }, 'Navette de l’aéroport'),
          h('span', { class: 'mai-objet-detail' }, ' · pour prendre l’avion'))),
      h('h3', {}, 'Vols · ', jaFurigana(TRANSPORT.avion, 'span', { class: 'mai-ja' })),
      h('ul', { class: 'mai-departs' }, vols.map(ligne)),
      ouvertes ? null : vide('Aucune étape n’est encore atteinte : avancez dans le parcours pour ouvrir les lignes.')];
  }

  /* ——— musique, télescope, vue ——— */
  function musique() {
    const joue = musiqueJoue();
    return [h('p', { class: 'mai-aide' }, 'Des morceaux originaux, joués en direct par le petit studio du site (aucun fichier à télécharger) : quatre lofi au piano électrique, un pour la boîte de nuit, et trois ballades mélancoliques au piano, aux cordes et à la boîte à musique. Le minuteur Focus peut aussi les jouer. La musique continue quand vous changez de pièce et s’arrête quand vous quittez la maison. Les instruments posés dans les pièces (radio, shamisen, koto, taiko) la lancent aussi.'),
      h('fieldset', { class: 'mai-groupe' }, h('legend', {}, 'Disque'), h('div', { class: 'mai-choix-liste' }, Object.entries(DISQUES).map(([id, sc]) =>
        radio('mai-disque', id, SON.disque === id, sc.nom, null, () => { reglerAuto(false); SON.disque = id; SON.radio?.changer(id); if (musiqueJoue()) dire(`Musique : ${sc.nom}.`); rendre(`[data-choix="mai-disque:${id}"]`); })))),
      h('p', {}, h('label', { class: 'mai-auto' }, h('input', { type: 'checkbox', checked: SON.auto, 'data-action': 'musique-auto',
        on: { change: (e) => { reglerAuto(e.target.checked); if (SON.auto) suivreLieu(); dire(SON.auto ? `La radio choisit selon le lieu et l’heure : ${DISQUES[disqueIci()].nom}.` : 'La radio garde le disque choisi.'); rendre('[data-action="musique-auto"]'); } } }),
        ' Choisir la musique selon le lieu et l’heure')),
      h('p', {}, h('button', { type: 'button', class: joue ? 'btn btn-secondaire' : 'btn btn-principal', 'data-action': 'lecture', 'aria-pressed': joue ? 'true' : 'false',
        on: { click: () => { agir('musique'); rendre('[data-action="lecture"]'); } } }, joue ? 'Arrêter la musique' : 'Écouter le disque')),
      h('p', { class: 'mai-objet-detail' }, DISQUES[SON.disque].desc),
      (majBoutonSons(), h('p', { class: 'mai-volume' }, h('label', { for: 'mai-volume-musique' }, 'Volume de la musique'), volumeMusique))];
  }
  function lunette() {
    if (!s.ouvertes.includes('toit')) return [h('p', { class: 'mai-vide' }, 'Le télescope est sur le toit, dont la clé se trouve en voyage.')];
    tel = telescope();
    return [h('p', { class: 'mai-aide' }, 'Le télescope du toit : choisissez ce que vous voulez regarder.'), tel.element];
  }
  function laVue() {
    if (piece === 'escale' && ESCALE) {
      const l = LIEU[ESCALE.lieu];
      return [h('h3', {}, l.name, l.j ? [' · ', jaFurigana(l.j, 'span', { class: 'mai-ja' })] : null), paragraphes([l.story, l.culture]),
        h('p', { class: 'mai-aide' }, `Pour rentrer, reprenez ${ESCALE.par === 'train' ? 'le train' : 'le bus de l’aéroport'} au bout du chemin.`),
        h('p', {}, h('a', { href: hashPour('voyage', ESCALE.lieu) }, `${l.name} dans le carnet de voyage`))];
    }
    const v = VUES[piece] ?? VUES.salon;
    return [h('h3', {}, v.titre), paragraphes(v.texte), vocabulaire(v.mots)];
  }

  /* ——— coffre, jeux ——— */
  function coffre() {
    const total = OBJETS.filter((o) => o.prix > 0).length, achetes = s.b.achats.size;
    const parType = Object.keys(TYPES).map((t) => [t, s.miens.filter((o) => o.type === t && o.prix > 0)]).filter(([, l]) => l.length);
    const gagnes = RECOMPENSES.filter((o) => s.a_moi(o));
    return [h('p', { class: 'mai-aide' }, `${achetes} trésor${achetes > 1 ? 's' : ''} trouvé${achetes > 1 ? 's' : ''} sur ${total}, pour ${s.b.depenses.toLocaleString('fr-FR')}${NB}mon dépensés (${s.b.gagnes.toLocaleString('fr-FR')}${NB}mon gagnés en tout).`),
      parType.length ? h('div', { class: 'mai-coffre' }, parType.map(([t, l]) => h('section', {}, h('h3', {}, `${TYPES[t].nom} · ${TYPES[t].lieu}`),
        h('ul', { class: 'mai-inventaire' }, l.map((o) => h('li', {}, h('span', { class: 'mai-inv-img' }, svgPixel(imageObjet(o))), h('span', {}, o.nom), h('span', { class: 'mai-inv-ville' }, villeDe(o)))))))) : vide('Le coffre est vide pour l’instant.'),
      h('h3', {}, 'Récompenses'),
      gagnes.length ? h('ul', { class: 'mai-objets' }, gagnes.map((o) => h('li', { class: 'mai-objet' }, h('span', { class: 'mai-inv-img' }, svgPixel(imageObjet(o))),
        h('span', { class: 'mai-objet-corps' }, h('span', { class: 'mai-objet-nom' }, titreObjet(o)), h('span', { class: 'mai-objet-detail' }, melange(fr(o.resume)))))))
        : h('p', { class: 'mai-vide' }, 'Les trophées des leçons et les carnets du coin cinéma font entrer de nouveaux objets et compagnons dans la maison.'),
      h('p', { class: 'mai-a-trouver' }, `${gagnes.length} récompense${gagnes.length > 1 ? 's' : ''} sur ${RECOMPENSES.length}.`),
      h('h3', {}, 'Les échoppes du voyage'),
      h('ul', { class: 'mai-echoppes' }, Object.entries(ECHOPPES).map(([v, l]) => {
        const n = l.filter((o) => s.a_moi(o)).length, ouverte = s.etapes.has(v);
        return h('li', { class: ouverte ? 'mai-ech' : 'mai-ech mai-ech-fermee' }, ouverte
          ? h('a', { href: `${hashPour('voyage', v)}` }, LIEU[v]?.name ?? v)
          : h('span', {}, LIEU[v]?.name ?? v), ` · ${n} sur ${l.length}`, ouverte ? '' : ' · étape dans la brume');
      }))];
  }

  /** La salle de jeux : gardée d'un rendu à l'autre (la partie en cours continue quand le journal change). */
  function jouer() {
    if (!salle) salle = creerSalle({ h, jaFurigana, melange: (t) => melange(fr(t)), dire, son: (nom) => AMBIANCE.effet(nom), reduit: mouvementReduit, musique: musiqueJeu });
    else if (!salle.element.isConnected) salle.reprendre();
    return [salle.element];
  }

  rendre();
  // une adresse qui nomme un coin ouvre sa fenêtre, une fois la vue dans la page
  if (coin) { const c = coin; setTimeout(() => { if (vivant && fenetre.isConnected) ouvrir(c); }, 0); }
  return {
    titre: `${coin ? `${COIN[coin].titre} · ` : ''}${PIECE_ID[piece].nom} · La maison`,
    element: racine,
    fin() {
      fermerFenetre(); clearTimeout(minuteurBulle); salle?.detruire();
      if (nuitVive()?.phase === 'appel') manquerNuit(); finirNuit(); clearInterval(veilleNuits); clearInterval(veilleMeteo); vivant = false; arreterSeance(); scene.arreter(); tel?.arreter(); quitterPlein(); SONS_ARCHIVES.arreter(); AMBIANCE.arreter();
      document.removeEventListener('fullscreenchange', surPleinChange); document.removeEventListener('webkitfullscreenchange', surPleinChange); document.removeEventListener('keydown', surEchap);
      setTimeout(() => { if (!String(location.hash).startsWith('#/maison')) arreterMusique(); }, 0);
    },
    maj() { if (vivant) rendre(); },
    sonde: () => scene.sonde(),
  };
}

export { montant };
