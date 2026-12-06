// KOTONOHA 2 · ludification, partie affichage : pastille de niveau de l'en-tête, carte « Quêtes du jour » de l'accueil, mesures de
// maîtrise des trophées. Les règles (XP, niveaux, quêtes, série, trophées) sont dans core/jeu.js ; tout vient du journal.
import { h, NB } from './dom.js';
import { porteMonnaie } from '../../core/boutique.js';
import { bilanJeu, activiteParJour, etatTrophees, CLE_TROPHEE, texteXp, TROPHEES, estLeconCursus, leconsCursusTerminees } from '../../core/jeu.js';
import { jourLocal } from '../../core/revision.js';
import { estRepos } from '../../core/seance.js';
import { consolidate } from '../../core/consolidation.js';
import { etatLecon } from '../../core/parcours.js';
import { leconVerifiee } from '../../core/suivi.js';
import { lirePref, reglerPref } from '../../app/etude.js';
import { mesures } from './espaces/profil/calculs.js';
import { sectionsParJour } from './cadre-logique.js';
import { reglagesDe, suivi } from './revision-banque.js';
import { NIVEAUX_OUVERTS } from './routeur.js';

const fixer = (el, k, v) => { el.style.setProperty(k, String(v)); return el; };
const pct = (x, n) => (n ? Math.min(100, Math.round((x / n) * 100)) : 0);

/** Leçons du cursus (N5 à N2) terminées : marquées, ou toutes leurs sections étudiées (règle du parcours). */
export function leconsCursus(ctx) {
  const prefs = ctx.prefs();
  if (!ctx.cat) return leconsCursusTerminees(prefs);
  return ctx.cat.lecons().filter((l) => estLeconCursus(l.numero) && etatLecon(l, prefs).etat === 'terminee').length;
}

/** Bilan de jeu du moment (mis en cache tant que le journal ne change pas). */
export function bilanCourant(ctx) {
  const ops = ctx.journal.ops, jour = jourLocal(ctx.maintenant()), cat = !!ctx.cat;
  const c = ctx._jeu;
  if (c && c.n === ops.length && c.jour === jour && c.cat === cat) return c.bilan;
  const repos = reglagesDe(ctx).repos;
  const bilan = bilanJeu(activiteParJour(mesures(ops), sectionsParJour(ops, jourLocal)), jour, (j) => estRepos(j, repos), leconsCursus(ctx));
  ctx._jeu = { n: ops.length, jour, cat, bilan };
  return bilan;
}

const leconsTexte = (k) => `${k}${NB}leçon${k > 1 ? 's' : ''}`;
/** Ce qu'il faut pour le niveau suivant : XP, leçons du cursus, ou rien au dernier niveau. */
export function texteSuivant(n) {
  if (n.max) return 'Dernier niveau : vous avez terminé le cursus, du N5 au N2.';
  const xp = n.pour - n.dans, parts = [xp > 0 ? texteXp(xp) : null, n.leconsManquantes ? `${leconsTexte(n.leconsManquantes)} du parcours à terminer` : null].filter(Boolean);
  return `${parts.join(' et ')} avant le niveau ${n.niveau + 1}.`;
}

/** Jauge d'XP du niveau en cours. */
export function jaugeXp(n, classe = '') {
  return h('div', { class: `jeu-jauge ${classe}`, role: 'img', 'aria-label': n.max ? 'Dernier niveau atteint : cursus terminé' : `${n.dans} XP sur ${n.pour} vers le niveau ${n.niveau + 1}${n.leconsManquantes ? `, et ${leconsTexte(n.leconsManquantes)} à terminer` : ''}` },
    fixer(h('i', {}), '--l', `${pct(n.dans, n.pour)}%`));
}

