// KOTONOHA 2 · calcul de l'éphéméride : jours fériés japonais, équinoxes, coutumes, périodes solaires. Domaine pur : aucune horloge,
// aucun DOM ; les dates sont des chaînes « AAAA-MM-JJ » et le jour de la semaine se calcule en UTC (indépendant du fuseau de l'appareil).
// Règles reprises de la V1 (app/culture.js) : loi sur les jours fériés nationaux (国民の祝日に関する法律), telle que présentée par le
// Cabinet Office ; équinoxes publiées par l'Observatoire astronomique national. Les données sont dans culture-donnees.js.
import { META, FERIES, NOM_FERIE_NATIONAL, EQUINOXES_PUBLIEES, COUTUMES, PLEINES_LUNES, PLEINE_LUNE, SOURCES, SEKKI, JALONS } from './culture-donnees.js';

const pad = (n) => String(n).padStart(2, '0');
export const cle = (y, m, d) => `${y}-${pad(m)}-${pad(d)}`;
const utc = (k) => { const [y, m, d] = k.split('-').map(Number); return Date.UTC(y, m - 1, d); };
const depuisUtc = (t) => { const x = new Date(t); return cle(x.getUTCFullYear(), x.getUTCMonth() + 1, x.getUTCDate()); };
/** Jour de la semaine d'une date « AAAA-MM-JJ » : 0 = dimanche. */
export const jourSemaine = (k) => new Date(utc(k)).getUTCDay();
export const ajouterJours = (k, n) => depuisUtc(utc(k) + n * 864e5);
/** Nombre de jours de `a` à `b` (positif si `b` est plus tard). */
export const ecartJours = (a, b) => Math.round((utc(b) - utc(a)) / 864e5);
/** Date locale d'un horodatage (ms), « AAAA-MM-JJ ». */
export const cleLocale = (ms) => { const x = new Date(ms); return cle(x.getFullYear(), x.getMonth() + 1, x.getDate()); };

/** Jour du mois du n-ième lundi (n = 1, 2, 3…). */
export const nièmeLundi = (y, m, n) => { const premier = jourSemaine(cle(y, m, 1)); return 1 + ((8 - premier) % 7) + (n - 1) * 7; };

/**
 * Équinoxe de l'année : [mois, jour]. Date PUBLIÉE par l'Observatoire quand elle figure dans EQUINOXES_PUBLIEES ; sinon formule de
 * l'Observatoire, valable de 1980 à 2099 (vérifiée contre les dates publiées dans les tests).
 * @param {number} y @param {'printemps'|'automne'} saison
 */
export function equinoxe(y, saison) {
  const p = EQUINOXES_PUBLIEES[y];
  if (p) { const s = p[saison === 'printemps' ? 0 : 1]; return [Number(s.slice(0, 2)), Number(s.slice(3))]; }
  const t = 0.242194 * (y - 1980) - Math.floor((y - 1980) / 4);
  return saison === 'printemps' ? [3, Math.floor(20.8431 + t)] : [9, Math.floor(23.2488 + t)];
}
export const equinoxePubliee = (y, saison) => !!EQUINOXES_PUBLIEES[y] && (saison === 'printemps' || saison === 'automne');

/** 2020 et 2021 : jours fériés déplacés pour les Jeux olympiques de Tokyo ([mois, jour]). */
const OLYMPIQUES = { 2020: { '海': [7, 23], 'スポーツ': [7, 24], '山': [8, 10] }, 2021: { '海': [7, 22], 'スポーツ': [7, 23], '山': [8, 8] } };
export const anneeCalculable = (y) => Number.isInteger(y) && y >= META.premiereAnneeCalcul && y <= META.derniereAnneeCalcul;

/**
 * Jours fériés d'une année (2020-2099) : Map « AAAA-MM-JJ » → { j, f, t: 'shuku', src, genre }.
 * Reports : 振替休日 (un férié tombant un dimanche est reporté au premier jour suivant non férié) et 国民の休日 (jour ordinaire pris entre
 * deux fériés). 2020 et 2021 : 海の日, スポーツの日 et 山の日 déplacés pour les Jeux olympiques de Tokyo.
 * @returns {Map<string, {j: string, f: string, t: 'shuku', src: readonly string[], genre: string}>}
 */
export function joursFeries(y) {
  if (!anneeCalculable(y)) return new Map();
  const H = new Map();
  const ajouter = (k, j, f, genre) => H.set(k, { j, f, t: 'shuku', src: SOURCES.cao, genre });
  const jo = OLYMPIQUES[y] || null;
  for (const f of FERIES) {
    let m = f.m, d = f.d;
    if (f.equinoxe) [m, d] = equinoxe(y, f.equinoxe);
    else if (d && typeof d === 'object') d = nièmeLundi(y, m, d.lundi);
    const nom = jo && Object.keys(jo).find((n) => f.j.startsWith(n));
    if (nom) [m, d] = jo[nom];
    ajouter(cle(y, m, d), f.j, f.f, 'ferie');
  }
  // 国民の休日 : un jour ordinaire pris entre deux jours fériés (et qui n'est pas un dimanche) devient chômé.
  for (const k of [...H.keys()]) {
    const k1 = ajouterJours(k, 1), k2 = ajouterJours(k, 2);
    if (!H.has(k1) && H.has(k2) && jourSemaine(k1) !== 0) ajouter(k1, NOM_FERIE_NATIONAL.kokumin.j, NOM_FERIE_NATIONAL.kokumin.f, 'kokumin');
  }
  // 振替休日 : un férié tombant un dimanche est reporté au premier jour suivant non férié.
  for (const k of [...H.keys()].sort()) {
    if (jourSemaine(k) !== 0) continue;
    let n = k; do { n = ajouterJours(n, 1); } while (H.has(n));
    ajouter(n, NOM_FERIE_NATIONAL.furikae.j, NOM_FERIE_NATIONAL.furikae.f, 'furikae');
  }
  return H;
}

