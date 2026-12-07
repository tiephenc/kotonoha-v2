// KOTONOHA 2 · accueil « comme la V1 » : bandeau de chiffres de l'affiche (V1 app/home.js hero : séance du jour, à réviser,
// parcours, JLPT J-n, en voyage), « Journal de la semaine » (V1 home.js week) et écran « Bienvenue » du premier lancement
// (V1 index.html viewBienvenue). Tous les chiffres viennent du journal V2 (temps actif mesuré, réponses, fiches dues) : rien
// n'est inventé, aucun XP ni série. Les préférences écrites sont celles qui existent déjà (profil.*, seance.duree).
import { h, NB } from './dom.js';
import { lien } from './composants-app.js';
import { renard } from './art/renard.js';
import { lirePref, reglerPref } from '../../app/etude.js';
import { etatLecon } from '../../core/parcours.js';
import { jourLocal } from '../../core/revision.js';
import { estRepos } from '../../core/seance.js';
import { fileDuJour } from '../../core/fiches/index.js';
import { reglagesDe } from './revision-banque.js';
import { NIVEAUX_OUVERTS } from './routeur.js';
import { mesures, activiteDuJour, semaineDe, indexerPlan, etatDuJour, prochainesSessions, NIVEAUX_VISES } from './espaces/profil/calculs.js';
import { jourComplet, jourCourt, jourAbrege, jourLong } from './espaces/profil/commun.js';
import { compteARebours, heuresMinutes, semaineJournal, sectionsParJour, bienvenueAttendue, RYTHMES, sessionParDefaut } from './cadre-logique.js';

const pl = (n, un, plusieurs = `${un}s`) => `${n}${NB}${n > 1 ? plusieurs : un}`;

// ——————————————————————————————— Bandeau de chiffres ———————————————————————————————
/** Cartes dues aujourd'hui : fiches KOTONOHA (corpus) et cartes Anki importées, comme le tableau de l'espace Fiches. */
async function fichesDues(ctx) {
  const { charger } = await import('./espaces/fiches/donnees.js');
  const D = await charger(ctx);
  const c = fileDuJour(D.cartes, { maintenant: ctx.maintenant(), ...D.generaux }).compteurs;
  return c.aRevoir + c.apprentissage;
}
/** Étape du voyage où se trouve la lanterne (espace Voyage, dérivé du journal). */
async function etapeVoyage(ctx) {
  const v = await import('./espaces/voyage/voyage-journal.js');
  await v.relireDocuments(ctx);
  const et = v.etatVoyage(ctx).et;
  return v.LIEU[v.iciDe(ctx, et)]?.name ?? null;
}

/** Bandeau de l'affiche : cinq faits réels. `maj()` les recalcule (journal changé). */
export function bandeau(ctx) {
  const fait = (cle, titre) => {
    const dd = h('dd', {}), petit = h('small', {});
    const el = h('div', { class: 'fait', 'data-fait': cle }, h('dt', {}, titre), dd);
    return { el, poser(valeur, detail) { dd.replaceChildren(h('span', { class: 'fait-valeur' }, valeur), petit); petit.textContent = detail; } };
  };
  const F = { seance: fait('seance', 'Séance du jour'), reviser: fait('reviser', 'À réviser'), parcours: fait('parcours', 'Parcours'), jlpt: fait('jlpt', 'JLPT'), voyage: fait('voyage', 'En voyage') };
  const element = h('dl', { class: 'tn-faits', id: 'acc-faits', 'aria-label': 'Repères du jour' }, Object.values(F).map((f) => f.el));
  let tour = 0;
  function maj() {
    const n = ++tour, jour = jourLocal(ctx.maintenant()), prefs = ctx.prefs(), reg = reglagesDe(ctx);
    const faites = activiteDuJour(mesures(ctx.journal.ops), jour).minutes;
    if (estRepos(jour, reg.repos)) F.seance.poser('Repos', faites ? `${heuresMinutes(faites)} d’étude malgré tout` : 'jour de repos prévu');
    else F.seance.poser(heuresMinutes(reg.duree), `${heuresMinutes(faites)} déjà ${faites > 1 ? 'faites' : 'faite'}`);
    const lecons = NIVEAUX_OUVERTS.flatMap((niv) => ctx.cat.lecons().filter((l) => l.niveau === niv));
    const terminees = lecons.filter((l) => etatLecon(l, prefs).etat === 'terminee').length;
    F.parcours.poser(`${terminees}/${lecons.length}`, terminees > 1 ? 'leçons terminées' : 'leçon terminée');
    const c = compteARebours(lirePref(ctx.journal, 'profil.examen', null), jour);
    F.jlpt.poser(c.valeur, c.detail);
    if (!F.reviser.el.dataset.pret) F.reviser.poser('…', 'calcul en cours');
    fichesDues(ctx).then((d) => { if (n === tour) { F.reviser.poser(String(d), d > 1 ? 'fiches dues' : 'fiche due'); F.reviser.el.dataset.pret = '1'; } },
      () => { if (n === tour) F.reviser.poser('—', 'fiches indisponibles'); });
    if (!F.voyage.el.dataset.pret) F.voyage.poser('…', 'carte du Japon');
    etapeVoyage(ctx).then((nom) => { if (n === tour) { F.voyage.poser(nom ?? 'Tokyo', 'carte du Japon'); F.voyage.el.dataset.pret = '1'; } },
      () => { if (n === tour) F.voyage.poser('Tokyo', 'carte du Japon'); });
  }
  maj();
  return { element, maj, fin: () => { tour++; } };
}

