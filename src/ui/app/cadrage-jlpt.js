// KOTONOHA 2 · carte « Cadrage jusqu'au JLPT » de l'accueil : temps quotidien recommandé et quoi travailler cette semaine pour
// arriver prêt à la date d'examen visée (Profil : niveau visé, date d'examen). Le calcul est dans core/cadrage.js ; ici, la
// lecture du journal et du catalogue, et l'affichage. Un repère, jamais une obligation : aucun retard n'est compté.
import { h, NB } from './dom.js';
import { lien, note } from './composants-app.js';
import { cadrageJlpt, competenceARenforcer, texteDuree, JOURS_LIGNE_DROITE } from '../../core/cadrage.js';
import { etatLecon } from '../../core/parcours.js';
import { lirePref, reglerPref } from '../../app/etude.js';
import { numeroDe, prochainesSessions, niveauVise } from './espaces/profil/calculs.js';
import { hashPour, NIVEAUX_OUVERTS, etiquetteLecon } from './routeur.js';

const dateLongue = (n) => new Intl.DateTimeFormat('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(n * 864e5));
const pluriel = (n, mot) => `${n}${NB}${mot}${n > 1 ? 's' : ''}`;

/**
 * Carte de cadrage. `maj({ prefs, reg, jour, sv })` la redessine ; `surReglage` est appelé après un changement de séance.
 * @param {any} ctx @param {() => void} surReglage
 */
export function carteCadrage(ctx, surReglage) {
  const element = h('section', { class: 'carte cadrage', id: 'acc-cadrage', 'aria-labelledby': 'acc-cadrage-t' });
  const titre = () => h('h2', { id: 'acc-cadrage-t' }, 'Cadrage jusqu’au JLPT');
  const maj = ({ prefs, reg, jour, sv }) => {
    const cible = niveauVise(lirePref(ctx.journal, 'profil.niveau', null));
    const examen = numeroDe(lirePref(ctx.journal, 'profil.examen', null));
    const session = prochainesSessions(jour)[0];
    if (!cible || examen === null) {
      element.replaceChildren(titre(),
        h('p', {}, 'Choisissez un niveau visé et une date d’examen : KOTONOHA calculera combien de temps étudier par jour et quoi travailler chaque semaine.'),
        ...(session ? [h('p', { class: 'aide-courte' }, `Prochaine session habituelle${NB}: ${dateLongue(session.jour)} (à confirmer sur jlpt.jp).`)] : []),
        lien('#/profil', cible ? 'Choisir ma date d’examen' : 'Choisir mon niveau et ma date', 'btn btn-secondaire'));
      return;
    }
    // Leçons à faire : tous les niveaux jusqu'au niveau visé, dans l'ordre du parcours.
    const niveaux = NIVEAUX_OUVERTS.slice(0, NIVEAUX_OUVERTS.indexOf(cible) + 1);
    const aFaire = ctx.cat ? ctx.cat.lecons().filter((l) => niveaux.includes(l.niveau) && etatLecon(l, prefs).etat !== 'terminee')
      .map((l, i) => [l, i]).sort((x, y) => niveaux.indexOf(x[0].niveau) - niveaux.indexOf(y[0].niveau) || x[1] - y[1]).map((x) => x[0]) : [];
    const c = cadrageJlpt({ aujourdhui: jour, examen, restantes: aFaire.length, reposSemaine: reg.repos, charge: reg.charge, duree: reg.duree });
    const objectif = h('p', { class: 'cadrage-objectif' }, h('b', {}, `Objectif ${cible}`), ` · ${dateLongue(examen)}`,
      c.jours ? ` · dans ${pluriel(c.jours, 'jour')}, dont ${pluriel(c.joursEtude, 'jour')} d’étude` : '');
    const examenLien = lien(hashPour('examen', cible), `un examen d’entraînement ${cible}`);
    if (c.etat === 'passe') { element.replaceChildren(titre(), h('p', {}, 'La date d’examen choisie est passée. '), lien('#/profil', 'Choisir la prochaine session', 'btn btn-secondaire')); return; }
    if (c.etat === 'fini' || c.etat === 'ligne-droite') {
      element.replaceChildren(titre(), objectif,
        h('p', { class: 'cadrage-temps' }, c.etat === 'fini' ? `Toutes les leçons jusqu’au ${cible} sont terminées.` : 'Dernière ligne droite : place à l’entraînement.'),
        h('ul', { class: 'cadrage-liste' },
          h('li', {}, 'Chaque jour : les révisions du jour, puis le ', lien(hashPour('erreurs'), 'carnet d’erreurs'), '.'),
          h('li', {}, 'Chaque semaine : ', examenLien, ', en conditions réelles.'),
          c.etat === 'ligne-droite' && aFaire.length ? h('li', {}, `Les ${pluriel(aFaire.length, 'leçon')} restante${aFaire.length > 1 ? 's' : ''} peuvent attendre : consolider ce qui est appris rapporte plus d’ici l’examen.`) : null));
      return;
    }
    // Plan : temps quotidien, leçons de la semaine, point à renforcer, examen blanc.
    const semaine = aFaire.slice(0, c.leconsParSemaine);
    const premiere = semaine[0], derniere = semaine[semaine.length - 1];
    const faible = competenceARenforcer(sv?.parCompetence);
    const suivante = prochainesSessions(examen)[0];
    let conseil = null;
    if (c.niveau === 'confortable') conseil = h('p', { class: 'cadrage-ok' }, `Votre séance de ${reg.duree}${NB}min suffit : gardez ce rythme.`);
    else if (c.niveau === 'a-ajuster') {
      const b = h('button', { type: 'button', class: 'btn btn-principal' }, `Régler ma séance sur ${c.conseillee}${NB}min`);
      b.addEventListener('click', async () => {
        try { ctx.confirmer(await reglerPref(ctx.journal, 'seance.duree', c.conseillee), `Séance visée${NB}: ${c.conseillee} minutes.`); surReglage(); } catch (e) { ctx.echec(e); }
      });
      conseil = h('div', { class: 'cadrage-conseil' }, h('p', {}, `Votre séance visée est de ${reg.duree}${NB}min : passez à ${c.conseillee}${NB}min pour tenir le planning.`), b);
    } else conseil = note({ type: 'info', texte: c.niveau === 'soutenu'
      ? `Rythme soutenu, plus d’une heure par jour. C’est tenable sur une courte période ; sinon, visez la session suivante${suivante ? ` (${suivante.mois} ${suivante.annee})` : ''} : le même travail, en moins de temps par jour.`
      : `Ce rythme est très difficile à tenir. Visez plutôt la session suivante${suivante ? ` (${suivante.mois} ${suivante.annee})` : ''} ou un niveau en dessous : mieux vaut un rythme régulier qu’un rythme intenable.` });
    element.replaceChildren(titre(), objectif,
      h('p', { class: 'cadrage-temps' }, h('span', { class: 'cadrage-grand' }, `Environ ${texteDuree(c.minutes)}`), ` par jour d’étude · ${pluriel(c.leconsParSemaine, 'leçon')} par semaine`),
      conseil,
      h('h3', {}, 'Cette semaine'),
      h('ul', { class: 'cadrage-liste' },
        h('li', {}, 'Chaque jour, d’abord les révisions du jour : ce sont elles qui font tenir les acquis.'),
        premiere ? h('li', {}, semaine.length > 1 ? `Leçons ${etiquetteLecon(premiere.numero)} à ${etiquetteLecon(derniere.numero)}` : `Leçon ${etiquetteLecon(premiere.numero)}`,
          ' : ', lien(hashPour('lecon', premiere.numero), `commencer par ${etiquetteLecon(premiere.numero)}`), '.') : null,
        faible ? h('li', {}, `À renforcer${NB}: ${faible.nom} (${faible.reussies} réussie${faible.reussies > 1 ? 's' : ''} sur ${faible.travaillees}). Repassez par le `, lien(hashPour('erreurs'), 'carnet d’erreurs'), '.') : null,
        h('li', {}, 'Toutes les quatre semaines : ', examenLien, '.')),
      h('p', { class: 'aide-courte' }, `Repère calculé avec vos jours de repos et votre réglage de révisions ; les ${JOURS_LIGNE_DROITE} derniers jours sont gardés pour les examens blancs. La date officielle se vérifie sur jlpt.jp.`));
  };
  return { element, maj };
}
