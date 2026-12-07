// KOTONOHA 2 · révision espacée des leçons. Domaine pur, déterministe : tout est DÉRIVÉ du journal, rien n'est stocké à part.
// Une leçon « étudiée » (core/parcours.js : sections ou leçon marquées) entre en révision le jour où elle le devient. Chaque révision
// de la leçon (rappel libre, questions inédites, production écrite) est UNE opération `answer` existante sur le sujet
// `kc:revlecon.<n>`, sans type ni champ nouveau : `ok` faux = oubli, `ok` vrai avec aide partielle = difficile, `ok` vrai = correct.
// Les échéances suivent le modèle FSRS du site (core/fsrs.js). La leçon n'est VALIDÉE qu'après une révision réussie au moins
// HORIZON_VALIDATION jours après la précédente ; un oubli ultérieur retire la validation jusqu'à la prochaine réussite espacée.
// Le parcours n'est jamais bloqué : « étudiée » ouvre la leçon suivante, « validée » mesure ce qui tient dans la durée.
import { initial, review, interval } from './fsrs.js';
import { etatLecon } from './parcours.js';

/** Écart minimal, en jours, entre deux révisions pour qu'une réussite valide la leçon (seuil M4 de la consolidation). [Hyp] */
export const HORIZON_VALIDATION = 21;
export const FMT_REVISION = 'revision-lecon';
/** Questions inédites par révision. [Hyp] */
export const NB_QUESTIONS_REVISION = 6;

export const sujetRevision = (n) => `kc:revlecon.${n}`;
const RE_SUJET = /^kc:revlecon\.(\d{1,3})$/;
const RE_PREF = /^etude\.l(\d{1,3})(?:\.|$)/;

/** Note FSRS d'une révision enregistrée. */
export const noteDe = (p) => (!p.ok ? 1 : p.aid === 'partielle' ? 2 : 3);

/**
 * Bilan d'une révision : parts notées de 0 à 1 (rappel, questions, production ; une part absente est ignorée).
 * Moyenne < 0,5 : oubli ; < 0,75 : difficile ; sinon correct.
 * @param {{rappel?: number|null, questions?: number|null, production?: number|null}} parts
 * @returns {{score: number, ok: boolean, aid?: 'partielle', note: 1|2|3}}
 */
export function bilanRevision(parts) {
  const v = Object.values(parts).filter((x) => typeof x === 'number' && x >= 0 && x <= 1);
  if (!v.length) throw new Error('révision vide');
  const score = v.reduce((a, b) => a + b, 0) / v.length;
  if (score < 0.5) return { score, ok: false, note: 1 };
  if (score < 0.75) return { score, ok: true, aid: 'partielle', note: 2 };
  return { score, ok: true, note: 3 };
}

/**
 * États de révision de toutes les leçons étudiées.
 * @param {{sorted: any[], neutralized: string[]}} derived @param {any[]} lecons @param {{dayOf: (t: number) => number}} o
 * @returns {Map<number, {debut: number, reps: number, fsrs: {s: number, d: number}|null, dernier: number|null, due: number,
 *   validee: boolean, ecartMax: number, derniereOk: boolean|null, historique: {jour: number, note: number, ecart: number|null}[]}>}
 *   seulement les leçons étudiées aujourd'hui (une leçon dont on a retiré les marques sort de la révision).
 */
