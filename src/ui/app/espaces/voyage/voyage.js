// KOTONOHA 2 · VOYAGE (#/voyage, #/voyage/<destination>) : carte peinte du Japon et carnet de route.
// Les 14 destinations de la V1 s'ouvrent selon l'activité et la maîtrise réelles du journal (voir voyage-progression.js : état DÉRIVÉ,
// recalculé à chaque affichage). Ces points ne mesurent pas le niveau de japonais et ne bloquent aucune leçon.
import { h, jaFurigana, NB } from '../../dom.js';
import { LECONS_CURSUS } from '../../../../core/jeu.js';
import { barre } from '../../composants-app.js';
import { hashPour } from '../../routeur.js';
import { dessin } from './svg-aide.js';
import { carteJapon, liaisonEntre } from './carte-japon.js';
import { REGIONS } from './voyage-donnees.js';
import { POINTS_INTERET } from './voyage-poi.js';
import { SOUVENIRS } from './voyage-souvenirs.js';
import { KAMON } from './kamon-donnees.js';
import { equivalences, BAREME } from './voyage-progression.js';
import { bandeauJeu } from '../../jeu.js';
import { echoppe } from '../maison/echoppe.js';
import { etatVoyage, iciDe, relireDocuments, poiArrete, sujetPoi, reglerPref, LIEU } from './voyage-journal.js';

const nf = (n) => n.toLocaleString('fr-FR');
const ETAT_TEXTE = { atteinte: 'Atteinte', suivante: 'Prochaine étape', lointaine: 'Plus loin' };
/** Ce qui manque pour une étape : points, leçons du cursus, ou les deux. */
const manque = (e) => [e.reste ? `${nf(e.reste)} point${e.reste > 1 ? 's' : ''}` : null, e.leconsManquantes ? `${nf(e.leconsManquantes)} leçon${e.leconsManquantes > 1 ? 's' : ''} du parcours à terminer` : null].filter(Boolean).join(' et ');
const MODES = { train: 'En train', bateau: 'En bateau', pied: 'À pied', route: 'Par la route' };
const recherche = (q) => 'https://fr.wikipedia.org/wiki/Special:Search?search=' + encodeURIComponent(q);
const reduit = () => matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.dataset.mouvement === 'reduit';