/** Pastille de l'en-tête : niveau, jauge, série. Lien vers « Quêtes et trophées ». */
export function pastilleJeu(ctx) {
  const el = h('a', { href: '#/quetes', id: 'btn-jeu', class: 'btn-jeu' });
  const maj = () => {
    let B; try { B = bilanCourant(ctx); } catch { el.hidden = true; return; }
    const n = B.niveau, s = B.serie;
    el.hidden = false;
    el.replaceChildren(...[
      h('span', { class: 'btn-jeu-k', lang: 'ja', 'aria-hidden': 'true' }, n.k),
      h('span', { class: 'btn-jeu-t' }, h('b', {}, `Niv.${NB}${n.niveau}`), jaugeXp(n, 'jeu-jauge-mini')),
      s.actuelle ? h('span', { class: `btn-jeu-serie${s.aujourdhui ? ' allumee' : ''}`, 'aria-hidden': 'true' }, h('span', { lang: 'ja' }, '灯'), String(s.actuelle)) : null,
      h('span', { class: 'kds-masque' }, ` (${n.titre}, ${n.max ? 'dernier niveau' : `${n.dans} XP sur ${n.pour}`}${s.actuelle ? `, série de ${s.actuelle}${NB}jour${s.actuelle > 1 ? 's' : ''}` : ''}. Quêtes et trophées)`)].filter(Boolean));
  };
  maj();
  return { element: el, maj };
}

/** Liste des quêtes du jour (accueil et page Quêtes). */
export function listeQuetes(quetes) {
  return h('ul', { class: 'jeu-quetes' }, ...quetes.map((q) => h('li', { class: `jeu-quete${q.finie ? ' finie' : ''}`, dataset: { quete: q.cle } },
    h('span', { class: 'jeu-quete-coche', 'aria-hidden': 'true' }, q.finie ? '済' : ''),
    h('span', { class: 'jeu-quete-t' }, h('span', {}, q.titre),
      h('span', { class: 'jeu-quete-barre', role: 'img', 'aria-label': `${q.fait} sur ${q.but}` }, fixer(h('i', {}), '--l', `${pct(q.fait, q.but)}%`))),
    h('span', { class: 'jeu-quete-n' }, q.finie ? 'Fait' : `${q.fait}/${q.but}`))));
}

/** Carte de l'accueil : niveau, XP du jour, quêtes, série. */
export function carteQuetes(ctx) {
  const element = h('section', { class: 'carte jeu-carte', id: 'acc-quetes', 'aria-labelledby': 'acc-quetes-t' });
  const maj = () => {
    let B; try { B = bilanCourant(ctx); } catch { element.hidden = true; return; }
    const n = B.niveau, s = B.serie, finies = B.quetes.filter((q) => q.finie).length;
    let trophee = null; try { trophee = prochainTrophee(ctx); } catch { trophee = null; }
    element.hidden = false;
    element.replaceChildren(
      h('div', { class: 'jeu-tete' },
        h('span', { class: 'jeu-k', lang: 'ja', 'aria-hidden': 'true' }, n.k),
        h('div', {}, h('h2', { id: 'acc-quetes-t' }, 'Quêtes du jour'),
          h('p', { class: 'jeu-niveau' }, h('b', {}, `Niveau ${n.niveau}`), ` · ${n.titre} · ${texteXp(B.xpAujourdhui)} aujourd’hui`))),
      jaugeXp(n),
      h('p', { class: 'aide-courte jeu-reste' }, texteSuivant(n)),
      listeQuetes(B.quetes),
      ...(trophee ? [h('p', { class: 'jeu-trophee-suivant' }, h('span', { class: 'jeu-trophee-k', lang: 'ja', 'aria-hidden': 'true' }, trophee.k),
        h('span', {}, `Prochain trophée${NB}: `, h('b', {}, trophee.titre), ` · ${trophee.valeur} sur ${trophee.but}`))] : []),
      h('p', { class: 'jeu-pied' },
        h('span', { class: `jeu-serie${s.aujourdhui ? ' allumee' : ''}` }, h('span', { lang: 'ja', 'aria-hidden': 'true' }, '灯'),
          s.actuelle ? ` Série de ${s.actuelle}${NB}jour${s.actuelle > 1 ? 's' : ''}` : ' Aucune série en cours',
          s.aujourdhui ? '' : s.actuelle ? ' : la journée reste ouverte' : ''),
        ' · ', finies === B.quetes.length ? 'Les trois quêtes sont faites, bravo.' : `${finies}/3 quêtes faites`,
        ' · ', h('a', { class: 'lnk', href: '#/quetes' }, 'Quêtes et trophées')),
      h('p', { class: 'jeu-bourse' }, h('span', { class: 'jeu-mon', lang: 'ja', 'aria-hidden': 'true' }, '文'),
        ` ${porteMonnaie(n.xp, ctx.prefs()).solde.toLocaleString('fr-FR')}${NB}mon à dépenser · `, h('a', { class: 'lnk', href: '#/maison' }, 'La maison')));
  };
  maj();
  return { element, maj };
}

