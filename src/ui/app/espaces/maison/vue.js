// KOTONOHA 2 · LA MAISON (#/maison, #/maison/<coin>) : l'intérieur de la maison lofi, à soi. L'avatar s'habille à la garde-robe,
// la pièce se décore, l'étagère garde les souvenirs (avec leur fiche), la bibliothèque les histoires et fiches culture, le coin
// cinéma les carnets de recommandations, le coffre tout ce qui a été trouvé. Les objets s'achètent dans les échoppes du voyage
// avec les 文 (mon) gagnés en étudiant. État dérivé du journal à chaque affichage (préférences `maison.*` et `boutique.*`).
import { h, fr, jaFurigana, melange, NB } from '../../dom.js';
import { hashPour } from '../../routeur.js';
import { momentDe } from '../../art/scene.js';
import { saisonDuMois } from '../../theme.js';
import { svgPixel } from './pixel.js';
import { OBJETS, OBJET, ECHOPPES, TYPES, EMPLACEMENTS } from './catalogue.js';
import { COMPAGNONS, PEAUX, CHEVEUX } from './avatar.js';
import { SOUVENIRS, DECOS } from './images.js';
import { creerInterieur, ZONES, W, H } from './interieur.js';
import { bourse, possedes, avatarDe, imageDe, decorDe, imageObjet, sujetAvatar, sujetDeco, reglerPref } from './etat.js';
import { porteMonnaieEl, montant } from './echoppe.js';
import { etatVoyage, LIEU } from '../voyage/voyage-journal.js';
import { AUCUN } from '../../../../core/boutique.js';

/** Coins de la maison : panneau, meuble du dessin. */
const COINS = Object.freeze([
  { id: 'garde-robe', titre: 'Garde-robe', zone: 'avatar' },
  { id: 'decor', titre: 'Décorer', zone: 'alcove' },
  { id: 'etagere', titre: 'Étagère aux souvenirs', zone: 'etagere' },
  { id: 'bibliotheque', titre: 'Bibliothèque', zone: 'bibliotheque' },
  { id: 'cinema', titre: 'Coin cinéma', zone: 'tele' },
  { id: 'coffre', titre: 'Coffre aux trésors', zone: 'coffre' },
  { id: 'jouer', titre: 'Jouer', zone: 'table' },
]);
const COIN = Object.fromEntries(COINS.map((c) => [c.id, c]));
const PIECES = [['tenue', 'Tenue'], ['coiffure', 'Coiffure'], ['coiffe', 'Coiffe'], ['accessoire', 'Accessoire'], ['compagnon', 'Compagnon']];
const SANS = { coiffe: 'Sans coiffe', accessoire: 'Sans accessoire', compagnon: 'Sans compagnon' };
const pct = (v, n) => `${((v / n) * 100).toFixed(3)}%`;
const fixer = (el, k, v) => { el.style.setProperty(k, v); return el; };
const villeDe = (o) => (o.ville && LIEU[o.ville] ? LIEU[o.ville].name : '');

