// KOTONOHA 2 · présentation des paquets « à la V1 » (vocabulaire et fiches) : grande carte d'un corpus (emblème teint, titre,
// jauge maîtrisés / en cours, quatre compteurs), carte d'une étape, en-tête d'un paquet. Affichage seulement : les nombres sont
// calculés par l'appelant à partir du journal (moteur des fiches ou consolidation du vocabulaire).
//
// Bilan attendu : { n, nouveaux, enCours, maitrises, aReviser, reussite? (0..1|null) }
import { h, NB } from './dom.js';

const fmt = (n) => new Intl.NumberFormat('fr-FR').format(n);
const pct = (x, n) => (n ? Math.round((x / n) * 100) : 0);
const fixer = (el, k, v) => { el.style.setProperty(k, String(v)); return el; };

/** Jauge : maîtrisés en aplat, en cours en hachures. */
export function jauge(b, grande = false) {
  const pm = pct(b.maitrises, b.n), pc = Math.min(100 - pm, pct(b.enCours, b.n));
  return h('div', { class: `pq-jauge${grande ? ' pq-jauge-grande' : ''}`, role: 'img', 'aria-label': `${pm}${NB}% maîtrisés, ${pc}${NB}% en cours` },
    fixer(h('i', { class: 'pq-mt' }), '--l', `${pm}%`), fixer(h('i', { class: 'pq-cr' }), '--l', `${pc}%`));
}

/** « 4 % maîtrisés · 5 041 mots · réussite 91 % ». */
export function ligneBilan(b, { unite = 'mot', reussite = false } = {}) {
  const r = b.reussite === null || b.reussite === undefined ? '—' : `${Math.round(b.reussite * 100)}${NB}%`;
  return h('p', { class: 'pq-pct' }, h('b', {}, `${pct(b.maitrises, b.n)}${NB}%`), ` maîtrisés · ${fmt(b.n)}${NB}${b.n > 1 ? `${unite}s` : unite}`, reussite ? ` · réussite ${r}` : '');
}

/** Les quatre compteurs de la V1. */
export function compteurs(b) {
  const c = (classe, n, t) => h('span', { class: `pq-c ${classe}` }, h('b', {}, fmt(n)), t);
  return h('p', { class: 'pq-compteurs' }, c('', b.nouveaux, 'nouveaux'), c('', b.enCours, 'en cours'), c('pq-g', b.maitrises, 'maîtrisés'), c('pq-r', b.aReviser, 'à réviser'));
}

/** Emblème teint (deux idéogrammes, vertical dans les cartes, horizontal en tête de page). */
export const embleme = (k) => h('span', { class: 'pq-k', lang: 'ja', 'aria-hidden': 'true' }, k);

/** Grande carte d'un corpus (lien vers sa page) ; sans bilan, une simple ligne de pied. */
export function carteCorpus({ k, titre, desc, href, bilan = null, unite, pied = null }) {
  return h('a', { class: 'pq-corpus', href },
    embleme(k),
    h('span', { class: 'pq-corpus-t' }, h('span', { class: 'pq-titre' }, titre), desc ? h('span', { class: 'pq-desc' }, desc) : null,
      bilan ? [jauge(bilan, true), ligneBilan(bilan, { unite }), compteurs(bilan)] : null, pied ? h('span', { class: 'pq-pct' }, pied) : null));
}

/** Carte d'une étape (sous-paquet, tranche, leçon). */
export function carteEtape({ titre, sous = null, href, bilan, unite = 'mot' }) {
  const etat = bilan.nouveaux === bilan.n ? h('span', {}, 'non commencée') : bilan.aReviser ? h('span', { class: 'pq-r' }, `${fmt(bilan.aReviser)} à réviser`) : null;
  return h('a', { class: 'pq-etape', href },
    h('span', { class: 'pq-etape-t' }, h('b', {}, titre), h('span', {}, `${fmt(bilan.n)}${NB}${bilan.n > 1 ? `${unite}s` : unite}`)),
    sous ? h('span', { class: 'pq-etape-sous' }, sous) : null,
    jauge(bilan), h('span', { class: 'pq-etape-s' }, h('span', {}, `${pct(bilan.maitrises, bilan.n)}${NB}% maîtrisés`), etat));
}

/** En-tête d'une page de paquet : fil d'Ariane, emblème, titre, description. */
export function entetePaquet({ fil, k, titre, desc }) {
  return h('header', { class: 'pq-tete' },
    fil?.length ? h('nav', { class: 'pq-fil', 'aria-label': 'Fil d’Ariane' }, ...fil.flatMap(([t, href], i) => [i ? ' / ' : null, href ? h('a', { class: 'lnk', href }, t) : h('span', { 'aria-current': 'page' }, t)]).filter(Boolean)) : null,
    h('div', { class: 'pq-tete-l' }, embleme(k), h('div', {}, h('h2', { class: 'pq-tete-titre' }, titre), desc ? h('p', { class: 'pq-desc' }, desc) : null)));
}

/** Résumé d'un paquet (carte de tête de page) : jauge, ligne, compteurs, actions. */
export function resumePaquet(bilan, actions, { unite = 'mot' } = {}) {
  return h('section', { class: 'pq-resume carte', 'aria-label': 'Bilan du paquet' }, jauge(bilan, true), ligneBilan(bilan, { unite, reussite: true }), compteurs(bilan),
    actions?.length ? h('div', { class: 'barre-actions pq-actions' }, ...actions) : null);
}
