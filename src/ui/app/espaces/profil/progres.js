// KOTONOHA 2 · espace Progrès (#/progres) : le registre, un livre de compte relié. Tout vient du journal : réponses, séances,
// états de consolidation (core/suivi, core/consolidation) et état des leçons (core/parcours). Rien n'est estimé en silence : ce
// qui n'existe pas encore est dit tel quel. Aucun point, aucune série : le temps et le nombre de réponses sont décrits comme
// une activité, jamais comme un niveau de japonais.
import { h } from '../../dom.js';
import { lien, barre } from '../../composants-app.js';
import { consolidate } from '../../../../core/consolidation.js';
import { jourLocal } from '../../../../core/revision.js';
import { etatLecon } from '../../../../core/parcours.js';
import { leconVerifiee } from '../../../../core/suivi.js';
import { NIVEAUX_OUVERTS, etiquetteLecon } from '../../routeur.js';
import { questionsDuParcours, etatRevision } from '../../revision-banque.js';
import { niveauCourant } from '../../vue-parcours.js';
import { entete, remplir, svg, graphiqueSemaines, duree, jourCourt, jourComplet, heureInstant, pluriel, chargement } from './commun.js';
import { mesures, totaux, taux, evolution, suiviComplet, COMPETENCES, carteJours, revisionsPrevues } from './calculs.js';

let compteur = 0;

/** Carte des jours d'étude : 17 semaines, lundi en haut ; le texte porte l'information, le dessin la résume. */
function carteDesJours(c) {
  const pas = 13, W = c.semaines.length * pas, H = 7 * pas;
  const cellules = c.semaines.flatMap((sem, w) => sem.map((x, d) => (x.niveau < 0 ? null : svg('rect', { x: w * pas, y: d * pas, width: pas - 2, height: pas - 2, rx: 1.5, class: `hm hm-${x.niveau}` }))));
  const id = `pg-hm-${++compteur}`;
  const resume = c.joursActifs ? `${pluriel(c.joursActifs, 'jour')} avec une activité sur les ${c.semaines.length} dernières semaines.` : `Aucun jour d’activité sur les ${c.semaines.length} dernières semaines.`;
  return h('figure', { class: 'graphique carte-jours' },
    h('div', { class: 'hm-cadre' }, svg('svg', { viewBox: `0 0 ${W} ${H}`, class: 'hm-svg', role: 'img', 'aria-labelledby': `${id}-t`, focusable: 'false' }, svg('title', { id: `${id}-t` }, `Jours d’étude : ${resume}`), cellules)),
    h('figcaption', {}, resume, ' Une case par jour, la semaine commence le lundi ; plus la case est foncée, plus l’activité du jour est importante (trois degrés).'));
}

