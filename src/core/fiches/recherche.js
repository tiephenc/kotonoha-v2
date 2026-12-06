// KOTONOHA 2 · fiches — recherche avec la syntaxe courante d'Anki (manuel d'Anki, « Searching »), sur les cartes unifiées
// (core/fiches/cartes.js : cartes Anki et fiches natives). Domaine pur, sans horloge (`maintenant` et le jour sont passés).
//
// Syntaxe prise en charge :
//   mots libres (tous requis ; `*` joker, `_` un caractère ; "phrase exacte"), négation `-terme`, `or` / `OR`, parenthèses ;
//   deck:Nom (sous-paquets compris : deck:Japonais couvre Japonais::Vocabulaire ; jokers) ; tag:nom (jokers, tag:a couvre a::b) ;
//   is:new | is:learn | is:review | is:due | is:suspended | is:buried ; flag:0 à flag:7 ;
//   prop:ivl>N, prop:due=N (jours depuis aujourd'hui), prop:reps, prop:lapses, prop:ease, prop:s (stabilité), prop:d (difficulté 0–1),
//   opérateurs = != < <= > >= ; rated:N (répondue dans les N derniers jours, aujourd'hui compris) et rated:N:G (avec la note G).
//   Propres à KOTONOHA : type:vocabulaire, facette:V-SEN, niveau:N4, lecon:12, source:anki|natif.
import { contexteJour } from '../planif/index.js';

const minus = (s) => String(s ?? '').toLowerCase();
/** Joker d'Anki (`*`, `_`) → expression régulière, ancrée ou non. */
function joker(motif, { ancre = true } = {}) {
  const e = minus(motif).replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*').replace(/_/g, '.');
  return new RegExp(ancre ? `^${e}$` : e, 'u');
}

/** Découpe une requête en jetons : mots, `"phrases"`, `(`, `)`, `-`. Un `clé:"valeur"` reste un seul jeton. */
export function jetons(q) {
  const out = [];
  let i = 0;
  const s = String(q ?? '');
  while (i < s.length) {
    const c = s[i];
    if (/\s/.test(c)) { i++; continue; }
    if (c === '(' || c === ')') { out.push({ k: c }); i++; continue; }
    let neg = false;
    if (c === '-' && i + 1 < s.length && !/\s/.test(s[i + 1])) { neg = true; i++; }
    let t = '';
    while (i < s.length && !/\s/.test(s[i]) && s[i] !== '(' && s[i] !== ')') {
      if (s[i] === '"') { const f = s.indexOf('"', i + 1); const fin = f < 0 ? s.length : f; t += s.slice(i + 1, fin); i = fin + 1; continue; }
      t += s[i++];
    }
    if (!neg && (t === 'or' || t === 'OR')) out.push({ k: 'or' });
    else if (!neg && (t === 'and' || t === 'AND')) continue;
    else if (t !== '') out.push({ k: 'terme', t, neg });
  }
  return out;
}

/** Analyse : arbre `{ou: [...]}`, `{et: [...]}`, `{non: n}`, `{terme}`. Une requête vide accepte tout. */
export function analyser(q) {
  const j = jetons(q);
  let p = 0;
  const ou = () => { const l = [et()]; while (j[p]?.k === 'or') { p++; l.push(et()); } return l.length === 1 ? l[0] : { ou: l }; };
  const et = () => { const l = []; while (p < j.length && j[p].k !== ')' && j[p].k !== 'or') l.push(un()); return l.length === 1 ? l[0] : { et: l }; };
  const un = () => {
    const x = j[p++];
    if (x.k === '(') { const n = ou(); if (j[p]?.k === ')') p++; return n; }
    if (x.k === ')') return { et: [] };
    const n = terme(x.t);
    return x.neg ? { non: n } : n;
  };
  const arbre = ou();
  return arbre;
}

const OPS = { '=': (a, b) => a === b, '!=': (a, b) => a !== b, '<': (a, b) => a < b, '<=': (a, b) => a <= b, '>': (a, b) => a > b, '>=': (a, b) => a >= b };

