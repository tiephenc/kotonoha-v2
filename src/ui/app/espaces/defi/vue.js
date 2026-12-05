// KOTONOHA 2 · espace Défi du jour (#/defi) : une petite série quotidienne (grammaire, vocabulaire, kanji, lecture), la même toute la
// journée pour une même personne, tirée des leçons déjà travaillées ou du niveau courant ; plus les cartes difficiles.
// Composition : une tablette votive (ema) pour le défi, des bandes de papier (omikuji) pour les questions et les cartes.
// Aucune série à entretenir, aucun point : on peut sauter un jour, rien ne se perd. Chronomètre facultatif, sans pénalité.
import { h, melange } from '../../dom.js';
import { bouton, caseACocher, lien, note } from '../../composants-app.js';
import { jouerSerie } from '../../vue-exercices.js';
import { melangerItem } from '../../../../core/melange.js';
import { consolidate, facetSubject } from '../../../../core/consolidation.js';
import { jourLocal, dateDuJour } from '../../../../core/revision.js';
import { etatLecon, prochaineLecon } from '../../../../core/parcours.js';
import { lirePref, ETUDE_PERSO_DEFAUT } from '../../../../app/etude.js';
import { questionsDuParcours, suivi } from '../../revision-banque.js';
import { niveauCourant } from '../../vue-parcours.js';
import { hashPour, etiquetteLecon } from '../../routeur.js';
import { tirerDefi, graineDefi, accentDepuis, competenceFragile, reponsesDuJour, categorieDe, CATEGORIES, LIBELLE_CATEGORIE, MIN_FRAGILE } from './tirage.js';
import { emaTablette } from './ema.js';

const NB = ' ';
const pluriel = (n, mot) => `${n} ${mot}${n > 1 ? 's' : ''}`;
const TAILLE_CARTES = 10;
const duree = (ms) => { const s = Math.round(ms / 1000), m = Math.floor(s / 60); return m ? `${m}${NB}min ${String(s % 60).padStart(2, '0')}${NB}s` : `${s}${NB}s`; };
const bonne = (it) => (Array.isArray(it.segments) && it.reponse === undefined ? it.segments.join('') : it.options?.[it.reponse] ?? '');
const apprenantDe = (ctx) => ctx.journal.account ?? ctx.journal.dev ?? 'local';

/** Mémoire locale jetable de la série du jour (identifiants seulement) : la série ne change pas en cours de journée, même si le parcours avance. */
const cleCache = (jour, apprenant) => `kotonoha2.defi.${apprenant}.${jour}`;
function lireCache(cle) { try { const v = JSON.parse(globalThis.localStorage?.getItem(cle) ?? 'null'); return Array.isArray(v) ? v : null; } catch { return null; } }
function ecrireCache(cle, ids, jour, apprenant) {
  try { const st = globalThis.localStorage; if (!st) return; for (let i = 0; i < st.length; i++) { const k = st.key(i); if (k?.startsWith(`kotonoha2.defi.${apprenant}.`) && k !== cle) { const j = Number(k.split('.').pop()); if (j < jour) st.removeItem(k); } } st.setItem(cle, JSON.stringify(ids)); } catch { /* sans stockage : la série est simplement recalculée */ }
}

/** Leçons « travaillées » avant aujourd'hui : une réponse au journal, une section étudiée, ou les trois prochaines du niveau courant. */
function leconsCandidates(ctx, pool, jour) {
  const parId = new Map(pool.map((q) => [`kc:${q.id}`, q.lecon])), set = new Set(), prefs = ctx.prefs();
  for (const o of ctx.journal.ops) if (o.type === 'answer' && jourLocal(o.t) < jour && parId.has(o.payload?.item)) set.add(parId.get(o.payload.item));
  const niv = niveauCourant(ctx, prefs), lecons = ctx.cat.lecons().filter((l) => l.niveau === niv.n);
  for (const l of lecons) if (etatLecon(l, prefs).etat !== 'non-commencee') set.add(l.numero);
  const suite = prochaineLecon(lecons, prefs), i = suite ? lecons.indexOf(suite) : -1;
  if (i >= 0) lecons.slice(i, i + 3).forEach((l) => set.add(l.numero));
  return { set, niveau: niv.n, lecons };
}