// ——— Trophées ———
/** Mesures de maîtrise réelles. Les fiches sont lues à part (chargement du paquet Anki). */
export function mesuresMaitrise(ctx) {
  const prefs = ctx.prefs();
  const M = { lecons: null, leconsCursus: null, leconsVerifiees: null, niveaux: null, mots: null, kanji: null, fichesMures: null };
  if (ctx.cat) {
    let lecons = 0, niveaux = 0;
    for (const niv of NIVEAUX_OUVERTS) {
      const ls = ctx.cat.lecons().filter((l) => l.niveau === niv);
      const t = ls.filter((l) => etatLecon(l, prefs).etat === 'terminee').length;
      lecons += t; if (ls.length && t === ls.length) niveaux++;
    }
    M.lecons = lecons; M.niveaux = niveaux; M.leconsCursus = leconsCursus(ctx);
    try { M.leconsVerifiees = [...suivi(ctx).parLecon.values()].filter(leconVerifiee).length; } catch { /* banque indisponible */ }
  }
  // Mots et kanji consolidés : toutes leurs facettes travaillées sont en M3 ou au-delà (l'échéance n'y change rien).
  try {
    const { facets } = consolidate(ctx.journal.derived, { dayOf: jourLocal });
    const parEl = new Map();
    for (const [sujet, r] of Object.entries(facets ?? {})) {
      const m = /^kf:((vocab|kanji):[^#]+)#/.exec(sujet);
      if (!m || !r.history?.length) continue;
      const ok = ['M3', 'M4', 'M5'].includes(r.state) || (r.state === 'MF' && ['M3', 'M4', 'M5'].includes(r.prior));
      parEl.set(m[1], (parEl.get(m[1]) ?? true) && ok);
    }
    M.mots = 0; M.kanji = 0;
    for (const [el, ok] of parEl) if (ok) M[el.startsWith('vocab:') ? 'mots' : 'kanji']++;
  } catch { /* consolidation indisponible */ }
  return M;
}
/** Fiches mûres (intervalle de 21 jours ou plus), fiches KOTONOHA et cartes Anki. */
export async function fichesMures(ctx) {
  const { charger } = await import('./espaces/fiches/donnees.js');
  const { MURE_JOURS } = await import('../../core/fiches/index.js');
  const D = await charger(ctx);
  return D.cartes.filter((c) => !c.suspendue && c.etat?.type === 'revision' && (c.etat.intervalle ?? 0) >= MURE_JOURS).length;
}
export const trophesObtenus = (ctx) => new Set(TROPHEES.filter((t) => lirePref(ctx.journal, CLE_TROPHEE(t.id), false) === true).map((t) => t.id));

/** État des trophées ; les nouveaux sont enregistrés (une fois obtenus, ils restent). @returns {Promise<ReturnType<typeof etatTrophees>>} */
export async function trophees(ctx, M) {
  const T = etatTrophees(M, trophesObtenus(ctx));
  for (const t of T.filter((x) => x.nouveau)) {
    try { await reglerPref(ctx.journal, CLE_TROPHEE(t.id), true); } catch { /* réessayé à la prochaine ouverture */ }
  }
  return T;
}

// ——— Bandeau de jeu des espaces (le bandeau du « Chemin » de la V1) ———
/** Mesures de maîtrise, en cache tant que le journal ne change pas (sans les fiches, lues à part). */
function maitriseCourante(ctx) {
  const n = `${ctx.journal.ops.length}:${ctx.cat ? 1 : 0}`, c = ctx._maitrise; // le catalogue peut arriver après le premier calcul
  if (c && c.n === n) return c.M;
  // Espace sans catalogue (Atelier, Voyage…) : une mesure faite avec le catalogue sur le même journal reste la plus complète.
  if (!ctx.cat && c && c.n === `${ctx.journal.ops.length}:1`) return c.M;
  const M = mesuresMaitrise(ctx);
  ctx._maitrise = { n, M };
  return M;
}
/** Trophée non obtenu le plus proche (part du but atteinte la plus grande), ou `null`. Rien n'est enregistré ici. */
export function prochainTrophee(ctx) {
  const T = etatTrophees(maitriseCourante(ctx), trophesObtenus(ctx)).filter((t) => !t.obtenu && t.valeur !== null);
  T.sort((a, b) => b.valeur / b.but - a.valeur / a.but || a.but - b.but);
  return T[0] ?? null;
}
/** Trophées obtenus : enregistrés, ou atteints maintenant (rien n'est enregistré ici). Sert aux récompenses de la maison. */
export function trophesAtteints(ctx) {
  const obtenus = trophesObtenus(ctx);
  try { for (const t of etatTrophees(maitriseCourante(ctx), obtenus)) if (t.obtenu) obtenus.add(t.id); } catch { /* mesures indisponibles */ }
  return obtenus;
}
/**
 * Bandeau de quatre cases : niveau et XP, série, avancement propre à l'espace, prochain trophée.
 * @param {any} ctx @param {() => {titre: string, valeur: string, detail: string, part?: number}} avancement
 */
export function bandeauJeu(ctx, avancement) {
  const element = h('section', { class: 'jeu-bandeau', 'aria-label': 'Niveau, série et progression' });
  const caseB = (titre, ...corps) => h('div', { class: 'jeu-bandeau-case' }, h('p', { class: 'jeu-bandeau-t' }, titre), ...corps);
  const maj = () => {
    let B; try { B = bilanCourant(ctx); } catch { element.hidden = true; return; }
    const n = B.niveau, s = B.serie;
    // Le bandeau est un décor d'information : une mesure indisponible retire sa case, jamais la page.
    let a = null, t = null;
    try { a = avancement(); } catch { a = null; }
    try { t = prochainTrophee(ctx); } catch { t = null; }
    element.hidden = false;
    element.replaceChildren(
      caseB(`Niveau ${n.niveau} · ${n.titre}`, h('p', { class: 'jeu-bandeau-v' }, h('span', { lang: 'ja', 'aria-hidden': 'true' }, n.k), ` ${texteXp(n.xp)}`),
        jaugeXp(n), h('p', { class: 'jeu-bandeau-d' }, `${texteXp(n.pour - n.dans)} avant le niveau ${n.niveau + 1}`)),
      caseB('Série', h('p', { class: `jeu-bandeau-v${s.aujourdhui ? ' allumee' : ''}` }, h('span', { lang: 'ja', 'aria-hidden': 'true' }, '灯'), ` ${s.actuelle}${NB}jour${s.actuelle > 1 ? 's' : ''}`),
        h('p', { class: 'jeu-bandeau-d' }, s.aujourdhui ? 'Journée comptée, bravo.' : s.actuelle ? 'La journée reste ouverte.' : 'Une réponse suffit pour commencer.')),
      a ? caseB(a.titre, h('p', { class: 'jeu-bandeau-v' }, a.valeur),
        a.part === undefined ? null : h('div', { class: 'jeu-jauge', role: 'img', 'aria-label': a.detail }, fixer(h('i', {}), '--l', `${Math.round(Math.min(1, Math.max(0, a.part)) * 100)}%`)),
        h('p', { class: 'jeu-bandeau-d' }, a.detail)) : null,
      caseB('Prochain trophée', t
        ? h('p', { class: 'jeu-bandeau-v jeu-bandeau-trophee' }, h('span', { lang: 'ja', 'aria-hidden': 'true' }, t.k), ` ${t.titre}`)
        : h('p', { class: 'jeu-bandeau-v' }, 'Tous obtenus'),
        h('p', { class: 'jeu-bandeau-d' }, t ? `${t.valeur} sur ${t.but} · ` : '', h('a', { class: 'lnk', href: '#/quetes' }, 'Quêtes et trophées'))));
  };
  maj();
  return { element, maj };
}
