// KOTONOHA 2 · l'échoppe d'une destination du voyage : une devanture en pixel art, le porte-monnaie et les objets de la ville.
// Ouverte seulement quand l'étape est atteinte. Un objet acheté rejoint la maison (#/maison). Ni offre limitée, ni tirage au sort :
// les prix sont fixes et tout reste en vente.
import { h, jaFurigana, NB } from '../../dom.js';
import { hashPour } from '../../routeur.js';
import { svgPixel } from './pixel.js';
import { PIECE, ECHOPPE } from './images.js';
import { ECHOPPES, NOREN, TYPES } from './catalogue.js';
import { bourse, imageObjet, acheter, texteMon } from './etat.js';
import { XP_PAR_MON } from '../../../../core/boutique.js';

/** Montant avec la pièce stylisée : la pièce est décorative, le texte dit le nombre. */
export const montant = (n, classe = 'mon') => h('span', { class: classe }, svgPixel(PIECE, { classe: 'px-img mon-piece' }), h('span', { class: 'mon-n' }, texteMon(n)));

/** Porte-monnaie (solde et explication courte). */
export function porteMonnaieEl(b) {
  return h('p', { class: 'mon-bourse' }, h('span', { class: 'mon-bourse-titre' }, 'Votre bourse', NB, ': '), montant(b.solde, 'mon mon-grand'),
    h('span', { class: 'mon-bourse-aide' }, `1${NB}mon pour ${XP_PAR_MON}${NB}XP gagnés. Dépenser ne retire rien à votre niveau.`));
}

/**
 * Section « échoppe » d'une destination.
 * @param {any} ctx @param {{id: string, name: string}} lieu @param {boolean} ouvert
 */
export function echoppe(ctx, lieu, ouvert) {
  const section = h('section', { class: 'ech', 'aria-labelledby': `ech-titre-${lieu.id}`, 'data-echoppe': lieu.id });
  const objets = ECHOPPES[lieu.id] ?? [];

  function rendre(focus = null) {
    const b = bourse(ctx);
    const devanture = svgPixel(ECHOPPE, { classe: 'px-img ech-devanture', remplace: { Q: NOREN[lieu.id] ?? 'B' } });
    section.replaceChildren(
      h('div', { class: 'ech-tete' }, devanture,
        h('div', {}, h('h3', { class: 'ech-titre', id: `ech-titre-${lieu.id}` }, `L’échoppe de ${lieu.name}`),
          h('p', { class: 'ech-chapeau' }, 'Des souvenirs, des tenues, des décors et des lectures pour votre maison. Les pièces se gagnent en étudiant ; tout reste en vente, sans limite de temps.'))),
      porteMonnaieEl(b),
      h('ul', { class: 'ech-liste' }, objets.map((o) => carte(o, b))),
      h('p', { class: 'ech-maison' }, h('a', { href: hashPour('maison') }, 'Entrer dans la maison'), ' pour ranger, porter ou lire vos achats.'));
    if (focus) section.querySelector(`[data-objet="${focus}"] .ech-etat, [data-objet="${focus}"] button`)?.focus();
  }

  function carte(o, b) {
    const a = b.achats.has(o.id), manque = o.prix - b.solde;
    const etat = a
      ? h('p', { class: 'ech-etat ech-possede', tabindex: '-1' }, 'Dans votre maison · ', h('span', {}, TYPES[o.type].lieu))
      : !ouvert
        ? h('p', { class: 'ech-etat' }, 'Échoppe fermée tant que l’étape n’est pas atteinte.')
        : h('button', { type: 'button', class: 'btn btn-principal ech-acheter', 'aria-describedby': `ech-p-${o.id}`, disabled: manque > 0 ? true : null, on: { click: () => payer(o) } },
          manque > 0 ? `Il manque ${texteMon(manque)}` : `Acheter`);
    return h('li', { class: a ? 'ech-objet ech-a' : 'ech-objet', 'data-objet': o.id, 'data-type': o.type },
      h('div', { class: `ech-image ech-image-${o.type}` }, svgPixel(imageObjet(o), { classe: 'px-img' })),
      h('div', { class: 'ech-corps' },
        h('p', { class: 'ech-type' }, TYPES[o.type].nom),
        h('h4', { class: 'ech-nom' }, o.nom, o.ja ? [' ', jaFurigana(o.ja, 'span', { class: 'ech-ja' })] : null),
        o.resume ? h('p', { class: 'ech-resume' }, o.resume) : null,
        h('p', { class: 'ech-prix', id: `ech-p-${o.id}` }, h('span', { class: 'km-sr' }, 'Prix : '), montant(o.prix))),
      etat);
  }

  async function payer(o) {
    let r;
    try { r = await acheter(ctx, o, ouvert); } catch (e) { ctx.echec(e); return; }
    if (!r.ok) { rendre(o.id); return; }
    ctx.confirmer(r.res, `${o.nom} rejoint votre maison (${TYPES[o.type].lieu.toLowerCase()}).`);
    rendre(o.id);
  }

  rendre();
  return { element: section, maj: () => rendre() };
}
