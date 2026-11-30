// KOTONOHA 2 · atelier : données de comparaison chargées à la demande. L'atelier n'est pas déclaré « catalogue: true » ; il lit lui-même,
// avec vérification d'empreinte (MANIFESTE de core/catalogue.js), les seuls fichiers dont il a besoin : unités, grammaire, exemples
// (modèles de comparaison : exemples des leçons qui enseignent les points visés), vocabulaire et kanji (dictionnaire de vérification).
import { MANIFESTE } from '../../../../core/catalogue.js';
import { chargerDico } from '../../lecture-dico.js';

const BASE = new URL('../../../../../donnees/catalogue-v1/', import.meta.url).href;
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

async function lireVerifie(nom, f = globalThis.fetch) {
  const r = await f(new URL(nom, BASE).href);
  if (!r.ok) throw new Error(`${nom} indisponible (${r.status})`);
  const texte = await r.text();
  if (hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(texte))) !== MANIFESTE[nom]) throw new Error(`${nom} altéré (empreinte différente)`);
  return JSON.parse(texte);
}

let promesse = null;
/** Unités, grammaire et exemples du corpus V1 (vérifiés). Une seule lecture par session. */
export function chargerBase(f) {
  if (!promesse) {
    promesse = Promise.all(['v1-unites.json', 'v1-grammaire.json', 'v1-exemples.json'].map((n) => lireVerifie(n, f)))
      .then(([unites, grammaire, exemples]) => ({ unites, grammaire, exemples }));
    promesse.catch(() => { promesse = null; });
  }
  return promesse;
}

/**
 * Dictionnaire intégré pour la vérification des textes écrits : vocabulaire et kanji des leçons V1 + JMdict (mêmes fichiers vérifiés
 * que dans Lire). `chargerDico` attend un contexte offrant `cat.lecons()` : on lui en fournit un construit à partir des fichiers lus.
 */
export function chargerDicoAtelier(f) {
  const ctx = globalThis.__kxAtelierDico ??= {};
  if (!ctx._pret) {
    ctx._pret = (async () => {
      const [voc, kan] = await Promise.all(['v1-vocabulaire.json', 'v1-kanji.json'].map((n) => lireVerifie(n, f)));
      const par = new Map();
      const lecon = (u) => { const k = Number(u); if (!par.has(k)) par.set(k, { numero: k, vocabulaire: [], kanji: [] }); return par.get(k); };
      for (const x of voc) lecon(x.unite).vocabulaire.push({ mot: x.valeur[0], lecture: x.valeur[1], sens: x.valeur[2] });
      for (const x of kan) lecon(x.unite).kanji.push({ caractere: x.valeur[0], sens: x.valeur[1], on: x.valeur[2], kun: x.valeur[3] });
      const faux = { cat: { lecons: () => [...par.values()] }, journal: null, _dico: null };
      return chargerDico(faux, f);
    })();
    ctx._pret.catch(() => { ctx._pret = null; });
  }
  return ctx._pret;
}
