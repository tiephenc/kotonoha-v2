// KOTONOHA 2 · logique pure du « cadre » repris de la V1 (accueil et en-tête) : affichage du Focus en cours, cycle du thème,
// compte à rebours vers la session JLPT visée, journal de la semaine, conditions de l'écran de bienvenue. Aucun accès au DOM,
// au stockage ni à l'horloge : tout ce qui dépend du temps reçoit l'instant ou le jour civil en argument (testable en Node).
import * as F from '../../core/focus.js';
import { numeroDe } from './espaces/profil/calculs.js';

const NB = ' ';

// ——— Focus (V1 : focBtnHtml, focPill) ———
/**
 * Ce que l'en-tête montre du minuteur Focus enregistré (`kotonoha2.focus.v1`), lu sans rien écrire : la fin d'un bloc constatée
 * ici n'est pas enregistrée (c'est l'écran Focus qui le fait à son ouverture).
 * @param {string|null} brut texte enregistré @param {number} maintenant
 * @returns {{phase: 'idle'|'work'|'wdone'|'brk'|'bdone', actif: boolean, suspendu: boolean, resteMs: number, texte: string, libelle: string, court: string}}
 */
export function focusAffiche(brut, maintenant) {
  const l = F.lire(brut ?? null, maintenant);
  const e = l.etat, phase = e.phase, actif = phase !== 'idle';
  const suspendu = F.enSuspens(e), resteMs = F.estActif(e) ? F.restantMs(e, maintenant) : 0;
  const temps = F.formater(resteMs), minutes = Math.max(1, Math.ceil(resteMs / 60000));
  const reste = `${minutes}${NB}minute${minutes > 1 ? 's' : ''} restante${minutes > 1 ? 's' : ''}`;
  if (phase === 'work') return { phase, actif, suspendu, resteMs, texte: temps, court: '集中', libelle: suspendu ? `Focus : bloc de concentration en pause, ${reste}` : `Focus : concentration en cours, ${reste}` };
  if (phase === 'brk') return { phase, actif, suspendu, resteMs, texte: temps, court: '休憩', libelle: suspendu ? `Focus : pause arrêtée, ${reste}` : `Focus : pause en cours, ${reste}` };
  if (phase === 'wdone') return { phase, actif, suspendu, resteMs, texte: 'Pause !', court: '休憩', libelle: 'Focus : bloc terminé, la pause vous attend' };
  if (phase === 'bdone') return { phase, actif, suspendu, resteMs, texte: 'Reprendre', court: '集中', libelle: 'Focus : pause terminée, prêt à reprendre' };
  return { phase, actif, suspendu, resteMs, texte: 'Focus', court: '', libelle: 'Focus, minuteur de concentration' };
}
/** Pose du renard pour une phase du Focus (V1 kitsune() : focus, repos, célébration). */
export const poseFocus = (phase) => (phase === 'work' ? 'focus' : phase === 'brk' ? 'repos' : phase === 'wdone' || phase === 'bdone' ? 'celebration' : 'accueil');

// ——— Thème (V1 shell.js : lanterne de l'en-tête, « automatique » selon l'heure) ———
/** Cycle de la lanterne : jour → nuit → selon l'heure → jour. « Selon l'appareil » repart au jour. */
export const CYCLE_THEME = Object.freeze(['jour', 'nuit', 'heure']);
export const prochainTheme = (pref) => { const i = CYCLE_THEME.indexOf(pref); return CYCLE_THEME[(i + 1) % CYCLE_THEME.length]; };
export const NOM_THEME = Object.freeze({ jour: 'jour', nuit: 'nuit', heure: 'selon l’heure', auto: 'selon l’appareil' });
/** Nom accessible de la lanterne : l'ambiance actuelle et celle que donne un appui. */
export const libelleLanterne = (pref) => `Ambiance${NB}: ${NOM_THEME[pref] ?? NOM_THEME.jour}. Passer à${NB}: ${NOM_THEME[prochainTheme(pref)]}`;

// ——— Compte à rebours JLPT (V1 hero : « JLPT J-216, session de juillet 2027 ») ———
const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
/**
 * Compte à rebours vers la date d'examen visée (`profil.examen`). Sans date : « à mon rythme ». Date passée : rien à décompter.
 * @param {string|null} iso @param {number} aujourdhui jour civil local
 * @returns {{jours: number|null, valeur: string, detail: string}}
 */
export function compteARebours(iso, aujourdhui) {
  const j = numeroDe(iso);
  if (j === null) return { jours: null, valeur: '—', detail: 'à mon rythme' };
  const [a, m] = String(iso).split('-').map(Number), session = `session de ${MOIS[m - 1]} ${a}`;
  if (j < aujourdhui) return { jours: null, valeur: '—', detail: `${session}, passée` };
  return { jours: j - aujourdhui, valeur: j === aujourdhui ? 'Jour J' : `J-${j - aujourdhui}`, detail: session };
}