export function vue(ctx) {
  const { journal } = ctx;
  const racine = h('div', { class: 'vue vue-progres esp-perso' });
  const livre = h('div', { class: 'livre' }, h('div', { class: 'livre-dos', 'aria-hidden': 'true' }), h('div', { class: 'livre-pages' }, chargement('Ouverture du registre…')));
  racine.append(entete('progres', { titre: 'Progrès', kanji: '帳簿', chapeau: 'Le registre de ce que vous avez fait : par niveau, par compétence, semaine après semaine. Il décrit votre activité ; il ne note pas votre japonais.' }), livre);
  const pages = livre.querySelector('.livre-pages');
  let actif = true, tour = 0;

  function dessiner() {
    const num = ++tour;
    const jour = jourLocal(ctx.maintenant()), prefs = ctx.prefs();
    const { facets } = consolidate(journal.derived, { dayOf: jourLocal });
    const banque = questionsDuParcours(ctx), sv = suiviComplet(facets, banque);
    const m = mesures(journal.ops), t = totaux(m);
    const lecons = ctx.cat.lecons().filter((l) => NIVEAUX_OUVERTS.includes(l.niveau));
    const evo = evolution(m, jour, 12);
    const dernier30 = (x) => x.jour > jour - 30 && x.jour <= jour;
    const min30 = m.sessions.filter(dernier30).reduce((s, x) => s + x.active, 0) / 60000;
    const rep30 = m.reponses.filter(dernier30), rev30 = rep30.filter((r) => r.revision).length;
    const cour = niveauCourant(ctx, prefs);
    const terminees = lecons.filter((l) => etatLecon(l, prefs).etat === 'terminee').length;

    // ——— Vue d'ensemble ———
    const ligne = (nom, valeur) => [h('dt', {}, nom), h('dd', {}, valeur)];
    const ensemble = h('section', { class: 'feuillet', 'aria-labelledby': 'pg-ensemble' }, h('h2', { id: 'pg-ensemble' }, 'Vue d’ensemble'),
      h('div', { class: 'ens-grille' },
        h('div', {}, barre('pg-global', 'Leçons terminées', terminees, lecons.length || 1, 'leçon').element,
          h('p', { class: 'aide-courte' }, `Niveau en cours : ${cour.n} (estimation, jamais un classement JLPT).`)),
        h('dl', { class: 'pf-faits' },
          ligne('Questions travaillées', `${Object.values(sv.parNiveau).reduce((s, q) => s + q.travaillees, 0)}`),
          ligne('Réponses données', `${t.reponses}${t.reponses ? `, dont ${t.justes} justes (${taux(t.justes, t.reponses)} %)` : ''}`),
          ligne('Révisions faites', `${t.revisions}`),
          ligne('Temps actif, 30 derniers jours', t.seances ? duree(min30) : 'pas encore mesuré'),
          ligne('Séances enregistrées', `${t.seances}`))));

    // ——— Par niveau ———
    const lignesNiveau = NIVEAUX_OUVERTS.map((n) => {
      const ls = lecons.filter((l) => l.niveau === n), q = sv.parNiveau[n] ?? { travaillees: 0, reussies: 0, aRevoir: 0, stables: 0 };
      const faites = ls.filter((l) => etatLecon(l, prefs).etat === 'terminee').length;
      const verifiees = ls.filter((l) => { const s = sv.parLecon.get(l.numero); return s && leconVerifiee(s); }).length;
      return h('tr', {}, h('th', { scope: 'row' }, n), h('td', {}, `${faites} sur ${ls.length}`), h('td', {}, `${verifiees}`),
        h('td', {}, q.travaillees ? `${q.reussies} sur ${q.travaillees}` : 'pas encore travaillées'), h('td', {}, `${q.stables}`));
    });
    const parNiveau = h('section', { class: 'feuillet', 'aria-labelledby': 'pg-niveaux' }, h('h2', { id: 'pg-niveaux' }, 'Par niveau JLPT'),
      h('div', { class: 'registre-defil' }, h('table', { class: 'registre' }, h('caption', {}, 'Leçons et questions par niveau'),
        h('thead', {}, h('tr', {}, ['Niveau', 'Leçons terminées', 'Leçons vérifiées', 'Questions réussies', 'Retenues (M3+)'].map((c) => h('th', { scope: 'col' }, c)))), h('tbody', {}, lignesNiveau))),
      h('p', { class: 'aide-courte' }, 'Une leçon est vérifiée quand au moins 5 questions sont travaillées et 80 % réussies. « Retenues » : questions réussies à des jours différents, mémoire stable d’au moins 7 jours. ', lien('#/maitrise', 'Voir la maîtrise détaillée'), '.'));

    // ——— Par compétence ———
    const lignesComp = COMPETENCES.map(([c, nom]) => {
      const q = sv.parCompetence[c];
      return h('tr', {}, h('th', { scope: 'row' }, nom), h('td', {}, q.travaillees ? `${q.reussies} sur ${q.travaillees}` : 'pas encore travaillée'),
        h('td', {}, q.travaillees ? `${taux(q.reussies, q.travaillees)} %` : '—'), h('td', {}, `${q.aRevoir}`), h('td', {}, q.total ? `${q.total}` : '—'));
    });
    const parComp = h('section', { class: 'feuillet', 'aria-labelledby': 'pg-comp' }, h('h2', { id: 'pg-comp' }, 'Par compétence'),
      h('div', { class: 'registre-defil' }, h('table', { class: 'registre' }, h('caption', {}, 'Réussite par compétence'),
        h('thead', {}, h('tr', {}, ['Compétence', 'Réussies', 'Taux', 'À revoir', 'Questions au parcours'].map((c) => h('th', { scope: 'col' }, c)))), h('tbody', {}, lignesComp))),
      h('p', { class: 'aide-courte' }, 'Les questions des espaces Vocabulaire, Kanji, Lire et Écoute comptent aussi, dès qu’elles sont enregistrées. Une compétence sans question n’est pas évaluée : « — ».'));

    // ——— Évolution par semaine ———
    const etiq = evo.map((s) => jourCourt(s.debut));
    const vide12 = evo.every((s) => !s.minutes && !s.reponses);
    const graphes = h('section', { class: 'feuillet', 'aria-labelledby': 'pg-evo' }, h('h2', { id: 'pg-evo' }, 'Évolution, semaine par semaine'),
      vide12 ? h('p', {}, 'Rien à tracer pour l’instant : les barres apparaissent dès les premières réponses ou séances enregistrées.') : h('div', { class: 'gr-duo' },
        h('div', {}, h('h3', {}, 'Temps actif'), graphiqueSemaines({ id: 'pg-g-temps', titre: 'Temps actif par semaine', valeurs: evo.map((s) => s.minutes), etiquettes: etiq, unite: 'min',
          resume: `Temps actif : ${evo.map((s) => `${s.minutes} min`).join(', ')} sur les 12 dernières semaines.` })),
        h('div', {}, h('h3', {}, 'Réponses et réussite'), graphiqueSemaines({ id: 'pg-g-rep', titre: 'Réponses par semaine, avec le taux de réussite', valeurs: evo.map((s) => s.reponses), etiquettes: etiq, unite: 'réponses',
          points: evo.map((s) => taux(s.justes, s.reponses)), libellePoints: 'Réussite', resume: `Réponses par semaine : ${evo.map((s) => s.reponses).join(', ')} ; la ligne montre la part de réponses justes.` }))),
      h('p', { class: 'aide-courte' }, `Sur 30 jours : ${pluriel(rep30.length, 'réponse')}, dont ${pluriel(rev30, 'révision')}.`));

    // ——— Jours d'étude et révisions prévues ———
    const prevues = revisionsPrevues(facets, jour, 14);
    const total14 = prevues.reduce((s, x) => s + x, 0);
    const jours = h('section', { class: 'feuillet', 'aria-labelledby': 'pg-jours' }, h('h2', { id: 'pg-jours' }, 'Mes jours d’étude'), carteDesJours(carteJours(m, jour, 17)),
      h('h3', {}, 'Révisions prévues, 14 jours'),
      total14 ? graphiqueSemaines({ id: 'pg-g-prev', titre: 'Révisions prévues sur 14 jours', valeurs: prevues, etiquettes: prevues.map((_, i) => jourCourt(jour + i)), unite: 'révisions', colonne: 'Jour', axeFin: 'dans 13 jours',
        resume: `${pluriel(total14, 'révision')} prévue${total14 > 1 ? 's' : ''} sur les 14 prochains jours (ce qui est dû plus tôt est compté aujourd’hui, sans retard).` }) : h('p', {}, 'Aucune révision prévue pour l’instant : elles apparaissent dès que vous avez réussi des questions.'));

    // ——— Historique des séances ———
    const recentes = m.sessions.slice(0, 15);
    const historique = h('section', { class: 'feuillet', 'aria-labelledby': 'pg-hist' }, h('h2', { id: 'pg-hist' }, 'Historique des séances'),
      recentes.length ? h('div', { class: 'registre-defil' }, h('table', { class: 'registre' }, h('caption', {}, 'Dernières séances'),
        h('thead', {}, h('tr', {}, ['Jour', 'Début', 'Temps actif', 'Durée totale'].map((c) => h('th', { scope: 'col' }, c)))),
        h('tbody', {}, recentes.map((s) => h('tr', {}, h('th', { scope: 'row' }, jourComplet(s.jour)), h('td', {}, heureInstant(s.start)), h('td', {}, duree(s.active / 60000)), h('td', {}, duree((s.end - s.start) / 60000)))))))
        : h('p', {}, 'Aucune séance enregistrée pour l’instant. Les séances apparaissent ici avec leur temps actif ; le temps passé hors d’une séance n’est pas compté.'));

    // ——— Prochaines étapes ———
    const etapes = h('ul', { class: 'etapes' });
    const ajouterEtape = (texte, href, nom) => etapes.append(h('li', {}, h('span', {}, texte), ' ', lien(href, nom)));
    if (cour.suite) ajouterEtape(`Leçon suivante au niveau ${cour.n} : ${etiquetteLecon(cour.suite.numero)} · ${cour.suite.titre ?? ''}.`, `#/lecon/${cour.suite.numero}`, 'Ouvrir la leçon');
    if (sv.erreurs.length) ajouterEtape(`${pluriel(sv.erreurs.length, 'question')} à revoir.`, '#/erreurs', 'Voir les erreurs');
    const faible = COMPETENCES.map(([c, nom]) => ({ c, nom, q: sv.parCompetence[c] })).filter((x) => x.q.travaillees >= 5 && x.q.reussies / x.q.travaillees < 0.7).sort((a, b) => a.q.reussies / a.q.travaillees - b.q.reussies / b.q.travaillees)[0];
    if (faible) ajouterEtape(`${faible.nom} : ${taux(faible.q.reussies, faible.q.travaillees)} % de réussite, la compétence qui gagnerait le plus à être retravaillée.`, '#/maitrise', 'Voir les lacunes');
    const zoneRev = h('li', { class: 'etape-rev' }, chargement('Calcul des révisions du jour…'));
    etapes.append(zoneRev);
    const suite = h('section', { class: 'feuillet', 'aria-labelledby': 'pg-suite' }, h('h2', { id: 'pg-suite' }, 'Prochaines étapes'), etapes,
      h('p', { class: 'aide-courte' }, 'Ce sont des suggestions tirées de vos résultats, à suivre dans l’ordre que vous voulez.'));
    etatRevision(ctx).then((e) => {
      if (!actif || num !== tour) return;
      remplir(zoneRev, e.dues > 0 ? h('span', {}, `${pluriel(e.dues, 'révision')} ${e.dues > 1 ? 'vous attendent' : 'vous attend'}, sans retard compté. `) : h('span', {}, 'Aucune révision à faire pour l’instant. '), e.dues > 0 ? lien('#/revision', 'Réviser') : null);
    }, () => { if (actif && num === tour) zoneRev.remove(); });

    pages.replaceChildren(ensemble, suite, parNiveau, parComp, graphes, jours, historique);
  }

  const ouvrir = () => {
    if (!ctx.cat) { pages.replaceChildren(chargement('Chargement du catalogue des leçons…')); return; }
    try { dessiner(); } catch (e) { pages.replaceChildren(h('div', { class: 'esp-erreur', role: 'alert' }, h('p', {}, `Le registre n’a pas pu être calculé : ${e.message}. Vos données ne sont pas touchées.`), h('button', { type: 'button', class: 'btn btn-secondaire', on: { click: ouvrir } }, 'Réessayer'))); }
  };
  ouvrir();
  return { titre: 'Progrès', element: racine, fin() { actif = false; }, maj() { if (actif) ouvrir(); } };
}
