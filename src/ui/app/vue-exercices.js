// KOTONOHA 2.0 · séries d'exercices (PX-03, PX-04 ; ET-08, ET-12). `sectionExercices` : section « Exercices » d'une leçon ; tout passe
// par `preparer` (core/exercices.js), donc par `selectionner` en mode entraînement : la règle des 10 % n'est jamais contournée.
// `jouerSerie` : déroulement d'une série (question, enregistrement AVANT le retour visuel, retour expliqué), partagé avec la révision.
// Deux interactions : choix d'une option (quiz, lecture, écoute) et phrase à remettre dans l'ordre (SORT de la V1).
import { h, melange } from './dom.js';
import { bouton, note, ligne, lien } from './composants-app.js';
import { lirePref, ETUDE_PERSO_DEFAUT } from '../../app/etude.js';
import { preparer, creerSession, MESSAGE_INDISPONIBLE, ETIQUETTE_PERSONNEL, pointFinal } from '../../core/exercices.js';
export { pointFinal };
import { enregistrerReponse, sujetReponse } from '../../app/reponses.js';
import { melangerItem } from '../../core/melange.js';
import { graineSession } from './graine.js';
import { reponseTrace } from './zone-trace.js';
import { supportQuestion } from './support.js';
import { signalerQuestion } from './signalements.js';

const LIBELLE_STATUT = { 'estime-v1': 'niveau estimé', 'estime-un-repere': 'niveau estimé, une seule référence', 'estime-editorial-nouveau': 'niveau estimé, choix éditorial', verifie: 'niveau vérifié', 'hors-niveau': 'hors échelle JLPT, sans niveau attribué' };

/** Zone de réponse d'une question à options : `lire()` rend l'index choisi (ou null), `figer()` bloque, `bonne(r)` décrit la bonne réponse. */
export function reponseOptions(q, n, groupe) {
  const radios = q.options.map((o, k) => {
    const input = h('input', { type: 'radio', class: 'chk-input', name: n, value: String(k), id: `${n}-o${k}` });
    groupe.append(h('label', { class: 'chk chk-radio', for: `${n}-o${k}` }, input, h('span', { class: 'chk-boite', 'aria-hidden': 'true' }), h('span', {}, melange(o))));
    return input;
  });
  return {
    focus: () => radios[0].focus(),
    lire: () => { const c = radios.find((r) => r.checked); return c ? Number(c.value) : null; },
    manque: 'Choisissez d’abord une réponse.',
    figer: () => radios.forEach((x) => { x.disabled = true; }),
    bonne: (r) => melange(q.options[r.bonne]),
    texteBonne: (r) => q.options[r.bonne],
  };
}

/** Zone de réponse d'une phrase à ordonner : les éléments (mélangés) se posent dans l'ordre, un par un ; on peut retirer le dernier. */
export function reponseOrdre(q, n, groupe) {
  const affiche = q.ordre.map((k) => q.segments[k]), pris = [];
  const phrase = h('p', { class: 'phrase-construite', id: `${n}-phrase`, 'aria-live': 'polite' });
  const boutons = affiche.map((seg, p) => h('button', { type: 'button', class: 'btn btn-secondaire segment', id: `${n}-s${p}`, on: { click: () => { pris.push(p); maj(); } } }, melange(seg)));
  const retirer = h('button', { type: 'button', class: 'btn btn-secondaire', on: { click: () => { pris.pop(); maj(); } } }, 'Retirer le dernier élément');
  const effacer = h('button', { type: 'button', class: 'btn btn-secondaire', on: { click: () => { pris.length = 0; maj(); } } }, 'Tout effacer');
  function maj() {
    boutons.forEach((b, p) => { b.disabled = pris.includes(p); });
    retirer.disabled = effacer.disabled = pris.length === 0;
    phrase.replaceChildren(h('span', { class: 'aide-courte' }, `Votre phrase (${pris.length} sur ${affiche.length}) : `), ...pris.map((p) => h('span', { class: 'segment-pris' }, melange(affiche[p]))));
  }
  groupe.append(h('div', { class: 'segments' }, ...boutons), phrase, h('div', { class: 'barre-actions' }, retirer, effacer));
  maj();
  return {
    focus: () => boutons[0].focus(),
    lire: () => (pris.length === affiche.length ? [...pris] : null),
    manque: 'Placez d’abord tous les éléments de la phrase.',
    figer: () => { boutons.forEach((b) => { b.disabled = true; }); retirer.disabled = effacer.disabled = true; },
    bonne: (r) => melange(r.bonne.join('')),
    texteBonne: (r) => r.bonne.join(''),
  };
}

/**
 * Déroule une série dans `zone`. Chaque réponse est écrite au journal avant d'être corrigée à l'écran ; si l'écriture échoue,
 * le retour est retenu (le tampon garde la réponse) et « Réessayer l'enregistrement » est proposé.
 * @param {any} ctx @param {HTMLElement} zone @param {any[]} items items déjà mélangés (`melangerItem`)
 * @param {{prefixe: string, arreter?: boolean, resume: (r: any, partiel: boolean, aff: (e: any) => void) => void, supportOuvert?: boolean}} o
 *   `supportOuvert` : texte ou dialogue d'une question de compréhension déplié (révision, test de module) ou replié (leçon, où il figure déjà)
 * @returns {{arreter: () => void}} arrêt de l'extérieur (fin du temps d'un test chronométré) : résumé partiel, seules les questions
 *   répondues comptent ; une réponse en cours d'enregistrement reste enregistrée, mais n'est plus affichée.
 */