/** Durée lisible, comme la V1 (hm) : « 45 min », « 1 h 05 ». */
export function heuresMinutes(minutes) {
  const m = Math.max(0, Math.round(minutes)), h = Math.floor(m / 60), r = m % 60;
  return h ? `${h}${NB}h${NB}${String(r).padStart(2, '0')}` : `${r}${NB}min`;
}

// ——— Journal de la semaine (V1 app/home.js week()) ———
/** États d'un jour (calendrier V2, core profil/calculs) avec la marque et la classe de la V1. Aucun jour n'est un échec. */
export const MARQUES_JOUR = Object.freeze({
  faite: ['Séance faite', '済'], bonus: ['Séance en plus', '済'], encours: ['En cours', '灯'], prevue: ['Prévue', '予'],
  repos: ['Repos', '休'], reportee: ['Reportée', '→'], pause: ['Pause', '〜'], libre: ['Libre', '・'], nonfaite: ['Pas cette fois', '・'],
});
/**
 * Jours d'une semaine du journal, du lundi au dimanche.
 * @param {{jours: number[], aujourdhui: number, etatDe: (j: number) => string, activite: (j: number) => {minutes: number, reponses: number}, sections: (j: number) => number}} o
 */
export function semaineJournal({ jours, aujourdhui, etatDe, activite, sections }) {
  const liste = jours.map((j) => {
    const a = activite(j), s = sections(j);
    let etat = etatDe(j);
    if (j === aujourdhui && etat !== 'faite' && etat !== 'bonus' && (a.minutes > 0 || a.reponses > 0 || s > 0)) etat = 'encours';
    if (j > aujourdhui && etat === 'nonfaite') etat = 'prevue';
    const faits = [];
    if (a.reponses) faits.push(`${a.reponses}${NB}réponse${a.reponses > 1 ? 's' : ''}`);
    if (s) faits.push(`${s}${NB}section${s > 1 ? 's' : ''} étudiée${s > 1 ? 's' : ''}`);
    return { jour: j, etat, libelle: MARQUES_JOUR[etat][0], marque: MARQUES_JOUR[etat][1], minutes: a.minutes, faits, aujourdhui: j === aujourdhui, futur: j > aujourdhui };
  });
  const minutes = liste.reduce((t, x) => t + x.minutes, 0);
  const etudies = liste.filter((x) => x.etat === 'faite' || x.etat === 'bonus' || x.etat === 'encours').length;
  const reponses = jours.reduce((t, j) => t + activite(j).reponses, 0);
  return { jours: liste, minutes, etudies, reponses };
}
/** Sections cochées « étudiées » un jour donné (préférences `etude.l<n>…` à vrai, horloge V2). */
export function sectionsParJour(ops, dayOf) {
  const m = new Map();
  for (const o of ops) {
    if (o.type !== 'pref' || o.tu || (o.origin && o.origin !== 'v2') || o.payload?.v !== true || !/^etude\.l\d+\./.test(o.subject ?? '')) continue;
    const j = dayOf(o.t); m.set(j, (m.get(j) ?? 0) + 1);
  }
  return m;
}

// ——— Écran de bienvenue (V1 viewBienvenue / needWelcome) ———
/** Préférences de réglage pur affichage : elles ne font pas d'un appareil un appareil « déjà utilisé ». */
const AFFICHAGE = /^(affichage|mouvement)\./;
/**
 * L'écran de bienvenue ne s'affiche qu'à un tout premier lancement : jamais s'il a déjà été rempli ou écarté, jamais avec un compte
 * relié, jamais si le journal contient autre chose que des réglages d'affichage (migration V1, sauvegarde restaurée, synchronisation,
 * étude commencée), jamais si des repères du profil sont déjà posés.
 * @param {{ops: any[], prefs: Record<string, {v: any}>, compte: boolean}} o
 */
export function bienvenueAttendue({ ops, prefs, compte }) {
  if (compte) return false;
  if (prefs['profil.bienvenue'] || prefs['profil.depart'] || prefs['profil.niveau'] || prefs['profil.examen']) return false;
  return !ops.some((o) => !(o.type === 'pref' && AFFICHAGE.test(o.subject ?? '')));
}
/** Rythmes proposés (V1 : léger, régulier, intensif) traduits en durée de séance V2 (`seance.duree`, minutes). Sans XP. */
export const RYTHMES = Object.freeze([
  Object.freeze({ cle: 'leger', minutes: 15, titre: 'Léger', detail: 'Environ 15 minutes par jour' }),
  Object.freeze({ cle: 'regulier', minutes: 30, titre: 'Régulier', detail: 'Environ 30 minutes par jour' }),
  Object.freeze({ cle: 'intensif', minutes: 60, titre: 'Intensif', detail: 'Environ une heure par jour' }),
]);
/** Session proposée par défaut : la première à plus de 90 jours, sinon la première (V1). */
export const sessionParDefaut = (sessions, aujourdhui) => (sessions.find((s) => s.jour - aujourdhui > 90) ?? sessions[0] ?? null);
