// KOTONOHA 2 · espace Examens : « S'entraîner » (V1 : sprintCard, targetCard, analysisCard, index.html:9793-9893).
// Trois outils sur la banque du parcours, servis par `jouerSerie` (chaque réponse écrite au journal avant la correction) :
//  - test chronométré par compétence : temps calculé au rythme de l'épreuve ; à zéro, la série s'arrête et les questions restantes
//    sont « non abordées », pas comptées fausses ;
//  - séance par critères (compétence, niveau, plage de leçons), sans chronomètre ;
//  - séance ciblée : carnet d'erreurs et couples leçon-compétence les moins réussis (au moins 4 réponses), sans chronomètre.
// Puis l'analyse des réponses réelles du journal. Étude personnelle seulement, comme les examens d'entraînement.
import { h } from '../../dom.js';
import { bouton, lien, note } from '../../composants-app.js';
import { jouerSerie } from '../../vue-exercices.js';
import { melangerItem } from '../../../../core/melange.js';
import { graineSession } from '../../graine.js';
import { questionsDuParcours, suivi } from '../../revision-banque.js';
import { hashPour, etiquetteLecon, NIVEAUX_OUVERTS } from '../../routeur.js';
import { COMPETENCES, LIBELLES, SECONDES, MIN_TAUX, MIN_FAIBLE, poolEntrainement, tirer, dureeSprint, analyserReponses, seanceCiblee, taux, competenceItem } from './entrainement.js';

const NB = ' ';
const pct = (x) => `${Math.round(x * 100)}${NB}%`;
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const duree = (s) => { const m = Math.floor(s / 60); return m ? `${m}${NB}min ${String(Math.round(s % 60)).padStart(2, '0')}${NB}s` : `${Math.round(s)}${NB}s`; };

function selection(id, libelle, options, valeur = '') {
  const s = h('select', { id, class: 'fld-input' }, ...options.map(([v, t]) => { const o = h('option', { value: v }, t); if (String(v) === String(valeur)) o.selected = true; return o; }));
  return { s, champ: h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: id }, libelle), s) };
}
const nombre = (id, libelle, min, max) => {
  const i = h('input', { id, type: 'number', class: 'fld-input exe-nombre', inputmode: 'numeric', min, max });
  return { i, champ: h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: id }, libelle), i) };
};