// ——————————————————————————————— Journal de la semaine ———————————————————————————————
/** Journal de la semaine (lundi à dimanche), navigable vers les semaines passées. */
export function journalSemaine(ctx) {
  const corps = h('div', { class: 'sj-corps' });
  const element = h('section', { class: 'carte journal-semaine', 'aria-labelledby': 'acc-journal' },
    h('h2', { id: 'acc-journal' }, 'Journal de la semaine'), corps);
  let decalage = 0, docs = null, actif = true;
  async function chargerDocs() {
    try { const [seance, repos] = await Promise.all([ctx.docs.lister('seance'), ctx.docs.lister('repos')]); docs = { seance, repos }; } catch { docs = { seance: [], repos: [] }; }
    if (actif) dessiner();
  }
  function dessiner(focus = null) {
    const aujourdhui = jourLocal(ctx.maintenant()), ref = aujourdhui + 7 * decalage;
    const m = mesures(ctx.journal.ops), plan = indexerPlan(docs?.seance ?? [], docs?.repos ?? []);
    const repos = reglagesDe(ctx).repos, sections = sectionsParJour(ctx.journal.ops, jourLocal);
    const premiers = [...m.reponses.slice(0, 1).map((r) => r.jour), ...m.sessions.slice(-1).map((s) => s.jour)];
    const depuis = premiers.length ? Math.min(...premiers) : aujourdhui;
    const jours = semaineDe(ref);
    const S = semaineJournal({ jours, aujourdhui, activite: (j) => activiteDuJour(m, j), sections: (j) => sections.get(j) ?? 0,
      etatDe: (j) => etatDuJour(j, { plan, reposSemaine: repos, activite: activiteDuJour(m, j), aujourdhui, depuis }) });
    const precedente = h('button', { type: 'button', class: 'btn btn-secondaire btn-discret sj-nav', id: 'sj-prec', 'aria-label': 'Semaine précédente' }, '‹');
    const suivante = h('button', { type: 'button', class: 'btn btn-secondaire btn-discret sj-nav', id: 'sj-suiv', 'aria-label': 'Semaine suivante', disabled: decalage >= 0 }, '›');
    precedente.addEventListener('click', () => { decalage--; dessiner('sj-prec'); });
    suivante.addEventListener('click', () => { if (decalage < 0) { decalage++; dessiner(decalage < 0 ? 'sj-suiv' : 'sj-prec'); } });
    corps.replaceChildren(
      h('div', { class: 'sj-tete' }, precedente, h('h3', { id: 'sj-titre', 'aria-live': 'polite' }, `Semaine du ${jourCourt(jours[0])} au ${jourCourt(jours[6])}`), suivante),
      h('ol', { class: 'sj-jours', 'aria-labelledby': 'sj-titre' }, S.jours.map((d) => h('li', { class: `sj-jour sj-${d.etat}${d.aujourdhui ? ' sj-auj' : ''}` },
        h('p', { class: 'sj-date' }, h('span', { class: 'kds-masque' }, `${d.aujourdhui ? 'Aujourd’hui, ' : ''}${jourComplet(d.jour)}${NB}: `),
          h('span', { class: 'sj-nom', 'aria-hidden': 'true' }, jourAbrege(d.jour)), h('span', { class: 'sj-num', 'aria-hidden': 'true' }, String(new Date(d.jour * 864e5).getUTCDate()))),
        h('span', { class: 'sj-marque', lang: 'ja', 'aria-hidden': 'true' }, d.marque),
        h('p', { class: 'sj-etat' }, d.libelle),
        d.minutes >= 1 ? h('p', { class: 'sj-min' }, `${heuresMinutes(d.minutes)} actives`) : null,
        d.faits.length ? h('ul', { class: 'sj-faits' }, d.faits.map((f) => h('li', {}, f))) : null))),
      h('p', { class: 'sj-somme' }, h('b', {}, heuresMinutes(S.minutes)), ' d’étude active · ', h('b', {}, String(S.etudies)), ` ${S.etudies > 1 ? 'jours' : 'jour'} d’étude · `, h('b', {}, String(S.reponses)), ` ${S.reponses > 1 ? 'réponses' : 'réponse'}`),
      h('p', { class: 'aide-courte' }, 'Temps actif mesuré par KOTONOHA 2 pendant l’étude ; les données importées (V1, Anki) n’ont pas de durée. Les jours de repos et les jours libres font partie du voyage : ils ne sont jamais comptés comme des échecs. ', lien('#/calendrier', 'Planifier ma semaine'), '.'));
    if (focus) document.getElementById(focus)?.focus();
  }
  dessiner();
  chargerDocs();
  return { element, maj: () => { if (actif) dessiner(); }, fin: () => { actif = false; } };
}

