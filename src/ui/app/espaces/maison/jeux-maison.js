// KOTONOHA 2 · la salle de jeux de la maison (coin « Jouer », table basse du salon et engawa du jardin) : une enquête en roman
// visuel, un quiz télévisé de culture japonaise et la pêche aux poissons rouges. Pour sortir des révisions : rien n'y est noté
// dans le parcours. L'élément est gardé d'un rendu de la fenêtre à l'autre, pour que la partie en cours ne s'interrompe pas.
import { monterEnquete, lirePartie, FINS, INDICES } from './enquete.js';
import { monterQuiz, lireRecord as recordQuiz, PAR_PARTIE } from './quiz.js';
import { monterKingyo, lireRecord as recordKingyo } from './kingyo.js';

/** Chaque jeu a sa musique (un disque de la radio, du même nom que le jeu). */
export const JEUX_MAISON = Object.freeze([
  { id: 'enquete', nom: 'Les lanternes du quartier', genre: 'Enquête · roman visuel', texte: 'Trois jours avant le matsuri, les lanternes du festival ont disparu. Interrogez les habitants, remplissez le carnet d’indices, et trouvez qui, pourquoi, où. Trois fins.', monter: monterEnquete,
    bilan: () => { const p = lirePartie(); return `${p.indices.length} indice${p.indices.length > 1 ? 's' : ''} sur ${Object.keys(INDICES).length} · fins : ${p.fins.length} sur ${Object.keys(FINS).length}`; } },
  { id: 'quiz', nom: 'Le grand quiz du samedi', genre: 'Jeu télévisé · culture', texte: 'Dix questions sur le Japon (fêtes, lieux, traditions), un joker 50/50 et une anecdote à chaque réponse.', monter: monterQuiz,
    bilan: () => `Record : ${recordQuiz()} sur ${PAR_PARTIE}` },
  { id: 'kingyo', nom: 'Kingyo-sukui', genre: 'Adresse · stand de fête', texte: 'La pêche aux poissons rouges : plongez la poi de papier, relevez-la sans la déchirer.', monter: monterKingyo,
    bilan: () => `Record : ${recordKingyo()} poisson${recordKingyo() > 1 ? 's' : ''}` },
]);

/** @param {{ h: Function, jaFurigana: Function, melange: Function, dire: (t: string) => void, son: (nom: string) => void, reduit: () => boolean, musique?: (disque: string|null) => void }} api */
export function creerSalle(api) {
  const { h } = api;
  let jeu = null, instance = null;
  const zone = h('div', { class: 'mj-zone' });
  const element = h('div', { class: 'mj-salle' });

  function menu(focus = null) {
    instance?.detruire(); instance = null; jeu = null; api.musique?.(null);
    element.replaceChildren(
      h('p', { class: 'mai-aide' }, 'Des jeux pour sortir un peu des révisions : rien n’y est compté dans votre parcours. Les parties et les records restent sur cet appareil.'),
      h('ul', { class: 'mj-liste' }, JEUX_MAISON.map((j) => h('li', {},
        h('button', { type: 'button', class: 'mj-carte', 'data-action': `jeu-${j.id}`, on: { click: () => lancer(j.id) } },
          h('strong', { class: 'mj-carte-nom' }, j.nom), h('span', { class: 'mj-carte-genre' }, j.genre), h('span', { class: 'mj-carte-texte' }, j.texte), h('span', { class: 'mj-carte-bilan' }, j.bilan()))))),
      h('p', { class: 'mai-aide' }, 'Envie de calme plutôt ? ', h('a', { class: 'lnk', href: '#/jeux' }, 'Les jeux contemplatifs du jardin'), ' (étang aux koi, jardin de sable, lucioles…).'));
    if (focus) element.querySelector(focus)?.focus();
  }
  function lancer(id) {
    jeu = JEUX_MAISON.find((j) => j.id === id); if (!jeu) return;
    element.replaceChildren(h('p', { class: 'mj-retour' }, h('button', { type: 'button', class: 'lnk mj-lien', 'data-action': 'jeux-menu', on: { click: () => menu(`[data-action="jeu-${id}"]`) } }, '← Tous les jeux')), zone);
    instance = jeu.monter(zone, api);
    api.musique?.(jeu.id);
    element.querySelector('.mj-vn button, .mj-vn [tabindex], canvas[tabindex]')?.focus();
  }
  menu();
  return {
    element,
    /** La fenêtre se ferme : on arrête les animations (la partie reste où elle en est). */
    pause() { instance?.pause?.(); api.musique?.(null); },
    /** La fenêtre se rouvre sur le coin « Jouer ». */
    reprendre() { if (instance) { instance.reprendre?.(); api.musique?.(jeu.id); } else menu(); },
    detruire() { instance?.detruire(); instance = null; api.musique?.(null); },
  };
}