export function jouerSerie(ctx, zone, items, { prefixe, arreter = false, resume, apres = null, supportOuvert = true }) {
  const aff = (el) => zone.replaceChildren(...[].concat(el).filter(Boolean));
  const s = creerSession(items);
  let clos = false;
  const fin = (partiel) => { if (clos) return; clos = true; resume(partiel ? s.resumePartiel() : s.resume(), partiel, aff); };
  const question = () => {
    if (clos) return;
    const q = s.courant, n = `${prefixe}-${s.index}`, debut = performance.now();
    const retour = h('div', { id: `${n}-retour`, role: 'status', class: 'note-zone' });
    const groupe = h('fieldset', { class: 'chk-groupe', id: n }, h('legend', { id: `${n}-q`, class: 'question' }, melange(q.question)));
    const rep = q.type === 'ordonner' ? reponseOrdre(q, n, groupe) : q.type === 'trace' ? reponseTrace(q, n, groupe) : reponseOptions(q, n, groupe);
    const entete = h('p', { class: 'ex-position', id: `${n}-pos` }, `Question ${s.index + 1} sur ${s.total}`);
    let choix = null;
    const montrer = () => {
      if (clos) return;
      const r = s.repondre(choix);
      rep.figer();
      if (rep.retour) ligne(groupe, { type: r.juste ? 'succes' : 'erreur', texte: rep.retour(r) });
      else ligne(groupe, { type: r.juste ? 'succes' : 'erreur', texte: r.juste ? 'Bonne réponse.' : h('span', {}, 'Ce n’est pas la bonne réponse. Il fallait : ', rep.bonne(r), rep.texteBonne ? pointFinal(rep.texteBonne(r)) : '.') });
      if (apres) { apres(q, r.juste, s.index); suivante.textContent = s.index + 1 < s.total ? 'Question suivante' : 'Voir le résumé'; }
      if (r.explication) retour.append(h('p', { class: 'ex-explication' }, h('strong', {}, 'Explication : '), melange(r.explication)));
      if (q.type !== 'trace') retour.append(signalerQuestion(q));
      verifier.hidden = true; reessayer.hidden = true; suivante.hidden = false; suivante.focus();
    };
    const reessayer = bouton('Réessayer l’enregistrement', 'btn-secondaire', async () => {
      const ok = await ctx.journal.retry();
      if (ok || ctx.journal.canStartActivity()) { ligne(groupe, { type: 'succes', texte: 'Réponse enregistrée.' }); montrer(); } else ctx.signaler('L’enregistrement a encore échoué. Exportez les actions en attente depuis le bandeau, puis continuez.');
    });
    reessayer.hidden = true;
    const verifier = bouton('Vérifier', 'btn-principal', async () => {
      const c = rep.lire();
      if (c === null) { ligne(groupe, { type: 'avertissement', texte: rep.manque }); return; }
      if (choix === null) choix = c;
      let res;
      try { res = await enregistrerReponse(ctx.journal, q, { ok: s.evaluer(choix), ms: Math.round(performance.now() - debut), aid: rep.aide?.() ? 'decisive' : undefined }); } catch (e) { choix = null; ctx.echec(e); return; }
      if (!res.saved) {
        rep.figer();
        ligne(groupe, { type: 'avertissement', texte: 'Votre réponse n’est pas encore enregistrée sur cet appareil. Elle est gardée en attente : réessayez ou exportez-la avant de continuer.' });
        verifier.hidden = true; reessayer.hidden = false; reessayer.focus();
        return;
      }
      montrer();
    });
    const suivante = bouton(s.index + 1 < s.total ? 'Question suivante' : 'Voir le résumé', 'btn-principal', async () => { s.suivante(); s.fini ? fin(false) : question(); });
    suivante.hidden = true;
    rep.valider = () => verifier.click();
    const stop = arreter ? bouton('Arrêter ici', 'btn-secondaire', async () => { if (s.repondue) s.suivante(); fin(true); }) : null;
    const origine = q.perso ? h('p', { class: 'aide-courte' }, h('span', { class: 'etiquette', dataset: { perso: '1' } }, ETIQUETTE_PERSONNEL)) : q.statut === 'verifie' ? null : h('p', { class: 'aide-courte' }, `Contenu d’entraînement, ${LIBELLE_STATUT[q.statut] ?? q.statut}.`);
    aff([entete, supportQuestion(ctx, q, n, { ouvert: supportOuvert }), groupe, origine, retour, h('div', { class: 'barre-actions' }, verifier, reessayer, suivante, stop)]);
    rep.focus();
  };
  question();
  return { arreter: () => { if (s.repondue) s.suivante(); fin(true); } };
}

