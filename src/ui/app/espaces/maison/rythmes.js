// KOTONOHA 2 · les rythmes de la radio de la maison, un par style (fonctions pures, testées) : ce que joue la batterie (ou les
// taiko) à chaque double croche d'une mesure de seize pas. Le séquenceur (radio.js) les joue ; les instruments sont synthétisés.
//   rock : grosse caisse et caisse claire droites, charleston en croches, cymbale au début des phrases, roulement de toms ;
//   blues : shuffle (le swing du disque fait le ternaire), ride, caisse claire sur 2 et 4 ;
//   reggae : « one drop » (grosse caisse et rim sur le troisième temps seulement), charleston en croches ;
//   rap : boom-bap appuyé, caisse claire doublée d'un clap, charleston en doubles croches avec ses roulements ;
//   pop : quatre temps, claps sur 2 et 4, charleston ouvert à contretemps ;
//   techno : grosse caisse à chaque temps, charleston fermé en doubles croches et ouvert à contretemps, clap sec, rim qui syncope ;
//   matsuri : le grand taiko, le petit shime-daiko qui court, et le kane (petit gong) à contretemps ;
//   sanctuaire : un battement de cœur de taiko, très loin, une mesure sur deux.

/** @typedef {{inst: string, pas: number, vel: number}} Coup */

/** @returns {Coup[]} */
export function rythme(m, style) {
  const out = [], coup = (inst, pas, vel) => out.push({ inst, pas, vel }), fin = m % 4 === 3;
  switch (style) {
    case 'rock':
      for (const p of fin ? [0, 6, 8] : [0, 6, 8, 10]) coup('kick', p, p === 0 ? 1 : 0.85);
      coup('caisse', 4, 1); if (!fin) coup('caisse', 12, 1);
      for (let p = 0; p < (fin ? 12 : 16); p += 2) coup('hat', p, p % 4 ? 0.45 : 0.7);
      if (m % 8 === 0) coup('crash', 0, 0.8);
      if (fin) for (const [p, v] of [[12, 0.9], [13, 0.7], [14, 0.9], [15, 1]]) coup('tom', p, v);
      return out;
    case 'blues':
      coup('kick', 0, 0.9); coup('kick', 8, 0.75); if (m % 2) coup('kick', 11, 0.5);
      coup('caisse', 4, 0.85); coup('caisse', 12, 0.85);
      for (let p = 0; p < 16; p += 2) coup('ride', p, p % 4 ? 0.35 : 0.55);
      for (const p of [3, 7, 11, 15]) coup('ride', p, 0.3); // la croche « traînée » du shuffle
      if (fin) coup('caisse', 14, 0.5);
      return out;
    case 'reggae':
      coup('kick', 8, 1); coup('rim', 8, 0.9);
      for (let p = 0; p < 16; p += 2) coup(p % 4 === 2 ? 'ouvert' : 'hat', p, p % 4 === 2 ? 0.3 : 0.38);
      if (fin) { coup('rim', 14, 0.6); coup('rim', 15, 0.7); }
      return out;
    case 'rap':
      for (const p of fin ? [0, 3, 10, 11] : [0, 3, 10]) coup('kick', p, p === 0 ? 1 : 0.8);
      coup('caisse', 4, 1); coup('caisse', 12, 1); coup('clap', 4, 0.7); coup('clap', 12, 0.7);
      for (let p = 0; p < 16; p++) if (p % 2 === 0 || (fin && p >= 13)) coup('hat', p, p % 4 === 0 ? 0.55 : p % 2 ? 0.28 : 0.38);
      return out;
    case 'pop':
      for (const p of [0, 4, 8, 12]) coup('kick', p, 1);
      coup('clap', 4, 0.85); coup('clap', 12, 0.85);
      for (let p = 0; p < 16; p++) if (p % 4 === 2) coup('ouvert', p, 0.32); else if (p % 2) coup('hat', p, 0.2);
      if (m % 8 === 0) coup('crash', 0, 0.6);
      if (fin) for (const p of [13, 14, 15]) coup('clap', p, 0.45);
      return out;
    case 'techno':
      for (const p of [0, 4, 8, 12]) coup('kick', p, 1);
      for (let p = 0; p < 16; p++) if (p % 4 === 2) coup('ouvert', p, 0.4); else if (p % 4) coup('hat', p, p % 2 ? 0.24 : 0.32);
      coup('clap', 4, 0.55); coup('clap', 12, 0.55);
      for (const p of m % 2 ? [3, 7, 14] : [6, 11]) coup('rim', p, 0.32);
      if (m % 16 === 0) coup('crash', 0, 0.5);
      return out;
    case 'matsuri':
      for (const p of fin ? [0, 3, 6, 8, 10, 12, 14] : [0, 6, 8]) coup('taiko', p, p === 0 ? 1 : 0.8);
      for (let p = 0; p < 16; p++) if (p % 2 === 0 || p % 4 === 3) coup('shime', p, p % 4 === 0 ? 0.8 : 0.45);
      for (const p of [2, 6, 10, 14]) coup('kane', p, 0.5);
      return out;
    case 'sanctuaire':
      if (m % 2 === 0) { coup('taiko', 0, 0.55); coup('taiko', 3, 0.35); }
      return out;
    default:
      return out;
  }
}

/** Styles dont le séquenceur suit un motif d'accompagnement propre (radio.js). */
export const STYLES = Object.freeze(['rock', 'blues', 'reggae', 'rap', 'pop', 'techno', 'matsuri', 'sanctuaire', 'prelude', 'nocturne']);

/**
 * La musique qui va avec un lieu et un moment, quand la radio choisit d'elle-même.
 * @param {string} lieu @param {string} moment 'matin' | 'jour' | 'soir' | 'nuit' @param {string} [saison]
 */
export function musiquePour(lieu, moment = 'jour', saison = 'ete') {
  const nuit = moment === 'nuit', soir = moment === 'soir';
  switch (lieu) {
    case 'salon': return nuit ? 'pluie' : soir ? 'crepuscule' : moment === 'matin' ? 'kyoto' : 'the';
    case 'chambre': return nuit ? 'grenier' : soir ? 'nocturne' : 'the';
    case 'jardin': return nuit ? 'sentier' : soir ? 'crepuscule' : 'kyoto';
    case 'toit': return nuit ? 'neons' : soir ? 'shibuya' : 'confettis';
    case 'rue': return nuit ? 'shibuya' : soir ? 'blues' : 'confettis';
    case 'cinema': return 'nocturne';
    case 'bibliotheque': return 'prelude';
    case 'musee': return nuit || soir ? 'nocturne' : 'prelude';
    case 'gare': return 'blues';
    case 'aeroport': return 'cote';
    case 'club': return 'club';
    case 'foret': case 'onsen': return 'sanctuaire';
    case 'port': return nuit ? 'blues' : 'port';
    case 'escale': return saison === 'ete' && !nuit ? 'matsuri' : nuit ? 'sentier' : 'kyoto';
    default: return 'the';
  }
}
