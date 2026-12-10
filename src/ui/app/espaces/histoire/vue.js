// KOTONOHA 2 · HISTOIRE DU JAPON (#/histoire, #/histoire/<chapitre>) : chapitres courts en français, avec le vocabulaire japonais
// de chaque époque (furigana, écoute), les points discutés signalés par un symbole et les sources recoupées. Données : donnees.js.
import { h, fr, melange, jaFurigana } from '../../dom.js';
import { segmenterFurigana } from '../../../../core/catalogue.js';
import { lire } from '../../voix.js';
import { CHAPITRES, PARTIES, SYMBOLES, SOURCES, LIENS, META } from './donnees.js';

/** Lecture en kana d'un mot noté avec furigana (« 幕府{ばくふ} » → « ばくふ ») : ce que la voix prononce. */
export const lectureKana = (s) => { try { return segmenterFurigana(s).map((x) => x.lecture ?? x.base).join(''); } catch { return s.replace(/\{[^}]*\}/g, ''); } };
const parId = new Map(CHAPITRES.map((c, i) => [c.id, i]));
const RENVOI = /⟦(\d+)⟧/g;

/** Paragraphe : texte français avec japonais en ligne ; chaque ⟦n⟧ devient un renvoi vers le point discuté n. */
function paragraphe(texte, chap, racine) {
  const p = h('p', {});
  let dernier = 0;
  for (const m of texte.matchAll(RENVOI)) {
    if (m.index > dernier) p.append(melange(fr(texte.slice(dernier, m.index).replace(/ $/, ''))));
    const n = Number(m[1]), d = chap.discute[n - 1];
    if (d) {
      const b = h('button', { type: 'button', class: 'hi-renvoi', 'aria-label': `Point discuté ${n} : ${SYMBOLES[d.s]}`, title: SYMBOLES[d.s] }, d.s);
      b.addEventListener('click', () => { const cible = racine.querySelector(`#hi-note-${n}`); if (cible) { cible.scrollIntoView({ block: 'center' }); cible.focus(); } });
      p.append(' ', b);
    }
    dernier = m.index + m[0].length;
  }
  if (dernier < texte.length) p.append(melange(fr(texte.slice(dernier))));
  return p;
}

function legende() {
  return h('dl', { class: 'hi-legende' }, Object.entries(SYMBOLES).map(([s, t]) => h('div', {}, h('dt', { 'aria-hidden': 'true' }, s), h('dd', {}, fr(t)))));
}

function sommaire() {
  return [
    h('header', { class: 'hi-tete' }, h('p', { class: 'hi-kanji', lang: 'ja', 'aria-hidden': 'true' }, '日本史'), h('h1', { tabindex: '-1' }, 'Histoire du Japon'),
      h('p', { class: 'chapeau' }, fr(`L’histoire du Japon des premiers habitants à nos jours, en ${CHAPITRES.length} chapitres courts. Chaque chapitre se lit en quelques minutes et apporte le vocabulaire japonais de son époque, avec sa lecture et sa prononciation.`))),
    h('section', { class: 'hi-carte', 'aria-labelledby': 'hi-leg-t' }, h('h2', { id: 'hi-leg-t' }, 'Lire les symboles'),
      h('p', {}, fr('Quand les sources ne s’accordent pas, un petit symbole le signale dans le texte ; le chapitre explique le désaccord en fin de page.')), legende()),
    ...PARTIES.map((pa) => h('section', { class: 'hi-partie', 'aria-labelledby': `hi-p-${pa.id}` },
      h('h2', { id: `hi-p-${pa.id}` }, fr(pa.titre), ' ', jaFurigana(pa.ja, 'span', { class: 'hi-partie-ja' })),
      h('ol', { class: 'hi-liste', start: String(CHAPITRES.findIndex((c) => c.partie === pa.id) + 1) }, CHAPITRES.filter((c) => c.partie === pa.id).map((c) => h('li', {},
        h('a', { href: `#/histoire/${c.id}`, class: 'hi-lien' },
          h('span', { class: 'hi-lien-titre' }, fr(c.titre)),
          h('span', { class: 'hi-lien-meta' }, jaFurigana(c.ja), h('span', {}, ' · ', fr(c.bornes)))))))),
    ),
    sourcesBloc(Object.keys(SOURCES), true),
  ];
}

