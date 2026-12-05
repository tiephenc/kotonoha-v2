// KOTONOHA 2 · espace Profil (#/profil) : le seuil de la maison. Plaque nominative (niveau de départ, niveau visé et date d'examen
// visée : trois préférences courtes du journal), résumé honnête de la progression, objectifs personnels (documents `objectif`,
// corbeille restaurable, conflits visibles) et portes vers les autres espaces. Aucun catalogue requis : le résumé ne lit que le journal.
import { h } from '../../dom.js';
import { lien, caseACocher } from '../../composants-app.js';
import { lirePref, reglerPref } from '../../../../app/etude.js';
import { consolidate } from '../../../../core/consolidation.js';
import { etatQuestion } from '../../../../core/suivi.js';
import { jourLocal } from '../../../../core/revision.js';
import { bandeauJeu, trophesObtenus } from '../../jeu.js';
import { TROPHEES } from '../../../../core/jeu.js';
import { entete, remplir, chargement, erreur, carteConflit, jourLong, duree, pluriel } from './commun.js';
import { mesures, totaux, avancementMarques, NIVEAUX_VISES, niveauVise, numeroDe, normaliserObjectif, LIMITES_OBJECTIF, prochainesSessions } from './calculs.js';

const PORTES = Object.freeze([
  ['#/progres', 'Progrès', 'Le registre : niveaux, compétences, semaines, séances.'],
  ['#/maitrise', 'Maîtrise', 'Consulté, étudié, compris, maîtrisé ; les lacunes.'],
  ['#/calendrier', 'Calendrier', 'Séances, jours de repos, date d’examen.'],
  ['#/carnet', 'Carnet', 'Vos notes, étiquetées et exportables.'],
  ['#/reglages', 'Réglages', 'Affichage, séance quotidienne, sons.'],
  ['#/compte', 'Compte et sauvegardes', 'Sauvegarder, restaurer, synchroniser.'],
]);

