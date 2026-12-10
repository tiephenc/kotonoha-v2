// KOTONOHA 2 · registre des espaces chargés à la demande. Chaque module exporte `vue(ctx, r)` et rend `{titre, element, fin?, maj?}`
// comme les autres vues ; `r.args` porte les segments d'adresse après le nom de l'espace (#/vocab/liste/jm-01 → ['liste', 'jm-01']).
// `catalogue` : l'espace a besoin du catalogue des leçons (ctx.cat), que la coquille charge avant de l'afficher.
// `css` : feuille propre à l'espace, chargée une fois (la politique de sécurité interdit les styles en ligne).
// `css` peut nommer plusieurs feuilles (le voyage reprend celle de la maison pour ses échoppes).
/** @type {Readonly<Record<string, {charger: () => Promise<any>, catalogue: boolean, css?: string|string[]}>>} */
export const REGISTRE = Object.freeze({
  carte: { charger: () => import('./carte/vue.js'), catalogue: true, css: 'carte/carte.css' },
  foret: { charger: () => import('./foret/vue.js'), catalogue: true, css: 'foret/foret.css' },
  defi: { charger: () => import('./defi/vue.js'), catalogue: true, css: 'defi/defi.css' },
  fiches: { charger: () => import('./fiches/vue.js'), catalogue: true, css: 'fiches/fiches.css' },
  vocab: { charger: () => import('./vocab/vue.js'), catalogue: true, css: 'vocab/vocab.css' },
  kanji: { charger: () => import('./kanji/vue.js'), catalogue: true, css: 'kanji/kanji.css' },
  lire: { charger: () => import('./lire/vue.js'), catalogue: true, css: 'lire/lire.css' },
  ecoute: { charger: () => import('./ecoute/vue.js'), catalogue: true, css: 'ecoute/ecoute.css' },
  atelier: { charger: () => import('./atelier/vue.js'), catalogue: false, css: 'atelier/atelier.css' },
  examens: { charger: () => import('./examens/vue.js'), catalogue: true, css: 'examens/examens.css' },
  progres: { charger: () => import('./profil/progres.js'), catalogue: true, css: 'profil/profil.css' },
  maitrise: { charger: () => import('./profil/maitrise.js'), catalogue: true, css: 'profil/profil.css' },
  calendrier: { charger: () => import('./profil/calendrier.js'), catalogue: false, css: 'profil/profil.css' },
  carnet: { charger: () => import('./profil/carnet.js'), catalogue: false, css: 'profil/profil.css' },
  profil: { charger: () => import('./profil/profil.js'), catalogue: false, css: 'profil/profil.css' },
  voyage: { charger: () => import('./voyage/voyage.js'), catalogue: true, css: ['voyage/voyage.css', 'maison/maison.css'] },
  maison: { charger: () => import('./maison/vue.js'), catalogue: true, css: 'maison/maison.css' },
  kamon: { charger: () => import('./voyage/kamon.js'), catalogue: false, css: 'voyage/voyage.css' },
  culture: { charger: () => import('./voyage/culture.js'), catalogue: false, css: 'voyage/voyage.css' },
  histoire: { charger: () => import('./histoire/vue.js'), catalogue: false, css: 'histoire/histoire.css' },
  apropos: { charger: () => import('./apropos/vue.js'), catalogue: false, css: 'apropos/apropos.css' },
  quetes: { charger: () => import('./quetes/vue.js'), catalogue: true },
  jeux: { charger: () => import('./detente/jeux.js'), catalogue: false, css: 'detente/detente.css' },
});