/** Terme élémentaire → prédicat (carte, contexte) → booléen. Un terme mal formé ne retrouve rien (comme une recherche vide d'Anki). */
function terme(t) {
  const m = /^([a-z]+):(.*)$/i.exec(t);
  const cle = m ? m[1].toLowerCase() : null, v = m ? m[2] : t;
  switch (cle) {
    case 'deck': {
      const r = joker(v);
      return { terme: t, f: (c) => { const n = minus(c.paquetNom); return r.test(n) || r.test(minus(c.paquet)) || n.startsWith(`${minus(v)}::`); } };
    }
    case 'tag': {
      const r = joker(v);
      return { terme: t, f: (c) => c.etiquettes.some((e) => r.test(minus(e)) || minus(e).startsWith(`${minus(v)}::`)) };
    }
    case 'is': {
      const x = minus(v);
      const f = {
        new: (c) => c.genre === 'nouvelle',
        learn: (c) => c.etat.type === 'apprentissage' || c.etat.type === 'reapprentissage',
        review: (c) => c.etat.type === 'revision' || c.etat.type === 'reapprentissage',
        due: (c, k) => !c.suspendue && (c.genre === 'apprentissage' && c.intrajour ? c.echeance !== null && c.echeance <= k.maintenant : c.genre !== 'nouvelle' && c.echeanceJour !== null && c.echeanceJour <= k.aujourdhui),
        suspended: (c) => c.suspendue,
        buried: (c, k) => c.enfouieJour === k.aujourdhui,
      }[x];
      return { terme: t, f: f || (() => false) };
    }
    // Tranche d'un gros paquet Anki (core/fiches/cartes.js) : « tranche:501 » = notes 501 à 1 000. Propre à KOTONOHA.
    case 'tranche': { const n = Number(v); return { terme: t, f: (c) => Number.isInteger(n) && c.tranche?.debut === n }; }
    case 'flag': { const n = Number(v); return { terme: t, f: (c) => Number.isInteger(n) && c.drapeau === n }; }
    case 'prop': {
      const p = /^([a-z]+)(<=|>=|!=|=|<|>)(-?\d+(?:\.\d+)?)$/i.exec(v);
      if (!p) return { terme: t, f: () => false };
      const [, nom, op, val] = p, n = Number(val), cmp = OPS[op];
      const valeur = {
        ivl: (c) => (c.etat.type === 'revision' || c.etat.type === 'reapprentissage' ? c.etat.intervalle : null),
        due: (c, k) => (c.echeanceJour === null || c.genre === 'nouvelle' ? null : c.echeanceJour - k.aujourdhui),
        reps: (c) => c.etat.repetitions, lapses: (c) => c.etat.oublis, ease: (c) => (c.etat.facilite > 0 ? c.etat.facilite : null),
        s: (c) => c.etat.memoire?.stabilite ?? null, d: (c) => (c.etat.memoire ? (c.etat.memoire.difficulte - 1) / 9 : null),
      }[minus(nom)];
      return { terme: t, f: (c, k) => { if (!valeur) return false; const x = valeur(c, k); return x !== null && x !== undefined && cmp(x, n); } };
    }
    case 'rated': {
      const p = /^(\d+)(?::([1-4]))?$/.exec(v);
      if (!p) return { terme: t, f: () => false };
      const jours = Number(p[1]), note = p[2] ? Number(p[2]) : null;
      return { terme: t, f: (c, k) => c.historique.some((h) => contexteJour(h.t, k.jour).jour > k.aujourdhui - jours && (note === null || h.g === note)) };
    }
    case 'type': return { terme: t, f: (c) => minus(c.type) === minus(v) || (c.types || []).some((x) => minus(x) === minus(v)) };
    case 'facette': return { terme: t, f: (c) => minus(c.facette) === minus(v) };
    case 'niveau': return { terme: t, f: (c) => minus(c.niveau) === minus(v) };
    case 'lecon': return { terme: t, f: (c) => c.lecon !== null && c.lecon === Number(v) };
    case 'source': return { terme: t, f: (c) => c.source === minus(v) };
    default: {
      // Texte libre (aussi un « clé:valeur » inconnu, comme Anki qui cherche alors le texte tel quel).
      const r = joker(t, { ancre: false });
      return { terme: t, f: (c) => r.test(c.texte) };
    }
  }
}

function evaluer(n, c, k) {
  if (n.ou) return n.ou.some((x) => evaluer(x, c, k));
  if (n.et) return n.et.every((x) => evaluer(x, c, k));
  if (n.non) return !evaluer(n.non, c, k);
  return n.f(c, k);
}

/**
 * Cartes qui répondent à la requête, dans l'ordre reçu.
 * @param {any[]} cartes @param {string} requete @param {{maintenant: number, jour?: {heureDebut?: number, decalageMinutes?: any}}} o
 */
export function chercher(cartes, requete, { maintenant, jour = { heureDebut: 4, decalageMinutes: 0 } } = {}) {
  if (!Number.isFinite(maintenant)) throw new Error('chercher : instant manquant');
  const arbre = analyser(requete), k = { maintenant, jour, aujourdhui: contexteJour(maintenant, jour).jour };
  return cartes.filter((c) => evaluer(arbre, c, k));
}