export function vue(ctx) {
  const { journal } = ctx;
  const racine = h('div', { class: 'vue vue-profil esp-perso' });
  const zoneReperes = h('section', { class: 'seuil', 'aria-labelledby': 'pf-reperes' });
  const zoneResume = h('section', { class: 'carte pf-resume', 'aria-labelledby': 'pf-resume' }, h('h2', { id: 'pf-resume' }, 'Où j’en suis'), chargement('Lecture du journal…'));
  const zoneObjectifs = h('section', { class: 'carte pf-objectifs', 'aria-labelledby': 'pf-objectifs' }, h('h2', { id: 'pf-objectifs' }, 'Mes objectifs'), chargement('Lecture de vos objectifs…'));
  const portes = h('section', { class: 'pf-portes', 'aria-labelledby': 'pf-portes' }, h('h2', { id: 'pf-portes' }, 'Les autres pièces'),
    h('ul', { class: 'pf-portes-liste' }, PORTES.map(([href, nom, texte]) => h('li', {}, lien(href, h('span', { class: 'porte-nom' }, nom), 'porte'), h('span', { class: 'porte-texte' }, texte)))));
  // Bandeau de jeu : l'avancement du seuil est la vitrine des trophées (obtenus une fois, ils restent).
  const jeu = bandeauJeu(ctx, () => { const n = trophesObtenus(ctx).size; return { titre: 'Trophées obtenus', valeur: `${n} / ${TROPHEES.length}`, detail: n ? 'Acquis pour de bon, même après une pause.' : 'Le premier vient vite : une leçon terminée suffit.', part: n / TROPHEES.length }; });
  racine.append(entete('profil', { titre: 'Profil', kanji: '玄関', chapeau: 'Le seuil : ce que vous visez, où vous en êtes, vos objectifs, et la porte vers les autres pièces.' }), jeu.element, zoneReperes, zoneResume, zoneObjectifs, portes);

  let actif = true;

  // ——— Plaque nominative : niveau de départ, niveau visé, date d'examen ———
  const enregistrer = async (cle, valeur, message) => {
    try { ctx.confirmer(await reglerPref(journal, cle, valeur), message); } catch (e) { ctx.echec(e); }
  };
  const optionsNiveau = (courant, vide) => [h('option', { value: '' }, vide), NIVEAUX_VISES.map((n) => h('option', { value: n, selected: n === courant }, n.toUpperCase()))];
  function dessinerReperes() {
    const depart = lirePref(journal, 'profil.depart', null), niv = lirePref(journal, 'profil.niveau', null), exam = lirePref(journal, 'profil.examen', null);
    const aujourdhui = jourLocal(ctx.maintenant());
    const info = h('p', { id: 'pf-info', class: 'plaque-info', role: 'status' });
    const selDepart = h('select', { id: 'pf-depart', class: 'champ-select' }, optionsNiveau(depart, 'Pas encore choisi'));
    const selection = h('select', { id: 'pf-niveau', class: 'champ-select', 'aria-describedby': 'pf-info' }, optionsNiveau(niv, 'Pas encore choisi'));
    const date = h('input', { id: 'pf-examen', type: 'date', class: 'champ-date', 'aria-describedby': 'pf-info' });
    if (numeroDe(exam) !== null) date.value = exam;
    const resume = () => {
      const n = numeroDe(date.value);
      const niveauTexte = niveauVise(selection.value) ? `Niveau visé : ${selection.value.toUpperCase()}. ` : 'Aucun niveau visé choisi pour le moment. ';
      let examTexte = 'Aucune date d’examen choisie : rien ne presse.';
      if (n !== null) examTexte = n < aujourdhui ? `Examen visé : ${jourLong(n)}. Cette date est passée ; choisissez-en une autre si vous préparez une nouvelle session.` : n === aujourdhui ? `Examen visé : aujourd’hui, ${jourLong(n)}.` : `Examen visé : ${jourLong(n)}, dans ${pluriel(n - aujourdhui, 'jour')}.`;
      info.textContent = niveauTexte + examTexte;
    };
    selDepart.addEventListener('change', () => enregistrer('profil.depart', selDepart.value || null, 'Niveau de départ enregistré.'));
    selection.addEventListener('change', () => { resume(); enregistrer('profil.niveau', selection.value || null, 'Niveau visé enregistré.'); });
    const choisirDate = (iso) => {
      if (iso && numeroDe(iso) === null) { info.textContent = 'Cette date n’existe pas.'; return; }
      date.value = iso; resume(); enregistrer('profil.examen', iso || null, iso ? 'Date d’examen enregistrée.' : 'Date d’examen retirée.');
    };
    date.addEventListener('change', () => choisirDate(date.value));
    const effacer = h('button', { type: 'button', class: 'btn btn-secondaire', on: { click: () => choisirDate('') } }, 'Retirer la date');
    const sessions = h('ul', { class: 'plaque-sessions', 'aria-label': 'Sessions habituelles du JLPT' }, prochainesSessions(aujourdhui).map((s) => h('li', {},
      h('button', { type: 'button', class: 'btn btn-secondaire btn-discret', on: { click: () => choisirDate(s.iso) } }, `${s.mois[0].toUpperCase()}${s.mois.slice(1)} ${s.annee}`),
      h('span', { class: 'aide-courte' }, ` ${jourLong(s.jour)}`))));
    resume();
    remplir(zoneReperes, h('div', { class: 'seuil-poutre', 'aria-hidden': 'true' }),
      h('div', { class: 'plaque' }, h('span', { class: 'plaque-kanji', lang: 'ja', 'aria-hidden': 'true' }, '表札'),
        h('h2', { id: 'pf-reperes' }, 'Mes repères'),
        h('div', { class: 'plaque-champs' },
          h('div', { class: 'champ' }, h('label', { for: 'pf-depart' }, 'Niveau de départ'), selDepart),
          h('div', { class: 'champ' }, h('label', { for: 'pf-niveau' }, 'Niveau visé'), selection),
          h('div', { class: 'champ champ-large' }, h('label', { for: 'pf-examen' }, 'Date d’examen visée'), h('div', { class: 'champ-rang' }, date, effacer))),
        h('div', { class: 'plaque-sess' }, h('p', { class: 'aide-courte' }, 'Sessions habituelles du JLPT (premier dimanche de juillet et de décembre ; la date officielle est à confirmer sur ',
          h('a', { href: 'https://www.jlpt.jp/', target: '_blank', rel: 'noopener noreferrer' }, 'jlpt.jp'), ') :'), sessions),
        info, h('p', { class: 'plaque-note aide-courte' }, 'Ces repères sont pour vous : le niveau affiché ailleurs dans KOTONOHA reste une estimation, jamais un classement JLPT.')));
  }

  // ——— Résumé de la progression (journal seul) ———
  function dessinerResume() {
    const jour = jourLocal(ctx.maintenant());
    const m = mesures(journal.ops), t = totaux(m), marques = avancementMarques(journal.view.prefs);
    const { facets } = consolidate(journal.derived, { dayOf: jourLocal });
    const travaillees = Object.values(facets).filter((r) => etatQuestion(r) !== null);
    const reussies = travaillees.filter((r) => etatQuestion(r) === 'reussie').length;
    const semaine = m.sessions.filter((s) => s.jour > jour - 7 && s.jour <= jour).reduce((s, x) => s + x.active, 0) / 60000;
    const vide = !t.reponses && !t.seances && !marques.unites && !marques.sections;
    const ligne = (nom, valeur) => [h('dt', {}, nom), h('dd', {}, valeur)];
    remplir(zoneResume, h('h2', { id: 'pf-resume' }, 'Où j’en suis'),
      vide ? h('p', {}, 'Rien n’est encore enregistré : le registre se remplira au fil de vos leçons. Commencez quand vous voulez, par la ', lien('#/parcours', 'première leçon'), '.')
        : h('dl', { class: 'pf-faits' },
          ligne('Unités marquées terminées', `${marques.unites}`), ligne('Sections cochées', `${marques.sections}`),
          ligne('Questions travaillées', `${travaillees.length}${travaillees.length ? `, dont ${reussies} réussies` : ''}`),
          ligne('Réponses données', `${t.reponses}${t.reponses ? `, dont ${t.justes} justes` : ''}`),
          ligne('Temps actif, 7 derniers jours', duree(semaine)), ligne('Jours avec une activité', `${t.joursActifs}`)),
      h('p', { class: 'aide-courte' }, 'Ces chiffres décrivent ce que vous avez fait : ils ne mesurent pas votre niveau de japonais. ', lien('#/progres', 'Voir le registre complet'), '.'));
  }

  // ——— Objectifs personnels (documents `objectif`) ———
  const objectifs = { actifs: [], corbeille: [] };
  async function chargerObjectifs() {
    try {
      objectifs.actifs = await ctx.docs.lister('objectif');
      objectifs.corbeille = await ctx.docs.lister('objectif', { corbeille: true });
      if (actif) dessinerObjectifs();
    } catch (e) {
      if (actif) zoneObjectifs.replaceChildren(h('h2', { id: 'pf-objectifs' }, 'Mes objectifs'), erreur(`Vos objectifs n’ont pas pu être lus : ${e.message}. Rien n’a été modifié.`, chargerObjectifs));
    }
  }
  const agir = async (fn, message) => { try { const r = await fn(); if (message) ctx.confirmer(r ?? { saved: true }, message); } catch (e) { ctx.echec(e); } await chargerObjectifs(); };
  function dessinerObjectifs() {
    const champ = h('input', { id: 'pf-objectif-texte', type: 'text', class: 'champ-texte', maxlength: LIMITES_OBJECTIF.texte, autocomplete: 'off', placeholder: 'Par exemple : lire un court article par semaine' });
    const formulaire = h('form', { class: 'pf-ajout', novalidate: true, on: { submit: (ev) => {
      ev.preventDefault();
      const d = normaliserObjectif({ texte: champ.value });
      if (!d.texte) { champ.focus(); return; }
      agir(() => ctx.docs.creer('objectif', d), 'Objectif ajouté.');
    } } }, h('label', { for: 'pf-objectif-texte' }, 'Nouvel objectif'), h('div', { class: 'champ-rang' }, champ, h('button', { type: 'submit', class: 'btn btn-principal' }, 'Ajouter')));
    const liste = h('ul', { class: 'pf-liste' });
    for (const d of objectifs.actifs) {
      const data = normaliserObjectif(d.data);
      if (d.conflits.length) {
        liste.append(h('li', {}, carteConflit({ doc: d, titre: data.texte, decrire: (x) => h('p', {}, normaliserObjectif(x).texte, normaliserObjectif(x).fait ? ' (fait)' : ''), choisir: (x) => agir(() => ctx.docs.resoudre(d.id, normaliserObjectif(x)), 'Version gardée.') })));
        continue;
      }
      const c = caseACocher(`pf-obj-${d.id.replace(/[^a-z0-9]/gi, '')}`, data.texte, data.fait, (coche) => agir(() => ctx.docs.modifier(d.id, { ...data, fait: coche }, { depuis: d.obj })));
      liste.append(h('li', { class: data.fait ? 'obj-fait' : null }, c.element,
        h('button', { type: 'button', class: 'btn btn-secondaire btn-discret', 'aria-label': `Supprimer l’objectif « ${data.texte} »`, on: { click: () => agir(() => ctx.docs.corbeille(d.id), 'Objectif mis à la corbeille.') } }, 'Supprimer')));
    }
    const corbeille = objectifs.corbeille.length ? h('details', { class: 'pf-corbeille' }, h('summary', {}, `Objectifs supprimés (${objectifs.corbeille.length})`),
      h('ul', { class: 'pf-liste' }, objectifs.corbeille.map((d) => h('li', {}, h('span', {}, normaliserObjectif(d.data).texte),
        h('button', { type: 'button', class: 'btn btn-secondaire btn-discret', 'aria-label': `Restaurer l’objectif « ${normaliserObjectif(d.data).texte} »`, on: { click: () => agir(() => ctx.docs.restaurer(d.id), 'Objectif restauré.') } }, 'Restaurer'))))) : null;
    remplir(zoneObjectifs, h('h2', { id: 'pf-objectifs' }, 'Mes objectifs'),
      objectifs.actifs.length ? liste : h('p', { class: 'aide-courte' }, 'Aucun objectif pour le moment. Un objectif est une phrase pour vous : il n’est pas évalué.'), formulaire, corbeille);
  }

  dessinerReperes(); dessinerResume(); chargerObjectifs();
  return {
    titre: 'Profil', element: racine,
    fin() { actif = false; },
    maj() { if (!actif) return; jeu.maj(); dessinerResume(); chargerObjectifs(); },
  };
}
