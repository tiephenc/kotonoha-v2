// KOTONOHA 2 · KAMON (#/kamon, #/kamon/<id>) : le coffret de collection des 24 emblèmes (家紋).
// Un kamon est OBTENU quand le journal le justifie (kamon-regles.js : état dérivé, aucun compteur stocké). Rien ne se perd, aucun jour
// d'étude n'a à être consécutif. Les fiches distinguent faits, traditions, légendes, interprétations et fictions ; les dessins sont les
// fichiers Wikimedia Commons crédités de la V1 (licences dans LICENCES-KAMON.md, même dossier).
import { h, jaFurigana, melange } from '../../dom.js';
import { hashPour } from '../../routeur.js';
import { s, depuisMarkup } from './svg-aide.js';
import { KAMON } from './kamon-donnees.js';
import { ART_KAMON } from './kamon-art.js';
import { statutsKamon, appliquerDatesOrigine } from './kamon-regles.js';
import { bilan, etatVoyage, relireDocuments, lirePref, reglerPref } from './voyage-journal.js';

const nf = (n) => n.toLocaleString('fr-FR');
const GENRES = Object.freeze({
  fait: { t: 'Fait', glyphe: '■', aide: 'attesté par les sources' },
  tradition: { t: 'Tradition', glyphe: '◆', aide: 'usage ou croyance transmis' },
  'légende': { t: 'Légende', glyphe: '●', aide: 'récit merveilleux, non historique' },
  'interprétation': { t: 'Interprétation', glyphe: '▲', aide: 'lecture discutée' },
  fiction: { t: 'Fiction', glyphe: '✦', aide: 'œuvre dramatique, romanesque' },
});
const classeGenre = (t) => (t === 'légende' ? 'legende' : t === 'interprétation' ? 'interp' : t);
const licenceMd = new URL('./LICENCES-KAMON.md', import.meta.url).href;

/** Sceau d'un kamon : SVG du dessin d'origine, couleur du sceau = currentColor (laque ou gris selon l'état). */
function sceau(id, classe) {
  const a = ART_KAMON[id];
  const svg = s('svg', { viewBox: a.vb, class: `kmn ${classe}`, focusable: 'false', 'aria-hidden': 'true' });
  const g = s('g', { fill: 'currentColor' }); g.append(depuisMarkup(a.svg)); svg.append(g);
  return svg;
}
const credit = (k) => {
  const c = ART_KAMON[k.id].cr;
  if (!c) return h('p', { class: 'km-credit' }, 'Dessin : redessiné pour KOTONOHA d’après le motif traditionnel (aucun fichier libre fidèle disponible).');
  return h('p', { class: 'km-credit' }, 'Dessin : ', h('a', { href: c.url, target: '_blank', rel: 'noopener noreferrer' }, c.file), `, ${c.author}, Wikimedia Commons, licence `,
    c.licUrl ? h('a', { href: c.licUrl, target: '_blank', rel: 'noopener noreferrer' }, c.lic) : c.lic, ` ; ${c.mod}.`);
};
/** Remplissage de la jauge : variable CSS posée par le CSSOM (les attributs style sont refusés par la politique de sécurité). */
function jauge(part) { const i = h('span', { class: 'km-jauge-i' }); i.style.setProperty('--part', String(Math.round(part * 100)) + '%'); return i; }
const sujetVu = (id) => `kamon.vu.${id}`;

