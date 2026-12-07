// KOTONOHA 2 · révision espacée d'une leçon (core/revision-lecons.js). Trois temps : un rappel libre (sans rouvrir la leçon), des
// questions inédites tirées de la leçon (déroulement des séries : chaque réponse est enregistrée), une production écrite comparée à un
// modèle. L'apprenant évalue lui-même son rappel et sa phrase (aucune correction automatique d'un texte libre) ; ses textes restent sur
// la page et ne sont pas enregistrés. Le bilan est UNE opération `answer` sur `kc:revlecon.<n>` ; la leçon est validée après une
// réussite espacée d'au moins HORIZON_VALIDATION jours.
import { h, jaFurigana, melange, brut } from './dom.js';
import { bouton, note, lien } from './composants-app.js';
import { lirePref, ETUDE_PERSO_DEFAUT } from '../../app/etude.js';
import { preparer, poolComplet } from '../../core/exercices.js';
import { poolLexique } from '../../core/lexique.js';
import { melangerItem } from '../../core/melange.js';
import { jourLocal, dateDuJour } from '../../core/revision.js';
import { etatsRevision, phase, bilanRevision, trierParNouveaute, dernieresReponses, consigneProduction, sujetRevision,
  HORIZON_VALIDATION, FMT_REVISION, NB_QUESTIONS_REVISION } from '../../core/revision-lecons.js';
import { jouerSerie } from './vue-exercices.js';
import { graineSession } from './graine.js';

const NB = ' ';
const jours = (n) => `${n}${NB}jour${n > 1 ? 's' : ''}`;

/** État de révision d'une leçon, lu dans le journal. */
export function etatRevisionLecon(ctx, l) {
  return etatsRevision(ctx.journal.derived, [l], { dayOf: jourLocal }).get(l.numero) ?? null;
}

/** Phrase d'état d'une leçon (parcours, accueil, page de la leçon). */
export function texteEtat(e, jour) {
  const ph = phase(e, jour);
  if (ph === 'non-etudiee') return 'La révision espacée commence quand la leçon est étudiée.';
  if (ph === 'a-reviser') return e.due < jour ? `Révision à faire depuis le ${dateDuJour(e.due)}.` : e.reps ? 'Révision prévue aujourd’hui.' : 'Première révision prévue aujourd’hui.';
  const proch = `Prochaine révision${NB}: ${dateDuJour(e.due)}.`;
  if (ph === 'validee') return `Leçon validée${NB}: rappel réussi après ${jours(e.ecartMax)}. ${proch}`;
  return `À consolider. ${proch} La leçon sera validée après une révision réussie au moins ${HORIZON_VALIDATION}${NB}jours après la précédente${e.ecartMax ? ` (écart le plus long réussi${NB}: ${jours(e.ecartMax)})` : ''}.`;
}

function choix(nom, legende, options, surChoix) {
  const fs = h('fieldset', { class: 'rl-choix' }, h('legend', {}, legende));
  options.forEach(([valeur, libelle], i) => {
    const input = h('input', { type: 'radio', name: nom, id: `${nom}-${i}`, value: String(valeur), on: { change: () => surChoix(valeur) } });
    fs.append(h('div', { class: 'rl-option' }, input, h('label', { for: `${nom}-${i}` }, libelle)));
  });
  return fs;
}

