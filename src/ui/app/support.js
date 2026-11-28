// KOTONOHA 2.0 · supports des questions de compréhension : texte à lire et dialogue à écouter. Partagés par la leçon,
// les séries d'exercices (révision, test de module) et l'examen d'entraînement : une question de lecture ou d'écoute
// n'est jamais posée sans son texte ou son dialogue.
import { h, jaFurigana } from './dom.js';
import { bouton } from './composants-app.js';
import { lirePref } from '../../app/etude.js';
import { sansFurigana } from '../../core/catalogue.js';
import { voixJaponaise, lire } from './voix.js';

const NB = ' ';
const locuteur = (p) => (p === 'F' ? 'Femme' : p === 'M' ? 'Homme' : p);

/** Texte à lire : titre et paragraphes. `e` : {title, paras}. */
export function blocTexte(e) {
  return [e.title ? h('p', { class: 'sous-rubrique' }, jaFurigana(e.title)) : null, ...e.paras.map((p) => jaFurigana(p, 'p', { class: 'lecture-texte' }))];
}

/**
 * Dialogue à écouter : lecture seulement sur action ; transcription repliable. `e` : {title, lines}.
 * @param {any} ctx @param {{title?: string, lines: string[][]}} e @param {string} id @param {any} [entete] nœud placé sous le titre (mention de validation)
 */
export function blocEcoute(ctx, e, id, entete = null) {
  const etat = h('p', { class: 'aide-courte', role: 'status' });
  const phrases = e.lines.map((x) => sansFurigana(x[1]));
  const LIB = 'Écouter le dialogue', STOP = 'Arrêter la lecture';
  let arret = null, bloque = false;
  const btn = bouton(LIB, 'btn-secondaire', async () => {
    if (bloque) return;
    if (arret) { arret(); arret = null; btn.textContent = LIB; etat.textContent = 'Lecture arrêtée.'; return; }
    etat.textContent = 'Lecture en cours.'; btn.textContent = STOP;
    arret = lire(phrases, {
      fin: () => { arret = null; btn.textContent = LIB; etat.textContent = 'Lecture terminée.'; },
      erreur: () => { arret = null; btn.textContent = LIB; etat.textContent = 'La lecture a échoué : la voix du navigateur n’a pas répondu. Le texte reste lisible ci-dessous.'; },
    });
  });
  const maj = () => {
    const active = lirePref(ctx.journal, 'voix.active', true), voix = voixJaponaise();
    bloque = !active || !voix;
    if (bloque) btn.setAttribute('aria-disabled', 'true'); else btn.removeAttribute('aria-disabled');
    if (arret) return;
    etat.textContent = !active ? 'La synthèse vocale est désactivée dans les réglages.' : !voix ? 'Synthèse vocale indisponible : aucune voix japonaise n’est installée sur cet appareil. Le texte reste lisible ci-dessous.' : 'Une voix japonaise est disponible. La lecture ne démarre que sur votre action.';
  };
  maj();
  return { maj, arreter: () => { if (arret) { arret(); arret = null; } }, noeuds: [e.title ? h('p', { class: 'sous-rubrique' }, jaFurigana(e.title)) : null, entete, h('div', { class: 'barre-actions' }, btn), etat,
    h('details', { class: 'transcription', id: `${id}-transcription` }, h('summary', {}, 'Afficher la transcription'),
      h('ul', { class: 'dialogue' }, ...e.lines.map((x) => h('li', {}, h('span', { class: 'locuteur' }, `${locuteur(x[0])}${NB}: `), jaFurigana(x[1])))))] };
}

/**
 * Support d'une question (item `support` : {cle, type: 'lecture'|'ecoute', title, paras|lines}), replié dans un encadré
 * pour ne pas masquer la question. Rien si l'item n'en a pas.
 * @param {any} ctx @param {any} q @param {string} id @param {{ouvert?: boolean}} [o]
 */
export function supportQuestion(ctx, q, id, { ouvert = true } = {}) {
  const s = q.support;
  if (!s) return null;
  const corps = s.type === 'ecoute' ? blocEcoute(ctx, s, `${id}-sup`).noeuds : blocTexte(s);
  return h('details', { class: 'support-question', id: `${id}-support`, ...(ouvert ? { open: '' } : {}) },
    h('summary', {}, s.type === 'ecoute' ? 'Dialogue de la question' : 'Texte de la question'), ...corps);
}
