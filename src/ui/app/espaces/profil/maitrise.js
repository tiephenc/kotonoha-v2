// KOTONOHA 2 · espace Maîtrise (#/maitrise) : l'étagère aux pierres de gué. Quatre degrés (consulté, étudié, compris, maîtrisé),
// chacun avec sa règle écrite en toutes lettres et tirée des résultats et de la mémorisation (core/suivi, core/consolidation) ;
// puis les lacunes, par niveau, compétence, leçon, vocabulaire et kanji, avec un lien pour retravailler.
import { h } from '../../dom.js';
import { lien } from '../../composants-app.js';
import { consolidate } from '../../../../core/consolidation.js';
import { jourLocal } from '../../../../core/revision.js';
import { etatLecon } from '../../../../core/parcours.js';
import { NIVEAUX_OUVERTS, etiquetteLecon } from '../../routeur.js';
import { questionsDuParcours } from '../../revision-banque.js';
import { entete, chargement, pluriel } from './commun.js';
import { suiviComplet, COMPETENCES, DEGRES, degreLecon, compterDegres, libelleDegre, rangDegre, elementsLibres, kanjiDe, taux } from './calculs.js';

const pastilles = (rang) => h('span', { class: 'pips', 'aria-hidden': 'true' }, [1, 2, 3, 4].map((i) => h('i', { class: i <= rang ? 'plein' : null })));