export function etatsRevision(derived, lecons, { dayOf }) {
  const parNum = new Map(lecons.map((l) => [l.numero, l]));
  const off = new Set(derived.neutralized), prefs = {}, debut = new Map(), reponses = new Map();
  for (const o of derived.sorted) {
    if (off.has(o.op)) continue;
    if (o.type === 'pref') {
      const m = RE_PREF.exec(o.subject);
      if (!m) continue;
      prefs[o.subject] = { v: o.payload.v };
      const n = Number(m[1]), l = parNum.get(n);
      if (l && !debut.has(n) && etatLecon(l, prefs).etat === 'terminee') debut.set(n, dayOf(o.t));
    } else if (o.type === 'answer') {
      const m = RE_SUJET.exec(o.subject);
      if (!m || !parNum.has(Number(m[1]))) continue;
      const n = Number(m[1]);
      if (!reponses.has(n)) reponses.set(n, []);
      reponses.get(n).push({ jour: dayOf(o.t), note: noteDe(o.payload) });
    }
  }
  const out = new Map();
  for (const [n, d0] of debut) {
    if (etatLecon(parNum.get(n), prefs).etat !== 'terminee') continue;
    const r = { debut: d0, reps: 0, fsrs: null, dernier: null, due: d0 + 1, validee: false, ecartMax: 0, derniereOk: null, historique: [] };
    for (const { jour, note } of reponses.get(n) ?? []) {
      const ecart = r.dernier === null ? jour - d0 : jour - r.dernier;
      r.fsrs = r.fsrs === null ? initial(note) : review(r.fsrs, note, Math.max(0, ecart));
      if (note > 1) { r.ecartMax = Math.max(r.ecartMax, ecart); if (ecart >= HORIZON_VALIDATION) r.validee = true; } else r.validee = false;
      r.dernier = jour; r.reps++; r.derniereOk = note > 1;
      r.due = jour + (note === 1 ? 1 : interval(r.fsrs.s));
      r.historique.push({ jour, note, ecart });
    }
    out.set(n, r);
  }
  return out;
}

/**
 * Phase d'une leçon pour l'affichage.
 * @returns {'non-etudiee'|'a-reviser'|'a-consolider'|'validee'}
 */
export function phase(etat, jour) {
  if (!etat) return 'non-etudiee';
  if (etat.due <= jour) return 'a-reviser';
  return etat.validee ? 'validee' : 'a-consolider';
}
export const LIBELLES_PHASE = Object.freeze({ 'non-etudiee': 'pas encore étudiée', 'a-reviser': 'à réviser', 'a-consolider': 'à consolider', validee: 'validée' });

/** Leçons à réviser au jour donné, les plus en retard d'abord, puis dans l'ordre du parcours. */
export function leconsAReviser(etats, jour) {
  return [...etats].filter(([, e]) => e.due <= jour).sort((a, b) => a[1].due - b[1].due || a[0] - b[0]).map(([n]) => n);
}

/**
 * Questions de la révision : d'abord celles que l'apprenant n'a jamais rencontrées (inédites), puis les moins récemment vues.
 * @param {any[]} pool items de la leçon @param {Map<string, number>} vues `kc:<id>` → instant de la dernière réponse
 * @returns {{inedites: any[], dejaVues: any[]}} les deux groupes, les vues triées de la plus ancienne à la plus récente
 */
export function trierParNouveaute(pool, vues) {
  const inedites = [], dejaVues = [];
  for (const it of pool) (vues.has(`kc:${it.id}`) ? dejaVues : inedites).push(it);
  dejaVues.sort((a, b) => vues.get(`kc:${a.id}`) - vues.get(`kc:${b.id}`));
  return { inedites, dejaVues };
}

/** Dernière réponse de chaque item (`payload.item`) dans le journal. */
export function dernieresReponses(derived) {
  const off = new Set(derived.neutralized), vues = new Map();
  for (const o of derived.sorted) if (o.type === 'answer' && !off.has(o.op) && typeof o.payload.item === 'string') vues.set(o.payload.item, o.t);
  return vues;
}

/**
 * Consigne de production de la révision : la k-ième phrase à produire de la leçon (rotation), sinon un emploi de son k-ième point
 * de grammaire avec ses exemples pour modèles. `null` si la leçon n'a ni l'un ni l'autre.
 * @returns {{consigne: string, modeles: string[], forme: string|null}|null}
 */
export function consigneProduction(l, k) {
  const prod = Array.isArray(l.champs?.prod) ? l.champs.prod.filter((p) => Array.isArray(p) && p[0] && p[1]) : [];
  if (prod.length) { const p = prod[k % prod.length]; return { consigne: p[0], modeles: [p[1]], forme: null }; }
  const gr = (l.grammaire ?? []).filter((g) => g.motif);
  if (!gr.length) return null;
  const g = gr[k % gr.length];
  return { consigne: null, modeles: (g.exemples ?? []).slice(0, 2).map((e) => e.jp), forme: g.motif };
}
