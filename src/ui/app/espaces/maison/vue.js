// KOTONOHA 2 · LA MAISON (#/maison, #/maison/<pièce>, #/maison/<pièce>/<coin> ; l'ancienne adresse #/maison/<coin> ouvre le salon).
// Quatre pièces en pixel art animé : le salon, la chambre du Fuji, le jardin (clé de Kyoto) et le toit sur Tokyo (clé de Tokyo).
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
import { OBJETS, OBJET, ECHOPPES, TYPES, PIECES, PIECE_ID, RECOMPENSES, SURFACES, EFFETS, surfaceDe } from './catalogue.js';
import { COMPAGNONS, PEAUX, CHEVEUX } from './avatar.js';
import { SOUVENIRS } from './images.js';
import { GEOMETRIE } from './geometrie.js';
import {
  bourse, debloquesDe, possedes, piecesOuvertes, avatarDe, imageDe, imageObjet, posesDe, poser, ranger, compagnonsDe, placerCompagnon,
  sujetAvatar, reglerPref, AUCUN,
} from './etat.js';
import { creerScene } from './moteur.js';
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
  { id: 'bibliotheque', titre: 'Bibliothèque', piece: 'salon' },
  { id: 'cinema', titre: 'Coin cinéma', piece: 'salon' },
  { id: 'musique', titre: 'Musique' },
  { id: 'telescope', titre: 'Télescope', piece: 'toit' },
  { id: 'vue', titre: 'La vue' },
  { id: 'coffre', titre: 'Coffre aux trésors', piece: 'salon' },
  { id: 'jouer', titre: 'Jouer' },
]);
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
});
const BOISSONS = [['お茶', 'un thé vert'], ['缶コーヒー', 'un café en canette'], ['ラムネ', 'une limonade à bille'], ['コーンスープ', 'une soupe de maïs bien chaude']];

// ——— Musique : elle continue d'une pièce à l'autre, et s'arrête quand on quitte la maison ———
const SON = { radio: null, disque: DISQUE_PAR_DEFAUT };
const musiqueJoue = () => !!SON.radio?.joue();
function lancerMusique(disque = SON.disque) {
  SON.disque = disque;
  if (!SON.radio) SON.radio = creerRadio();
  return SON.radio.lancer(disque);
}
const arreterMusique = () => SON.radio?.arreter();
let LANTERNE = true;