export function vue(ctx) {
  const { journal } = ctx;
  const racine = h('div', { class: 'vue vue-maitrise esp-perso' });
  const corps = h('div', { class: 'maitrise-corps' }, chargement('Lecture de vos résultats…'));
  racine.append(entete('maitrise', { titre: 'Maîtrise', kanji: '飛び石', chapeau: 'Ce qui est seulement consulté, ce qui est étudié, compris, puis maîtrisé : chaque degré a sa règle, écrite ci-dessous. Les lacunes sont des pistes pour retravailler, pas des fautes.' }), corps);
  let actif = true, filtre = '', refocaliser = false;

  function dessiner() {
    const prefs = ctx.prefs();
    const { facets } = consolidate(journal.derived, { dayOf: jourLocal });
    const sv = suiviComplet(facets, questionsDuParcours(ctx));
    const lecons = ctx.cat.lecons().filter((l) => NIVEAUX_OUVERTS.includes(l.niveau)).map((l) => ({ l, stats: sv.parLecon.get(l.numero), degre: degreLecon(etatLecon(l, prefs).etat, sv.parLecon.get(l.numero)) }));
    const total = compterDegres(lecons);

    // ——— Les quatre degrés : pierres de gué ———
    const gue = h('section', { class: 'gue-section', 'aria-labelledby': 'mt-degres' }, h('h2', { id: 'mt-degres' }, 'Les quatre degrés'),
      h('ol', { class: 'gue' }, DEGRES.map((d, i) => h('li', { class: `gue-pierre degre-${d.cle}` }, pastilles(i + 1),
        h('h3', {}, d.libelle), h('p', { class: 'gue-nb' }, `${pluriel(total[d.cle], 'leçon')} à ce degré`), h('p', { class: 'gue-regle' }, d.regle)))),
      h('p', { class: 'aide-courte' }, `Une leçon porte le plus haut degré dont la règle est remplie ; un degré n’en suppose pas un autre. ${total.aucun} leçon${total.aucun > 1 ? 's' : ''} pas encore abordée${total.aucun > 1 ? 's' : ''}. Ces degrés décrivent vos résultats, pas un niveau JLPT.`));

    // ——— Étagère : une pierre par leçon ———
    const selection = h('select', { id: 'mt-niveau', class: 'champ-select', on: { change: (e) => { filtre = e.target.value; refocaliser = true; dessiner(); } } }, h('option', { value: '' }, 'Tous les niveaux'),
      NIVEAUX_OUVERTS.map((n) => h('option', { value: n, selected: n === filtre }, n)));
    const compartiments = NIVEAUX_OUVERTS.filter((n) => !filtre || n === filtre).map((n) => {
      const ls = lecons.filter((x) => x.l.niveau === n), c = compterDegres(ls);
      return h('section', { class: 'compartiment', 'aria-labelledby': `mt-niv-${n}` }, h('h3', { id: `mt-niv-${n}` }, `Niveau ${n}`),
        h('p', { class: 'aide-courte' }, `${c.maitrise} maîtrisées, ${c.compris} comprises, ${c.etudie} étudiées, ${c.consulte} consultées, ${c.aucun} pas encore abordées.`),
        h('ul', { class: 'pierres' }, ls.map((x) => h('li', {}, h('a', { href: `#/lecon/${x.l.numero}`, class: `pierre degre-${x.degre ?? 'aucun'}`, 'aria-label': `Leçon ${etiquetteLecon(x.l.numero)} : ${x.l.titre ?? ''}, ${x.degre ? libelleDegre(x.degre) : 'pas encore abordée'}` },
          h('span', { class: 'pierre-num', 'aria-hidden': 'true' }, etiquetteLecon(x.l.numero)), pastilles(rangDegre(x.degre)))))));
    });
    const etagere = h('section', { class: 'etagere', 'aria-labelledby': 'mt-etagere' }, h('h2', { id: 'mt-etagere' }, 'L’étagère, leçon par leçon'),
      h('div', { class: 'champ champ-filtre' }, h('label', { for: 'mt-niveau' }, 'Niveau affiché'), selection),
      h('p', { class: 'aide-courte' }, 'Chaque pierre est une leçon ; les quatre pastilles dedans indiquent le degré atteint (aucune : pas encore abordée). Une pierre ouvre la leçon.'), compartiments);

    // ——— Lacunes ———
    const aTravailler = lecons.filter((x) => x.stats && x.stats.aRevoir > 0).sort((a, b) => b.stats.aRevoir - a.stats.aRevoir || a.l.numero - b.l.numero);
    const parNiv = NIVEAUX_OUVERTS.map((n) => { const q = sv.parNiveau[n]; return h('li', {}, h('strong', {}, `${n} : `), q && q.travaillees ? `${q.aRevoir} question${q.aRevoir > 1 ? 's' : ''} à revoir sur ${q.travaillees} travaillées (${taux(q.reussies, q.travaillees)} % réussies).` : 'pas encore travaillé.'); });
    const parComp = COMPETENCES.map(([c, nom]) => {
      const q = sv.parCompetence[c], faible = q.travaillees >= 5 && q.reussies / q.travaillees < 0.7;
      return h('li', {}, h('strong', {}, `${nom} : `), q.travaillees ? `${q.reussies} réussies sur ${q.travaillees} (${taux(q.reussies, q.travaillees)} %)${faible ? ' · à retravailler' : ''}.` : 'pas encore travaillée.');
    });
    const listeLecons = aTravailler.length ? h('ul', { class: 'lacunes-liste' }, aTravailler.slice(0, 12).map((x) => h('li', {}, lien(`#/lecon/${x.l.numero}`, `Leçon ${etiquetteLecon(x.l.numero)} · ${x.l.titre ?? ''}`), h('span', {}, ` : ${pluriel(x.stats.aRevoir, 'question')} à revoir`))))
      : h('p', {}, 'Aucune leçon à retravailler pour le moment.');
    const libre = (prefixe, nomPluriel, hrefEspace, nomEspace) => {
      const els = elementsLibres(facets, journal.view.learn, prefixe), aRev = els.filter((e) => e.etat === 'a-revoir');
      return h('div', { class: 'lacune-libre' }, h('h3', {}, nomPluriel),
        els.length ? h('p', {}, `${pluriel(els.length, 'élément suivi', 'éléments suivis')}, dont ${aRev.length} à revoir et ${els.filter((e) => e.maitrise).length} maîtrisé${els.filter((e) => e.maitrise).length > 1 ? 's' : ''}.`) : h('p', {}, `Rien d’enregistré pour l’instant : cela apparaît dès que vous travaillez dans l’espace ${nomEspace}.`),
        aRev.length ? h('ul', { class: 'jetons' }, aRev.slice(0, 24).map((e) => h('li', {}, prefixe === 'kanji' && kanjiDe(e.id) ? h('span', { lang: 'ja', class: 'jeton-ja' }, kanjiDe(e.id)) : h('span', { class: 'jeton-id' }, e.id.slice(prefixe.length + 1)), h('span', { class: 'aide-courte' }, ` ${e.ok} juste${e.ok > 1 ? 's' : ''} sur ${e.n}`)))) : null,
        lien(hrefEspace, `Retravailler dans ${nomEspace}`, 'btn btn-secondaire'));
    };
    const lacunes = h('section', { class: 'lacunes', 'aria-labelledby': 'mt-lacunes' }, h('h2', { id: 'mt-lacunes' }, 'Lacunes à retravailler'),
      h('div', { class: 'lacunes-grille' },
        h('div', {}, h('h3', {}, 'Par niveau'), h('ul', { class: 'lacunes-liste' }, parNiv)),
        h('div', {}, h('h3', {}, 'Par compétence'), h('ul', { class: 'lacunes-liste' }, parComp)),
        h('div', { class: 'lacunes-large' }, h('h3', {}, 'Par leçon'), listeLecons, aTravailler.length ? h('p', {}, lien('#/revision', 'Réviser maintenant', 'btn btn-principal'), ' ', lien('#/erreurs', 'Voir le carnet d’erreurs', 'btn btn-secondaire')) : null),
        libre('vocab', 'Vocabulaire', '#/vocab', 'Vocabulaire'), libre('kanji', 'Kanji', '#/kanji', 'Kanji')),
      h('p', { class: 'aide-courte' }, 'Hors parcours, un élément sans facette est signalé « à revoir » quand moins de 60 % de ses réponses sont justes (au moins 2 réponses).'));

    corps.replaceChildren(gue, etagere, lacunes);
    if (refocaliser) { refocaliser = false; selection.focus(); }
  }

  const ouvrir = () => {
    if (!ctx.cat) { corps.replaceChildren(chargement('Chargement du catalogue des leçons…')); return; }
    try { dessiner(); } catch (e) { corps.replaceChildren(h('div', { class: 'esp-erreur', role: 'alert' }, h('p', {}, `La maîtrise n’a pas pu être calculée : ${e.message}. Vos données ne sont pas touchées.`), h('button', { type: 'button', class: 'btn btn-secondaire', on: { click: ouvrir } }, 'Réessayer'))); }
  };
  ouvrir();
  return { titre: 'Maîtrise', element: racine, fin() { actif = false; }, maj() { if (actif) ouvrir(); } };
}