export function vue(ctx, r) {
  const arg = r && r.args && r.args[0] ? r.args[0] : null;
  const kamon = KAMON.find((k) => k.id === arg) || null;
  const racine = h('div', { class: `vue vue-kamon${kamon ? ' vue-kamon-fiche' : ''}` });
  let vivant = true;

  const statuts = () => {
    const v = etatVoyage(ctx);
    // Les dates d'obtention d'origine de la V1 pourront être passées ici quand une migration les aura importées (aucune pour l'instant).
    return appliquerDatesOrigine(statutsKamon(KAMON, bilan(ctx), { voyageComplet: v.complet, destinationsAtteintes: v.atteintes.length, destinationsTotal: v.et.length }), null);
  };
  const vu = (id) => lirePref(ctx.journal, sujetVu(id), false) === true;

  function rendreCollection() {
    const st = statuts(), obtenus = st.filter((x) => x.obtenu).length;
    racine.replaceChildren(
      h('h1', { tabindex: '-1' }, 'Collection de kamon'),
      h('p', { class: 'chapeau' }, 'Un kamon est l’emblème d’une famille ou d’un clan, souvent peint ou brodé sur les vêtements, les lanternes et les portes. Votre travail réel fait entrer un emblème dans le coffret ; chaque fiche raconte son histoire en distinguant ce qui est attesté de ce qui est tradition, légende ou fiction. Aucun jour d’étude n’a à être consécutif, et un kamon obtenu ne se perd pas.'),
      h('div', { class: 'km-coffret' },
        h('div', { class: 'km-couvercle' }, h('p', { class: 'km-compte' }, h('span', { class: 'km-grand', id: 'km-nb' }, String(obtenus)), ` sur ${KAMON.length} emblèmes dans le coffret`),
          h('div', { class: 'km-jauge', 'aria-hidden': 'true' }, jauge(obtenus / KAMON.length))),
        h('ul', { class: 'km-casiers' }, KAMON.map((k, i) => {
          const x = st[i], nouveau = x.obtenu && !vu(k.id);
          return h('li', { class: `km-casier ${x.obtenu ? 'km-obtenu' : 'km-avenir'}`, 'data-kamon': k.id },
            h('a', { href: hashPour('kamon', k.id), class: 'km-lien' },
              h('span', { class: 'km-fond' }, sceau(k.id, x.obtenu ? 'kmn-obtenu' : 'kmn-avenir')),
              h('span', { class: 'km-nom' }, x.obtenu ? jaFurigana(k.j, 'span') : h('span', { 'aria-hidden': 'true' }, '？')),
              h('span', { class: 'km-sr' }, `Kamon ${k.r}. `),
              h('span', { class: 'km-etat' }, x.obtenu ? (nouveau ? 'Obtenu · nouveau' : 'Obtenu') : `À venir · ${nf(x.n)}/${nf(x.cible)} ${x.unite}`)));
        }))),
      h('section', { class: 'km-legende' }, h('h2', {}, 'Comment lire les fiches'),
        h('ul', {}, Object.values(GENRES).map((g) => h('li', {}, h('span', { class: 'km-genre', 'aria-hidden': 'true' }, g.glyphe), h('strong', {}, ` ${g.t}`), ` : ${g.aide}.`)))),
      h('p', { class: 'km-licence' }, 'Dessins : fichiers de Wikimedia Commons (série « Japanese Crest », licences CC BY-SA 3.0 et 4.0 ou domaine public, auteurs crédités sur chaque fiche) ; cinq emblèmes redessinés pour KOTONOHA. ', h('a', { href: licenceMd, target: '_blank', rel: 'noopener noreferrer' }, 'Détail des licences')));
  }

  function rendreFiche() {
    const k = kamon, st = statuts(), i = KAMON.indexOf(k), x = st[i], nouveau = x.obtenu && !vu(k.id);
    const items = (liste) => liste.map(([t, texte]) => { const g = GENRES[t] || { t, glyphe: '·' };
      return h('p', { class: `km-item km-t-${classeGenre(t)}` }, h('span', { class: 'km-tag' }, h('span', { 'aria-hidden': 'true' }, g.glyphe + ' '), g.t), ' ', melange(texte)); });
    const statut = x.obtenu
      ? h('p', { class: 'km-statut km-statut-obtenu' }, h('strong', {}, 'Obtenu'), x.obtenuLe ? ` le ${new Date(x.obtenuLe).toLocaleDateString('fr-FR')}${x.origine ? ' (date de l’ancienne version)' : ''}` : '', ' : ', x.besoin, '.')
      : h('p', { class: 'km-statut km-statut-avenir' }, h('strong', {}, 'À venir'), ' : ', x.besoin, '. ', x.detail ? `${x.detail}.` : `Progression : ${nf(x.n)} sur ${nf(x.cible)} ${x.unite}.`);
    racine.replaceChildren(
      h('a', { class: 'km-retour', href: hashPour('kamon') }, '← Retour au coffret'),
      h('article', { class: `km-fiche ${x.obtenu ? 'km-obtenu' : 'km-avenir'}${nouveau ? ' km-nouveau' : ''}` },
        h('div', { class: 'km-vitrine' }, h('div', { class: 'km-sceau-grand' }, sceau(k.id, x.obtenu ? 'kmn-obtenu' : 'kmn-avenir')), credit(k)),
        h('div', { class: 'km-texte' },
          h('p', { class: 'km-meta' }, `Kamon ${i + 1} sur ${KAMON.length}`),
          h('h1', { tabindex: '-1', class: 'km-titre' }, jaFurigana(k.j, 'span', { class: 'km-ja' })),
          h('p', { class: 'km-lecture' }, k.r), statut,
          h('h2', {}, 'Le motif'), h('p', {}, k.motif),
          h('h2', {}, 'Signification'), items(k.sens), h('h2', {}, 'Contexte historique'), items(k.hist), h('h2', {}, 'Récit'), items(k.recit),
          h('h2', {}, 'Sources'), h('ul', { class: 'km-sources' }, k.src.map(([t, u]) => h('li', {}, h('a', { href: u, target: '_blank', rel: 'noopener noreferrer' }, t)))),
          h('nav', { class: 'km-pagination', 'aria-label': 'Autres kamon' },
            i > 0 ? h('a', { class: 'btn btn-secondaire', href: hashPour('kamon', KAMON[i - 1].id) }, '← Précédent') : null,
            i < KAMON.length - 1 ? h('a', { class: 'btn btn-secondaire', href: hashPour('kamon', KAMON[i + 1].id) }, 'Suivant →') : null))));
    if (nouveau) reglerPref(ctx.journal, sujetVu(k.id), true).catch(() => {});   // l'obtention est dérivée ; seule la « nouveauté » est mémorisée
  }

  // Un nouveau rendu (documents relus, mise à jour) remplace les nœuds : le focus clavier est rendu au même casier.
  const rendre = () => {
    const actif = racine.contains(document.activeElement) ? document.activeElement.closest('[data-kamon]')?.dataset.kamon : null;
    if (kamon) rendreFiche(); else rendreCollection();
    if (actif) racine.querySelector(`[data-kamon="${CSS.escape(actif)}"] a`)?.focus();
  };
  rendre();
  relireDocuments(ctx).then((c) => { if (c && vivant) rendre(); });
  return { titre: kamon ? `${kamon.j.replace(/\{[^}]*\}/g, '')} · Kamon` : 'Kamon', element: racine, fin() { vivant = false; }, maj() { if (vivant && !kamon) rendre(); } };
}