function sourcesBloc(cles, general = false) {
  return h('section', { class: 'hi-sources', 'aria-labelledby': 'hi-src-t' }, h('h2', { id: 'hi-src-t' }, general ? 'Sources et méthode' : 'Sources recoupées'),
    general ? h('p', {}, fr('Le texte a été écrit pour KOTONOHA : il ne reproduit aucun passage des ouvrages ci-dessous, avec lesquels chaque fait a été recoupé. Quand ils divergent, le chapitre le dit au lieu de trancher.')) : null,
    h('ul', {}, cles.map((k) => h('li', {}, LIENS[k] ? h('a', { href: LIENS[k], target: '_blank', rel: 'noopener noreferrer' }, fr(SOURCES[k])) : fr(SOURCES[k])))),
    general ? h('p', { class: 'hi-note' }, fr(`Textes mis à jour le ${new Date(META.misAJour + 'T12:00:00').toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })}.`)) : null);
}

function chapitre(i, racine, etat) {
  const c = CHAPITRES[i], prec = CHAPITRES[i - 1], suiv = CHAPITRES[i + 1];
  const partie = PARTIES.find((p) => p.id === c.partie);
  const ecouter = (texte, b) => {
    etat.arret?.(); b.setAttribute('aria-pressed', 'true');
    etat.arret = lire([texte], { fin: () => b.setAttribute('aria-pressed', 'false'), erreur: () => { b.setAttribute('aria-pressed', 'false'); window.KDS?.toast?.('Aucune voix japonaise n’est disponible sur cet appareil.', { type: 'info' }); } });
  };
  return [
    h('nav', { class: 'hi-fil', 'aria-label': 'Fil d’Ariane' }, h('a', { href: '#/histoire' }, 'Histoire du Japon'), ' › ', fr(partie?.titre ?? '')),
    h('header', { class: 'hi-tete hi-tete-chap' },
      h('p', { class: 'hi-num' }, `Chapitre ${i + 1} sur ${CHAPITRES.length}`),
      h('h1', { tabindex: '-1' }, fr(c.titre)),
      h('p', { class: 'hi-epoque' }, jaFurigana(c.ja, 'span', { class: 'hi-epoque-ja' }), h('span', { class: 'hi-bornes' }, fr(c.bornes)))),
    h('div', { class: 'hi-corps' },
      h('article', { class: 'hi-texte' }, c.texte.map((t) => paragraphe(t, c, racine))),
      h('aside', { class: 'hi-carte hi-vocab', 'aria-labelledby': 'hi-voc-t' }, h('h2', { id: 'hi-voc-t' }, 'Vocabulaire utile'),
        h('ul', {}, c.vocab.map(([mot, sens]) => {
          const b = h('button', { type: 'button', class: 'hi-ecouter', 'aria-pressed': 'false', 'aria-label': `Écouter ${lectureKana(mot)}` }, '▶');
          b.addEventListener('click', () => ecouter(lectureKana(mot), b));
          return h('li', {}, jaFurigana(mot, 'span', { class: 'hi-mot' }), h('span', { class: 'hi-sens' }, fr(sens)), b);
        })))),
    c.discute.length ? h('section', { class: 'hi-discute', 'aria-labelledby': 'hi-disc-t' }, h('h2', { id: 'hi-disc-t' }, 'Points discutés'),
      h('ol', {}, c.discute.map((d, n) => h('li', { id: `hi-note-${n + 1}`, tabindex: '-1' }, h('span', { class: 'hi-symbole', title: SYMBOLES[d.s], 'aria-label': SYMBOLES[d.s] }, d.s), ' ', melange(fr(d.t))))),
      legende()) : null,
    sourcesBloc(c.sources),
    h('nav', { class: 'hi-suite', 'aria-label': 'Chapitres' },
      prec ? h('a', { href: `#/histoire/${prec.id}`, class: 'btn btn-secondaire', rel: 'prev' }, '← ', fr(prec.titre)) : h('a', { href: '#/histoire', class: 'btn btn-secondaire' }, '← Sommaire'),
      suiv ? h('a', { href: `#/histoire/${suiv.id}`, class: 'btn btn-principal', rel: 'next' }, fr(suiv.titre), ' →') : h('a', { href: '#/histoire', class: 'btn btn-principal' }, 'Retour au sommaire')),
  ];
}

export function vue(ctx, r) {
  const racine = h('div', { class: 'vue vue-histoire' }), etat = { arret: null };
  const id = r?.args?.[0], i = id ? parId.get(id) : undefined;
  if (id && i === undefined) {
    racine.append(h('h1', { tabindex: '-1' }, 'Chapitre introuvable'), h('p', {}, 'Ce chapitre n’existe pas. ', h('a', { href: '#/histoire', class: 'lnk' }, 'Revenir au sommaire'), '.'));
    return { titre: 'Histoire du Japon', element: racine };
  }
  racine.append(...(i === undefined ? sommaire() : chapitre(i, racine, etat)));
  return { titre: i === undefined ? 'Histoire du Japon' : `${CHAPITRES[i].titre} · Histoire`, element: racine, fin() { etat.arret?.(); } };
}