/** Section « Révision espacée » d'une leçon régulière. */
export function sectionRevisionLecon(ctx, l) {
  const zone = h('div', { class: 'rl-zone' });
  const statut = h('p', { class: 'rl-etat', role: 'status' });
  const section = h('section', { class: 'section revision-lecon', id: 's-revision', 'aria-labelledby': 't-revision' },
    h('h2', { id: 't-revision' }, 'Révision espacée'),
    h('p', { class: 'aide-courte' }, 'Une leçon tient quand on la retrouve de mémoire, de plus en plus loin après l’avoir étudiée. Chaque révision : un rappel libre, des questions que vous n’avez pas encore vues, une phrase à écrire.'),
    statut, zone);
  let enCours = false, tirage = 0;
  const personnel = () => lirePref(ctx.journal, 'etude.personnel', ETUDE_PERSO_DEFAUT) === true;

  const accueil = () => {
    enCours = false;
    const e = etatRevisionLecon(ctx, l), jour = jourLocal(ctx.maintenant()), ph = phase(e, jour);
    statut.textContent = texteEtat(e, jour);
    section.dataset.phase = ph;
    if (ph === 'non-etudiee') { zone.replaceChildren(); return; }
    zone.replaceChildren(h('div', { class: 'barre-actions' },
      bouton(ph === 'a-reviser' ? 'Commencer la révision' : 'Réviser en avance', ph === 'a-reviser' ? 'btn-principal' : 'btn-secondaire', async () => rappel(e)),
      ph === 'a-reviser' ? null : h('span', { class: 'aide-courte' }, 'Réviser en avance compte, mais n’avance pas la validation : l’écart avec la révision précédente reste court.')));
  };

  // 1. Rappel libre
  const rappel = (e) => {
    enCours = true;
    const parts = { rappel: null, questions: null, production: null };
    const titre = h('h3', { tabindex: '-1' }, '1. Rappel libre');
    const saisie = h('textarea', { id: `rl-${l.numero}-rappel`, class: 'rl-saisie', rows: '4', autocomplete: 'off', spellcheck: 'false' });
    const comparaison = h('div', { class: 'rl-comparaison', hidden: true });
    const suite = h('div', { class: 'barre-actions' });
    const points = l.grammaire.length
      ? l.grammaire.map((g) => h('li', {}, jaFurigana(g.motif, 'span'), ` ${NB}: `, melange(g.sens)))
      : l.vocabulaire.slice(0, 10).map((v) => h('li', {}, h('span', { lang: 'ja' }, brut(v.mot)), ` ${NB}: `, brut(v.sens)));
    const comparer = bouton('Comparer avec la leçon', 'btn-secondaire', async () => {
      comparer.hidden = true; comparaison.hidden = false;
      comparaison.replaceChildren(h('p', { class: 'sous-rubrique' }, l.grammaire.length ? 'Les points de la leçon' : 'Les mots de la leçon'), h('ul', {}, ...points),
        choix(`rl-${l.numero}-auto-rappel`, 'Ce que vous avez retrouvé de mémoire', [[1, 'Presque tout'], [0.5, 'Une partie'], [0, 'Peu de choses']], (v) => {
          parts.rappel = v; suite.replaceChildren(bouton('Passer aux questions', 'btn-principal', async () => questions(e, parts)));
        }));
      comparaison.querySelector('input')?.focus();
    });
    zone.replaceChildren(titre,
      h('label', { for: saisie.id }, 'Sans rouvrir la leçon, notez ce que vous en retenez : ses points de grammaire, leur sens, un exemple. Votre texte reste sur cette page, il n’est pas enregistré.'),
      saisie, h('div', { class: 'barre-actions' }, comparer), comparaison, suite);
    titre.focus();
  };

  // 2. Questions inédites
  const questions = (e, parts) => {
    const titre = h('h3', { tabindex: '-1' }, '2. Questions inédites');
    const base = ctx.itemsExercices ? ctx.itemsExercices(l) : [...poolComplet(l), ...poolLexique(l)];
    const graine = `${graineSession()}|revlecon|${l.numero}|${tirage++}`;
    const { inedites, dejaVues } = trierParNouveaute(base, dernieresReponses(ctx.journal.derived));
    const perso = personnel();
    let items = preparer(inedites, { n: NB_QUESTIONS_REVISION, graine, personnel: perso }).items;
    const nbInedites = items.length;
    if (items.length < NB_QUESTIONS_REVISION) items = [...items, ...preparer(dejaVues.slice(0, NB_QUESTIONS_REVISION * 2), { n: NB_QUESTIONS_REVISION - items.length, graine, personnel: perso }).items];
    if (!items.length) {
      zone.replaceChildren(titre, note({ type: 'info', texte: 'Aucune question de cette leçon n’est proposée ici (niveau non vérifié par deux repères). La révision continue avec la production écrite.' }),
        h('div', { class: 'barre-actions' }, bouton('Passer à la production écrite', 'btn-principal', async () => production(e, parts))));
      titre.focus();
      return;
    }
    const jeu = h('div', { class: 'rl-jeu' });
    zone.replaceChildren(titre, h('p', { class: 'aide-courte' }, nbInedites === items.length
      ? `${items.length} question${items.length > 1 ? 's' : ''} que vous n’avez encore jamais vue${items.length > 1 ? 's' : ''}.`
      : `${nbInedites} question${nbInedites > 1 ? 's' : ''} inédite${nbInedites > 1 ? 's' : ''}, complétée${nbInedites > 1 ? 's' : ''} par les moins récemment vues : la leçon n’en a pas davantage.`), jeu);
    titre.focus();
    jouerSerie(ctx, jeu, items.map((it) => melangerItem(it, graine)), {
      prefixe: `rl-${l.numero}`, supportOuvert: false,
      resume: (r, _partiel, aff) => {
        const justes = r.detail.filter((d) => d.juste).length, total = r.detail.length;
        parts.questions = total ? justes / total : null;
        const t = h('h4', { tabindex: '-1', class: 'ex-titre' }, `${justes} juste${justes > 1 ? 's' : ''} sur ${total}`);
        aff([t, h('div', { class: 'barre-actions' }, bouton('Passer à la production écrite', 'btn-principal', async () => production(e, parts)))]);
        t.focus();
      },
    });
  };

  // 3. Production écrite
  const production = (e, parts) => {
    const c = consigneProduction(l, e.reps);
    const titre = h('h3', { tabindex: '-1' }, '3. Production écrite');
    if (!c) { terminer(e, parts); return; }
    const saisie = h('textarea', { id: `rl-${l.numero}-prod`, class: 'rl-saisie', lang: 'ja', rows: '3', autocomplete: 'off', spellcheck: 'false' });
    const modele = h('div', { class: 'rl-comparaison', hidden: true });
    const suite = h('div', { class: 'barre-actions' });
    const comparer = bouton('Comparer avec un modèle', 'btn-secondaire', async () => {
      comparer.hidden = true; modele.hidden = false;
      modele.replaceChildren(h('p', { class: 'sous-rubrique' }, c.modeles.length > 1 ? 'Des modèles' : 'Un modèle'), ...c.modeles.map((m) => jaFurigana(m, 'p', { class: 'ex-jp' })),
        h('p', { class: 'aide-courte' }, 'Plusieurs formulations peuvent être justes : vérifiez surtout la forme travaillée.'),
        choix(`rl-${l.numero}-auto-prod`, 'Votre phrase', [[1, 'Juste'], [0.5, 'À peu près : une erreur de forme'], [0, 'À revoir']], (v) => {
          parts.production = v; suite.replaceChildren(bouton('Terminer la révision', 'btn-principal', async () => terminer(e, parts)));
        }));
      modele.querySelector('input')?.focus();
    });
    const consigne = c.consigne ? melange(c.consigne) : ['Écrivez une phrase de votre invention qui emploie ', jaFurigana(c.forme, 'span'), '.'];
    zone.replaceChildren(titre, h('label', { for: saisie.id, class: 'rl-consigne' }, ...[consigne].flat()), saisie, h('div', { class: 'barre-actions' }, comparer), modele, suite,
      e.reps >= 2 ? h('p', { class: 'aide-courte' }, 'Pour aller plus loin, écrivez un texte plus long avec cette leçon dans ', lien('#/atelier', 'l’atelier'), '.') : null);
    titre.focus();
  };

  // Bilan : une opération `answer`, puis l'échéance suivante
  const terminer = async (e, parts) => {
    const b = bilanRevision(parts);
    if (!ctx.journal.canStartActivity()) { ctx.echec(Object.assign(new Error('actions en attente'), { code: 'blocked' })); return; }
    const payload = { ok: b.ok, ctx: 'verification', fmt: FMT_REVISION, prv: 4, fresh: true };
    if (b.aid) payload.aid = b.aid;
    let r;
    try { r = await ctx.journal.record('answer', sujetRevision(l.numero), payload); } catch (err) { ctx.echec(err); return; }
    enCours = false;
    const apres = etatRevisionLecon(ctx, l), jour = jourLocal(ctx.maintenant());
    const titre = h('h3', { tabindex: '-1' }, 'Révision terminée');
    const verdict = !b.ok ? 'Cette fois, la leçon a peu tenu : relisez-la, elle revient demain.'
      : apres.validee && !e.validee ? `Leçon validée${NB}: vous l’avez retrouvée ${jours(apres.ecartMax)} après la révision précédente.`
        : b.aid ? 'Révision réussie avec des hésitations : la prochaine viendra un peu plus tôt.' : 'Révision réussie.';
    zone.replaceChildren(titre, h('p', { class: 'rl-verdict' }, verdict), h('p', {}, texteEtat(apres, jour)),
      h('div', { class: 'barre-actions' }, bouton('Revenir à la présentation', 'btn-secondaire', async () => accueil())));
    statut.textContent = '';
    section.dataset.phase = phase(apres, jour);
    ctx.confirmer(r, 'Révision de la leçon enregistrée.');
    titre.focus();
  };

  accueil();
  return { element: section, maj: () => { if (!enCours && !zone.querySelector('.rl-verdict')) accueil(); } };
}