/**
 * Coutumes et fêtes de l'année (年中行事). Une coutume à date mobile (`annees`) est omise hors de ses années relues, et la pleine lune de
 * mi-automne hors de sa table : voir `lacunes(y)`.
 * @returns {{k: string, j: string, f: string, t: 'gyoji', src: readonly string[]}[]}
 */
export function coutumes(y) {
  const sortie = COUTUMES.filter((c) => !c.annees || (y >= c.annees[0] && y <= c.annees[1]))
    .map((c) => ({ k: `${y}-${c.d}`, j: c.j, f: c.f, t: 'gyoji', src: SOURCES.wiki(c.wiki) }));
  if (PLEINES_LUNES[y]) sortie.push({ k: `${y}-${PLEINES_LUNES[y]}`, j: PLEINE_LUNE.j, f: PLEINE_LUNE.f, t: 'gyoji', src: SOURCES.nao });
  return sortie;
}
/** Entrées à date mobile que les données ne couvrent pas pour cette année (pour le dire honnêtement à l'écran). */
export function lacunes(y) {
  const l = [];
  for (const c of COUTUMES) if (c.annees && (y < c.annees[0] || y > c.annees[1])) l.push(c.j);
  if (!PLEINES_LUNES[y]) l.push(PLEINE_LUNE.j);
  return l;
}

/** Évènements d'une année, triés : jours fériés puis coutumes. */
export function evenementsAnnee(y) {
  const out = [];
  joursFeries(y).forEach((v, k) => out.push({ k, ...v }));
  for (const c of coutumes(y)) out.push(c);
  return out.sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : (a.t === 'shuku' ? -1 : 1) - (b.t === 'shuku' ? -1 : 1)));
}
/** Évènements entre deux dates incluses (« AAAA-MM-JJ »). */
export function evenementsEntre(de, a) {
  const y0 = Number(de.slice(0, 4)), y1 = Number(a.slice(0, 4)), out = [];
  for (let y = y0; y <= y1; y++) for (const e of evenementsAnnee(y)) if (e.k >= de && e.k <= a) out.push(e);
  return out;
}
/** Évènements à venir à partir de `de` (inclus) sur `jours` jours. */
export const evenementsAPartir = (de, jours) => evenementsEntre(de, ajouterJours(de, jours));

/** Périodes solaires d'une année, avec date (équinoxes calculées) : { k, j, r, fr, saison }[] triées. */
export function sekkiAnnee(y) {
  return SEKKI.map((s) => {
    let d = s.d;
    if (s.equinoxe) { const [m, jj] = equinoxe(y, s.equinoxe); d = `${pad(m)}-${pad(jj)}`; }
    return { k: `${y}-${d}`, j: s.j, r: s.r, fr: s.fr, saison: s.saison, calculee: !!s.equinoxe, publiee: !!s.equinoxe && equinoxePubliee(y, s.equinoxe) };
  }).sort((a, b) => (a.k < b.k ? -1 : 1));
}
/** Période solaire en cours à une date, et la suivante. */
export function sekkiDu(k) {
  const y = Number(k.slice(0, 4));
  const liste = [...sekkiAnnee(y - 1), ...sekkiAnnee(y), ...sekkiAnnee(y + 1)];
  let i = -1; for (let n = 0; n < liste.length; n++) if (liste[n].k <= k) i = n;
  return { actuelle: liste[i], suivante: liste[i + 1], joursEcoules: ecartJours(liste[i].k, k), joursRestants: ecartJours(k, liste[i + 1].k) };
}

/** Jalons historiques ayant lieu ce jour (« MM-JJ »), du plus ancien au plus récent. */
export const jalonsDu = (k) => JALONS.filter((j) => j.d === k.slice(5)).sort((a, b) => a.an - b.an);

/** Année de l'ère Reiwa (令和), depuis le 1er mai 2019 ; null avant. 令和元年 = 2019. */
export function reiwa(k) {
  if (k < '2019-05-01') return null;
  const n = Number(k.slice(0, 4)) - 2018;
  return { n, texte: n === 1 ? '令和元年' : `令和${n}年` };
}

export const SEMAINE_JA = Object.freeze(['日', '月', '火', '水', '木', '金', '土']);
export const SEMAINE_FR = Object.freeze(['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi']);
export const MOIS_FR = Object.freeze(['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre']);

/** La semaine (lundi → dimanche) qui contient la date, avec les évènements de chaque jour. */
export function semaineDe(k) {
  const dow = jourSemaine(k), lundi = ajouterJours(k, dow === 0 ? -6 : 1 - dow);
  const evts = evenementsEntre(lundi, ajouterJours(lundi, 6));
  return Array.from({ length: 7 }, (_, i) => { const d = ajouterJours(lundi, i); return { k: d, dow: jourSemaine(d), evts: evts.filter((e) => e.k === d), jalons: jalonsDu(d) }; });
}
