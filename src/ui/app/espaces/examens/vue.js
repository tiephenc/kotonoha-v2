// KOTONOHA 2 · espace Examens (#/examens) : page d'entrée des examens d'entraînement (#/examen/N5 à N1) et du positionnement.
// Dit sans détour ce que ces épreuves valent : un entraînement sur des contenus au niveau ESTIMÉ, jamais une note JLPT.
// Composition : une salle d'examen sobre, un tableau d'affichage en bois où chaque niveau est une feuille épinglée.
// Les derniers résultats sont reconstitués depuis le journal (voir historique.js) ; rien n'est stocké à part.
import { h } from '../../dom.js';
import { lien, note } from '../../composants-app.js';
import { poolComplet, ETIQUETTE_PERSONNEL } from '../../../../core/exercices.js';
import { composerExamen } from '../../../../core/examen-entrainement.js';
import { lirePref, ETUDE_PERSO_DEFAUT } from '../../../../app/etude.js';
import { questionsDuParcours } from '../../revision-banque.js';
import { NIVEAUX_OUVERTS, hashPour } from '../../routeur.js';
import { seriesExamens, seriesPositionnement, evolution, MIN_SERIE_EXAMEN } from './historique.js';
import { sectionEntrainement } from './entrainer.js';
import { bandeauJeu } from '../../jeu.js';
import { niveauCourant } from '../../vue-parcours.js';

const NB = ' ';
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const date = (t) => new Date(t).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
const pct = (x) => `${Math.round(x * 100)}${NB}%`;
const NS = 'http://www.w3.org/2000/svg';
const s = (tag, attrs = {}) => { const el = document.createElementNS(NS, tag); for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v)); return el; };

/** Provenance du contenu d'un niveau, dite telle qu'elle est. */
function provenance(lecons) {
  const statuts = new Set(lecons.map((l) => l.statutNiveau)), origines = new Set(lecons.map((l) => l.origine));
  const nature = origines.has('produit') ? 'Contenu rédigé pour KOTONOHA 2, niveau choisi par l’équipe éditoriale' : 'Contenu repris de la V1, niveau estimé par la V1';
  return { nature, verifies: statuts.has('verifie') };
}

/** Courbe des résultats (taux de bonnes réponses par série), avec un texte équivalent. */
export function courbe(series, libelle) {
  const W = 180, H = 56, n = series.length;
  const x = (i) => (n === 1 ? W / 2 : 8 + (i * (W - 16)) / (n - 1)), y = (t) => H - 8 - t * (H - 16);
  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'ex-courbe', role: 'img', 'aria-label': `${libelle} : ${series.map((r) => pct(r.taux)).join(', ')}` });
  svg.append(s('line', { x1: 8, y1: y(0.5), x2: W - 8, y2: y(0.5), class: 'ex-courbe-repere' }));
  if (n > 1) svg.append(s('polyline', { points: series.map((r, i) => `${x(i)},${y(r.taux)}`).join(' '), class: 'ex-courbe-trait', fill: 'none' }));
  series.forEach((r, i) => svg.append(s('circle', { cx: x(i), cy: y(r.taux), r: i === n - 1 ? 4 : 2.6, class: i === n - 1 ? 'ex-courbe-dernier' : 'ex-courbe-point' })));
  return svg;
}

function tableau(series, legende) {
  return h('table', { class: 'ex-histo' }, h('caption', {}, legende),
    h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Date'), h('th', { scope: 'col' }, 'Réponses'), h('th', { scope: 'col' }, 'Bonnes réponses'))),
    h('tbody', {}, ...[...series].reverse().slice(0, 5).map((r) => h('tr', {}, h('th', { scope: 'row' }, date(r.debut)), h('td', {}, String(r.n)), h('td', {}, `${r.justes} sur ${r.n} (${pct(r.taux)})`)))));
}