/** La série du jour et son contexte. */
function composerSerie(ctx) {
  const jour = jourLocal(ctx.maintenant()), apprenant = apprenantDe(ctx), cle = cleCache(jour, apprenant);
  const pool = questionsDuParcours(ctx).filter((q) => categorieDe(q));
  const { set, niveau, lecons } = leconsCandidates(ctx, pool, jour);
  let candidats = pool.filter((q) => set.has(q.lecon));
  if (candidats.length < 5) candidats = pool.filter((q) => lecons.some((l) => l.numero === q.lecon));
  const graine = graineDefi({ jour, apprenant });
  const accent = accentDepuis(suivi(ctx).parCompetence);
  let items;
  const memo = lireCache(cle), parId = new Map(pool.map((q) => [q.id, q]));
  if (memo && memo.length && memo.every((id) => parId.has(id))) items = memo.map((id) => parId.get(id));
  else { items = tirerDefi(candidats, { graine, accent: accent?.cat ?? null }).items; ecrireCache(cle, items.map((i) => i.id), jour, apprenant); }
  return { jour, graine, items, niveau, accent, nbLecons: new Set(items.map((q) => q.lecon)).size, pool, set, lecons };
}

/** Défi sur la compétence la plus fragile (V1 : défi du jour sur la compétence la plus faible) : 8 questions de cette compétence,
 * prises d'abord dans les leçons travaillées, sinon dans le niveau courant. Rien si les données sont insuffisantes. */
function composerFragile(ctx, s) {
  const f = competenceFragile(suivi(ctx).parCompetence);
  if (f.statut !== 'ok') return { f, items: [] };
  const deCat = s.pool.filter((q) => categorieDe(q) === f.cat);
  let candidats = deCat.filter((q) => s.set.has(q.lecon));
  if (candidats.length < 5) candidats = deCat.filter((q) => s.lecons.some((l) => l.numero === q.lecon));
  return { f, items: tirerDefi(candidats, { graine: `${s.graine}|fragile`, n: 8, quotas: { [f.cat]: 8 } }).items };
}

/** Cartes difficiles : les éléments les plus souvent manqués d'après le journal (facettes de core/consolidation). */
function cartesDifficiles(ctx) {
  const { facets } = consolidate(ctx.journal.derived, { dayOf: jourLocal });
  const lignes = [];
  for (const q of questionsDuParcours(ctx)) {
    if (!q.element || !q.facette) continue;
    const r = facets[facetSubject(`kc:${q.element}`, q.facette)];
    const echecs = (r?.history ?? []).filter((e) => e.ev === 'echec' || e.ev === 'echec-avant').length; // échecs avant et après l'entrée en révision
    if (echecs > 0) lignes.push({ item: q, echecs, difficile: !!r.remediate, dernier: r.history.at(-1)?.day ?? 0 });
  }
  lignes.sort((a, b) => Number(b.difficile) - Number(a.difficile) || b.echecs - a.echecs || b.dernier - a.dernier || (a.item.id < b.item.id ? -1 : 1));
  return lignes;
}

