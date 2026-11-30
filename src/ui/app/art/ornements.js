// KOTONOHA 2 · art partagé : ornements d'en-tête de page. Le sceau est un carré teint (kakishibu, indigo la nuit) portant
// un kanji en réserve : il nomme le lieu, à côté du h1, sans remplacer le titre (décoratif, aria-hidden).
import { h } from '../dom.js';

/** Sceau décoratif d'une page. @param {string} k kanji (un ou deux signes) */
export const sceau = (k) => h('span', { class: 'sceau', lang: 'ja', 'aria-hidden': 'true' }, k);

/**
 * En-tête de page composé : sceau, h1 (l'unique titre de la vue), puis éléments d'accompagnement (chapeau, plaques…).
 * @param {string} k @param {HTMLElement} titre h1 @param {...any} suite
 */
export const enteteVue = (k, titre, ...suite) => h('header', { class: 'entete-vue' }, sceau(k), h('div', { class: 'entete-vue-texte' }, titre, ...suite));