export function vue(ctx) {
  const racine = h('div', { class: 'vue vue-examens' });
  const zone = h('div', { class: 'ex-salle' });
  const zoneEntr = h('div', { class: 'ex-entrainement' });
  // Bandeau de jeu : niveaux où un examen (ou une longue série) a été passé.
  let passes = 0;
  const jeu = bandeauJeu(ctx, () => ({ titre: 'Niveaux essayés', valeur: `${passes} / ${NIVEAUX_OUVERTS.length}`, detail: passes ? `Un examen passé sur ${passes} niveau${passes > 1 ? 'x' : ''}` : 'Aucun examen passé pour l’instant.', part: passes / NIVEAUX_OUVERTS.length }));
  racine.append(h('h1', { tabindex: '-1' }, 'Examens'), jeu.element, zone, zoneEntr);
  let actif = true, entr = null;

  function rendre() {
    const perso = lirePref(ctx.journal, 'etude.personnel', ETUDE_PERSO_DEFAUT) === true;
    const niveauParItem = new Map(questionsDuParcours(ctx).map((q) => [`kc:${q.id}`, q.niveau]));
    const series = seriesExamens(ctx.journal.ops, (ref) => niveauParItem.get(ref) ?? null);
    const pos = seriesPositionnement(ctx.journal.ops);
    passes = NIVEAUX_OUVERTS.filter((n) => series[n]?.length).length;
    jeu.maj();
    // Un seul bouton principal (V1) : l'examen du niveau en cours ; les autres feuilles restent ouvertes, en bouton secondaire.
    let nivCour = null; try { nivCour = niveauCourant(ctx, ctx.prefs()).n; } catch { /* catalogue partiel */ }

    const aucunVerifie = !ctx.cat.lecons().some((l) => l.statutNiveau === 'verifie');
    const feuilles = NIVEAUX_OUVERTS.map((niv) => {
      const lecons = ctx.cat.lecons().filter((l) => l.niveau === niv);
      const ex = composerExamen(lecons.flatMap((l) => poolComplet(l)), { graine: `apercu|${niv}` });
      const prov = provenance(lecons), res = series[niv] ?? [], evo = evolution(res);
      const minutes = ex.parties.reduce((t, p) => t + p.minutes, 0);
      const id = `ex-${niv}`;
      return h('article', { class: 'ex-feuille', 'aria-labelledby': `${id}-t` },
        h('span', { class: 'ex-epingle', 'aria-hidden': 'true' }),
        h('h2', { id: `${id}-t` }, `Niveau ${niv}`),
        h('p', { class: 'ex-etiq' }, h('span', { class: 'etiquette', dataset: { perso: '1' } }, ETIQUETTE_PERSONNEL)),
        ex.total
          ? h('p', {}, `${pluriel(ex.total, 'question')} en ${pluriel(ex.parties.length, 'partie')}, environ ${minutes}${NB}min.${ex.complet ? '' : ` Examen incomplet : ${ex.manques.join(' ; ')}.`}`)
          : h('p', {}, 'Aucune question disponible pour ce niveau.'),
        h('p', { class: 'aide-courte' }, `${prov.nature}. ${prov.verifies ? 'Une partie du contenu est vérifiée par deux repères.' : 'Aucune question à niveau vérifié par deux repères indépendants.'}`),
        res.length
          ? h('div', { class: 'ex-resultats' },
            h('p', { class: 'ex-dernier' }, h('strong', {}, `Dernier résultat : ${pct(res.at(-1).taux)}`), ` le ${date(res.at(-1).debut)} (${res.at(-1).justes} sur ${res.at(-1).n}).`),
            res.length > 1 ? h('div', { class: 'ex-evo' }, courbe(res, `Résultats ${niv} dans le temps`), h('p', { class: 'aide-courte' }, `Sur ${res.length} séries : ${evo > 0 ? '+' : ''}${evo}${NB}points depuis la première.`)) : h('p', { class: 'aide-courte' }, 'Une seule série pour l’instant : la courbe apparaîtra à la suivante.'),
            tableau(res, `Dernières séries ${niv}`))
          : h('p', { class: 'aide-courte' }, 'Aucun résultat pour l’instant.'),
        ex.total && perso ? lien(hashPour('examen', niv), `Passer l’examen d’entraînement ${niv}`, `btn ${niv === nivCour ? 'btn-principal' : 'btn-secondaire'}`) : h('p', { class: 'aide-courte' }, perso ? '' : 'Examen disponible avec l’étude personnelle (réglages).'));
    });

    const positionnement = h('article', { class: 'ex-feuille ex-feuille-pos', 'aria-labelledby': 'ex-pos-t' },
      h('span', { class: 'ex-epingle', 'aria-hidden': 'true' }),
      h('h2', { id: 'ex-pos-t' }, 'Faire le point sur mon niveau'),
      h('p', {}, 'Un court test par compétences pour choisir un point de départ : pas de note, « Je ne sais pas » toujours permis. Il porte sur les niveaux N4 à N2 ; si vous débutez, commencez par les kana et le N5.'),
      pos.length
        ? h('div', { class: 'ex-resultats' }, h('p', { class: 'ex-dernier' }, h('strong', {}, `Dernier test : ${pos.at(-1).justes} bonnes réponses sur ${pos.at(-1).n}`), ` le ${date(pos.at(-1).debut)}.`), pos.length > 1 ? courbe(pos, 'Résultats du positionnement dans le temps') : null)
        : h('p', { class: 'aide-courte' }, 'Pas encore passé sur cet appareil.'),
      lien(hashPour('positionnement'), 'Faire le point', 'btn btn-secondaire'));

    const honnetete = h('section', { class: 'carte ex-honnete', 'aria-labelledby': 'ex-honnete-t' },
      h('h2', { id: 'ex-honnete-t' }, 'Ce que valent ces examens'),
      h('ul', {},
        h('li', {}, 'Ce sont des entraînements : la structure rappelle l’épreuve (vocabulaire, kanji et grammaire ; construction de phrases ; lecture ; écoute), mais ils ne reproduisent pas le JLPT et ne donnent aucune note, aucun niveau acquis, aucune certification.'),
        h('li', {}, (aucunVerifie ? 'Le niveau de chaque question est estimé, pas vérifié : aucun contenu n’a encore été confirmé par deux repères indépendants (liste officielle ou fréquence). ' : 'Le niveau de la plupart des questions est estimé ; seul ce qui porte la mention « vérifié » a été confirmé par deux repères indépendants. ') + 'Un résultat dit ce que vous avez réussi ici, pas ce que vous obtiendriez à l’examen.'),
        h('li', {}, 'La correction est donnée à la fin, avec une explication par question ; les réponses alimentent vos révisions.'),
        h('li', {}, `L’historique ci-dessous est reconstitué depuis votre journal : une « série » est une suite d’au moins ${MIN_SERIE_EXAMEN} réponses d’affilée sur un niveau (un examen en est une, une très longue séance d’exercices aussi).`)));

    zone.replaceChildren(
      ...(perso ? [] : [note({ type: 'info', texte: 'Les examens d’entraînement font partie de l’étude personnelle, désactivée sur cet appareil. Vous pouvez l’activer dans les réglages.' })]),
      h('p', { class: 'chapeau' }, 'La salle d’examen : un tableau d’affichage, une feuille par niveau. Choisissez-en une, prenez votre temps, la correction viendra à la fin.'),
      h('div', { class: 'ex-tableau' }, ...feuilles, positionnement),
      honnetete);
    // Entraînement par compétence et analyse : créés une fois (une série en cours n'est jamais redessinée), étude personnelle seulement.
    if (perso && !entr) { entr = sectionEntrainement(ctx); zoneEntr.replaceChildren(entr.element, entr.analyse); }
    else if (!perso && entr) { entr.fin(); entr = null; zoneEntr.replaceChildren(); }
    else entr?.maj();
  }

  try { rendre(); } catch (e) { zone.replaceChildren(note({ type: 'erreur', texte: `La page n’a pas pu être préparée : ${e.message}. Vos données ne sont pas touchées.` })); }
  return { titre: 'Examens', element: racine, fin: () => { actif = false; entr?.fin(); }, maj: () => { if (actif) { try { rendre(); } catch { /* garde l'affichage */ } } } };
}
