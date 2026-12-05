// KOTONOHA 2.0 · écran Révisions (PX-04, EC-08 ; ET-01, ET-03, ET-08, ET-12). La file vient du moteur de consolidation (`preparerRevision`) ;
// aucun contenu au statut non admis n'est servi (Q-12 : `selectionner` en entraînement, sans contournement). L'arriéré n'est jamais
// imposé à l'écran (CU-14) : ni compteur de retard, ni « jours de retard ». Arrêter est toujours possible, sans perte.
import { h } from './dom.js';
import { bouton, note, lien } from './composants-app.js';
import { preparerRevision, dateDuJour, MESSAGE_VIDE } from '../../core/revision.js';
import { melangerItem } from '../../core/melange.js';
import { jouerSerie } from './vue-exercices.js';
import { graineSession } from './graine.js';
import { hashPour, etiquetteLecon } from './routeur.js';
import { lirePref, ETUDE_PERSO_DEFAUT } from '../../app/etude.js';
import { chargerDonneesEcriture } from './donnees-ecriture.js';
import { questionsDuParcours, reglagesDe } from './revision-banque.js';
import { budgetRevision, estRepos } from '../../core/seance.js';
import { jourLocal } from '../../core/revision.js';
import { ankiDe } from './anki-etat.js';
import { enteteVue } from './art/ornements.js';
import { bandeauJeu, bilanCourant } from './jeu.js';

/** @param {number|null} p prochaine échéance @param {number} [demain] questions manquées aujourd'hui (reprises dès demain) @param {boolean} [perso] étude personnelle */
const phraseEcheance = (p, demain = 0, perso = false) => [
  demain > 0 ? `${demain} question${demain > 1 ? 's' : ''} manquée${demain > 1 ? 's' : ''} aujourd’hui reviendr${demain > 1 ? 'ont' : 'a'} dès demain.` : null,
  p !== null ? `Prochaine révision : ${dateDuJour(p)}.` : demain > 0 ? null
    : perso ? 'Aucune révision n’est prévue pour l’instant : elles apparaissent quand vous avez répondu à des exercices (une question réussie revient quelques jours plus tard, une question manquée dès le lendemain).'
      : 'Aucune révision n’est prévue pour l’instant : elles apparaissent quand vous avez répondu à des exercices dont le contenu est vérifié.',
].filter(Boolean).join(' ');