export function vue(ctx, r) {
  const arg = r && r.args && r.args[0] ? r.args[0] : null;
  const racine = h('div', { class: 'vue vue-voyage' });
  const scene = h('div', { class: 'vy-scene' });
  // Bandeau de jeu : l'avancement de l'espace est le nombre d'étapes atteintes (dérivé du journal à chaque affichage).
  let dernier = null;
  const jeu = bandeauJeu(ctx, () => dernier && { titre: 'Étapes atteintes', valeur: `${dernier.atteintes.length} / ${dernier.et.length}`,
    detail: `${nf(dernier.p.total)} points de voyage${dernier.suivante ? `, ${manque(dernier.suivante)} avant ${dernier.suivante.lieu.name}` : ''}`, part: dernier.et.length ? dernier.atteintes.length / dernier.et.length : 0 });
  racine.append(h('h1', { tabindex: '-1' }, 'Voyage au Japon'),
    h('p', { class: 'chapeau vy-chapeau' }, 'Quatorze étapes de Tokyo à Sapporo, déroulées sur une carte peinte. Votre travail réel (réponses, leçons marquées, minutes d’étude, textes écrits, facettes consolidées) rapporte des points de voyage : chaque étape s’ouvre quand vous en avez assez. Ces points ne mesurent pas votre niveau de japonais, ne baissent jamais quand vous faites une pause, et aucune leçon n’en dépend.'),
    jeu.element, scene);

  const selection = LIEU[arg] ? arg : null;
  let carte = null, vivant = true;
  const aller = (id) => { location.hash = hashPour('voyage', id); };

  function rendre() {
    const etat = etatVoyage(ctx), ici = iciDe(ctx, etat.et);
    dernier = etat; jeu.maj();
    carte = carteJapon({ etapes: etat.et, ici, selection, surChoix: aller });
    const panneauCarte = h('section', { class: 'vy-carte', 'aria-label': 'Carte du voyage' },
      h('div', { class: 'vy-toile' }, carte.element),
      h('ul', { class: 'vy-legende' },
        h('li', {}, h('span', { class: 'vy-leg vy-leg-atteinte', 'aria-hidden': 'true' }), ' Étape atteinte (disque plein)'),
        h('li', {}, h('span', { class: 'vy-leg vy-leg-suivante', 'aria-hidden': 'true' }), ' Prochaine étape (double cercle)'),
        h('li', {}, h('span', { class: 'vy-leg vy-leg-lointaine', 'aria-hidden': 'true' }), ' Plus loin (disque vide)')));
    const carnet = h('section', { class: 'vy-carnet', 'aria-label': 'Carnet de route' }, h('div', { class: 'vy-reliure', 'aria-hidden': 'true' }),
      h('div', { class: 'vy-pages' }, selection ? pageDestination(etat, ici) : pageAccueil(etat, ici)));
    // un achat à l'échoppe réécrit le journal, donc redessine la page : le focus reste sur l'objet
    const actif = document.activeElement, objet = actif && scene.contains(actif) ? actif.closest('[data-objet]')?.dataset.objet : null;
    scene.replaceChildren(panneauCarte, carnet);
    if (objet) scene.querySelector(`[data-objet="${objet}"] .ech-etat, [data-objet="${objet}"] button`)?.focus();
  }

  /* ——— Carnet : page d'accueil (où j'en suis, itinéraire, points, souvenirs) ——— */
  function pageAccueil(etat, ici) {
    const { p, et, suivante } = etat, n = etat.atteintes.length;
    const bloc = h('div', { class: 'vy-page' },
      h('h2', { class: 'vy-titre' }, 'Où j’en suis'),
      h('p', { class: 'vy-chiffres' }, h('span', { class: 'vy-grand', id: 'vy-points' }, nf(p.total)), ' points de voyage · ', h('span', { class: 'vy-grand', id: 'vy-nb-etapes' }, String(n)), ` sur ${et.length} étapes`));
    if (suivante) {
      const prec = et[suivante.rang - 1];
      const b = barre('vy-barre', `Vers ${suivante.lieu.name}`, Math.min(p.total, suivante.lieu.pts), suivante.lieu.pts, 'points');
      bloc.append(h('div', { class: 'vy-prochaine' }, b.element,
        h('p', { class: 'vy-reste' }, `Avant ${suivante.lieu.name}${prec ? ` (depuis ${prec.lieu.name})` : ''}${NB}: ${manque(suivante)}.${suivante.reste ? ' Pour les points, par exemple :' : ''}`),
        suivante.reste ? h('ul', { class: 'vy-equiv' }, equivalences(suivante.reste).map((e) => h('li', { 'data-cle': e.cle }, e.texte))) : null,
        h('p', { class: 'vy-aide' }, `Ces équivalences sont indicatives : tout compte, dans n’importe quel ordre. Le voyage avance avec le cursus${NB}: ${nf(etat.lecons)} leçon${etat.lecons > 1 ? 's' : ''} terminée${etat.lecons > 1 ? 's' : ''} sur ${LECONS_CURSUS} (N5 à N2) ; la dernière étape demande de les terminer toutes.`)));
    } else {
      bloc.append(h('p', { class: 'vy-fin' }, 'Tout l’itinéraire est parcouru. Le voyage reste ouvert : vous pouvez revenir sur chaque étape quand vous voulez.'));
    }
    bloc.append(h('h2', { class: 'vy-titre' }, 'L’itinéraire'),
      h('ol', { class: 'vy-itineraire' }, et.map((e) => {
        const reste = e.atteinte ? (e.lieu.id === ici ? 'Vous êtes ici' : ETAT_TEXTE.atteinte) : `${ETAT_TEXTE[e.etat]} · ${nf(e.lieu.pts)} points${e.leconsExigees ? ` et ${nf(e.leconsExigees)} leçons` : ''}`;
        return h('li', { class: `vy-etape vy-${e.etat}`, 'data-etape': e.lieu.id },
          h('a', { href: hashPour('voyage', e.lieu.id), class: 'vy-lien' },
            h('span', { class: 'vy-num', 'aria-hidden': 'true' }, String(e.rang + 1)),
            h('span', { class: 'vy-nom' }, e.atteinte ? jaFurigana(e.lieu.j, 'span', { class: 'vy-ja' }) : null, e.atteinte ? ' · ' : '', e.lieu.name),
            h('span', { class: 'vy-etat' }, reste)));
      })),
      h('details', { class: 'vy-details' }, h('summary', {}, 'D’où viennent ces points ?'),
        h('table', { class: 'vy-table' }, h('caption', { class: 'vy-cap' }, 'Détail des points de voyage'),
          h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Source'), h('th', { scope: 'col' }, 'Nombre'), h('th', { scope: 'col' }, 'Points'))),
          h('tbody', {}, p.parts.map((x) => h('tr', {}, h('th', { scope: 'row' }, `${x.libelle} (× ${BAREME[x.cle]})`), h('td', {}, nf(x.n)), h('td', {}, nf(x.pts)))),
            h('tr', { class: 'vy-total' }, h('th', { scope: 'row' }, 'Total'), h('td', {}), h('td', {}, nf(p.total))))),
        h('p', { class: 'vy-aide' }, 'La maîtrise (facettes consolidées) et les leçons terminées pèsent plus qu’une simple réponse. Les points sont recalculés à chaque visite à partir de votre journal : ils suivent donc la synchronisation et les sauvegardes. Les conversations de l’ancienne version n’existent plus et ne comptent pas.')),
      h('h2', { class: 'vy-titre' }, 'Souvenirs du voyage', h('span', { class: 'vy-titre-compte' }, ` · ${n} sur ${et.length}`)),
      h('ul', { class: 'vy-souvenirs' }, et.map((e) => h('li', { class: e.atteinte ? 'vy-souv' : 'vy-souv vy-souv-vide' },
        e.atteinte
          ? h('a', { href: hashPour('voyage', e.lieu.id) }, dessin(SOUVENIRS[e.lieu.souvenir[0]], { vb: '0 0 120 90', classe: 'vy-souv-art' }), h('span', { class: 'vy-souv-nom' }, e.lieu.name), h('span', { class: 'vy-souv-txt' }, e.lieu.souvenir[1]))
          : h('div', {}, h('span', { class: 'vy-souv-q', 'aria-hidden': 'true' }, '?'), h('span', { class: 'vy-souv-nom' }, e.lieu.name), h('span', { class: 'vy-souv-txt' }, 'Souvenir à collecter'))))));
    return bloc;
  }

  /* ——— Carnet : page d'une destination ——— */
  function pageDestination(etat, ici) {
    const { et, p } = etat, e = et.find((x) => x.lieu.id === selection), L = e.lieu, i = e.rang;
    const reg = REGIONS.find((x) => x.id === L.region), poi = POINTS_INTERET[L.id] || [], km = KAMON.find((k) => k.id === L.kamon);
    const nav = h('nav', { class: 'vy-pagination', 'aria-label': 'Étapes voisines' },
      i > 0 ? h('a', { class: 'btn btn-secondaire', href: hashPour('voyage', et[i - 1].lieu.id) }, `← ${et[i - 1].lieu.name}`) : null,
      i < et.length - 1 ? h('a', { class: 'btn btn-secondaire', href: hashPour('voyage', et[i + 1].lieu.id) }, `${et[i + 1].lieu.name} →`) : null);
    const page = h('article', { class: `vy-page vy-dest vy-${e.etat}`, 'data-dest': L.id },
      h('a', { class: 'vy-retour', href: hashPour('voyage') }, '← Retour au carnet'),
      h('p', { class: 'vy-meta' }, `Étape ${i + 1} sur ${et.length}${reg ? ' · ' + reg.t : ''}`));
    if (!e.atteinte) {
      const prec = et[i - 1];
      page.append(h('h2', { class: 'vy-titre vy-brume' }, `${L.name}, dans la brume`),
        h('div', { class: 'vy-brume-zone' }, h('span', { class: 'vy-souv-q', 'aria-hidden': 'true' }, '?')),
        h('p', {}, `Cette étape est encore dans la brume : elle s’ouvre à ${nf(L.pts)} points de voyage (vous en avez ${nf(p.total)})${e.leconsExigees ? ` et ${nf(e.leconsExigees)} leçons du cursus terminées (vous en avez ${nf(etat.lecons)})` : ''}.`),
        h('p', {}, `Il manque ${manque(e)}${prec && !prec.atteinte ? `, et l’étape précédente, ${prec.lieu.name}, vient d’abord` : ''}.${e.reste ? ' Pour les points, par exemple :' : ''}`),
        ...(e.reste ? [h('ul', { class: 'vy-equiv' }, equivalences(e.reste).map((x) => h('li', {}, x.texte)))] : []),
        h('p', { class: 'vy-aide' }, 'Rien ne presse : le voyage n’a pas de date limite.'), nav);
      return page;
    }
    const lien = i > 0 ? liaisonEntre(et[i - 1].lieu, L) : null;
    page.append(h('h2', { class: 'vy-titre' }, jaFurigana(L.j, 'span', { class: 'vy-ja vy-ja-grand' }), h('span', { class: 'vy-latin' }, ` · ${L.name}`)),
      h('div', { class: 'vy-souvenir' }, dessin(SOUVENIRS[L.souvenir[0]], { vb: '0 0 120 90', classe: 'vy-souv-grand' }), h('p', {}, h('strong', {}, 'Souvenir collecté : '), L.souvenir[1])),
      ici === L.id ? h('p', { class: 'vy-ici' }, 'Votre lanterne est posée ici.') : h('button', { type: 'button', class: 'btn btn-principal vy-aller', on: { click: () => deplacer(L.id) } }, `Poser ma lanterne à ${L.name}`),
      lien ? h('p', { class: 'vy-liaison' }, h('strong', {}, `${MODES[lien.mode] || 'Trajet'} depuis ${et[i - 1].lieu.name} : `), lien.texte || 'liaison libre, sans ligne régulière précise ; le tracé du carnet est un fil de voyage, pas un horaire.') : null,
      h('h3', {}, 'Histoire'), h('p', {}, L.story), h('h3', {}, 'À découvrir'), h('p', {}, L.culture),
      h('h3', {}, 'Points d’intérêt'),
      h('p', { class: 'vy-aide' }, 'Arrêtez-vous à chacun pour en garder la trace dans votre carnet.'),
      h('ul', { class: 'vy-poi' }, poi.map(([nom, d], k) => {
        const fait = poiArrete(ctx.journal, L.id, k);
        return h('li', { class: fait ? 'vy-poi-fait' : '' },
          h('button', { type: 'button', class: 'vy-poi-b', 'aria-pressed': String(fait), 'data-poi': String(k), on: { click: () => arreter(L.id, k, !fait) } },
            h('strong', {}, nom), h('span', {}, fait ? d : 'S’arrêter ici')),
          fait ? h('a', { class: 'vy-poi-l', href: recherche(nom), target: '_blank', rel: 'noopener noreferrer' }, `En savoir plus sur ${nom}`) : null);
      })),
      echoppe(ctx, L, true).element,
      km ? h('p', { class: 'vy-kamon' }, 'Emblème lié à cette étape : ', h('a', { href: hashPour('kamon', km.id) }, jaFurigana(km.j, 'span'))) : null,
      h('p', { class: 'vy-sources' }, h('strong', {}, 'Sources : '), L.src.map(([t, u], k) => [k ? ' · ' : '', h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, t)])),
      nav);
    return page;
  }

  async function arreter(id, k, on) {
    try { const res = await reglerPref(ctx.journal, sujetPoi(id, k), on); ctx.confirmer(res, on ? 'Point d’intérêt ajouté au carnet.' : 'Point d’intérêt retiré du carnet.'); } catch (e) { ctx.echec(e); return; }
    if (vivant) { rendre(); const b = scene.querySelector(`[data-poi="${k}"]`); if (b) b.focus(); }
  }
  async function deplacer(id) {
    try { const res = await reglerPref(ctx.journal, 'voyage.ici', id); ctx.confirmer(res, `Lanterne posée à ${LIEU[id].name}.`); } catch (e) { ctx.echec(e); return; }
    if (carte && !reduit()) { carte.placerLanterne(id, true); await new Promise((ok) => setTimeout(ok, 700)); }
    if (vivant) { rendre(); const b = scene.querySelector('.vy-ici'); if (b) { b.setAttribute('tabindex', '-1'); b.focus(); } }
  }

  rendre();
  relireDocuments(ctx).then((change) => { if (change && vivant) rendre(); });
  return { titre: selection ? `${LIEU[selection].name} · Voyage` : 'Voyage', element: racine, fin() { vivant = false; }, maj() { if (vivant) rendre(); } };
}
