// KOTONOHA 2 · test de fin d'unité (reprise de la V1) et « Prolonger la leçon ». Le test réutilise le déroulement d'une série
// (`jouerSerie` : enregistrement AVANT le retour visuel, retour expliqué) ; ses questions viennent uniquement du catalogue corrigé.
// Règle V2 des exercices notés : tant qu'un contenu n'a pas un niveau vérifié par deux repères, le test est un entraînement non noté,
// il ne valide rien et son score reste indicatif.
import { h } from './dom.js';
import { bouton, note, lien } from './composants-app.js';
import { lirePref, ETUDE_PERSO_DEFAUT } from '../../app/etude.js';
import { preparer, poolComplet } from '../../core/exercices.js';
import { poolLexique } from '../../core/lexique.js';
import { melangerItem } from '../../core/melange.js';
import { composerTest, bilanTest, estNote, minutesIndicatives, NB_QUESTIONS_TEST, SEUIL_TEST } from '../../core/test-unite.js';
import { liensProlonger } from '../../core/prolonger-lecon.js';
import { jouerSerie } from './vue-exercices.js';
import { graineSession } from './graine.js';

const NB = ' ';
const mmss = (ms) => { const s = Math.max(0, Math.round(ms / 1000)); return `${Math.floor(s / 60)}${NB}min ${String(s % 60).padStart(2, '0')}${NB}s`; };

