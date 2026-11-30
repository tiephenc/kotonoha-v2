// KOTONOHA 2 · espace Écoute, mode « Comprendre » : les questions de compréhension orale de l'écoute, sur les vraies questions du
// catalogue (leurs réponses alimentent les révisions). Le dialogue s'écoute avec le poste ; sa transcription reste repliée.
import { h } from '../../dom.js';
import { note, lien, bouton } from '../../composants-app.js';
import { jouerSerie } from '../../vue-exercices.js';
import { melangerItem } from '../../../../core/melange.js';
import { preparer } from '../../../../core/exercices.js';
import { graineSession } from '../../graine.js';
import { adresse, etudePerso, pluriel } from './commun.js';

/** @param {{ctx: any, e: any}} env */
export function pageComprendre({ ctx, e }) {
  const zone = h('div', { class: 'ec-serie', 'aria-live': 'polite' });
  const carte = h('section', { class: 'carte ec-carte-di', 'aria-labelledby': 'ec-q-t' }, h('h2', { id: 'ec-q-t' }, 'Compréhension orale'), zone);
  let essai = 0;

  function accueil() {
    if (!e.questions.length) { zone.replaceChildren(h('p', {}, 'Cette écoute n’a pas de question dans le catalogue. Essayez la dictée ou le shadowing.')); return; }
    if (!etudePerso(ctx)) {
      zone.replaceChildren(note({ type: 'info', texte: 'Les questions font partie de l’étude personnelle, désactivée sur cet appareil.' }), h('p', {}, 'Vous pouvez l’activer dans ', lien('#/reglages', 'les réglages'), '.'));
      return;
    }
    const prep = preparer(e.questions, { n: e.questions.length, graine: `${graineSession()}|ecq|${e.id}`, personnel: true });
    if (!prep.disponible) { zone.replaceChildren(note({ type: 'info', texte: 'Aucune question n’est disponible pour cette écoute.' })); return; }
    zone.replaceChildren(h('p', {}, `${pluriel(prep.items.length, 'question')} sur ce dialogue. Écoutez-le d’abord (bouton « Écouter le dialogue » dans l’encadré), puis répondez ; la transcription reste repliée.`),
      h('div', { class: 'barre-actions' }, bouton('Commencer les questions', 'btn-principal', async () => lancer(prep.items))));
  }

  function lancer(items) {
    if (!ctx.journal.canStartActivity()) { ctx.echec(Object.assign(new Error('actions en attente'), { code: 'blocked' })); return; }
    const graine = `${graineSession()}|ecqm${essai++}`;
    jouerSerie(ctx, zone, items.map((it) => melangerItem(it, graine)), {
      prefixe: `ecq${essai}`, arreter: false,
      resume: (res, _p, aff) => {
        const t = h('h3', { tabindex: '-1' }, 'Résultat');
        aff([t, h('p', { class: 'ex-score' }, `${pluriel(res.justes, 'bonne réponse')} sur ${res.total}.`),
          h('p', { class: 'aide-courte' }, 'Vérifiez avec la transcription pour comprendre ce qui vous a échappé, puis refaites la série.'),
          h('div', { class: 'barre-actions' }, bouton('Refaire la série', 'btn-principal', async () => accueil()), lien(adresse(e.id, 'ecouter'), 'Relire la transcription', 'btn btn-secondaire'), lien(adresse(e.id, 'dictee'), 'Faire la dictée', 'btn btn-secondaire'))]);
        t.focus();
      },
    });
  }

  accueil();
  return { noeuds: [carte], fin: () => {}, maj: () => {} };
}