export function vue(ctx, r) {
  const coin = COIN[r?.args?.[0]] ? r.args[0] : 'garde-robe';
  const maintenant = () => (ctx.maintenant ? ctx.maintenant() : Date.now());
  const racine = h('div', { class: 'vue vue-maison' });
  const panneau = h('section', { class: 'mai-panneau', 'aria-labelledby': 'mai-titre-coin' });
  const bourseEl = h('div', { class: 'mai-bourse' });
  let s = null, vivant = true;

  const momentPiece = () => { const m = momentDe(maintenant()).moment, nuit = document.documentElement.dataset.theme === 'nuit'; return nuit ? (m === 'soir' ? 'soir' : 'nuit') : m === 'nuit' ? 'soir' : m; };
  const saisonPiece = () => document.documentElement.dataset.saison || saisonDuMois(new Date(maintenant()).getMonth() + 1);

  function etat() {
    const b = bourse(ctx), a = avatarDe(ctx, b.achats), d = decorDe(ctx, b.achats), miens = possedes(b.achats);
    let ouvertes = new Set();
    try { ouvertes = new Set(etatVoyage(ctx).atteintes.map((e) => e.lieu.id)); } catch { /* voyage indisponible : aucune échoppe ouverte */ }
    return { b, a, d, miens, ouvertes, a_moi: (o) => miens.includes(o) };
  }
  s = etat();
  const interieur = creerInterieur(() => ({
    moment: momentPiece(), saison: saisonPiece(), avatar: imageDe(s.a),
    compagnon: s.a.compagnon ? COMPAGNONS[OBJET[s.a.compagnon].cle] : null,
    decor: Object.fromEntries(Object.entries(s.d).map(([e, id]) => [e, id ? DECOS[OBJET[id].cle] : null])),
    souvenirs: s.miens.filter((o) => o.type === 'souvenir').map((o) => SOUVENIRS[o.cle]),
    livres: s.miens.filter((o) => o.type === 'histoire' || o.type === 'fiche').length,
    carnets: s.miens.filter((o) => o.type === 'recos').length,
  }));

  // Meubles cliquables par-dessus le dessin (pour la souris et le toucher ; la navigation au clavier passe par la liste des coins).
  const zones = COINS.map((c) => {
    const z = ZONES[c.zone];
    const a = h('a', { class: 'mai-zone', href: hashPour('maison', c.id), tabindex: '-1', 'aria-hidden': 'true', 'data-zone': c.id }, h('span', { class: 'mai-zone-nom' }, c.titre));
    return fixer(fixer(fixer(fixer(a, '--zx', pct(z.x, W)), '--zy', pct(z.y, H)), '--zw', pct(z.w, W)), '--zh', pct(z.h, H));
  });
  const piece = h('figure', { class: 'mai-piece' }, h('div', { class: 'mai-cadre' }, interieur.element, ...zones),
    h('figcaption', {}, 'Votre maison, en pixel art : elle suit l’heure et la saison du site. Choisissez un meuble pour l’ouvrir.'));
  const nav = h('nav', { class: 'mai-coins', 'aria-label': 'Coins de la maison' },
    h('ul', {}, COINS.map((c) => h('li', {}, h('a', { href: hashPour('maison', c.id), class: 'mai-coin', 'aria-current': c.id === coin ? 'page' : null, 'data-coin': c.id }, c.titre)))));

  racine.append(h('h1', { tabindex: '-1' }, 'La maison'),
    h('p', { class: 'chapeau' }, 'La maison de la salle lofi, vue de l’intérieur. Habillez votre avatar, décorez la pièce, rangez vos souvenirs et lisez ce que vous avez rapporté du voyage. Les objets se trouvent dans les échoppes des étapes du voyage ; les pièces 文 (mon) se gagnent en étudiant.'),
    bourseEl, piece, nav, panneau);

  /** Ce qu'un nouveau rendu doit garder : l'élément qui a le focus et les fiches ouvertes (le journal peut changer à tout moment). */
  function memoire() {
    const a = document.activeElement, cle = a && panneau.contains(a) ? a.closest('[data-cle]')?.dataset.cle : null;
    const sel = !a || !panneau.contains(a) ? null : a.dataset.choix ? `[data-choix="${a.dataset.choix}"]` : cle ? `[data-cle="${cle}"] ${a.tagName.toLowerCase()}` : null;
    return { sel, ouverts: [...panneau.querySelectorAll('details[open][data-cle]')].map((d) => d.dataset.cle) };
  }
  function rendre(focus = null) {
    const m = memoire();
    s = etat();
    interieur.redessiner();
    bourseEl.replaceChildren(porteMonnaieEl(s.b));
    const c = COIN[coin];
    panneau.replaceChildren(h('h2', { id: 'mai-titre-coin', class: 'mai-titre' }, c.titre), ...contenu(coin).flat(Infinity).filter(Boolean));
    for (const k of m.ouverts) { const d = panneau.querySelector(`details[data-cle="${k}"]`); if (d) d.open = true; }
    const cible = focus ?? m.sel;
    if (cible) panneau.querySelector(cible)?.focus();
  }

  function contenu(id) {
    switch (id) {
      case 'garde-robe': return gardeRobe();
      case 'decor': return decor();
      case 'etagere': return etagere();
      case 'bibliotheque': return bibliotheque();
      case 'cinema': return cinema();
      case 'coffre': return coffre();
      default: return jouer();
    }
  }

  /* ——— choix (avatar, décor) ——— */
  async function choisir(sujet, valeur, msg, focus) {
    try { const res = await reglerPref(ctx.journal, sujet, valeur); ctx.confirmer(res, msg); } catch (e) { ctx.echec(e); return; }
    if (vivant) rendre(focus);
  }
  const radio = (nom, valeur, coche, libelle, image, quand) => h('label', { class: coche ? 'mai-choix mai-choix-on' : 'mai-choix' },
    h('input', { type: 'radio', name: nom, value: valeur, checked: coche, 'data-choix': `${nom}:${valeur}`, on: { change: quand } }),
    image ? h('span', { class: 'mai-choix-img' }, svgPixel(image)) : null, h('span', { class: 'mai-choix-nom' }, libelle));
  /** Objets d'une liste encore à trouver, avec leur échoppe. */
  const aTrouver = (liste) => {
    const manque = liste.filter((o) => !s.a_moi(o));
    return manque.length ? h('p', { class: 'mai-a-trouver' }, `À trouver en voyage${NB}: `, manque.map((o, i) => [i ? ', ' : '', `${o.nom} (${villeDe(o)})`]), '.') : null;
  };

  function gardeRobe() {
    const apercu = h('div', { class: 'mai-apercu' }, svgPixel(imageDe(s.a), { classe: 'px-img mai-avatar', titre: 'Votre avatar' }),
      s.a.compagnon ? svgPixel(COMPAGNONS[OBJET[s.a.compagnon].cle], { classe: 'px-img mai-compagnon' }) : null);
    const groupes = PIECES.map(([p, nom]) => {
      const tous = OBJETS.filter((o) => o.type === p), miens = tous.filter((o) => s.a_moi(o));
      const choix = miens.map((o) => radio(`mai-${p}`, o.id, s.a[p] === o.id, o.nom, imageObjet(o), () => choisir(sujetAvatar(p), o.id, `${o.nom} : choisi.`, `[data-choix="mai-${p}:${o.id}"]`)));
      if (SANS[p]) choix.unshift(radio(`mai-${p}`, 'aucun', !s.a[p], SANS[p], null, () => choisir(sujetAvatar(p), AUCUN, `${SANS[p]}.`, `[data-choix="mai-${p}:aucun"]`)));
      return h('fieldset', { class: 'mai-groupe' }, h('legend', {}, nom), h('div', { class: 'mai-choix-liste' }, choix), aTrouver(tous));
    });
    const teintes = (p, liste, nom) => h('fieldset', { class: 'mai-groupe' }, h('legend', {}, nom), h('div', { class: 'mai-choix-liste' },
      liste.map(([c, libelle]) => h('label', { class: s.a[p] === c ? 'mai-choix mai-choix-on' : 'mai-choix' },
        h('input', { type: 'radio', name: `mai-${p}`, value: c, checked: s.a[p] === c, 'data-choix': `mai-${p}:${c}`, on: { change: () => choisir(sujetAvatar(p), c, `${nom} : ${libelle.toLowerCase()}.`, `[data-choix="mai-${p}:${c}"]`) } }),
        h('span', { class: `mai-teinte mai-teinte-${c}`, 'aria-hidden': 'true' }), h('span', { class: 'mai-choix-nom' }, libelle)))));
    return [h('div', { class: 'mai-garde-robe' }, apercu, h('div', { class: 'mai-groupes' }, teintes('peau', PEAUX, 'Teinte de peau'), teintes('cheveux', CHEVEUX, 'Cheveux'), ...groupes))];
  }

  function decor() {
    return [h('p', { class: 'mai-aide' }, 'Un objet par emplacement. Les objets rangés restent à vous : vous pouvez en changer quand vous voulez.'),
      h('div', { class: 'mai-groupes' }, Object.entries(EMPLACEMENTS).map(([e, nom]) => {
        const tous = OBJETS.filter((o) => o.type === 'deco' && o.emplacement === e), miens = tous.filter((o) => s.a_moi(o));
        const choix = miens.map((o) => radio(`mai-deco-${e}`, o.id, s.d[e] === o.id, o.nom, DECOS[o.cle], () => choisir(sujetDeco(e), o.id, `${o.nom} : installé.`, `[data-choix="mai-deco-${e}:${o.id}"]`)));
        if (e !== 'table') choix.unshift(radio(`mai-deco-${e}`, 'aucun', !s.d[e], 'Rien', null, () => choisir(sujetDeco(e), AUCUN, `${nom} : rien.`, `[data-choix="mai-deco-${e}:aucun"]`)));
        return h('fieldset', { class: 'mai-groupe' }, h('legend', {}, nom), h('div', { class: 'mai-choix-liste' }, choix), aTrouver(tous));
      }))];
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
      aTrouver(tous)];
  }

  function bibliotheque() {
    const tous = OBJETS.filter((o) => o.type === 'histoire' || o.type === 'fiche'), miens = tous.filter((o) => s.a_moi(o));
    return [h('p', { class: 'mai-aide' }, 'Des contes et des fiches culture, en français, avec les mots japonais utiles. Rien de tout cela n’est nécessaire pour le JLPT : c’est pour le plaisir.'),
      miens.length ? h('ul', { class: 'mai-livres' }, miens.map((o) => h('li', {}, h('details', { class: 'mai-livre', 'data-livre': o.id, 'data-cle': o.id },
        h('summary', {}, h('span', { class: 'mai-livre-type' }, TYPES[o.type].nom), ' ', h('span', { class: 'mai-livre-titre' }, titreObjet(o))),
        h('div', { class: 'mai-lecture' }, paragraphes(o.texte), vocabulaire(o.mots)))))) : vide('La bibliothèque attend ses premiers livres.'),
      aTrouver(tous)];
  }

  function cinema() {
    const tous = OBJETS.filter((o) => o.type === 'recos'), miens = tous.filter((o) => s.a_moi(o));
    return [h('p', { class: 'mai-aide' }, 'Des œuvres à voir ou à lire, choisies pour la langue que l’on y entend. Cherchez-les en version originale sous-titrée, puis sans sous-titres quand vous serez prêt.'),
      miens.length ? miens.map((o) => h('section', { class: 'mai-carnet', 'data-carnet': o.id }, h('h3', {}, o.nom),
        h('ul', { class: 'mai-recos' }, o.recos.map((x) => h('li', { class: 'mai-reco' },
          h('p', { class: 'mai-reco-titre' }, h('strong', {}, x.titre), x.ja ? [' · ', jaFurigana(x.ja, 'span', { class: 'mai-ja' })] : null),
          h('p', { class: 'mai-reco-meta' }, [x.genre, x.auteur, x.annee].filter(Boolean).join(' · ')),
          h('p', { class: 'mai-reco-pourquoi' }, melange(fr(x.pourquoi)))))))) : vide('La télévision attend son premier carnet.'),
      aTrouver(tous)];
  }

  function coffre() {
    const total = OBJETS.filter((o) => o.prix > 0).length, achetes = s.b.achats.size;
    const parType = Object.keys(TYPES).map((t) => [t, s.miens.filter((o) => o.type === t && o.prix > 0)]).filter(([, l]) => l.length);
    return [h('p', { class: 'mai-aide' }, `${achetes} trésor${achetes > 1 ? 's' : ''} trouvé${achetes > 1 ? 's' : ''} sur ${total}, pour ${s.b.depenses.toLocaleString('fr-FR')}${NB}mon dépensés (${s.b.gagnes.toLocaleString('fr-FR')}${NB}mon gagnés en tout).`),
      parType.length ? h('div', { class: 'mai-coffre' }, parType.map(([t, l]) => h('section', {}, h('h3', {}, `${TYPES[t].nom} · ${TYPES[t].lieu}`),
        h('ul', { class: 'mai-inventaire' }, l.map((o) => h('li', {}, h('span', { class: 'mai-inv-img' }, svgPixel(imageObjet(o))), h('span', {}, o.nom), h('span', { class: 'mai-inv-ville' }, villeDe(o)))))))) : vide('Le coffre est vide pour l’instant.'),
      h('h3', {}, 'Les échoppes du voyage'),
      h('ul', { class: 'mai-echoppes' }, Object.entries(ECHOPPES).map(([v, l]) => {
        const n = l.filter((o) => s.a_moi(o)).length, ouverte = s.ouvertes.has(v);
        return h('li', { class: ouverte ? 'mai-ech' : 'mai-ech mai-ech-fermee' }, ouverte
          ? h('a', { href: `${hashPour('voyage', v)}` }, LIEU[v]?.name ?? v)
          : h('span', {}, LIEU[v]?.name ?? v), ` · ${n} sur ${l.length}`, ouverte ? '' : ' · étape dans la brume');
      }))];
  }

  function jouer() {
    return [h('p', { class: 'mai-aide' }, 'La table basse sert aussi aux jeux : des parties courtes, sans japonais à réviser, pour souffler entre deux séances.'),
      h('p', {}, h('a', { class: 'btn btn-principal', href: hashPour('jeux') }, 'Ouvrir les jeux'), ' ', h('a', { class: 'btn btn-secondaire', href: hashPour('detente') }, 'Aller à la salle lofi'))];
  }

  rendre();
  return { titre: `${COIN[coin].titre} · La maison`, element: racine, fin() { vivant = false; interieur.arreter(); }, maj() { if (vivant) rendre(); } };
}

export { montant };