/** @returns {{element: HTMLElement, enCours: () => boolean, fin: () => void, maj: () => void}} */
export function sectionEntrainement(ctx) {
  const element = h('section', { class: 'carte exe-entrainer', 'aria-labelledby': 'exe-t' });
  const analyse = h('section', { class: 'carte exe-analyse', 'aria-labelledby': 'exe-an-t' });
  const zone = h('div', { class: 'exe-zone', 'aria-live': 'polite' });
  let enSerie = false, minuteur = null, essai = 0;
  const couper = () => { if (minuteur) { clearInterval(minuteur); minuteur = null; } };
  const banque = () => questionsDuParcours(ctx).filter((q) => q.type !== 'trace');
  const nomLecon = (n) => { const l = ctx.cat.lecon(n); return `Leçon ${etiquetteLecon(n)}${l?.titre ? ` · ${l.titre}` : ''}`; };

  const comp = selection('exe-comp', 'Compétence', COMPETENCES.map((c) => [c, LIBELLES[c]]), 'grammaire');
  const niv = selection('exe-niv', 'Niveau', [['', 'Tous les niveaux'], ...NIVEAUX_OUVERTS.map((n) => [n, n])]);
  const de = nombre('exe-de', 'Leçons de (facultatif)', 1, 999), a = nombre('exe-a', 'à (facultatif)', 1, 999);
  const combien = selection('exe-n', 'Nombre de questions', [[10, '10 questions'], [20, '20 questions'], [30, '30 questions']], 10);
  const etat = h('p', { role: 'status', class: 'aide-courte', id: 'exe-etat' });

  function criteres() {
    const v = (x) => (x.value ? Math.max(1, Math.round(Number(x.value))) : null);
    let lo = v(de.i), hi = v(a.i);
    if (lo !== null && hi !== null && lo > hi) [lo, hi] = [hi, lo];
    return { competence: comp.s.value, niveau: niv.s.value, leconMin: lo, leconMax: hi, n: Number(combien.s.value) };
  }

  function lancer(items, { titre, chrono = 0, retour }) {
    if (!ctx.journal.canStartActivity()) { ctx.echec(Object.assign(new Error('actions en attente'), { code: 'blocked' })); return; }
    const graine = `${graineSession()}|exe|${essai++}`;
    enSerie = true; couper();
    const t = h('h3', { tabindex: '-1', id: 'exe-serie-t' }, titre);
    const montre = chrono ? h('p', { class: 'ex-minuteur', role: 'timer', 'aria-live': 'off' }) : null;
    const aire = h('div', {});
    zone.replaceChildren(t, montre, aire);
    const debut = performance.now();
    let ecoule = false;
    const partie = jouerSerie(ctx, aire, items.map((it) => melangerItem(it, graine)), {
      prefixe: 'exe', arreter: true,
      resume: (res, partiel, aff) => {
        couper(); enSerie = false;
        const nonAbordees = items.length - res.total, utilise = Math.min(chrono || Infinity, (performance.now() - debut) / 1000);
        const tt = h('h3', { tabindex: '-1' }, ecoule ? 'Temps écoulé' : partiel ? 'Série arrêtée' : 'Série terminée');
        const parComp = new Map();
        const parId = new Map(items.map((q) => [q.id, q]));
        for (const d of res.detail) { const c = competenceItem(parId.get(d.id)); const e = parComp.get(c) ?? { n: 0, j: 0 }; e.n++; if (d.juste) e.j++; parComp.set(c, e); }
        const manquees = new Map();
        for (const d of res.detail) if (!d.juste) { const l = parId.get(d.id).lecon; manquees.set(l, (manquees.get(l) ?? 0) + 1); }
        aff([tt,
          h('p', { class: 'ex-score' }, res.total ? `${pluriel(res.justes, 'bonne réponse')} sur ${res.total} (${pct(res.justes / res.total)}).` : 'Aucune question répondue.'),
          nonAbordees > 0 ? h('p', { class: 'aide-courte' }, `${pluriel(nonAbordees, 'question')} non abordée${nonAbordees > 1 ? 's' : ''} : ${nonAbordees > 1 ? 'elles ne sont pas comptées' : 'elle n’est pas comptée'}.`) : null,
          chrono ? h('p', { class: 'aide-courte' }, `Temps utilisé : ${duree(utilise)} sur ${duree(chrono)}.`) : null,
          parComp.size > 1 ? h('ul', {}, ...[...parComp].map(([c, e]) => h('li', {}, `${LIBELLES[c]} : ${e.j} sur ${e.n}`))) : null,
          manquees.size ? h('div', {}, h('p', {}, h('strong', {}, 'Leçons concernées par les erreurs')), h('ul', {}, ...[...manquees].sort((x, y) => y[1] - x[1]).slice(0, 6).map(([l, k]) => h('li', {}, lien(hashPour('lecon', l), nomLecon(l)), ` : ${k}`)))) : null,
          h('p', { class: 'aide-courte' }, 'Les questions manquées rejoignent le carnet d’erreurs et reviendront en révision.'),
          h('div', { class: 'barre-actions' }, bouton('Nouvelle série', 'btn-principal', async () => { retour(); }), bouton('Fermer', 'btn-secondaire', async () => { zone.replaceChildren(); rendreAnalyse(); element.querySelector('#exe-t')?.focus(); }))]);
        rendreAnalyse();
        tt.focus();
      },
    });
    if (chrono) {
      const limite = debut + chrono * 1000;
      const maj = () => { const reste = Math.max(0, limite - performance.now()); montre.textContent = `Temps restant : ${duree(reste / 1000)}`; if (reste <= 0 && !ecoule) { ecoule = true; partie.arreter(); } };
      maj(); minuteur = setInterval(maj, 1000);
    }
    t.focus();
  }

  function sprint() {
    const c = criteres(), pool = poolEntrainement(banque(), c);
    if (!pool.length) { etat.textContent = 'Aucune question ne correspond à ces critères.'; return; }
    const items = tirer(pool, c.n, `${graineSession()}|sprint|${essai}`);
    lancer(items, { titre: `Test chronométré · ${LIBELLES[c.competence]}${c.niveau ? ` · ${c.niveau}` : ''}`, chrono: dureeSprint(items), retour: sprint });
  }
  function libre() {
    const c = criteres(), pool = poolEntrainement(banque(), c);
    if (!pool.length) { etat.textContent = 'Aucune question ne correspond à ces critères.'; return; }
    lancer(tirer(pool, c.n, `${graineSession()}|libre|${essai}`), { titre: `Séance · ${LIBELLES[c.competence]}${c.niveau ? ` · ${c.niveau}` : ''}`, retour: libre });
  }
  function ciblee(competence = '') {
    const b = banque(), an = analyserReponses(ctx.journal.ops, new Map(b.map((q) => [`kc:${q.id}`, q])), { maintenant: ctx.maintenant() });
    const erreurs = suivi(ctx).erreurs.map((e) => e.item).filter((q) => q.type !== 'trace');
    const items = seanceCiblee(b, an, erreurs, { n: 20, graine: `${graineSession()}|cible|${essai}`, competence });
    if (!items.length) { etat.textContent = `Pas encore de point fragile${competence ? ` en ${LIBELLES[competence].toLowerCase()}` : ''} : il faut des erreurs au carnet, ou au moins ${MIN_FAIBLE} réponses sur une leçon. Commencez par une séance par critères.`; return; }
    lancer(items, { titre: `Séance ciblée${competence ? ` · ${LIBELLES[competence]}` : ''}`, retour: () => ciblee(competence) });
  }

  function rendreAnalyse() {
    const b = banque();
    let an;
    try { an = analyserReponses(ctx.journal.ops, new Map(b.map((q) => [`kc:${q.id}`, q])), { maintenant: ctx.maintenant() }); } catch (e) { analyse.replaceChildren(h('h2', { id: 'exe-an-t' }, 'Analyse de vos réponses'), note({ type: 'erreur', texte: `L’analyse n’a pas pu être calculée : ${e.message}.` })); return; }
    const tete = h('h2', { id: 'exe-an-t' }, 'Analyse de vos réponses');
    if (an.total < 20) {
      analyse.replaceChildren(tete, h('p', {}, `Pas encore assez de réponses pour une analyse (${an.total} sur au moins 20). Elle apparaît après une vingtaine de questions, dans les leçons, les révisions ou ici.`));
      return;
    }
    const cell = (s) => (taux(s) === null ? (s.n ? `${s.n} rép.` : '—') : `${pct(taux(s))} (${s.n})`);
    const presentes = COMPETENCES.filter((c) => an.parComp[c]);
    const tableau = h('table', { class: 'exe-table' }, h('caption', {}, 'Taux de bonnes réponses par compétence et par niveau (entre parenthèses : nombre de réponses)'),
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Compétence'), ...NIVEAUX_OUVERTS.map((n) => h('th', { scope: 'col' }, n)), h('th', { scope: 'col' }, '14 derniers jours'), h('th', { scope: 'col' }, 'Avant'))),
      h('tbody', {}, ...presentes.map((c) => { const e = an.parComp[c]; return h('tr', {}, h('th', { scope: 'row' }, LIBELLES[c]), ...NIVEAUX_OUVERTS.map((n) => h('td', {}, cell(e.parNiveau[n] ?? { n: 0, justes: 0 }))), h('td', {}, cell(e.recent)), h('td', {}, cell(e.avant))); })));
    analyse.replaceChildren(tete,
      h('p', { class: 'aide-courte' }, `Sur vos ${an.total} réponses enregistrées, relues dans votre journal. Un taux n’est donné qu’à partir de ${MIN_TAUX} réponses ; une question jamais répondue n’est comptée ni juste ni fausse.`),
      h('div', { class: 'exe-table-cadre', tabindex: '0', role: 'region', 'aria-label': 'Analyse par compétence et par niveau' }, tableau),
      h('h3', {}, 'Points fragiles'),
      an.faibles.length
        ? h('ul', { class: 'exe-faibles' }, ...an.faibles.slice(0, 8).map((f) => h('li', {}, lien(hashPour('lecon', f.lecon), nomLecon(f.lecon)), ` · ${LIBELLES[f.competence]} : ${pct(f.taux)} sur ${pluriel(f.n, 'réponse')}`)))
        : h('p', {}, `Aucun point fragile : aucune leçon sous 80${NB}% avec au moins ${MIN_FAIBLE} réponses dans une compétence.`),
      h('p', {}, lien(hashPour('erreurs'), 'Ouvrir le carnet d’erreurs')));
  }

  element.append(h('h2', { id: 'exe-t', tabindex: '-1' }, 'S’entraîner par compétence'),
    h('p', { class: 'chapeau' }, 'Des séries tirées du parcours, sur une compétence, un niveau ou une plage de leçons. Chaque réponse est corrigée et alimente vos révisions.'),
    h('div', { class: 'exe-criteres' }, comp.champ, niv.champ, de.champ, a.champ, combien.champ),
    h('p', { class: 'aide-courte' }, `Test chronométré : temps au rythme de l’épreuve (${Object.entries(SECONDES).map(([c, s]) => `${LIBELLES[c].toLowerCase()} ${s}${NB}s`).join(', ')} par question). À zéro, la série s’arrête ; les questions restantes ne sont pas comptées.`),
    h('div', { class: 'barre-actions' }, bouton('Test chronométré', 'btn-principal', async () => sprint()), bouton('Séance sans chronomètre', 'btn-secondaire', async () => libre())),
    h('h3', {}, 'Séance ciblée'),
    h('p', { class: 'aide-courte' }, `Vingt questions sans chronomètre : environ un tiers vient du carnet d’erreurs, le reste des leçons et compétences les moins réussies (au moins ${MIN_FAIBLE} réponses, moins de 80${NB}%).`),
    h('div', { class: 'barre-actions' }, bouton('Séance ciblée', 'btn-principal', async () => ciblee()), bouton('Ciblée sur la compétence choisie', 'btn-secondaire', async () => ciblee(comp.s.value))),
    etat, zone);
  rendreAnalyse();
  return { element, analyse, enCours: () => enSerie, fin: couper, maj: () => { if (!enSerie) rendreAnalyse(); } };
}
