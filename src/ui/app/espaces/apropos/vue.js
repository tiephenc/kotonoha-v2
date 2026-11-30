// KOTONOHA 2 · À propos, soutien, mentions légales, confidentialité, crédits et licences (#/apropos, #/apropos/mentions,
// #/apropos/credits, #/apropos/soutenir). Repris de la V1 (viewApropos, supportSection, mentionsSection), mis à jour pour la V2 :
// synchronisation chez Google Firebase (Europe), aucun cadre Ko-fi intégré (la politique de sécurité interdit les cadres tiers).
import { h, ja } from '../../dom.js';
import { AMBIANCES } from '../../../focus.js';

const NB = ' ';
const CONTACT = 'tiephen.chauvin@etu.univ-amu.fr';
const KOFI = 'https://ko-fi.com/tiephenchauvin';
const lienExt = (href, texte) => h('a', { class: 'lnk', href, target: '_blank', rel: 'noopener noreferrer' }, texte, h('span', { class: 'kds-masque' }, ' (nouvel onglet)'));

const ANCRES = { mentions: 'ap-mentions', credits: 'ap-credits', soutenir: 'ap-soutenir', confidentialite: 'ap-confidentialite' };

export function vue(ctx, r) {
  const ancre = ANCRES[r?.args?.[0]];
  const sommaire = h('nav', { class: 'ap-sommaire', 'aria-label': 'Sur cette page' },
    h('ul', {}, ...[['ap-kotonoha', 'Kotonoha'], ['ap-soutenir', 'Soutenir'], ['ap-mentions', 'Mentions légales'], ['ap-confidentialite', 'Confidentialité'], ['ap-credits', 'Crédits et licences']]
      .map(([id, t]) => h('li', {}, h('a', { href: `#/apropos/${Object.keys(ANCRES).find((k) => ANCRES[k] === id) ?? ''}`.replace(/\/$/, ''), 'data-cible': id }, t)))));
  sommaire.addEventListener('click', (e) => {
    const a = e.target.closest('a[data-cible]'); if (!a) return;
    const cible = element.querySelector(`#${a.dataset.cible}`); if (!cible) return;
    e.preventDefault(); cible.scrollIntoView({ block: 'start' }); cible.querySelector('h2')?.focus({ preventScroll: true });
  });

  const element = h('div', { class: 'vue vue-apropos' },
    h('header', { class: 'ap-tete' },
      h('p', { class: 'ap-kanji', 'aria-hidden': 'true' }, ja('言の葉')),
      h('h1', { tabindex: '-1' }, 'À propos de KOTONOHA')),
    h('div', { class: 'ap-corps' }, sommaire,
      h('div', { class: 'ap-texte' },
        h('section', { id: 'ap-kotonoha', 'aria-labelledby': 'ap-h-k' }, h('h2', { id: 'ap-h-k', tabindex: '-1' }, 'Kotonoha'),
          h('p', {}, '« Kotonoha » (', ja('言の葉'), ') signifie « les feuilles des mots » : l’image classique de la langue japonaise. Le site accompagne la préparation du JLPT, du N5 au N1, en français : parcours de leçons, répétition espacée, vocabulaire par fréquence, kanji et leur tracé, lecture, écoute, atelier d’écriture, examens d’entraînement, voyage et salle de détente.'),
          h('p', {}, 'Les explications, phrases, textes, dialogues et exercices ont été rédigés pour le site ; aucun manuel n’est reproduit. Le niveau JLPT de chaque contenu est une estimation, jamais une certification ; chaque contenu indique s’il a fait l’objet d’un contrôle.'),
          h('p', {}, 'Le développeur : Titi (Tiéphen Chauvin), étudiant en LCSA (Langues, cultures et sociétés d’Asie) à Aix-Marseille Université. Kotonoha est né de ses propres révisions du JLPT.'),
          h('p', {}, `Une remarque, une erreur repérée, une idée${NB}? `, h('a', { class: 'lnk', href: `mailto:${CONTACT}` }, CONTACT))),
        h('section', { id: 'ap-soutenir', 'aria-labelledby': 'ap-h-s', class: 'ap-soutien' }, h('h2', { id: 'ap-h-s', tabindex: '-1' }, 'Soutenir KOTONOHA'),
          h('p', {}, 'Kotonoha est gratuit, sans publicité ni traceur, et le restera. Il est développé par un étudiant sur son temps libre. Si le site vous aide, vous pouvez contribuer à son hébergement et à son développement, une fois ou chaque mois.'),
          h('p', {}, h('a', { class: 'btn btn-principal', href: KOFI, target: '_blank', rel: 'noopener noreferrer' }, 'Soutenir sur Ko-fi', h('span', { class: 'kds-masque' }, ' (nouvel onglet)'))),
          h('p', { class: 'aide-courte' }, 'Le paiement se fait entièrement sur Ko-fi : Kotonoha ne voit ni ne conserve aucune donnée bancaire. Le soutien ne débloque aucune fonction : tout le site reste accessible à tous.')),
        h('section', { id: 'ap-mentions', 'aria-labelledby': 'ap-h-m' }, h('h2', { id: 'ap-h-m', tabindex: '-1' }, 'Mentions légales'),
          h('p', {}, `Éditeur${NB}: Titi (Tiéphen Chauvin), à titre personnel et non professionnel. Contact${NB}: `, h('a', { class: 'lnk', href: `mailto:${CONTACT}` }, CONTACT), '.'),
          h('p', {}, `Directeur de la publication${NB}: Tiéphen Chauvin.`),
          h('p', {}, `Hébergement${NB}: GitHub Pages (GitHub, Inc., 88 Colin P. Kelly Jr. Street, San Francisco, CA 94107, États-Unis).`),
          h('p', {}, 'Kotonoha n’est affilié ni à la Japan Foundation, ni au Japan Educational Exchanges and Services (JEES), organisateurs du Japanese-Language Proficiency Test (JLPT). Les questions sont originales et ne reproduisent pas les épreuves officielles.')),
        h('section', { id: 'ap-confidentialite', 'aria-labelledby': 'ap-h-c' }, h('h2', { id: 'ap-h-c', tabindex: '-1' }, 'Confidentialité'),
          h('ul', { class: 'ap-liste' },
            h('li', {}, 'Sans compte : votre progression, vos notes et vos textes restent dans le stockage de votre navigateur, sur votre appareil. Rien n’est envoyé.'),
            h('li', {}, 'Avec un compte (facultatif) : votre adresse électronique et vos données d’étude sont conservées pour synchroniser vos appareils et garder des sauvegardes, chez Google Firebase (base de données en Europe, région eur3). Le mot de passe n’est jamais stocké par Kotonoha. Vos textes personnels ne quittent l’appareil que pour cette synchronisation, et chaque compte ne peut lire que ses propres données.'),
            h('li', {}, 'Ces données ne servent qu’à cela ; elles ne sont ni vendues ni partagées. Aucune mesure d’audience, aucun traceur, aucune publicité.'),
            h('li', {}, 'Vous pouvez à tout moment exporter toutes vos données (Réglages), effacer définitivement un texte, ou supprimer votre compte (Profil, puis Compte), ce qui efface aussi vos données en ligne.'),
            h('li', {}, 'Votre progression de la V1, si elle est présente dans ce navigateur, n’est que lue par la V2, jamais modifiée.'))),
        h('section', { id: 'ap-credits', 'aria-labelledby': 'ap-h-cr' }, h('h2', { id: 'ap-h-cr', tabindex: '-1' }, 'Crédits et licences'),
          h('ul', { class: 'ap-liste' },
            h('li', {}, `Vocabulaire par fréquence et dictionnaire de lecture${NB}: JMdict et KANJIDIC, Electronic Dictionary Research and Development Group (EDRDG), licence CC BY-SA 4.0. `, lienExt('https://www.edrdg.org/edrdg/licence.html', 'Licence')),
            h('li', {}, `Ordre des traits des kanji et des kana${NB}: KanjiVG, © Ulrich Apel, licence CC BY-SA 3.0. `, lienExt('https://kanjivg.tagaini.net', 'KanjiVG')),
            h('li', {}, `Polices Shippori Mincho B1 et Zen Kaku Gothic New${NB}: SIL Open Font License 1.1.`),
            h('li', {}, `Lecture des paquets Anki${NB}: sql.js, licence MIT ; décompression zstd${NB}: fzstd, © Arjun Barrett, licence MIT.`),
            h('li', {}, `Kamon${NB}: dessins repris de Wikimedia Commons (formes conservées, couleurs adaptées au thème), sous licence CC BY-SA 3.0, CC BY-SA 4.0 ou dans le domaine public selon l’emblème ; auteur et licence de chacun sont indiqués dans l’espace Kamon.`),
            h('li', {}, `Jours fériés japonais${NB}: règles du Cabinet Office ; équinoxes publiées par l’Observatoire astronomique national (`, ja('国立天文台'), ').'),
            h('li', {}, `Ambiances sonores${NB}: `, ...AMBIANCES.flatMap((a, i) => [i ? ' ; ' : '', `${a.titre} (${a.credit}, ${a.licence})`]), '.'),
            h('li', {}, 'Illustrations, textes et exercices : créations originales pour Kotonoha. Contenus des leçons repris de KOTONOHA V1 : usage personnel.'))))));

  if (ancre) queueMicrotask(() => { const c = element.querySelector(`#${ancre}`); if (c) { c.scrollIntoView({ block: 'start' }); c.querySelector('h2')?.focus({ preventScroll: true }); } });
  return { titre: 'À propos', element };
}