// ——————————————————————————————— Bienvenue (premier lancement) ———————————————————————————————
/** Écran de bienvenue à afficher ? (voir `bienvenueAttendue`) */
export const bienvenueAAfficher = (ctx) => bienvenueAttendue({ ops: ctx.journal.ops, prefs: ctx.prefs(), compte: !!ctx.remote });

/**
 * Écran « Bienvenue » : session visée, niveau de départ, rythme. Il n'empêche rien : l'accueil reste dessous, « Plus tard » l'écarte.
 * @param {any} ctx @param {{surFini: (focus: boolean) => void}} o
 */
export function bienvenue(ctx, { surFini }) {
  const aujourdhui = jourLocal(ctx.maintenant());
  const sessions = prochainesSessions(aujourdhui), defaut = sessionParDefaut(sessions, aujourdhui)?.iso ?? 'libre';
  const option = (nom, valeur, titre, detail, coche) => {
    const input = h('input', { type: 'radio', name: nom, value: valeur, class: 'bv-radio' });
    input.checked = coche;
    return h('label', { class: 'bv-opt' }, input, h('span', { class: 'bv-opt-texte' }, h('b', {}, titre), detail ? h('small', {}, detail) : null));
  };
  const niveaux = NIVEAUX_OUVERTS.map((n) => ctx.cat?.niveaux?.[n]).filter(Boolean);
  const form = h('form', { class: 'bv-forme', novalidate: true },
    h('p', { class: 'bv-chapeau' }, `KOTONOHA prépare le JLPT du N5 au N1, en français : leçons de grammaire, de vocabulaire, de kanji, de lecture et d’écoute, exercices et révisions espacées. Trois réglages pour commencer ; ils se changent à tout moment dans le Profil et les Réglages.`),
    h('fieldset', { class: 'bv-q' }, h('legend', {}, h('span', { class: 'bv-num', 'aria-hidden': 'true' }, '1'), 'Quelle session visez-vous ?'),
      h('div', { class: 'bv-options' },
        sessions.map((s) => option('bv-session', s.iso, `${s.mois[0].toUpperCase()}${s.mois.slice(1)} ${s.annee}`, `${jourLong(s.jour)}, dans ${pl(s.jour - aujourdhui, 'jour')} ; date habituelle, à confirmer sur jlpt.jp`, s.iso === defaut)),
        option('bv-session', 'libre', 'Pas de date', 'À mon rythme, sans compte à rebours', defaut === 'libre'))),
    h('fieldset', { class: 'bv-q' }, h('legend', {}, h('span', { class: 'bv-num', 'aria-hidden': 'true' }, '2'), 'Par où commencer ?'),
      h('div', { class: 'bv-options' },
        option('bv-depart', 'test', 'Faire le test de positionnement (conseillé)', 'Une quinzaine de minutes de questions de grammaire, de vocabulaire et de kanji, du N5 au N1, pour vous placer au bon endroit. Juste après ce réglage.', true),
        niveaux.map((l) => option('bv-depart', l.lv.toLowerCase(), `${l.lv} · ${l.title}`, `${pl(l.n, 'leçon')}. ${l.goal}`, false))),
      h('p', { class: 'aide-courte' }, 'Le test donne une estimation, jamais un classement JLPT ; tous les niveaux restent ouverts. Sans test, en cas de doute, commencez au N5 : ce que vous savez déjà se revoit vite.')),
    h('fieldset', { class: 'bv-q' }, h('legend', {}, h('span', { class: 'bv-num', 'aria-hidden': 'true' }, '3'), 'Combien de temps par jour ?'),
      h('div', { class: 'bv-options' }, RYTHMES.map((r, i) => option('bv-rythme', String(r.minutes), r.titre, r.detail, i === 1)))),
    h('div', { class: 'bv-actions' },
      h('button', { type: 'submit', class: 'btn btn-principal', id: 'bv-commencer' }, 'Commencer'),
      h('button', { type: 'button', class: 'btn btn-secondaire', id: 'bv-plus-tard' }, 'Plus tard')),
    h('p', { class: 'aide-courte bv-pied' }, 'Déjà un compte, une sauvegarde ou des données de KOTONOHA V1 à reprendre ? ', lien('#/compte', 'Compte et sauvegardes'), ' · ', lien('#/reglages', 'Réglages'), '.'));
  const element = h('section', { class: 'bienvenue', id: 'bienvenue', 'aria-labelledby': 'bv-titre' },
    h('div', { class: 'bv-affiche' },
      h('p', { class: 'bv-kana', lang: 'ja', 'aria-hidden': 'true' }, 'はじめまして'),
      h('h2', { id: 'bv-titre', tabindex: '-1' }, 'Bienvenue'),
      h('span', { class: 'bv-renard' }, renard('celebration'))),
    form);
  let envoi = false;
  const valeur = (nom) => form.querySelector(`input[name="${nom}"]:checked`)?.value ?? null;
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    if (envoi) return; envoi = true;
    const session = valeur('bv-session'), depart = valeur('bv-depart'), rythme = Number(valeur('bv-rythme'));
    try {
      const r = [];
      if (session && session !== 'libre') r.push(await reglerPref(ctx.journal, 'profil.examen', session));
      if (NIVEAUX_VISES.includes(depart)) r.push(await reglerPref(ctx.journal, 'profil.depart', depart));
      if (RYTHMES.some((x) => x.minutes === rythme)) r.push(await reglerPref(ctx.journal, 'seance.duree', rythme));
      r.push(await reglerPref(ctx.journal, 'profil.bienvenue', true));
      if (depart === 'test') {
        ctx.confirmer({ saved: r.every((x) => x.saved) }, 'C’est parti : quelques questions pour trouver votre point de départ.');
        surFini(false);
        location.hash = '#/positionnement';
        return;
      }
      ctx.confirmer({ saved: r.every((x) => x.saved) }, 'C’est parti : votre première étape vous attend.');
      surFini(true);
    } catch (e) { envoi = false; ctx.echec(e); }
  });
  form.querySelector('#bv-plus-tard').addEventListener('click', async () => {
    try { await reglerPref(ctx.journal, 'profil.bienvenue', 'plus-tard'); surFini(true); } catch (e) { ctx.echec(e); }
  });
  return element;
}