export function vue(ctx, r) {
  const args = r?.args ?? [];
  let piece = PIECE_ID[args[0]] ? args[0] : 'salon';
  let coin = COIN[PIECE_ID[args[0]] ? args[1] : args[0]] ? (PIECE_ID[args[0]] ? args[1] : args[0]) : 'garde-robe';
  let amenager = false, selection = null, vivant = true, tel = null;
  const maintenant = () => (ctx.maintenant ? ctx.maintenant() : Date.now());
  const racine = h('div', { class: 'vue vue-maison' });
  const panneau = h('section', { class: 'mai-panneau', 'aria-labelledby': 'mai-titre-coin' });
  const bourseEl = h('div', { class: 'mai-bourse' });
  const navPieces = h('nav', { class: 'mai-pieces', 'aria-label': 'Pièces de la maison' });
  const navCoins = h('nav', { class: 'mai-coins', 'aria-label': 'Coins de la maison' });
  const annonce = h('p', { class: 'mai-annonce', role: 'status' });
  let s = null;

  const momentPiece = () => { const m = momentDe(maintenant()).moment, nuit = document.documentElement.dataset.theme === 'nuit'; return nuit ? (m === 'soir' ? 'soir' : 'nuit') : m === 'nuit' ? 'soir' : m; };
  const saisonPiece = () => document.documentElement.dataset.saison || saisonDuMois(new Date(maintenant()).getMonth() + 1);

  function etat() {
    const b = bourse(ctx), debloques = debloquesDe(ctx, b.achats), miens = possedes(b.achats, debloques), ouvertes = piecesOuvertes(b.achats);
    const a = avatarDe(ctx, b.achats, debloques);
    let etapes = new Set();
    try { etapes = new Set(etatVoyage(ctx).atteintes.map((e) => e.lieu.id)); } catch { /* voyage indisponible : aucune échoppe ouverte */ }
    const ids = new Set(miens.map((o) => o.id));
    return { b, a, miens, ids, debloques, ouvertes, etapes, poses: posesDe(ctx, miens, ouvertes), comp: compagnonsDe(ctx, miens, ouvertes), a_moi: (o) => ids.has(o.id) };
  }
  s = etat();
  if (!s.ouvertes.includes(piece)) piece = 'salon';
  if (coin === 'telescope' && !s.ouvertes.includes('toit')) coin = 'garde-robe';

  function lireScene() {
    const objets = [];
    for (const [id, p] of s.poses) {
      if (p.piece !== piece) continue;
      const o = OBJET[id];
      objets.push({ id, nom: o.nom, img: imageObjet(o), x: p.x, y: p.y, surface: surfaceDe(o), e: id === 'deco-table' ? 3 : 2,
        effet: EFFETS[o.cle] ?? null, lumineux: LUMINEUX.has(o.cle), action: id === 'deco-table' ? 'jouer' : null });
    }
    return {
      piece, nomPiece: PIECE_ID[piece].nom, moment: momentPiece(), saison: saisonPiece(), avatar: imageDe(s.a),
      compagnons: [...s.comp].filter(([, p]) => p === piece).map(([id]) => ({ id, nom: OBJET[id].nom, img: COMPAGNONS[OBJET[id].cle] })),
      objets, souvenirs: s.miens.filter((o) => o.type === 'souvenir').map((o) => SOUVENIRS[o.cle]),
      livres: s.miens.filter((o) => o.type === 'histoire' || o.type === 'fiche').length, carnets: s.miens.filter((o) => o.type === 'recos').length,
      musique: musiqueJoue(), lanterne: LANTERNE, amenager, selection, ouvertes: s.ouvertes,
    };
  }
  const dire = (texte) => { annonce.textContent = ''; annonce.textContent = fr(texte); };
  const scene = creerScene({
    lire: lireScene,
    surCoin: (c) => ouvrir(c, true),
    surAction: (action, cible) => agir(action, cible),
    surPose: (id, x, y) => enregistrer(() => poser(ctx, OBJET[id], piece, x, y), `${OBJET[id].nom} : déplacé.`),
    surSelection: (id) => { selection = id; if (coin !== 'amenager') ouvrir('amenager'); else rendre(); },
    surAnnonce: dire,
    surPassage: (vers) => changerPiece(vers),
  });

  function agir(action, cible) {
    switch (action) {
      case 'jouer': ouvrir('jouer', true); break;
      case 'musique':
        if (musiqueJoue()) { arreterMusique(); dire('La musique s’arrête.'); }
        else dire(lancerMusique() ? `Musique : ${DISQUES[SON.disque].nom}.` : 'Le son n’est pas disponible sur cet appareil.');
        scene.maj(); if (coin === 'musique') rendre();
        break;
      case 'futon': dire('Le futon est encore tiède. Une petite sieste, puis on s’y remet ?'); break;
      case 'koi': dire('Des ronds dans l’eau : les carpes approchent.'); break;
      case 'lanterne': LANTERNE = !LANTERNE; dire(LANTERNE ? 'La lanterne de pierre s’allume.' : 'La lanterne de pierre s’éteint.'); scene.maj(); break;
      case 'distributeur': { const [ja, fr2] = BOISSONS[Math.floor(Math.random() * BOISSONS.length)]; dire(`Gatan ! Le distributeur fait tomber ${fr2} (${ja}).`); break; }
      case 'ferme': {
        const p = PIECES.find((x) => x.id === cible?.passage?.vers), cle = p && OBJET[p.cle];
        const ville = cle ? villeDe(cle) : '';
        dire(cle ? `C’est fermé à clé : il faut la ${cle.nom.toLowerCase()}${ville ? `, en vente à l’échoppe ${/^[aeiouyéèêôœ]/i.test(ville) ? 'd’' : 'de '}${ville}` : ''}.` : 'C’est fermé à clé.');
        break;
      }
      case 'citerne': dire('Le vieux château d’eau du toit ronronne doucement.'); break;
      default: break;
    }
  }

  const figure = h('figure', { class: 'mai-piece' }, scene.element,
    h('figcaption', {}, 'Touchez le sol pour marcher, un meuble ou un objet pour l’ouvrir, un escalier, une échelle ou une porte pour changer de pièce, votre avatar pour la garde-robe. Au clavier, sur l’image : flèches pour marcher, Entrée pour ouvrir le meuble le plus proche. Tout se fait aussi avec les coins ci-dessous.'));
  racine.append(h('h1', { tabindex: '-1' }, 'La maison'),
    h('p', { class: 'chapeau' }, 'Votre maison, en pixel art : elle suit l’heure et la saison du site. Promenez-vous de pièce en pièce, habillez votre avatar, posez et déplacez vos objets, écoutez un disque ou regardez Tokyo du toit. Les objets se trouvent dans les échoppes du voyage, avec les 文 (mon) gagnés en étudiant ; d’autres se gagnent avec les trophées.'),
    bourseEl, navPieces, figure, annonce, navCoins, panneau);

  const adresse = () => `${hashPour('maison', piece)}/${coin}`;
  function majAdresse() {
    try { history.replaceState(history.state, '', adresse()); } catch { /* adresse inchangée */ }
    document.title = `${COIN[coin].titre} · ${PIECE_ID[piece].nom} · La maison · KOTONOHA`;
  }
  function changerPiece(p) {
    if (p === piece || !s.ouvertes.includes(p)) return;
    piece = p; selection = null;
    majAdresse(); rendre(); dire(`${PIECE_ID[p].nom}.`);
  }
  function ouvrir(c, depuisScene = false) {
    if (!COIN[c]) return;
    coin = c; if (c !== 'amenager') { amenager = false; selection = null; }
    majAdresse(); rendre();
    if (depuisScene) { dire(`${COIN[c].titre} : ouvert ci-dessous.`); panneau.scrollIntoView?.({ block: 'nearest', behavior: 'smooth' }); }
  }
  const lien = (href, props, ...enfants) => h('a', { href, ...props }, ...enfants);
  function majNav() {
    navPieces.replaceChildren(h('ul', {}, PIECES.map((p) => {
      const ouverte = s.ouvertes.includes(p.id);
      return h('li', {}, ouverte
        ? lien(`${hashPour('maison', p.id)}/${coin}`, { class: 'mai-piece-lien', 'data-piece': p.id, 'aria-current': p.id === piece ? 'page' : null, on: { click: (e) => { e.preventDefault(); changerPiece(p.id); } } }, h('span', { class: 'mai-piece-nom' }, p.nom))
        : h('span', { class: 'mai-piece-lien mai-piece-fermee', 'data-piece': p.id }, h('span', { class: 'mai-piece-nom' }, p.nom), h('span', { class: 'mai-piece-cle' }, ' · clé à trouver en voyage')));
    })));
    navCoins.replaceChildren(h('ul', {}, COINS.filter((c) => c.id !== 'telescope' || s.ouvertes.includes('toit')).map((c) => h('li', {},
      lien(`${hashPour('maison', piece)}/${c.id}`, { class: 'mai-coin', 'aria-current': c.id === coin ? 'page' : null, 'data-coin': c.id,
        on: { click: (e) => { e.preventDefault(); if (c.piece && c.piece !== piece && s.ouvertes.includes(c.piece)) { piece = c.piece; } ouvrir(c.id); } } }, c.titre)))));
  }

  /** Ce qu'un nouveau rendu doit garder : l'élément qui a le focus et les fiches ouvertes (le journal peut changer à tout moment). */
  function memoire() {
    const a = document.activeElement, dans = (z) => a && z.contains(a);
    const cle = dans(panneau) ? a.closest('[data-cle]')?.dataset.cle : null;
    const sel = !dans(panneau) && !dans(navPieces) && !dans(navCoins) ? null
      : a.dataset.choix ? `[data-choix="${a.dataset.choix}"]` : a.dataset.action ? `[data-action="${a.dataset.action}"]`
        : a.dataset.coin ? `[data-coin="${a.dataset.coin}"]` : a.dataset.piece ? `[data-piece="${a.dataset.piece}"]`
          : cle ? `[data-cle="${cle}"] ${a.tagName.toLowerCase()}` : null;
    return { sel, ouverts: [...panneau.querySelectorAll('details[open][data-cle]')].map((d) => d.dataset.cle) };
  }
  function rendre(focus = null) {
    if (!vivant) return;
    const m = memoire();
    s = etat();
    if (!s.ouvertes.includes(piece)) piece = 'salon';
    if (selection && !s.poses.has(selection)) selection = null;
    scene.maj();
    bourseEl.replaceChildren(porteMonnaieEl(s.b));
    majNav();
    tel?.arreter(); tel = null;
    panneau.replaceChildren(h('h2', { id: 'mai-titre-coin', class: 'mai-titre' }, COIN[coin].titre), ...contenu(coin).flat(Infinity).filter(Boolean));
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
      case 'musique': return musique();
      case 'telescope': return lunette();
      case 'vue': return laVue();
      case 'coffre': return coffre();
      default: return jouer();
    }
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
        on: { click: () => { amenager = !amenager; if (!amenager) selection = null; rendre('[data-action="main"]'); dire(amenager ? 'Déplacement à la main : faites glisser un objet dans la pièce.' : 'Déplacement à la main terminé.'); } } },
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
    const pieces = PIECES.filter((p) => s.ouvertes.includes(p.id));
    return [h('p', { class: 'mai-aide' }, 'Chaque compagnon vit dans la pièce de votre choix ; plusieurs peuvent se promener ensemble. Touchez-en un dans la pièce pour le saluer.'),
      h('div', { class: 'mai-groupes' }, miens.map((o) => {
        const ou = s.comp.get(o.id) ?? AUCUN, nom = `mai-comp-${o.id}`;
        return h('fieldset', { class: 'mai-groupe mai-groupe-compagnon' }, h('legend', {}, h('span', { class: 'mai-choix-img' }, svgPixel(COMPAGNONS[o.cle])), ' ', o.nom, o.ja ? [' · ', jaFurigana(o.ja, 'span', { class: 'mai-ja' })] : null),
          o.succes ? h('p', { class: 'mai-objet-detail' }, o.resume) : null,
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

  function bibliotheque() {
    const tous = OBJETS.filter((o) => o.type === 'histoire' || o.type === 'fiche'), miens = tous.filter((o) => s.a_moi(o));
    return [h('p', { class: 'mai-aide' }, 'Des contes et des fiches culture, en français, avec les mots japonais utiles. Rien de tout cela n’est nécessaire pour le JLPT : c’est pour le plaisir.'),
      miens.length ? h('ul', { class: 'mai-livres' }, miens.map((o) => h('li', {}, h('details', { class: 'mai-livre', 'data-livre': o.id, 'data-cle': o.id },
        h('summary', {}, h('span', { class: 'mai-livre-type' }, TYPES[o.type].nom), ' ', h('span', { class: 'mai-livre-titre' }, titreObjet(o))),
        h('div', { class: 'mai-lecture' }, paragraphes(o.texte), vocabulaire(o.mots)))))) : vide('La bibliothèque attend ses premiers livres.'),
      encore(tous)];
  }

  function cinema() {
    const tous = OBJETS.filter((o) => o.type === 'recos'), miens = tous.filter((o) => s.a_moi(o));
    return [h('p', { class: 'mai-aide' }, 'Des œuvres à voir ou à lire, choisies pour la langue que l’on y entend. Cherchez-les en version originale sous-titrée, puis sans sous-titres quand vous serez prêt. Chaque carnet fait aussi entrer dans la maison un objet qui leur fait un clin d’œil.'),
      miens.length ? miens.map((o) => {
        const clins = RECOMPENSES.filter((x) => x.film === o.id);
        return h('section', { class: 'mai-carnet', 'data-carnet': o.id }, h('h3', {}, o.nom),
          h('ul', { class: 'mai-recos' }, o.recos.map((x) => h('li', { class: 'mai-reco' },
            h('p', { class: 'mai-reco-titre' }, h('strong', {}, x.titre), x.ja ? [' · ', jaFurigana(x.ja, 'span', { class: 'mai-ja' })] : null),
            h('p', { class: 'mai-reco-meta' }, [x.genre, x.auteur, x.annee].filter(Boolean).join(' · ')),
            h('p', { class: 'mai-reco-pourquoi' }, melange(fr(x.pourquoi)))))),
          clins.length ? h('div', { class: 'mai-clins' }, h('h4', {}, 'Dans la maison, en clin d’œil'), h('ul', { class: 'mai-objets' }, clins.map((x) => h('li', { class: 'mai-objet', 'data-clin': x.id },
            h('span', { class: 'mai-inv-img' }, svgPixel(imageObjet(x))), h('span', { class: 'mai-objet-corps' }, h('span', { class: 'mai-objet-nom' }, x.nom), h('span', { class: 'mai-objet-detail' }, melange(fr(x.resume)))))))) : null);
      }) : vide('La télévision attend son premier carnet.'),
      encore(tous)];
  }

  /* ——— musique, télescope, vue ——— */
  function musique() {
    const joue = musiqueJoue();
    return [h('p', { class: 'mai-aide' }, 'Quatre morceaux lofi originaux, joués en direct par le petit studio du site : piano électrique, basse, batterie feutrée, vinyle (aucun fichier à télécharger). La musique continue quand vous changez de pièce et s’arrête quand vous quittez la maison. Les instruments posés dans les pièces (radio, shamisen, koto, taiko) la lancent aussi.'),
      h('fieldset', { class: 'mai-groupe' }, h('legend', {}, 'Disque'), h('div', { class: 'mai-choix-liste' }, Object.entries(DISQUES).map(([id, sc]) =>
        radio('mai-disque', id, SON.disque === id, sc.nom, null, () => { SON.disque = id; SON.radio?.changer(id); if (musiqueJoue()) dire(`Musique : ${sc.nom}.`); rendre(`[data-choix="mai-disque:${id}"]`); })))),
      h('p', {}, h('button', { type: 'button', class: joue ? 'btn btn-secondaire' : 'btn btn-principal', 'data-action': 'lecture', 'aria-pressed': joue ? 'true' : 'false',
        on: { click: () => { agir('musique'); rendre('[data-action="lecture"]'); } } }, joue ? 'Arrêter la musique' : 'Écouter le disque')),
      h('p', { class: 'mai-objet-detail' }, DISQUES[SON.disque].desc)];
  }
  function lunette() {
    if (!s.ouvertes.includes('toit')) return [h('p', { class: 'mai-vide' }, 'Le télescope est sur le toit, dont la clé se trouve en voyage.')];
    tel = telescope();
    return [h('p', { class: 'mai-aide' }, 'Le télescope du toit : choisissez ce que vous voulez regarder.'), tel.element];
  }
  function laVue() {
    const v = VUES[piece];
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

  function jouer() {
    return [h('p', { class: 'mai-aide' }, 'La table basse du salon et l’engawa du jardin servent aussi aux jeux : des parties courtes, sans japonais à réviser, pour souffler entre deux séances.'),
      h('p', {}, h('a', { class: 'btn btn-principal', href: hashPour('jeux') }, 'Ouvrir les jeux'), ' ', h('a', { class: 'btn btn-secondaire', href: hashPour('detente') }, 'Aller à la salle lofi'))];
  }

  rendre();
  return {
    titre: `${COIN[coin].titre} · ${PIECE_ID[piece].nom} · La maison`,
    element: racine,
    fin() {
      vivant = false; scene.arreter(); tel?.arreter();
      setTimeout(() => { if (!String(location.hash).startsWith('#/maison')) arreterMusique(); }, 0);
    },
    maj() { if (vivant) rendre(); },
    sonde: () => scene.sonde(),
  };
}

export { montant };
