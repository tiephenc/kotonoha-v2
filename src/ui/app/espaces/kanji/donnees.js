// KOTONOHA 2 · Kanji : chargement des kanji des leçons (catalogue, synchrone) et des tracés KanjiVG (v1-kvg.json, vérifié par empreinte).
// Les tracés pèsent ~1,6 Mo : ils ne sont lus que lorsqu'un écran en a besoin, une seule fois par session ; un échec n'est pas mémorisé.
import { construireKanji, traitsKvg } from './logique.js';

export const EMPREINTE_KVG = '702b77589cbacc3b558eb18da7e8f7150f07345c29ed21d0a4975c5c0d6459c9';
export const MENTION_KVG = 'Tracés des kanji : projet KanjiVG, Ulrich Apel, licence CC BY-SA 3.0, repris sans modification.';
const ADRESSE_KVG = new URL('../../../../../donnees/catalogue-v1/v1-kvg.json', import.meta.url).href;
const hex = (b) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');

/** Kanji des leçons du catalogue (construit une fois par session). */
export function chargerKanji(ctx) {
  return (ctx._kanjiEsp ??= construireKanji(ctx.cat.lecons()));
}

/** Tracés KanjiVG : `{ traits(car) -> string[] }`. Refuse un fichier dont l'empreinte diffère. */
export function chargerTraces(ctx, f = globalThis.fetch) {
  if (ctx._kanjiKvg) return ctx._kanjiKvg;
  const p = (async () => {
    const r = await f(ADRESSE_KVG);
    if (!r.ok) throw new Error(`tracés indisponibles (HTTP ${r.status})`);
    const octets = await r.arrayBuffer();
    if (hex(await crypto.subtle.digest('SHA-256', octets)) !== EMPREINTE_KVG) throw new Error('tracés altérés (empreinte différente)');
    const valeur = JSON.parse(new TextDecoder().decode(octets)).valeur;
    return { nb: Object.keys(valeur).length, traits: (car) => traitsKvg(valeur[car]) };
  })();
  ctx._kanjiKvg = p;
  p.catch(() => { if (ctx._kanjiKvg === p) ctx._kanjiKvg = null; });
  return p;
}