export function vue(ctx) {
  const racine = h('div', { class: 'vue vue-defi' });
  const zoneDefi = h('section', { class: 'df-defi', 'aria-labelledby': 'df-defi-t' });
  const zoneFragile = h('section', { class: 'df-fragile', 'aria-labelledby': 'df-fragile-t', hidden: true });
  const zoneCartes = h('section', { class: 'df-cartes', 'aria-labelledby': 'df-cartes-t' });
  racine.append(h('h1', { tabindex: '-1' }, 'Défi du jour'), zoneDefi, zoneFragile, zoneCartes);
  let actif = true, chrono = null, avecChrono = false, enSerie = false, debut = 0;
  const arreterChrono = () => { if (chrono) { clearInterval(chrono); chrono = null; } };
  const titreDefi = (t, extra = {}) => h('h2', { id: 'df-defi-t', ...extra }, t);

  function rendreDefi() {
    arreterChrono();
    if (lirePref(ctx.journal, 'etude.personnel', ETUDE_PERSO_DEFAUT) !== true) {
      zoneDefi.replaceChildren(titreDefi('Le défi'), note({ type: 'info', texte: 'Le défi du jour fait partie de l’étude personnelle, désactivée sur cet appareil.' }), h('p', {}, 'Vous pouvez l’activer dans ', lien('#/reglages', 'les réglages'), '.'));
      return;
    }
    let s;
    try { s = composerSerie(ctx); } catch (e) { zoneDefi.replaceChildren(titreDefi('Le défi'), note({ type: 'erreur', texte: `Le défi n’a pas pu être préparé : ${e.message}. Vos données ne sont pas touchées.` })); return; }
    const faites = reponsesDuJour(ctx.journal.ops, s.items.map((i) => i.id), s.jour, jourLocal);
    const restantes = s.items.filter((i) => !faites.has(i.id));
    const total = s.items.length, nOk = [...faites.values()].filter((x) => x.ok).length;
    const fini = total > 0 && restantes.length === 0;
    const ema = emaTablette({ date: dateDuJour(s.jour), faites: faites.size, total });
    const corps = h('div', { class: 'df-corps' }, titreDefi(fini ? 'Défi du jour terminé' : faites.size ? 'Défi du jour en cours' : 'Le défi'));
    if (!total) {
      corps.append(note({ type: 'info', texte: 'Pas encore de questions pour un défi : commencez une leçon du parcours, ses questions alimenteront le défi.' }), h('p', {}, lien(hashPour('parcours'), 'Ouvrir le parcours', 'btn btn-principal')));
    } else {
      const compo = CATEGORIES.map((c) => [c, s.items.filter((i) => categorieDe(i) === c).length]).filter(([, n]) => n).map(([c, n]) => `${LIBELLE_CATEGORIE[c].toLowerCase()} ${n}`).join(', ');
      corps.append(h('p', { class: 'chapeau', id: 'df-resume' }, `${pluriel(total, 'question')} : ${compo}. Tirées de ${pluriel(s.nbLecons, 'leçon')} déjà travaillée${s.nbLecons > 1 ? 's' : ''} ou du niveau ${s.niveau}. La même série vous attend toute la journée.`));
      if (s.accent) corps.append(h('p', { class: 'aide-courte' }, `Un accent aujourd’hui sur ${LIBELLE_CATEGORIE[s.accent.cat].toLowerCase()}, la compétence où vos réponses sont les moins sûres pour l’instant.`));
      if (fini) {
        corps.append(h('p', { class: 'df-score', id: 'df-score' }, `${nOk} bonne${nOk > 1 ? 's' : ''} réponse${nOk > 1 ? 's' : ''} sur ${total}.`),
          h('p', { class: 'aide-courte' }, 'Ce résultat est relu depuis votre journal. Un nouveau défi vous attend demain ; rien ne presse, et sauter un jour ne coûte rien.'),
          h('ol', { class: 'df-bandes' }, ...s.items.map((it) => {
            const ok = faites.get(it.id).ok, l = ctx.cat.lecon(it.lecon);
            return h('li', { class: 'df-bande', dataset: { ok: ok ? '1' : '0' } },
              h('p', { class: 'question' }, melange(it.question)),
              h('p', {}, h('strong', {}, ok ? 'Juste' : 'À revoir'), ok ? null : [' · bonne réponse : ', melange(bonne(it))]),
              h('p', { class: 'aide-courte' }, `${LIBELLE_CATEGORIE[categorieDe(it)]} · `, lien(hashPour('lecon', it.lecon), `leçon ${etiquetteLecon(it.lecon)}${l?.titre ? ` · ${l.titre}` : ''}`)));
          })));
      } else {
        const cChrono = caseACocher('df-chrono', 'Chronomètre indicatif (facultatif, sans pénalité)', avecChrono, (v) => { avecChrono = v; });
        corps.append(h('div', { class: 'df-options' }, cChrono.element),
          h('div', { class: 'barre-actions' }, bouton(faites.size ? `Reprendre le défi (${restantes.length} restante${restantes.length > 1 ? 's' : ''})` : 'Commencer le défi', 'btn-principal', async () => lancer(s, restantes))));
      }
    }
    zoneDefi.replaceChildren(h('div', { class: 'df-ema' }, ema), corps);
    rendreFragile(s);
  }

  function rendreFragile(s) {
    zoneFragile.hidden = false;
    const tete = h('h2', { id: 'df-fragile-t' }, 'Défi sur la compétence la plus fragile');
    let r;
    try { r = composerFragile(ctx, s); } catch (e) { zoneFragile.replaceChildren(tete, note({ type: 'erreur', texte: `Ce défi n’a pas pu être préparé : ${e.message}.` })); return; }
    const { f, items } = r;
    if (f.statut === 'insuffisant') {
      zoneFragile.replaceChildren(tete, h('p', { id: 'df-fragile-etat' }, `Pas encore assez de données pour désigner une compétence plus fragile : il faut au moins ${MIN_FRAGILE} questions travaillées dans au moins deux compétences (grammaire et vocabulaire, kanji, lecture). Pour l’instant : ${f.comparables} compétence${f.comparables > 1 ? 's' : ''} assez travaillée${f.comparables > 1 ? 's' : ''}. Les questions jamais répondues ne comptent pas.`));
      return;
    }
    if (f.statut === 'aucune' || !items.length) {
      zoneFragile.replaceChildren(tete, h('p', { id: 'df-fragile-etat' }, f.statut === 'aucune' ? `Aucune compétence sous 80${NB}% de réussite : pas de défi ciblé aujourd’hui.` : 'Aucune question disponible pour cette compétence dans vos leçons.'));
      return;
    }
    zoneFragile.replaceChildren(tete,
      h('p', { id: 'df-fragile-etat' }, `${LIBELLE_CATEGORIE[f.cat]} : ${Math.round(f.taux * 100)}${NB}% de questions réussies sur ${pluriel(f.travaillees, 'question travaillée')}, la plus basse de vos compétences. ${pluriel(items.length, 'question')} de cette compétence, sans chronomètre.`),
      h('div', { class: 'barre-actions' }, bouton('Commencer le défi ciblé', 'btn-secondaire', async () => {
        if (!ctx.journal.canStartActivity()) { ctx.echec(Object.assign(new Error('actions en attente'), { code: 'blocked' })); return; }
        enSerie = true;
        const aire = h('div', { class: 'df-serie', 'aria-live': 'polite' });
        zoneFragile.replaceChildren(tete, aire);
        jouerSerie(ctx, aire, items.map((it) => melangerItem(it, `${s.graine}|fragile`)), {
          prefixe: 'dff', arreter: true,
          resume: (res, partiel, aff) => {
            enSerie = false;
            const t = h('h3', { tabindex: '-1' }, partiel ? 'Défi ciblé mis de côté' : 'Défi ciblé terminé');
            aff([t, h('p', { class: 'df-score' }, res.total ? `${pluriel(res.justes, 'bonne réponse')} sur ${res.total}.` : 'Aucune question répondue.'),
              h('p', { class: 'aide-courte' }, 'Seules les questions répondues comptent. Les erreurs rejoignent le carnet et reviendront en révision.'),
              h('div', { class: 'barre-actions' }, bouton('Revenir au défi', 'btn-principal', async () => { rendreDefi(); rendreCartes(); racine.querySelector('#df-fragile-t')?.focus?.(); }))]);
            t.focus();
          },
        });
      })));
  }

  function lancer(s, restantes) {
    if (!ctx.journal.canStartActivity()) { ctx.echec(Object.assign(new Error('actions en attente'), { code: 'blocked' })); return; }
    enSerie = true; debut = performance.now();
    const aire = h('div', { class: 'df-serie', 'aria-live': 'polite' });
    const montre = h('p', { class: 'df-chrono', role: 'timer', 'aria-live': 'off' }, '');
    montre.hidden = !avecChrono;
    zoneDefi.replaceChildren(titreDefi('Le défi du jour'), montre, aire);
    if (avecChrono) { const maj = () => { montre.textContent = `Temps écoulé : ${duree(performance.now() - debut)} (indicatif, sans limite)`; }; maj(); chrono = setInterval(maj, 1000); }
    jouerSerie(ctx, aire, restantes.map((it) => melangerItem(it, s.graine)), {
      prefixe: 'df', arreter: true,
      resume: (res, partiel, aff) => {
        arreterChrono(); enSerie = false;
        const t = h('h3', { tabindex: '-1' }, partiel ? 'Défi mis de côté' : 'Défi terminé');
        aff([t, h('p', { class: 'df-score' }, res.total ? `${pluriel(res.justes, 'bonne réponse')} sur ${res.total} dans cette séance.` : 'Aucune question répondue.'),
          avecChrono ? h('p', { class: 'aide-courte' }, `Temps : ${duree(performance.now() - debut)}.`) : null,
          partiel ? h('p', { class: 'aide-courte' }, 'Vos réponses sont gardées. Vous pouvez reprendre le défi plus tard dans la journée.') : null,
          h('div', { class: 'barre-actions' }, bouton('Voir le résultat du jour', 'btn-principal', async () => { rendreDefi(); rendreCartes(); racine.querySelector('#df-defi-t')?.focus?.(); }))]);
        t.focus();
      },
    });
  }

  function rendreCartes() {
    let lignes;
    try { lignes = cartesDifficiles(ctx); } catch (e) { zoneCartes.replaceChildren(h('h2', { id: 'df-cartes-t' }, 'Cartes difficiles'), note({ type: 'erreur', texte: `Les cartes n’ont pas pu être calculées : ${e.message}.` })); return; }
    const tete = h('h2', { id: 'df-cartes-t' }, 'Cartes difficiles');
    if (!lignes.length) {
      zoneCartes.replaceChildren(tete, h('p', {}, 'Aucune carte difficile pour l’instant. Les éléments que vous manquez le plus souvent apparaîtront ici, d’après vos réponses.'));
      return;
    }
    const gardees = lignes.slice(0, TAILLE_CARTES);
    const aire = h('div', { class: 'df-cartes-serie', 'aria-live': 'polite' });
    const liste = h('ol', { class: 'df-bandes df-cartes-liste' }, ...gardees.map((c) => {
      const l = ctx.cat.lecon(c.item.lecon);
      return h('li', { class: 'df-bande df-carte' },
        h('p', { class: 'question' }, melange(c.item.question)),
        h('p', {}, 'Bonne réponse : ', melange(bonne(c.item))),
        c.item.explication ? h('p', { class: 'aide-courte' }, melange(c.item.explication)) : null,
        h('p', { class: 'aide-courte' }, `Manquée ${c.echecs} fois${c.difficile ? ' · souvent oubliée' : ''} · `, lien(hashPour('lecon', c.item.lecon), `leçon ${etiquetteLecon(c.item.lecon)}${l?.titre ? ` · ${l.titre}` : ''}`)));
    }));
    const btn = bouton(`Retravailler ${gardees.length > 1 ? `ces ${gardees.length} cartes` : 'cette carte'}`, 'btn-principal', async () => {
      if (!ctx.journal.canStartActivity()) { ctx.echec(Object.assign(new Error('actions en attente'), { code: 'blocked' })); return; }
      const graine = `cartes|${apprenantDe(ctx)}|${jourLocal(ctx.maintenant())}`;
      liste.hidden = true; btn.hidden = true; enSerie = true;
      jouerSerie(ctx, aire, gardees.map((c) => melangerItem(c.item, graine)), {
        prefixe: 'dfc', arreter: true,
        resume: (res, _p, aff) => {
          enSerie = false;
          const t = h('h3', { tabindex: '-1' }, 'Cartes retravaillées');
          aff([t, h('p', { class: 'df-score' }, res.total ? `${pluriel(res.justes, 'bonne réponse')} sur ${res.total}.` : 'Aucune carte retravaillée.'),
            h('p', { class: 'aide-courte' }, 'Une carte réussie revient plus tard en révision ; une carte encore manquée reste ici.'),
            h('div', { class: 'barre-actions' }, bouton('Revoir les cartes', 'btn-principal', async () => { aire.replaceChildren(); rendreCartes(); }))]);
          t.focus();
        },
      });
    });
    zoneCartes.replaceChildren(tete,
      h('p', { class: 'aide-courte' }, `${pluriel(lignes.length, 'carte')} manquée${lignes.length > 1 ? 's' : ''} au moins une fois, les plus souvent en premier${lignes.length > TAILLE_CARTES ? ` (les ${TAILLE_CARTES} premières)` : ''}. Elles reviennent aussi d’elles-mêmes dans les révisions. `, lien('#/fiches/difficiles', 'Toutes les fiches difficiles')),
      liste, h('div', { class: 'barre-actions' }, btn), aire);
  }

  rendreDefi(); rendreCartes();
  return {
    titre: 'Défi du jour', element: racine,
    fin: () => { actif = false; arreterChrono(); },
    maj: () => { if (actif && !enSerie) { rendreDefi(); rendreCartes(); } },
  };
}