export function vueRevision(ctx) {
  const racine = h('div', { class: 'vue vue-revision' });
  const zone = h('div', { class: 'revision', 'aria-live': 'polite' });
  // Fiches Anki importées : leur révision se fait dans l'espace Fiches (#/fiches) ; l'encart n'apparaît que si des fiches existent.
  const encartAnki = h('aside', { class: 'carte revision-anki', id: 'revision-anki', hidden: true, 'aria-label': 'Fiches Anki' });
  // Bandeau de jeu : ce qui a été revu aujourd'hui, jamais l'arriéré (CU-14).
  const jeu = bandeauJeu(ctx, () => { const n = bilanCourant(ctx).activite.revisions; return { titre: 'Revu aujourd’hui', valeur: String(n), detail: n ? `${n} révision${n > 1 ? 's' : ''} faite${n > 1 ? 's' : ''} aujourd’hui` : 'Chaque révision compte pour la journée.' }; });
  racine.append(enteteVue('復', h('h1', { tabindex: '-1' }, 'Révisions'), h('p', { class: 'chapeau' }, 'Revoir au bon moment ce que vous avez déjà travaillé. Rien ne s’accumule contre vous.')), jeu.element, h('div', { class: 'revision-corps' }, zone, encartAnki));
  (async () => {
    try {
      const s = await ankiDe(ctx).compteursDuJour(); if (!s) return;
      const total = s.dues + s.nouvelles;
      encartAnki.replaceChildren(h('p', {}, total ? `Fiches Anki : ${s.dues} à revoir aujourd’hui${s.nouvelles ? `, ${s.nouvelles} nouvelle${s.nouvelles > 1 ? 's' : ''}` : ''}.` : 'Fiches Anki : rien à revoir aujourd’hui.'), h('p', {}, lien(hashPour('fiches'), 'Réviser mes fiches Anki', total ? 'btn btn-secondaire' : 'lnk')));
      encartAnki.hidden = false;
    } catch { /* encart facultatif */ }
  })();
  let serie = 0, actif = true;
  // replaceChildren écrirait « null » pour un bloc absent : on ne garde que les nœuds réels.
  const afficher = (...n) => zone.replaceChildren(...n.filter((x) => x !== null && x !== undefined && x !== false));

  const perso = () => lirePref(ctx.journal, 'etude.personnel', ETUDE_PERSO_DEFAUT) === true;
  // Écriture des kana (facette S-ECR) : les items d'écriture rejoignent la banque dès que le journal contient une réponse d'écriture ; leurs données ne sont chargées qu'alors.
  let ecriture = [];
  const aDesReponsesEcriture = () => Object.keys(ctx.journal.view.learn ?? {}).some((k) => k.startsWith('kf:niv0:') && k.endsWith('#S-ECR'));
  const banque = () => (ctx.itemsRevision ? ctx.itemsRevision() : [...(perso() ? questionsDuParcours(ctx) : []), ...ecriture]);
  function calculer() {
    try { return preparerRevision({ derived: ctx.journal.derived, banque: banque(), personnel: perso(), maintenant: ctx.maintenant(), ...budgetRevision(reglagesDe(ctx)) }); } catch (e) { return { etat: 'erreur', erreur: e }; }
  }
  function rendre() {
    zone.removeAttribute('aria-busy');
    jeu.maj();
    const r = calculer();
    if (r.etat === 'erreur') {
      afficher(note({ type: 'erreur', texte: 'Les révisions n’ont pas pu être calculées. Vos réponses sont intactes : réessayez.' }),
        h('p', { class: 'aide-courte', id: 'revision-detail' }, `Détail technique : ${r.erreur?.message ?? 'inconnu'}`),
        h('p', {}, bouton('Réessayer', 'btn-principal', async () => demarrerCalcul())));
      return;
    }
    if (r.etat === 'vide') {
      afficher(h('h2', {}, MESSAGE_VIDE), h('p', {}, phraseEcheance(r.prochaine, r.demain, perso())),
        h('p', { class: 'aide-courte' }, 'Une révision porte sur un élément déjà travaillé, au moment où il est utile de le revoir. Rien n’est imposé et rien ne s’accumule contre vous.'),
        h('p', {}, lien(hashPour('parcours'), 'Retour au parcours', 'btn btn-secondaire')));
      return;
    }
    if (r.etat === 'indisponible') {
      afficher(note({ type: 'info', texte: 'Des éléments sont à revoir, mais aucun contenu de révision n’est disponible : un exercice n’est proposé que si son niveau est vérifié par deux repères indépendants.' }),
        perso() ? null : h('p', {}, 'Vous pouvez activer l’étude personnelle dans ', lien('#/reglages', 'les réglages'), '.'),
        h('p', { class: 'aide-courte' }, `${r.sansContenu} élément${r.sansContenu > 1 ? 's' : ''} sans contenu admissible. Ils restent à revoir, sans retard compté.`),
        h('p', {}, lien(hashPour('parcours'), 'Retour au parcours', 'btn btn-secondaire')));
      return;
    }
    const bloque = !ctx.journal.canStartActivity();
    const relire = [...new Set(r.file.filter((f) => f.reprise && f.item.lecon).map((f) => f.item.lecon))].sort((a, b) => a - b);
    const repos = estRepos(jourLocal(ctx.maintenant()), reglagesDe(ctx).repos);
    afficher(h('h2', {}, `Révisions, environ ${r.minutes} min`),
      repos ? note({ type: 'info', texte: 'Aujourd’hui est un jour de repos : rien n’est attendu, et ces révisions vous attendront demain. Vous pouvez tout de même les faire.' }) : null,
      h('p', {}, `${r.file.length} élément${r.file.length > 1 ? 's' : ''} à revoir aujourd’hui${r.reprises ? `, dont ${r.reprises} manqué${r.reprises > 1 ? 's' : ''} au premier essai, à reprendre` : ''}${r.reportees ? `, le reste est reporté sur les jours suivants` : ''}.`),
      relire.length ? h('p', { class: 'aide-courte' }, 'Avant de reprendre les éléments manqués, vous pouvez relire : ', ...relire.flatMap((n, k) => [k ? ', ' : '', lien(hashPour('lecon', n), `leçon ${etiquetteLecon(n)}`)]), '.') : null,
      bloque ? note({ type: 'avertissement', texte: 'Des actions précédentes ne sont pas encore enregistrées. Exportez-les ou réessayez depuis le bandeau avant de commencer.' }) : null,
      h('div', { class: 'barre-actions' }, bouton('Commencer la séance', 'btn-principal', async () => {
        if (!ctx.journal.canStartActivity()) { ctx.echec(Object.assign(new Error('actions en attente'), { code: 'blocked' })); return; }
        lancer(r);
      })));
  }
  function lancer(r) {
    const graine = `${graineSession()}|rev${serie++}`;
    jouerSerie(ctx, zone, r.file.map((f) => melangerItem(f.item, graine)), {
      prefixe: 'rev', arreter: true,
      resume: (res, partiel, aff) => {
        const suite = calculer();
        const t = h('h2', { tabindex: '-1', class: 'ex-titre' }, partiel ? 'Séance arrêtée' : 'Séance terminée');
        aff([t,
          h('p', { class: 'ex-score' }, res.total ? `Révisé${res.total > 1 ? 's' : ''} : ${res.total} élément${res.total > 1 ? 's' : ''}, ${res.justes} bien rappelé${res.justes > 1 ? 's' : ''}.` : 'Aucun élément révisé.'),
          partiel ? h('p', { class: 'aide-courte' }, 'Le reste est conservé et réparti sur les jours suivants, sans perte.') : null,
          h('p', {}, suite.etat === 'vide' || suite.etat === 'indisponible' ? phraseEcheance(suite.prochaine) : `Il reste ${suite.file.length} élément${suite.file.length > 1 ? 's' : ''} à revoir, à votre rythme.`),
          h('div', { class: 'barre-actions' }, lien(hashPour('accueil'), 'Retour à l’accueil', 'btn btn-principal'), suite.etat === 'a-reviser' ? bouton('Continuer', 'btn-secondaire', async () => rendre()) : null)]);
        t.focus();
      },
    });
  }
  function demarrerCalcul() {
    zone.setAttribute('aria-busy', 'true');
    afficher(h('div', { class: 'vue-chargement' }, h('p', { role: 'status', class: 'chargement' }, h('span', { class: 'chargement-trait', 'aria-hidden': 'true' }), 'Calcul des révisions…')));
    const charge = !ctx.itemsRevision && aDesReponsesEcriture() ? chargerDonneesEcriture().then((d) => { ecriture = d.items; }, () => { ecriture = []; }) : Promise.resolve();
    charge.then(() => { if (actif) setTimeout(rendre, 0); });
  }
  demarrerCalcul();
  return { titre: 'Révisions', element: racine, maj: () => {}, fin: () => { actif = false; } };
}