/** Section « Test de fin d'unité » d'une leçon régulière ; `null` quand la leçon n'a pas assez de questions. */
export function sectionTestUnite(ctx, l) {
  const base = ctx.itemsExercices ? ctx.itemsExercices(l) : [...poolComplet(l), ...poolLexique(l)];
  const personnel = lirePref(ctx.journal, 'etude.personnel', ETUDE_PERSO_DEFAUT) === true;
  const zone = h('div', { class: 'exercices test-unite' });
  const section = h('section', { class: 'section', id: 's-test', 'aria-labelledby': 't-test' }, h('h2', { id: 't-test' }, 'Test de fin d’unité'), zone);
  let tirage = 0, minuteur = 0;
  const arretChrono = () => { if (minuteur) { clearInterval(minuteur); minuteur = 0; } };

  const accueil = () => {
    arretChrono();
    const brouillon = preparer(composerTest(base, { n: NB_QUESTIONS_TEST, graine: l.numero }).items, { n: NB_QUESTIONS_TEST, graine: l.numero, personnel });
    if (!brouillon.disponible) {
      zone.replaceChildren(note({ type: 'info', texte: 'Le test de fin d’unité n’est pas proposé : aucune question de cette leçon n’a un niveau vérifié par deux repères indépendants.' }), personnel ? null : h('p', {}, 'Vous pouvez activer l’étude personnelle dans ', lien('#/reglages', 'les réglages'), '.'));
      return;
    }
    const nb = Math.min(NB_QUESTIONS_TEST, brouillon.items.length);
    zone.replaceChildren(
      h('p', {}, `${nb} questions tirées de toute la leçon (grammaire, phrases à reconstituer, vocabulaire, kanji, compréhension), dans un ordre nouveau à chaque essai. Temps indicatif${NB}: ${minutesIndicatives(nb)}${NB}minutes, sans coupure. Objectif indicatif${NB}: ${SEUIL_TEST}${NB}%.`),
      estNote(brouillon.items) ? null : note({ type: 'info', texte: 'Entraînement non noté : le niveau de ces contenus n’est pas vérifié par deux repères indépendants. Le score est indicatif ; il ne valide pas la leçon et n’est pas un classement JLPT.' }),
      h('div', { class: 'barre-actions' }, bouton(tirage ? 'Nouveau tirage' : 'Commencer le test', 'btn-principal', async () => demarrer())));
  };

  const demarrer = () => {
    arretChrono();
    const graine = `${graineSession()}|test|${tirage++}`;
    const prep = preparer(composerTest(base, { n: NB_QUESTIONS_TEST, graine }).items, { n: NB_QUESTIONS_TEST, graine, personnel });
    if (!prep.disponible) { accueil(); return; }
    const items = prep.items.map((it) => melangerItem(it, graine));
    const debut = performance.now();
    const chrono = h('p', { class: 'aide-courte test-chrono', 'aria-hidden': 'true' });
    const maj = () => { chrono.textContent = `Temps écoulé${NB}: ${mmss(performance.now() - debut)}`; if (!chrono.isConnected) arretChrono(); };
    maj(); minuteur = setInterval(maj, 1000);
    const bandeau = h('div', { class: 'test-bandeau' }, chrono);
    const jeu = h('div', { class: 'test-jeu' });
    zone.replaceChildren(bandeau, jeu);
    jouerSerie(ctx, jeu, items, {
      prefixe: `test-${l.numero}`,
      supportOuvert: false,
      resume: (r, _partiel, aff) => {
        arretChrono();
        const duree = performance.now() - debut, bilan = bilanTest(items, r.detail), note_ = estNote(items);
        const titre = h('h4', { tabindex: '-1', class: 'ex-titre' }, 'Résultat du test');
        const verdict = note_
          ? (bilan.atteint ? `Seuil de ${SEUIL_TEST}${NB}% atteint.` : `Seuil de ${SEUIL_TEST}${NB}% non atteint.`)
          : (bilan.atteint ? `Objectif indicatif de ${SEUIL_TEST}${NB}% atteint. Entraînement non noté : la leçon n’est pas validée par ce test.` : `Objectif indicatif de ${SEUIL_TEST}${NB}% pas encore atteint. Relisez les explications des questions manquées, puis recommencez.`);
        aff([titre,
          h('p', { class: 'ex-score', 'data-pct': String(bilan.pct) }, `Vous avez répondu juste à ${bilan.justes} question${bilan.justes > 1 ? 's' : ''} sur ${bilan.total}, soit ${bilan.pct}${NB}%. Temps${NB}: ${mmss(duree)} (indicatif ${minutesIndicatives(bilan.total)}${NB}min).`),
          h('p', { class: 'test-verdict', role: 'status' }, verdict),
          h('table', { class: 'test-competences' }, h('caption', {}, 'Résultat par compétence'),
            h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Compétence'), h('th', { scope: 'col' }, 'Justes'))),
            h('tbody', {}, ...bilan.parFamille.map((f) => h('tr', {}, h('th', { scope: 'row' }, f.nom), h('td', {}, `${f.justes} sur ${f.total}`))))),
          h('div', { class: 'barre-actions' }, bouton('Nouveau tirage', 'btn-secondaire', async () => demarrer()), bouton('Revenir à la présentation', 'btn-secondaire', async () => accueil()))]);
        titre.focus();
      },
    });
  };
  accueil();
  return { element: section, arreter: arretChrono };
}

/** « Prolonger la leçon » : liens vers les espaces qui prolongent la leçon (rien n'est bloqué). */
export function sectionProlonger(l) {
  return h('section', { class: 'section prolonger', id: 's-prolonger', 'aria-labelledby': 't-prolonger' },
    h('h2', { id: 't-prolonger' }, 'Prolonger la leçon'),
    h('p', { class: 'aide-courte' }, `Pratiquer la leçon ${l.numero} autrement. Rien n’est verrouillé : choisissez ce qui vous aide.`),
    h('ul', { class: 'lieux-liste' }, ...liensProlonger(l).map((x) => h('li', { class: 'lieu' },
      h('a', { href: x.hash, class: 'lieu-lien' },
        h('span', { class: 'lieu-k', lang: 'ja', 'aria-hidden': 'true' }, x.k),
        h('span', { class: 'lieu-titre' }, x.titre),
        h('span', { class: 'lieu-nom' }, x.desc))))));
}
