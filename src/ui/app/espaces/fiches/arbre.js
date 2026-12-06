// KOTONOHA 2 · espace Fiches : arbre des paquets pour la présentation « à la V1 » (corpus, étapes). Domaine pur, sans DOM.
// Paquets Anki : hiérarchie de leurs noms (« Core 2k/6k::Étape 01 ») ; fiches KOTONOHA : une racine et ses familles.
// Un seul passage sur les cartes et sur la file du jour (déjà calculée par le planificateur) : chaque carte compte pour tous
// les nœuds de son chemin. Rien n'est planifié ici : « à réviser » et « nouvelles du jour » sont lus dans la file du jour.
import { MURE_JOURS } from '../../../../core/fiches/index.js';

/** Clé d'adresse d'un chemin (segment de route : minuscules ASCII) : empreinte FNV-1a sur 32 bits. */
export function cleDe(chemin) {
  let x = 0x811c9dc5;
  for (const ch of chemin) { x ^= ch.codePointAt(0); x = Math.imul(x, 0x01000193) >>> 0; }
  return `p${x.toString(36)}`;
}

/** Emblème de deux idéogrammes, d'après le nom du paquet (V1 : 二千, 六千, 漢字…). */
export function emblemeDe(nom) {
  const n = nom.toLowerCase();
  if (/\b(2\s?k|2\s?000)\b/.test(n) && !/6\s?k|6\s?000/.test(n)) return '二千';
  if (/\b(6\s?k|6\s?000)\b/.test(n)) return '六千';
  if (/kanji|漢字/.test(n)) return '漢字';
  if (/fr[ée]quen|freq/.test(n)) return '頻度';
  if (/gramm|文法/.test(n)) return '文法';
  if (/vocab|語彙|単語/.test(n)) return '語彙';
  const cjk = [...nom].filter((c) => /[㐀-鿿]/u.test(c));
  return cjk.length >= 2 ? cjk.slice(0, 2).join('') : cjk[0] ?? '札';
}

const nouveauBilan = () => ({ n: 0, nouveaux: 0, enCours: 0, maitrises: 0, aReviser: 0, nouvellesJour: [], revisionsJour: [] });

/**
 * Arbre des paquets.
 * @param {{anki: any[], natives: any[]}} D cartes de `charger`
 * @param {{file: {sujet: string, genre: string, carte: any}[]}} F file du jour (toutes les cartes)
 * @param {Record<string, string>} familles libellés des familles de fiches KOTONOHA
 * @returns {{racines: any[], parCle: Map<string, any>}}
 *   nœud : { cle, nom (libellé court), chemin, source, parent (cle|null), enfants [], bilan, requete (recherche « Parcourir ») }
 */
export function arbrePaquets(D, F, familles) {
  const parCle = new Map(), racines = [];
  const noeud = (chemin, nom, source, parent, requete) => {
    const cle = cleDe(`${source}|${chemin}`);
    let x = parCle.get(cle);
    if (!x) {
      x = { cle, nom, chemin, source, parent: parent?.cle ?? null, enfants: [], bilan: nouveauBilan(), requete };
      parCle.set(cle, x);
      (parent ? parent.enfants : racines).push(x);
    }
    return x;
  };
  /** Chemin de nœuds d'une carte (de la racine à la feuille). */
  const chemins = new Map();
  const cheminDe = (c) => {
    if (c.source === 'anki') {
      const parts = String(c.paquetNom || 'Sans paquet').split('::');
      const k = parts.join('::') + (c.tranche ? `~${c.tranche.debut}` : '');
      if (chemins.has(k)) return chemins.get(k);
      const out = [];
      for (let i = 0; i < parts.length; i++) {
        const ch = parts.slice(0, i + 1).join('::');
        out.push(noeud(ch, parts[i], 'anki', out[i - 1] ?? null, `deck:"${ch}"`));
      }
      // Gros paquet : ses tranches de 500 notes, dans l'ordre du paquet, sont ses étapes.
      if (c.tranche) {
        const ch = parts.join('::'), t = c.tranche;
        const x = noeud(`${ch}~${t.debut}`, t.nom, 'anki', out[out.length - 1], `deck:"${ch}" tranche:${t.debut}`);
        x.ordre = t.debut; out.push(x);
      }
      chemins.set(k, out);
      return out;
    }
    const k = `natif|${c.paquet}`;
    if (chemins.has(k)) return chemins.get(k);
    const racine = noeud('fiches', 'Fiches KOTONOHA', 'natif', null, 'source:natif');
    const fam = c.paquet.startsWith('fiches.') ? c.paquet.slice(7) : null;
    const out = fam ? [racine, noeud(c.paquet, familles[fam] ?? fam, 'natif', racine, `source:natif type:${fam}`)] : [racine];
    chemins.set(k, out);
    return out;
  };
  for (const c of [...D.anki, ...D.natives]) {
    if (c.suspendue) continue;
    const genre = c.genre === 'nouvelle' || c.etat?.type === 'nouvelle' ? 'nouveaux'
      : c.etat?.type === 'revision' && (c.etat.intervalle ?? 0) >= MURE_JOURS ? 'maitrises' : 'enCours';
    for (const x of cheminDe(c)) { x.bilan.n++; x.bilan[genre]++; }
  }
  for (const e of F.file) {
    for (const x of cheminDe(e.carte)) {
      if (e.genre === 'nouvelle') x.bilan.nouvellesJour.push(e.sujet);
      else { x.bilan.aReviser++; x.bilan.revisionsJour.push(e.sujet); }
    }
  }
  const tri = (l) => { l.sort((a, b) => (a.ordre ?? 0) - (b.ordre ?? 0) || a.nom.localeCompare(b.nom, 'fr', { numeric: true })); for (const x of l) tri(x.enfants); };
  tri(racines);
  // Les fiches KOTONOHA après les paquets Anki, dans l'ordre des familles.
  const ordreFam = Object.keys(familles);
  for (const r of racines) if (r.source === 'natif') r.enfants.sort((a, b) => ordreFam.indexOf(a.chemin.slice(7)) - ordreFam.indexOf(b.chemin.slice(7)));
  racines.sort((a, b) => (a.source === 'natif') - (b.source === 'natif'));
  return { racines, parCle };
}

/** Première étape (dans l'ordre) qui a des nouvelles fiches disponibles aujourd'hui ; le nœud lui-même s'il n'a pas d'enfants. */
export function etapeSuivante(x) {
  if (!x.enfants.length) return x.bilan.nouvellesJour.length ? x : null;
  for (const e of x.enfants) { const s = etapeSuivante(e); if (s) return s; }
  return null;
}

/** Fil d'Ariane (de la racine au nœud). */
export function ancetres(x, parCle) {
  const l = [];
  for (let y = x; y; y = y.parent ? parCle.get(y.parent) : null) l.unshift(y);
  return l;
}