/** Nombre de questions du test d'un bilan de module (une série de leçon en compte 5). */
export const NB_QUESTIONS_BILAN = 15;

/** Résumé d'un test de module : questions manquées regroupées par leçon, avec le lien vers chaque leçon à revoir. */
function resumeParLecon(r, items, lecons) {
  const deLecon = new Map(items.map((q) => [q.id, q.lecon]));
  const parLecon = new Map(lecons.map((l) => [l.numero, { l, total: 0, manquees: 0 }]));
  for (const d of r.detail) { const e = parLecon.get(deLecon.get(d.id)); if (e) { e.total++; if (!d.juste) e.manquees++; } }
  const aRevoir = [...parLecon.values()].filter((e) => e.manquees > 0), reussies = [...parLecon.values()].filter((e) => e.total > 0 && e.manquees === 0);
  return [
    h('h5', {}, 'À revoir, par leçon'),
    aRevoir.length
      ? h('ul', { class: 'bilan-a-revoir' }, ...aRevoir.map((e) => h('li', {}, lien(e.l.lien, e.l.nom), ` : ${e.manquees} question${e.manquees > 1 ? 's' : ''} manquée${e.manquees > 1 ? 's' : ''} sur ${e.total}`)))
      : h('p', {}, 'Aucune question manquée dans ce test.'),
    reussies.length ? h('p', { class: 'aide-courte' }, `Sans erreur : ${reussies.map((e) => e.l.nom).join(', ')}.`) : null,
  ];
}

/**
 * @param {any} ctx @param {any} lecon @param {any[]} pool
 * @param {{n?: number, lecons?: {numero: number, nom: string, lien: string}[]}} [o] `lecons` : test de module (bilan), résumé regroupé par leçon
 */
/**
 * `parSerie` : chaque série prend ce nombre d'items, ceux jamais travaillés d'abord (rappel du vocabulaire et des kanji : toute la
 * liste finit par passer, une série après l'autre) ; sans lui, la série est fixe pour la leçon.
 */
export function sectionExercices(ctx, lecon, pool, { n, lecons = null, parSerie = 0, prefixe = `ex-${lecon.numero}`, libelle = 'Commencer la série' } = {}) {
  const zone = h('div', { class: 'exercices' });
  const personnel = lirePref(ctx.journal, 'etude.personnel', ETUDE_PERSO_DEFAUT) === true;
  const prep = preparer(pool, { graine: lecon.numero, personnel, ...(parSerie ? { n: pool.length } : n ? { n } : {}) });
  if (!prep.disponible) {
    zone.append(note({ type: 'info', texte: MESSAGE_INDISPONIBLE }),
      personnel ? null : h('p', {}, 'Vous pouvez activer l’étude personnelle dans ', lien('#/reglages', 'les réglages'), '.'),
      h('p', { class: 'aide-courte' }, `Motif : ${prep.motif ?? 'aucun item admissible.'}`),
      h('p', { class: 'aide-courte' }, 'Ces contenus restent lisibles dans les autres sections de la leçon.'));
    return { element: zone, indisponible: true };
  }
  let serie = 0;
  const demarrer = () => {
    // Options et segments mélangés par la graine de session et le numéro de série : jamais la clé toujours au même rang.
    const graine = `${graineSession()}|${serie++}`;
    const learn = ctx.journal.view.learn ?? {};
    const choisis = parSerie ? [...prep.items.filter((it) => !learn[sujetReponse(it)]), ...prep.items.filter((it) => learn[sujetReponse(it)])].slice(0, parSerie) : prep.items;
    jouerSerie(ctx, zone, choisis.map((it) => melangerItem(it, graine)), {
      prefixe,
      supportOuvert: !!lecons, // test de module : les textes ne sont pas sur la page
      resume: (r, _partiel, aff) => {
        const t = h('h4', { tabindex: '-1', class: 'ex-titre' }, 'Résumé de la série');
        aff([t, h('p', { class: 'ex-score' }, `Vous avez répondu juste à ${r.justes} question${r.justes > 1 ? 's' : ''} sur ${r.total}.`),
          ...(lecons ? resumeParLecon(r, prep.items, lecons) : []),
          h('ul', {}, ...r.detail.map((d, k) => h('li', {}, `Question ${k + 1} : ${d.juste ? 'juste' : 'à revoir'}`))),
          h('div', { class: 'barre-actions' }, bouton('Refaire une série', 'btn-secondaire', async () => demarrer()))]);
        t.focus();
      },
    });
  };
  const taille = parSerie ? Math.min(parSerie, prep.items.length) : prep.items.length;
  zone.append(h('p', {}, `Une série de ${taille} questions, sans note. Chaque réponse est expliquée.${parSerie ? ' Les questions encore jamais travaillées passent en premier ; chaque réussite entre ensuite dans vos révisions.' : ''}${personnel ? ' Étude personnelle : niveau estimé, non certifié.' : ''}`),
    h('div', { class: 'barre-actions' }, bouton(libelle, 'btn-principal', async () => demarrer())));
  return { element: zone, indisponible: false };
}
