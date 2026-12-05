// KOTONOHA 2.0 · carnet d'erreurs (F-M01, F-I04) : les questions dont la dernière réponse est fausse, avec la bonne réponse,
// l'explication et la leçon à relire ; on peut les retravailler tout de suite. Source : le journal (core/suivi), rien d'autre.
// Les mêmes questions reviennent aussi d'elles-mêmes dans les révisions (reprise le lendemain, puis répétition espacée).
import { h, melange } from './dom.js';
import { bouton, lien, note } from './composants-app.js';
import { hashPour, etiquetteLecon } from './routeur.js';
import { suivi } from './revision-banque.js';
import { melangerItem } from '../../core/melange.js';
import { jouerSerie } from './vue-exercices.js';
import { graineSession } from './graine.js';
import { lireSignalements, ecrireSignalements, telechargerSignalements, MOTIFS } from './signalements.js';

const NB = ' ';
export const TAILLE_SERIE = 10;
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const bonneReponse = (it) => (Array.isArray(it.segments) && it.reponse === undefined ? it.segments.join('') : it.options?.[it.reponse] ?? '');

export function vueErreurs(ctx) {
  const racine = h('div', { class: 'vue vue-erreurs' });
  const zone = h('div', { id: 'erreurs-zone' });
  const zoneSig = h('section', { class: 'carte erreurs-signalements', 'aria-labelledby': 'sig-titre' });
  let serie = 0;
  racine.append(h('h1', { tabindex: '-1' }, 'Carnet d’erreurs'),
    h('p', { class: 'chapeau' }, 'Les questions dont votre dernière réponse était fausse. Elles reviennent d’elles-mêmes dans les révisions ; ici, vous pouvez les relire et les retravailler tout de suite.'),
    zone, zoneSig);

  // Signalements de questions (enregistrés sur cet appareil seulement, jamais envoyés) : liste, export en fichier, effacement.
  function rendreSignalements() {
    const l = lireSignalements();
    const tete = h('h2', { id: 'sig-titre' }, 'Mes signalements');
    if (!l.length) { zoneSig.replaceChildren(tete, h('p', { class: 'aide-courte' }, 'Aucune question signalée. Après la correction d’une question, « Signaler cette question » note un problème sur cet appareil ; rien n’est envoyé.')); return; }
    const confirmer = h('div', { class: 'barre-actions', hidden: true, id: 'sig-confirmer' }, h('p', {}, 'Effacer tous les signalements de cet appareil ?'),
      bouton('Effacer les signalements', 'btn-principal', async () => { ecrireSignalements([]); rendreSignalements(); zoneSig.querySelector('h2')?.focus?.(); }),
      bouton('Garder', 'btn-secondaire', async () => { confirmer.hidden = true; }));
    zoneSig.replaceChildren(tete,
      h('p', { id: 'sig-total' }, `${pluriel(l.length, 'signalement')}${NB}: ${l.length > 1 ? 'ils sont gardés' : 'il est gardé'} sur cet appareil, sans envoi. Pour les transmettre, exportez le fichier et joignez-le à votre message.`),
      h('ul', { class: 'liste-signalements' }, ...[...l].reverse().slice(0, 30).map((x) => h('li', {}, h('span', {}, x.question || x.item), h('span', { class: 'aide-courte' }, ` · ${MOTIFS[x.motif] ?? x.motif}${x.lecon ? ` · leçon ${etiquetteLecon(x.lecon)}` : ''} · ${new Date(x.t).toLocaleDateString('fr-FR')}`)))),
      h('div', { class: 'barre-actions' }, bouton('Exporter les signalements', 'btn-secondaire', async () => telechargerSignalements(lireSignalements())), bouton('Tout effacer…', 'btn-tertiaire', async () => { confirmer.hidden = false; })),
      confirmer);
  }

  function rendre() {
    rendreSignalements();
    let sv;
    try { sv = suivi(ctx); } catch (e) { zone.replaceChildren(note({ type: 'erreur', texte: `Le carnet n’a pas pu être calculé${NB}: ${e.message}. Vos données ne sont pas touchées.` })); return; }
    const erreurs = sv.erreurs;
    if (!erreurs.length) {
      zone.replaceChildren(h('p', {}, 'Aucune question à revoir. Les questions manquées apparaîtront ici après les exercices des leçons, des révisions ou de l’examen.'),
        h('p', {}, lien(hashPour('accueil'), 'Retour à l’accueil', 'btn btn-secondaire')));
      return;
    }
    const aRetravailler = erreurs.slice(0, TAILLE_SERIE);
    const btn = bouton(`Retravailler ${aRetravailler.length > 1 ? `ces ${aRetravailler.length} questions` : 'cette question'}`, 'btn-principal', async () => {
      if (!ctx.journal.canStartActivity()) { ctx.echec(Object.assign(new Error('actions en attente'), { code: 'blocked' })); return; }
      lancer(aRetravailler.map((e) => e.item));
    });
    // Regroupement par leçon, dans l'ordre du carnet (les plus récentes d'abord).
    const parLecon = new Map();
    for (const e of erreurs) { if (!parLecon.has(e.lecon)) parLecon.set(e.lecon, []); parLecon.get(e.lecon).push(e); }
    zone.replaceChildren(
      h('p', { id: 'erreurs-total' }, `${pluriel(erreurs.length, 'question')} à revoir${erreurs.length > TAILLE_SERIE ? ` ; la série reprend les ${TAILLE_SERIE} plus récentes` : ''}.`),
      h('div', { class: 'barre-actions' }, btn),
      ...[...parLecon].map(([num, es]) => {
        const l = ctx.cat.lecon(num);
        const id = `err-l${num}`;
        return h('section', { class: 'carte erreurs-lecon', 'aria-labelledby': id },
          h('h2', { id }, `Leçon ${etiquetteLecon(num)}${l ? ` · ${l.titre}` : ''}`),
          h('ul', { class: 'liste-erreurs' }, ...es.map((e) => h('li', {},
            h('p', { class: 'erreur-question' }, melange(e.item.question ?? '')),
            h('p', {}, h('span', { class: 'aide-courte' }, `${e.competence}${e.difficile ? ' · souvent manquée' : ''}`)),
            h('p', {}, 'Bonne réponse', NB, ': ', melange(bonneReponse(e.item))),
            e.item.explication ? h('p', { class: 'aide-courte' }, melange(e.item.explication)) : null))),
          h('p', {}, lien(hashPour('lecon', num), `Relire la leçon ${etiquetteLecon(num)}`)));
      }));
  }

  function lancer(items) {
    const graine = `${graineSession()}|err${serie++}`;
    jouerSerie(ctx, zone, items.map((it) => melangerItem(it, graine)), {
      prefixe: 'err', arreter: true,
      resume: (res, partiel, aff) => {
        const t = h('h2', { tabindex: '-1', class: 'ex-titre' }, partiel ? 'Série arrêtée' : 'Série terminée');
        aff([t,
          h('p', { class: 'ex-score' }, res.total ? `${pluriel(res.justes, 'bonne réponse')} sur ${res.total}.` : 'Aucune question faite.'),
          h('p', { class: 'aide-courte' }, 'Une question réussie quitte le carnet et revient plus tard en révision ; une question encore manquée y reste.'),
          h('div', { class: 'barre-actions' }, bouton('Voir le carnet', 'btn-principal', async () => { rendre(); racine.querySelector('h1')?.focus(); }), lien(hashPour('accueil'), 'Retour à l’accueil', 'btn btn-secondaire'))]);
        t.focus();
      },
    });
  }

  rendre();
  return { titre: 'Carnet d’erreurs', element: racine, maj: () => {} };
}
