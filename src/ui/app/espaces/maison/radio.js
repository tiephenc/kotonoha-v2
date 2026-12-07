// KOTONOHA 2 · la radio de la maison : vingt morceaux originaux (dont trois pour les jeux de la maison) joués par un petit studio Web Audio (aucun fichier) —
// quatre lofi, la boîte de nuit (techno), trois ballades mélancoliques (piano égrené, cordes, boîte à musique, violon),
// la musique du sanctuaire (shakuhachi, koto, chœur, cloche du temple, grande réverbération), une fête d'été (taiko, shime,
// kane, shamisen, flûte), du rock, du blues, du reggae, un instrumental de rap, de la pop, un prélude et un nocturne.
// Les rythmes de chaque style sont dans rythmes.js ; musiquePour() choisit la musique d'un lieu et d'un moment.
//   Piano électrique (synthèse FM, attaque « tine », accords égrenés et anticipés), basse ronde, batterie boom-bap swinguée et
//   humanisée (grosse caisse, caisse claire, notes fantômes, charleston), nappe, mélodie (flûte, vibraphone ou koto) avec écho
//   pointé ; le tout passe par la chaîne du studio (saturation de bande, pleurage, filtre, réverbération, vinyle) avec un
//   « pompage » des accords sur la grosse caisse. Forme : intro (4 mesures, étouffée) → A (8) → B (8, mélodie) → pause (4) → A…
// Les fonctions pures (forme, mélodie, batterie) sont exportées pour les tests ; le son ne démarre que sur un geste.
import { creerStudio, courbe } from '../detente/studio.js';
import { rythme, STYLES } from './rythmes.js';

const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);

/** Les disques. `accords` : [basse, [voix]] en notes MIDI, un par mesure, en boucle de quatre ; `gamme` : classes de hauteur. */
export const DISQUES = Object.freeze({
  the: Object.freeze({ nom: 'Thé du soir', desc: 'Piano électrique, flûte et vinyle : la bouilloire qui chante, la nuit qui tombe.', tempo: 74, swing: 0.18, graine: 11,
    accords: [[38, [53, 57, 60, 64]], [43, [53, 59, 64, 69]], [36, [52, 55, 59, 62]], [45, [55, 59, 60, 64]]], gamme: [0, 2, 4, 7, 9], melodie: 'flute', pluie: false, nappe: false }),
  pluie: Object.freeze({ nom: 'Pluie sur le shōji', desc: 'Accords doux, flûte lointaine, et la pluie qui tambourine sur le papier.', tempo: 70, swing: 0.14, graine: 23,
    accords: [[41, [52, 57, 60, 67]], [40, [50, 55, 59, 64]], [38, [48, 53, 57, 64]], [36, [47, 52, 55, 62]]], gamme: [0, 2, 4, 7, 9], melodie: 'vibra', pluie: true, nappe: false }),
  neons: Object.freeze({ nom: 'Néons de Shibuya', desc: 'Do mineur, nappe de synthé, vibraphone : la ville vue du toit, tard le soir.', tempo: 82, swing: 0.2, graine: 37,
    accords: [[36, [51, 55, 58, 62]], [44, [55, 60, 63, 70]], [41, [56, 60, 63, 67]], [43, [53, 56, 59, 62]]], gamme: [0, 3, 5, 7, 10], melodie: 'vibra', pluie: false, nappe: true }),
  kyoto: Object.freeze({ nom: 'Matin à Kyoto', desc: 'Mi bémol majeur, koto pincé : un jardin de mousse, le gravier ratissé, le premier thé.', tempo: 78, swing: 0.16, graine: 53,
    accords: [[39, [55, 58, 62, 65]], [36, [51, 55, 58, 62]], [44, [55, 58, 60, 63]], [46, [56, 60, 63, 65]]], gamme: [3, 5, 7, 10, 0], melodie: 'koto', pluie: false, nappe: false }),
  crepuscule: Object.freeze({ nom: 'Crépuscule au village', desc: 'La mineur, piano égrené et cordes, un violon : le soleil bas sur les rizières, la journée qui s’achève.', tempo: 66, swing: 0, graine: 89, gain: 3.4, style: 'ballade',
    accords: [[45, [57, 60, 64, 69]], [41, [57, 60, 65, 69]], [43, [55, 59, 62, 67]], [40, [56, 59, 64, 68]]], gamme: [9, 0, 2, 4, 7], melodie: 'violon', pluie: false, nappe: true }),
  grenier: Object.freeze({ nom: 'La boîte à musique du grenier', desc: 'Mi mineur, une boîte à musique un peu fatiguée et le piano : un souvenir qu’on ne retrouve pas tout à fait.', tempo: 60, swing: 0, graine: 97, gain: 3.4, style: 'ballade',
    accords: [[40, [52, 55, 59, 64]], [36, [52, 55, 60, 64]], [45, [52, 57, 60, 64]], [47, [51, 54, 59, 63]]], gamme: [4, 7, 9, 11, 2], melodie: 'boite', pluie: false, nappe: false }),
  sentier: Object.freeze({ nom: 'Le sentier du sanctuaire', desc: 'Ré mineur, cordes et piano, un violon qui chante bas : les marches de pierre, les lanternes, la forêt qui se tait.', tempo: 70, swing: 0, graine: 103, gain: 3.4, style: 'ballade',
    accords: [[38, [50, 53, 57, 62]], [46, [50, 53, 58, 62]], [43, [50, 55, 58, 62]], [45, [49, 52, 57, 61]]], gamme: [2, 5, 7, 9, 0], melodie: 'violon', pluie: false, nappe: true }),
  sanctuaire: Object.freeze({ nom: 'Le sanctuaire sous les cèdres', desc: 'Ré, gamme in : shakuhachi, koto, chœur lointain, la cloche du temple et un taiko comme un cœur qui bat. La pièce la plus travaillée de la radio.', tempo: 60, swing: 0, graine: 113, gain: 3.1, style: 'sanctuaire', reverbe: 1,
    accords: [[38, [50, 57, 62, 67]], [34, [50, 53, 58, 62]], [43, [50, 55, 58, 62]], [39, [51, 55, 58, 63]]], gamme: [2, 3, 7, 9, 10], melodie: 'shakuhachi', pluie: false, nappe: true }),
  matsuri: Object.freeze({ nom: 'Fête d’été au sanctuaire', desc: 'Ré, gamme yo : grand taiko, shime-daiko, kane, shamisen et flûte shinobue. Les lampions, les stands, la foule en yukata.', tempo: 116, swing: 0.06, graine: 127, style: 'matsuri', reverbe: 0.3,
    accords: [[38, [50, 57, 62, 64]], [43, [50, 55, 59, 62]], [45, [52, 57, 59, 64]], [40, [52, 55, 59, 64]]], gamme: [2, 4, 7, 9, 11], melodie: 'shinobue', pluie: false, nappe: false }),
  cote: Object.freeze({ nom: 'Route du cap (rock)', desc: 'Mi mineur, 132 : guitares saturées, basse aux croches, batterie droite. Les fenêtres ouvertes sur la route de la mer.', tempo: 132, swing: 0, graine: 131, style: 'rock',
    accords: [[40, [52, 59, 64, 67]], [36, [48, 55, 60, 64]], [38, [50, 57, 62, 66]], [45, [52, 57, 60, 64]]], gamme: [4, 7, 9, 11, 2], melodie: 'guitare', pluie: false, nappe: false }),
  blues: Object.freeze({ nom: 'Blues du dernier train', desc: 'La, shuffle à 84 : orgue, piano, contrebasse qui marche, guitare qui pleure un peu. Le quai désert après minuit.', tempo: 84, swing: 0.33, graine: 137, style: 'blues',
    accords: [[45, [52, 55, 57, 61]], [50, [50, 54, 57, 60]], [45, [52, 55, 57, 61]], [40, [50, 52, 56, 59]]], gamme: [9, 0, 2, 3, 4, 7], melodie: 'guitare', pluie: false, nappe: false }),
  port: Object.freeze({ nom: 'Soleil sur le port (reggae)', desc: 'Sol majeur, « one drop » à 76 : skank d’orgue et de piano à contretemps, basse ronde, mélodica. Les bateaux qui dansent au soleil.', tempo: 76, swing: 0.1, graine: 139, style: 'reggae',
    accords: [[43, [55, 59, 62, 67]], [36, [55, 60, 64, 67]], [38, [54, 57, 62, 66]], [36, [55, 60, 64, 67]]], gamme: [7, 9, 11, 2, 4], melodie: 'melodica', pluie: false, nappe: false }),
  shibuya: Object.freeze({ nom: 'Rimes de Shibuya (instrumental rap)', desc: 'Do mineur, boom-bap à 88 : boucle de piano sombre, basse 808 qui glisse, clochettes. La ville la nuit, une capuche, des écouteurs.', tempo: 88, swing: 0.12, graine: 149, style: 'rap',
    accords: [[36, [48, 51, 55, 62]], [32, [48, 51, 56, 60]], [29, [48, 53, 56, 60]], [31, [47, 50, 55, 59]]], gamme: [0, 3, 5, 7, 10], melodie: 'cloche', pluie: false, nappe: true }),
  confettis: Object.freeze({ nom: 'Néons et confettis (pop)', desc: 'Do majeur, 118 : arpèges de synthé, nappe, claps, et une mélodie qu’on fredonne. Le quartier un samedi après-midi.', tempo: 118, swing: 0, graine: 151, style: 'pop',
    accords: [[36, [55, 60, 64, 67]], [43, [55, 59, 62, 67]], [45, [57, 60, 64, 69]], [41, [57, 60, 65, 69]]], gamme: [0, 2, 4, 7, 9], melodie: 'synth', pluie: false, nappe: true }),
  prelude: Object.freeze({ nom: 'Prélude en arpèges', desc: 'Do majeur : le piano égrène ses accords en doubles croches, les cordes entrent, un violon chante. Une bibliothèque au petit matin.', tempo: 66, swing: 0, graine: 157, gain: 4.8, style: 'prelude', reverbe: 0.45,
    accords: [[36, [52, 55, 60, 64]], [38, [53, 57, 62, 65]], [35, [50, 55, 62, 65]], [36, [52, 55, 60, 64]]], gamme: [0, 2, 4, 5, 7, 9, 11], melodie: 'violon', pluie: false, nappe: true }),
  nocturne: Object.freeze({ nom: 'Nocturne pour une chambre', desc: 'Mi bémol majeur : piano seul, la main gauche qui ondule, la main droite qui hésite. La lampe de chevet, tard.', tempo: 62, swing: 0, graine: 163, gain: 5.2, style: 'nocturne', reverbe: 0.4,
    accords: [[39, [55, 58, 63, 67]], [36, [55, 60, 63, 67]], [44, [56, 60, 63, 68]], [46, [58, 62, 65, 70]]], gamme: [3, 5, 7, 10, 0], melodie: 'piano', pluie: false, nappe: false }),
  club: Object.freeze({ nom: 'Nuit au club (techno)', desc: 'La mineur, 130 : grosse caisse à chaque temps, basse qui roule, ligne acide qui s’ouvre peu à peu, accords stab. La piste s’allume, la boule à facettes tourne.', tempo: 130, swing: 0, graine: 71, style: 'techno',
    accords: [[45, [57, 60, 64, 67]], [41, [57, 60, 65, 69]], [48, [55, 60, 64, 67]], [43, [55, 59, 62, 67]]], gamme: [0, 2, 4, 7, 9], melodie: 'vibra', pluie: false, nappe: true }),
  // les musiques des jeux de la maison (elles jouent pendant la partie, puis la radio reprend)
  enquete: Object.freeze({ nom: 'Les lanternes disparues (enquête)', desc: 'Ré mineur, lofi feutré à 72 : vibraphone, nappe, contrebasse. Un carnet ouvert, des indices, la nuit du quartier.', tempo: 72, swing: 0.16, graine: 167,
    accords: [[38, [53, 57, 60, 64]], [46, [53, 57, 62, 65]], [43, [53, 58, 62, 65]], [45, [55, 57, 61, 64]]], gamme: [2, 5, 7, 9, 0], melodie: 'vibra', pluie: false, nappe: true }),
  quiz: Object.freeze({ nom: 'Le plateau du samedi (quiz)', desc: 'Fa majeur, 124 : synthé pincé, claps et nappe, l’entrain d’un jeu télévisé.', tempo: 124, swing: 0, graine: 173, style: 'pop',
    accords: [[41, [57, 60, 65, 69]], [38, [57, 60, 62, 65]], [46, [58, 62, 65, 70]], [48, [55, 60, 64, 67]]], gamme: [5, 7, 9, 0, 2], melodie: 'synth', pluie: false, nappe: true }),
  kingyo: Object.freeze({ nom: 'Le stand des poissons rouges (kingyo)', desc: 'Sol, gamme yo, 104 : shime-daiko, kane et shinobue, un soir de fête au bord du bac.', tempo: 104, swing: 0.06, graine: 179, style: 'matsuri', reverbe: 0.3,
    accords: [[43, [55, 62, 67, 69]], [48, [55, 60, 64, 67]], [50, [57, 62, 64, 69]], [45, [57, 60, 64, 69]]], gamme: [7, 9, 11, 2, 4], melodie: 'shinobue', pluie: false, nappe: false }),
});
export const DISQUE_PAR_DEFAUT = 'the';
/** La musique est un fond : à volume plein, elle reste sous les voix, les effets et les ambiances. */
export const FOND = 0.4;

/** Réglages de chaque section : instruments présents et ouverture du filtre (Hz). */
export const SECTIONS = Object.freeze({
  intro: { batterie: false, basse: false, melodie: false, filtre: 1500 },
  a: { batterie: true, basse: true, melodie: false, filtre: 4200 },
  b: { batterie: true, basse: true, melodie: true, filtre: 6000 },
  pause: { batterie: false, basse: true, melodie: false, filtre: 1100 },
});
/** Section de la mesure `m` (comptée depuis le début du disque) : intro 4, puis A 8, B 8, pause 4 en boucle. */
export function section(m) {
  if (m < 4) return 'intro';
  const k = (m - 4) % 20;
  return k < 8 ? 'a' : k < 16 ? 'b' : 'pause';
}
/** Numéro du passage dans la boucle A-B-pause (pour varier la mélodie d'un tour à l'autre). */
export const tour = (m) => (m < 4 ? 0 : Math.floor((m - 4) / 20));

/** Générateur pseudo-aléatoire reproductible (mulberry32). */
export function alea(graine) {
  let a = graine >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

const RYTHMES = [ // phrases de deux mesures : [pas (double croche), durée]
  [[0, 3], [3, 3], [6, 2], [8, 6], [16, 2], [18, 2], [20, 4], [26, 6]],
  [[2, 2], [4, 4], [10, 2], [12, 4], [18, 3], [22, 2], [24, 8]],
  [[0, 6], [6, 2], [8, 2], [10, 6], [20, 2], [22, 2], [24, 2], [26, 6]],
  [[4, 2], [6, 2], [8, 8], [19, 3], [22, 2], [24, 8]],
];
const BAS = 65, HAUT = 84;

/**
 * Mélodie de huit mesures (section B) : une phrase, sa reprise variée, une réponse, puis la phrase qui se pose sur la basse.
 * @returns {{pas: number, dur: number, midi: number, vel: number}[]} `pas` de 0 à 127 (double croches depuis le début de B)
 */
export function melodie(id, n = 0) {
  const d = DISQUES[id] ?? DISQUES[DISQUE_PAR_DEFAUT], r = alea(d.graine * 977 + n * 131);
  const notes = []; for (let m = BAS; m <= HAUT; m++) if (d.gamme.includes(m % 12)) notes.push(m);
  const pcs = (mes) => { const [b, v] = d.accords[mes % 4]; return new Set([b % 12, ...v.map((x) => x % 12)]); };
  const proche = (i, ok) => { for (let e = 0; e < notes.length; e++) for (const j of [i - e, i + e]) if (j >= 0 && j < notes.length && ok(notes[j])) return j; return i; };
  let i = Math.floor(notes.length / 2);
  const phrase = (rythme, debut, memoire) => rythme.map(([p, dur], k) => {
    const mes = Math.floor((debut + p) / 16);
    if (memoire && k < memoire.length / 2) { i = notes.indexOf(memoire[k].midi); return { pas: debut + p, dur, midi: memoire[k].midi, vel: memoire[k].vel }; }
    if (p % 8 === 0) i = proche(i, (m) => pcs(mes).has(m % 12));
    else { const pas = [-2, -1, -1, 1, 1, 2][Math.floor(r() * 6)], centre = notes.length / 2; i = Math.max(0, Math.min(notes.length - 1, i + (i > centre + 3 && pas > 0 ? -pas : i < centre - 3 && pas < 0 ? -pas : pas))); }
    return { pas: debut + p, dur, midi: notes[i], vel: p % 8 === 0 ? 0.9 : 0.62 + r() * 0.2 };
  });
  const R = RYTHMES[Math.floor(r() * RYTHMES.length)], Q = RYTHMES[(RYTHMES.indexOf(R) + 1 + Math.floor(r() * 3)) % RYTHMES.length];
  const p1 = phrase(R, 0), p2 = phrase(R, 32, p1), p3 = phrase(Q, 64), p4 = phrase(R, 96, p1);
  const fin = p4[p4.length - 1], basse = d.accords[3][0] % 12;
  fin.midi = notes[proche(notes.indexOf(fin.midi), (m) => m % 12 === basse || pcs(3).has(m % 12))]; fin.dur = 128 - fin.pas;
  return [...p1, ...p2, ...p3, ...p4];
}

/**
 * Batterie d'une mesure : grosse caisse, caisse claire (2 et 4), notes fantômes, charleston en croches accentuées ; la
 * quatrième mesure de chaque groupe a sa petite relance. @returns {{inst: 'kick'|'caisse'|'hat'|'ouvert', pas: number, vel: number}[]}
 */
export function batterie(m) {
  const relance = m % 4 === 3, out = [];
  for (const [pas, vel] of relance ? [[0, 1], [7, 0.6], [10, 0.8], [14, 0.55]] : [[0, 1], [7, 0.55], [10, 0.85]]) out.push({ inst: 'kick', pas, vel });
  out.push({ inst: 'caisse', pas: 4, vel: 1 }, { inst: 'caisse', pas: 12, vel: 1 });
  if (m % 2) out.push({ inst: 'caisse', pas: 15, vel: 0.22 }); else out.push({ inst: 'caisse', pas: 9, vel: 0.18 });
  for (let p = 0; p < 16; p += 2) if (!(relance && p === 14)) out.push({ inst: 'hat', pas: p, vel: p % 4 ? 0.42 : 0.72 });
  if (relance) out.push({ inst: 'ouvert', pas: 14, vel: 0.5 });
  else if (m % 2) out.push({ inst: 'hat', pas: 11, vel: 0.22 });
  return out;
}

// ============================================================================================ moteur Web Audio

/**
 * La radio. `creerContexte` n'est appelé qu'au premier `lancer` (après un geste).
 * @returns {{ lancer(id?: string): boolean, arreter(): void, changer(id: string): void, joue(): boolean, disque(): string, volume(v: number): void, detruire(): void }}
 */
export function creerRadio({ creerContexte } = {}) {
  const fabrique = creerContexte ?? (() => { const C = globalThis.AudioContext || globalThis.webkitAudioContext; return C ? new C() : null; });
  let ac = null, st = null, bus = null, pompe = null, pluie = null, grande = null, minuteur = 0;
  const COURBE_ROCK = courbe(9), COURBE_BLUES = courbe(3.2), COURBE_808 = courbe(2.4);
  let niveau = 1, id = DISQUE_PAR_DEFAUT, prochainId = null, joue = false, detruit = false, mesure = 0, pas = 0, t0 = 0, mel = [], melTour = -1;

  function contexte() {
    if (detruit) return null;
    if (ac) { if (ac.state === 'suspended') ac.resume?.(); return ac; }
    ac = fabrique(); if (!ac) return null;
    st = creerStudio(ac, { volume: 0 });
    pompe = ac.createGain(); pompe.connect(st.entree); // accords, basse et nappe « pompent » sous la grosse caisse
    bus = { accords: ac.createGain(), basse: ac.createGain(), batterie: ac.createGain(), melodie: ac.createGain() };
    bus.accords.gain.value = 0.9; bus.basse.gain.value = 0.85; bus.batterie.gain.value = 0.8; bus.melodie.gain.value = 0.55;
    bus.accords.connect(pompe); bus.basse.connect(pompe); bus.batterie.connect(st.entree); bus.melodie.connect(st.entree);
    const env = (g, v) => { const e = ac.createGain(); e.gain.value = v; g.connect(e); e.connect(st.envoi); };
    env(bus.accords, 0.32); env(bus.batterie, 0.12); env(bus.melodie, 0.5);
    // écho pointé de la mélodie, assombri à chaque répétition
    const ret = ac.createDelay(2), fb = ac.createGain(), lp = ac.createBiquadFilter(), sortieEcho = ac.createGain();
    fb.gain.value = 0.34; lp.type = 'lowpass'; lp.frequency.value = 2200; sortieEcho.gain.value = 0.32;
    bus.melodie.connect(ret); ret.connect(lp); lp.connect(fb); fb.connect(ret); lp.connect(sortieEcho); sortieEcho.connect(st.entree); sortieEcho.connect(st.envoi);
    // la grande réverbération (sanctuaire, prélude, nocturne) : une salle de pierre, cinq secondes de queue
    grande = ac.createGain(); grande.gain.value = 0;
    const salleGrande = ac.createConvolver(), n = Math.floor(ac.sampleRate * 5), ir = ac.createBuffer(2, n, ac.sampleRate);
    for (let c = 0; c < 2; c++) { const x = ir.getChannelData(c); let lp2 = 0; for (let i = 0; i < n; i++) { const u = i / n; lp2 += (Math.random() * 2 - 1 - lp2) * (0.55 - u * 0.45); x[i] = lp2 * Math.pow(1 - u, 2.2) * (i < 600 ? i / 600 : 1); } }
    salleGrande.buffer = ir; grande.connect(salleGrande); salleGrande.connect(st.entree);
    for (const b of ['accords', 'melodie', 'batterie']) bus[b].connect(grande);

    return ac;
  }

  // ——— instruments ———
  const flotter = (o) => { st.flottement.connect(o.detune); o.onended = () => { try { st.flottement.disconnect(o.detune); } catch { /* déjà débranché */ } }; };
  const pan = (x, dest) => { if (!ac.createStereoPanner) return dest; const p = ac.createStereoPanner(); p.pan.value = x; p.connect(dest); return p; };

  /** Piano électrique : FM (porteuse et modulante au même rapport), « tine » aigu bref, décroissance longue. */
  function rhodes(m, t, dur, vel, dest) {
    const f = hz(m), car = ac.createOscillator(), mod = ac.createOscillator(), mg = ac.createGain(), tine = ac.createOscillator(), tg = ac.createGain(), g = ac.createGain();
    car.frequency.value = f; mod.frequency.value = f; tine.frequency.value = f * 7.03;
    mg.gain.setValueAtTime(f * (1.4 + vel), t); mg.gain.exponentialRampToValueAtTime(f * 0.25, t + 0.9);
    tg.gain.setValueAtTime(0.0001, t); tg.gain.linearRampToValueAtTime(0.022 * vel, t + 0.002); tg.gain.exponentialRampToValueAtTime(0.0001, t + 0.09);
    const a = 0.075 * vel, fin = t + dur;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a, t + 0.006); g.gain.exponentialRampToValueAtTime(a * 0.35, t + Math.min(dur, 1.6));
    g.gain.setValueAtTime(a * 0.35, fin); g.gain.exponentialRampToValueAtTime(0.0001, fin + 0.45);
    mod.connect(mg); mg.connect(car.frequency); car.connect(g); tine.connect(tg); tg.connect(g); g.connect(pan((m % 7) / 7 - 0.4, dest));
    for (const o of [car, mod, tine]) { flotter(o); o.start(t); o.stop(fin + 0.5); }
  }
  /** Piano : partiels qui s'éteignent d'autant plus vite qu'ils sont aigus, un petit coup de marteau. */
  function piano(m, t, dur, vel, dest = bus.accords) {
    const f = hz(m), g = ac.createGain(), fin = t + dur, a = 0.06 * vel;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a, t + 0.004); g.gain.exponentialRampToValueAtTime(a * 0.3, t + Math.min(dur, 1.2));
    g.gain.setValueAtTime(a * 0.3, fin); g.gain.exponentialRampToValueAtTime(0.0001, fin + 0.6);
    g.connect(pan((m - 60) / 40, dest));
    for (const [k, v, d] of [[1, 1, 3], [2.001, 0.45, 1.6], [3.003, 0.18, 0.9], [4.008, 0.08, 0.5]]) {
      const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = f * k;
      og.gain.setValueAtTime(v, t); og.gain.exponentialRampToValueAtTime(0.001, t + d * (1.4 - Math.min(1, (m - 40) / 60)));
      o.connect(og); og.connect(g); flotter(o); o.start(t); o.stop(fin + 0.7);
    }
    const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), sg = ac.createGain();
    s.buffer = st.bruit(); bp.type = 'bandpass'; bp.frequency.value = f * 3; bp.Q.value = 1.5;
    sg.gain.setValueAtTime(0.012 * vel, t); sg.gain.exponentialRampToValueAtTime(0.0001, t + 0.03);
    s.connect(bp); bp.connect(sg); sg.connect(g); s.start(t, Math.random() * 0.5); s.stop(t + 0.05);
  }
  /** Cordes : scies désaccordées, vibrato lent, attaque et chute longues. */
  function cordes(voix, t, dur, vol = 0.012) {
    const lp = ac.createBiquadFilter(), g = ac.createGain(), vib = ac.createOscillator(), vg = ac.createGain();
    lp.type = 'lowpass'; lp.frequency.value = 1500; lp.Q.value = 0.5;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.4); g.gain.setValueAtTime(vol, t + dur * 0.75); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.5);
    vib.frequency.value = 4.6; vg.gain.value = 5; vib.connect(vg);
    lp.connect(g); g.connect(bus.accords);
    for (const m of voix) for (const d of [-7, 7]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = d; vg.connect(o.detune); o.connect(lp); o.start(t); o.stop(t + dur + 0.6); }
    vib.start(t); vib.stop(t + dur + 0.6);
  }
  /** Guitare électrique : deux scies désaccordées, saturées, puis le haut-parleur (passe-bas et creux dans les médiums). */
  function guitare(notes, t, dur, vel, { sale = true, etouffe = false, dest = bus.accords } = {}) {
    const ws = ac.createWaveShaper(), pre = ac.createGain(), lp = ac.createBiquadFilter(), pk = ac.createBiquadFilter(), g = ac.createGain();
    ws.curve = sale ? COURBE_ROCK : COURBE_BLUES; ws.oversample = '2x'; pre.gain.value = sale ? 2.4 : 1.4;
    lp.type = 'lowpass'; lp.frequency.value = etouffe ? 1100 : 3200; lp.Q.value = 0.9; pk.type = 'peaking'; pk.frequency.value = 800; pk.gain.value = -5; pk.Q.value = 1;
    const a = (sale ? 0.05 : 0.07) * vel;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a, t + 0.004); g.gain.setTargetAtTime(a * (etouffe ? 0.15 : 0.7), t + 0.02, etouffe ? 0.05 : 0.6);
    g.gain.setValueAtTime(a * (etouffe ? 0.1 : 0.5), t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.08);
    pre.connect(ws); ws.connect(lp); lp.connect(pk); pk.connect(g); g.connect(dest);
    for (const m of notes) for (const d of [-6, 6]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = d; o.connect(pre); flotter(o); o.start(t); o.stop(t + dur + 0.1); }
  }
  /** Orgue à tirettes : fondamentale et harmoniques, cabine tournante (trémolo). */
  function orgue(voix, t, dur, vel, dest = bus.accords) {
    const g = ac.createGain(), trem = ac.createOscillator(), tg = ac.createGain(), amp = ac.createGain(), a = 0.022 * vel;
    trem.frequency.value = 5.8; tg.gain.value = 0.18; amp.gain.value = 0.82; trem.connect(tg); tg.connect(amp.gain);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(a, t + 0.012); g.gain.setValueAtTime(a, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.07);
    g.connect(amp); amp.connect(dest);
    for (const m of voix) for (const [k, v] of [[0.5, 0.6], [1, 1], [2, 0.55], [3, 0.3], [4, 0.2]]) { const o = ac.createOscillator(), og = ac.createGain(); o.frequency.value = hz(m) * k; og.gain.value = v; o.connect(og); og.connect(g); o.start(t); o.stop(t + dur + 0.1); }
    trem.start(t); trem.stop(t + dur + 0.1);
  }
  /** Synthé pincé (pop) : scie dont le filtre se referme vite. */
  function pince(m, t, dur, vel) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'square'; o.frequency.value = hz(m); o2.frequency.value = hz(m) * 1.003;
    lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.setValueAtTime(4200, t); lp.frequency.exponentialRampToValueAtTime(500, t + 0.18);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.03 * vel, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.15, dur));
    o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(pan(((m % 5) - 2) / 4, bus.accords));
    for (const x of [o, o2]) { x.start(t); x.stop(t + dur + 0.2); }
  }
  /** Ligne acide : une scie dans un filtre résonant dont l'enveloppe claque ; `ouverture` (0 à 1) ouvre le filtre. */
  function acide(m, t, dur, vel, ouverture, accent = false) {
    const o = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain(), haut = 380 + ouverture * 2600 * (accent ? 1.4 : 1);
    o.type = 'sawtooth'; o.frequency.value = hz(m);
    lp.type = 'lowpass'; lp.Q.value = 11; lp.frequency.setValueAtTime(haut, t); lp.frequency.exponentialRampToValueAtTime(260, t + Math.max(0.08, dur * 0.9));
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.034 * vel * (accent ? 1.3 : 1), t + 0.004); g.gain.setTargetAtTime(0.0001, t + dur * 0.7, 0.04);
    o.connect(lp); lp.connect(g); g.connect(pan(0.12, bus.melodie)); o.start(t); o.stop(t + dur + 0.25);
  }
  /** Basse 808 : sinus qui tombe sur sa note, saturé, longue tenue. */
  function sub(m, t, dur, vel) {
    const o = ac.createOscillator(), ws = ac.createWaveShaper(), g = ac.createGain(), f = hz(m);
    ws.curve = COURBE_808; o.frequency.setValueAtTime(f * 2.2, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.06);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.42 * vel, t + 0.006); g.gain.setTargetAtTime(0.28 * vel, t + 0.08, 0.4);
    g.gain.setValueAtTime(0.25 * vel, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.1);
    o.connect(ws); ws.connect(g); g.connect(bus.basse); o.start(t); o.stop(t + dur + 0.15);
  }
  /** Chœur lointain : scies passées par deux formants de voyelle (« a », puis « o »). */
  function choeur(voix, t, dur, vol = 0.006) {
    const g = ac.createGain(), f1 = ac.createBiquadFilter(), f2 = ac.createBiquadFilter();
    f1.type = 'bandpass'; f1.Q.value = 6; f1.frequency.setValueAtTime(760, t); f1.frequency.linearRampToValueAtTime(480, t + dur);
    f2.type = 'bandpass'; f2.Q.value = 7; f2.frequency.setValueAtTime(1150, t); f2.frequency.linearRampToValueAtTime(820, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.45); g.gain.linearRampToValueAtTime(0.0001, t + dur + 1);
    f1.connect(g); f2.connect(g); g.connect(bus.accords);
    for (const m of voix) for (const d of [-11, 0, 11]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = d; o.connect(f1); o.connect(f2); flotter(o); o.start(t); o.stop(t + dur + 1.1); }
  }
  /** Cloche du temple (bonshō) : partiels inharmoniques qui battent, très longue résonance. */
  function clocheTemple(t, vol) {
    for (const [k, v, d] of [[1, 1, 10], [1.004, 0.6, 10], [2, 0.5, 7], [2.76, 0.35, 6], [4.07, 0.2, 4], [5.4, 0.1, 3]]) {
      const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = 73.4 * k;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(bus.melodie); o.start(t); o.stop(t + d + 0.1);
    }
  }
  /** Rin, le bol de méditation : trois partiels purs, longue tenue. */
  function rin(t, f, vol) {
    for (const [k, v, d] of [[1, 1, 7], [2.76, 0.4, 4], [5.4, 0.15, 2]]) {
      const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = f * k;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(bus.melodie); o.start(t); o.stop(t + d + 0.1);
    }
  }
  /** Les percussions des nouveaux styles. */
  function frappe(inst, t, vel, pas) {
    const B = bus.batterie, bruitDe = (type, f, q, d, v, att = 0.001) => {
      const s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = st.bruit(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      s.connect(fl); fl.connect(g); g.connect(B); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
    };
    const sinus = (f0, f1, d, v) => {
      const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d * 0.6);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
      o.connect(g); g.connect(B); o.start(t); o.stop(t + d + 0.02);
    };
    switch (inst) {
      case 'kick': kick(t, vel); break;
      case 'caisse': caisse(t, vel); break;
      case 'hat': hat(t, vel, false); break;
      case 'ouvert': hat(t, vel, true); break;
      case 'crash': bruitDe('highpass', 4800, 0.5, 1.4, 0.08 * vel); break;
      case 'ride': bruitDe('bandpass', 6800, 1.6, 0.38, 0.07 * vel); sinus(3300, 3200, 0.2, 0.008 * vel); break;
      case 'tom': sinus(190 - (pas - 12) * 22, 80, 0.32, 0.55 * vel); break;
      case 'rim': bruitDe('bandpass', 1900, 6, 0.035, 0.2 * vel); sinus(950, 900, 0.03, 0.08 * vel); break;
      case 'clap': for (const k of [0, 0.011, 0.023]) { const tt = t + k, s = ac.createBufferSource(), fl = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = st.bruit(); fl.type = 'bandpass'; fl.frequency.value = 1400; fl.Q.value = 1.2; g.gain.setValueAtTime(0.0001, tt); g.gain.linearRampToValueAtTime(0.22 * vel, tt + 0.001); g.gain.exponentialRampToValueAtTime(0.0001, tt + (k > 0.02 ? 0.16 : 0.012)); s.connect(fl); fl.connect(g); g.connect(B); s.start(tt, Math.random() * 0.5); s.stop(tt + 0.2); } break;
      case 'taiko': sinus(105, 46, 1.1, 0.75 * vel); bruitDe('lowpass', 320, 0.7, 0.18, 0.35 * vel); break;
      case 'shime': sinus(430, 310, 0.09, 0.22 * vel); bruitDe('bandpass', 2400, 2, 0.04, 0.12 * vel); break;
      case 'kane': for (const [k, v] of [[1, 1], [2.13, 0.6], [3.71, 0.35]]) sinus(1250 * k, 1240 * k, 0.28, 0.035 * vel * v); break;
      default: break;
    }
  }
  function basse(m, t, dur, vel) {
    const o = ac.createOscillator(), o2 = ac.createOscillator(), lp = ac.createBiquadFilter(), g = ac.createGain(), g2 = ac.createGain();
    o.type = 'sine'; o.frequency.value = hz(m); o2.type = 'triangle'; o2.frequency.value = hz(m) * 2; g2.gain.value = 0.18;
    lp.type = 'lowpass'; lp.frequency.value = 520;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.34 * vel, t + 0.012); g.gain.setTargetAtTime(0.22 * vel, t + 0.05, 0.3);
    g.gain.setValueAtTime(0.2 * vel, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
    o.connect(lp); o2.connect(g2); g2.connect(lp); lp.connect(g); g.connect(bus.basse);
    for (const x of [o, o2]) { flotter(x); x.start(t); x.stop(t + dur + 0.2); }
  }
  function nappe(voix, t, dur) {
    const lp = ac.createBiquadFilter(), g = ac.createGain();
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(500, t); lp.frequency.linearRampToValueAtTime(1100, t + dur * 0.6); lp.frequency.linearRampToValueAtTime(600, t + dur);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.028, t + dur * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + dur + 0.3);
    lp.connect(g); g.connect(bus.accords);
    for (const m of voix) for (const d of [-9, 9]) { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = d; o.connect(lp); o.start(t); o.stop(t + dur + 0.4); }
  }
  function kick(t, vel) {
    const o = ac.createOscillator(), g = ac.createGain(), clic = ac.createBufferSource(), cg = ac.createGain(), hp = ac.createBiquadFilter();
    o.frequency.setValueAtTime(118, t); o.frequency.exponentialRampToValueAtTime(44, t + 0.16);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.9 * vel, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    clic.buffer = st.bruit(); hp.type = 'highpass'; hp.frequency.value = 2500; cg.gain.setValueAtTime(0.09 * vel, t); cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.012);
    o.connect(g); g.connect(bus.batterie); clic.connect(hp); hp.connect(cg); cg.connect(bus.batterie);
    o.start(t); o.stop(t + 0.45); clic.start(t, Math.random() * 0.5); clic.stop(t + 0.02);
    const p = pompe.gain; p.cancelScheduledValues(t); p.setValueAtTime(1 - 0.42 * vel, t); p.setTargetAtTime(1, t + 0.03, 0.12);
  }
  function caisse(t, vel) {
    const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), g = ac.createGain(), o = ac.createOscillator(), og = ac.createGain();
    s.buffer = st.bruit(); bp.type = 'bandpass'; bp.frequency.value = 1900; bp.Q.value = 0.7;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.32 * vel, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09 + 0.14 * vel);
    o.frequency.setValueAtTime(205, t); o.frequency.exponentialRampToValueAtTime(160, t + 0.08);
    og.gain.setValueAtTime(0.18 * vel, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.1);
    s.connect(bp); bp.connect(g); g.connect(pan(0.08, bus.batterie)); o.connect(og); og.connect(bus.batterie);
    s.start(t, Math.random() * 0.5); s.stop(t + 0.3); o.start(t); o.stop(t + 0.12);
  }
  function hat(t, vel, ouvert) {
    const s = ac.createBufferSource(), hp = ac.createBiquadFilter(), g = ac.createGain(), d = ouvert ? 0.32 : 0.035 + vel * 0.02;
    s.buffer = st.bruit(); hp.type = 'highpass'; hp.frequency.value = 7200;
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09 * vel, t + 0.001); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    s.connect(hp); hp.connect(g); g.connect(pan(-0.25, bus.batterie)); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02);
  }
  function lead(sorte, m, t, dur, vel) {
    if (sorte === 'piano') { piano(m, t, dur + 0.3, vel * 1.1, bus.melodie); return; }
    if (sorte === 'guitare') { const d = DISQUES[id]; guitare([m], t, dur, vel * 1.1, { sale: d.style === 'rock', dest: bus.melodie }); return; }
    if (sorte === 'cloche') sorte = 'vibra';
    if (sorte === 'shinobue') { sorte = 'flute'; m += 12; }
    const f = hz(m), g = ac.createGain(), o = ac.createOscillator();
    o.frequency.value = f; flotter(o);
    if (sorte === 'flute') {
      const lfo = ac.createOscillator(), lg = ac.createGain(), souffle = ac.createBufferSource(), bp = ac.createBiquadFilter(), sg = ac.createGain();
      lfo.frequency.value = 5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.007, t + Math.max(0.2, dur * 0.7)); lfo.connect(lg); lg.connect(o.frequency);
      souffle.buffer = st.bruit(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 4; sg.gain.setValueAtTime(0.0001, t); sg.gain.linearRampToValueAtTime(0.025 * vel, t + 0.04); sg.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.1);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.11 * vel, t + 0.07); g.gain.setValueAtTime(0.1 * vel, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.25);
      souffle.connect(bp); bp.connect(sg); sg.connect(g); lfo.start(t); lfo.stop(t + dur + 0.3); souffle.start(t, Math.random() * 0.5); souffle.stop(t + dur + 0.3);
    } else if (sorte === 'vibra') {
      const o2 = ac.createOscillator(), g2 = ac.createGain(), trem = ac.createOscillator(), tg = ac.createGain(), amp = ac.createGain();
      o2.frequency.value = f * 4; g2.gain.setValueAtTime(0.25, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.25);
      trem.frequency.value = 4.5; tg.gain.value = 0.25; amp.gain.value = 0.75; trem.connect(tg); tg.connect(amp.gain);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13 * vel, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 1.2);
      o2.connect(g2); g2.connect(g); g.connect(amp); trem.start(t); trem.stop(t + dur + 1.3); o2.start(t); o2.stop(t + dur + 1.3);
      amp.connect(bus.melodie); o.connect(g); o.start(t); o.stop(t + dur + 1.3); return;
    } else if (sorte === 'shakuhachi') { // souffle, attaque par en dessous (meri), vibrato tardif, chute en fin de note
      const souffle = ac.createBufferSource(), bp = ac.createBiquadFilter(), sg = ac.createGain(), lfo = ac.createOscillator(), lg = ac.createGain(), o2 = ac.createOscillator(), g2 = ac.createGain();
      o.frequency.setValueAtTime(f * 0.955, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.18);
      if (dur > 0.9) { o.frequency.setValueAtTime(f, t + dur * 0.85); o.frequency.exponentialRampToValueAtTime(f * 0.94, t + dur + 0.2); }
      o2.type = 'triangle'; o2.frequency.value = f * 2; g2.gain.value = 0.18; o2.connect(g2); g2.connect(g);
      lfo.frequency.value = 4.8; lg.gain.setValueAtTime(0, t); lg.gain.setValueAtTime(0, t + Math.min(0.5, dur * 0.4)); lg.gain.linearRampToValueAtTime(f * 0.012, t + Math.max(0.6, dur * 0.8)); lfo.connect(lg); lg.connect(o.frequency);
      souffle.buffer = st.bruit(); bp.type = 'bandpass'; bp.frequency.value = f * 1.8; bp.Q.value = 1.4;
      sg.gain.setValueAtTime(0.0001, t); sg.gain.linearRampToValueAtTime(0.06 * vel, t + 0.03); sg.gain.setTargetAtTime(0.018 * vel, t + 0.08, 0.15); sg.gain.setValueAtTime(0.018 * vel, t + dur); sg.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.3);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.1 * vel, t + 0.12); g.gain.setValueAtTime(0.085 * vel, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.35);
      souffle.connect(bp); bp.connect(sg); sg.connect(g); o.connect(g); g.connect(bus.melodie);
      for (const x of [o, o2, lfo]) { x.start(t); x.stop(t + dur + 0.4); } souffle.start(t, Math.random() * 0.5); souffle.stop(t + dur + 0.4); return;
    } else if (sorte === 'synth') { // lead de pop : deux carrés désaccordés, petit glissé
      const o2 = ac.createOscillator(), lp = ac.createBiquadFilter(); o.type = 'square'; o2.type = 'sawtooth'; o2.frequency.value = f; o2.detune.value = 9;
      o.frequency.setValueAtTime(f * 0.985, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.04);
      lp.type = 'lowpass'; lp.frequency.value = 3200; lp.Q.value = 1;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.045 * vel, t + 0.01); g.gain.setValueAtTime(0.038 * vel, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.15);
      o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(bus.melodie); for (const x of [o, o2]) { x.start(t); x.stop(t + dur + 0.2); } return;
    } else if (sorte === 'melodica') { // mélodica : anche, un peu nasillarde, léger vibrato
      const o2 = ac.createOscillator(), lp = ac.createBiquadFilter(), lfo = ac.createOscillator(), lg = ac.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; o2.frequency.value = f * 1.002; lp.type = 'lowpass'; lp.frequency.value = 2100; lp.Q.value = 2;
      lfo.frequency.value = 5.5; lg.gain.value = f * 0.004; lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.04 * vel, t + 0.03); g.gain.setValueAtTime(0.035 * vel, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.12);
      o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(bus.melodie); for (const x of [o, o2, lfo]) { x.start(t); x.stop(t + dur + 0.2); } return;
    } else if (sorte === 'boite') { // boîte à musique : lame d'acier pincée, un partiel aigu, et un rien de faux
      o.frequency.value = f * 2; o.detune.value = (Math.random() - 0.5) * 14;
      const o2 = ac.createOscillator(), g2 = ac.createGain(); o2.frequency.value = f * 2 * 4.2;
      g2.gain.setValueAtTime(0.3, t); g2.gain.exponentialRampToValueAtTime(0.001, t + 0.15);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.09 * vel, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 1.6);
      o2.connect(g2); g2.connect(g); o.connect(g); g.connect(bus.melodie); o.start(t); o2.start(t); o.stop(t + 1.7); o2.stop(t + 0.2); return;
    } else if (sorte === 'violon') { // violon : scie filtrée, archet lent, vibrato qui vient après l'attaque
      o.type = 'sawtooth';
      const lp = ac.createBiquadFilter(), lfo = ac.createOscillator(), lg = ac.createGain();
      lp.type = 'lowpass'; lp.frequency.value = 2300; lp.Q.value = 0.8;
      lfo.frequency.value = 5.4; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.009, t + Math.max(0.25, dur * 0.6)); lfo.connect(lg); lg.connect(o.frequency);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.05 * vel, t + 0.14); g.gain.setValueAtTime(0.045 * vel, t + dur); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.45);
      o.connect(lp); lp.connect(g); g.connect(bus.melodie); lfo.start(t); lfo.stop(t + dur + 0.5); o.start(t); o.stop(t + dur + 0.5); return;
    } else { // koto : corde pincée, brillante puis feutrée
      o.type = 'sawtooth'; o.frequency.setValueAtTime(f * 1.01, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.03);
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(4200, t); lp.frequency.exponentialRampToValueAtTime(600, t + 0.6);
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.12 * vel, t + 0.003); g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.8, dur + 0.4));
      o.connect(lp); lp.connect(g); g.connect(bus.melodie); o.start(t); o.stop(t + dur + 1); return;
    }
    o.connect(g); g.connect(bus.melodie); o.start(t); o.stop(t + dur + 0.4);
  }
  function goutte(t) {
    const o = ac.createOscillator(), g = ac.createGain(), f = 1800 + Math.random() * 2200;
    o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f * 0.6, t + 0.05);
    g.gain.setValueAtTime(0.012 + Math.random() * 0.012, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.06);
    o.connect(g); g.connect(pan(Math.random() * 1.6 - 0.8, st.entree)); o.start(t); o.stop(t + 0.08);
  }
  function majPluie(oui) {
    if (oui && !pluie) {
      const s = ac.createBufferSource(), bp = ac.createBiquadFilter(), hp = ac.createBiquadFilter(), g = ac.createGain();
      s.buffer = st.bruit(); s.loop = true; bp.type = 'bandpass'; bp.frequency.value = 1300; bp.Q.value = 0.35; hp.type = 'highpass'; hp.frequency.value = 400;
      g.gain.value = 0; g.gain.setTargetAtTime(0.07, ac.currentTime, 1.2);
      s.connect(bp); bp.connect(hp); hp.connect(g); g.connect(st.entree); s.start();
      pluie = { s, g };
    } else if (!oui && pluie) {
      const p = pluie; pluie = null; p.g.gain.setTargetAtTime(0, ac.currentTime, 0.4); p.s.stop(ac.currentTime + 2);
    }
  }

  /** Le grain du disque : vinyle pour le lofi, presque rien pour les autres ; grande salle pour le sanctuaire et le classique. */
  /** Le niveau de sortie : volume choisi, et gain propre du disque (les pièces sans batterie sont plus douces). */
  const niveauDisque = () => 0.85 * FOND * niveau * (DISQUES[id].gain ?? 1);
  function majDisque() {
    const d = DISQUES[id], lofi = !d.style;
    if (joue) st.sortie.gain.setTargetAtTime(niveauDisque(), ac.currentTime, 0.4);
    st.vinyle(lofi ? 0.55 : d.style === 'ballade' ? 0.25 : d.style === 'sanctuaire' || d.style === 'techno' ? 0 : 0.06);
    majPluie(d.pluie);
    grande.gain.setTargetAtTime((d.reverbe ?? 0) * 0.55, ac.currentTime, 0.5);
  }
  // ——— séquenceur ———
  const dPas = () => 60 / DISQUES[id].tempo / 4;
  const ARPEGE = [0, 1, 2, 3, 2, 1, 2, 3]; // le piano égrène l'accord en croches
  /** Une ballade : basse tenue, arpège de piano, cordes, et la mélodie dans la section B ; aucune batterie. */
  function jouerBallade(t, d, sec, b, voix, h) {
    const calme = sec === 'intro' || sec === 'pause';
    if (pas === 0) {
      st.ton.frequency.setTargetAtTime(calme ? 2400 : 5200, t, 1.2);
      if (sec !== 'intro') piano(b, t, dPas() * 15, 0.8);
      if (d.nappe && sec !== 'intro') cordes(voix.slice(1), t, dPas() * 16, sec === 'b' ? 0.014 : 0.01);
    }
    if (pas % 2 === 0 && (!calme || pas % 4 === 0)) piano(voix[ARPEGE[pas / 2]] + (sec === 'b' ? 12 : 0), t + h(), dPas() * (calme ? 6 : 4), (pas === 0 ? 0.6 : 0.42) + Math.random() * 0.08);
    if (sec === 'intro' && d.melodie === 'boite' && pas % 8 === 0) lead('boite', voix[3] + 12 - (pas ? 2 : 0), t + h(), dPas() * 4, 0.5);
  }
  /** La mélodie d'une section (B, ou A avec une autre variante) : `variante` décale le tirage. */
  let melA = [], melATour = -1;
  function jouerMelodie(t, sorte, h, enA = false) {
    const n = tour(mesure), debut = mesure - ((mesure - 4) % 20) + (enA ? 0 : 8);
    let liste;
    if (enA) { if (n !== melATour) { melA = melodie(id, n + 7); melATour = n; } liste = melA; }
    else { if (n !== melTour) { mel = melodie(id, n); melTour = n; } liste = mel; }
    const p = (mesure - debut) * 16 + pas;
    for (const x of liste) if (x.pas === p) lead(sorte, x.midi, t + h(), x.dur * dPas(), x.vel);
  }
  /** Les styles à motif propre : rock, blues, reggae, rap, pop, matsuri, sanctuaire, prélude, nocturne. */
  function jouerStyle(t, d, sec, R, b, voix, h) {
    const P = dPas(), calme = sec === 'intro' || sec === 'pause', joue = (style) => { if (!calme || (style === 'sanctuaire' && sec === 'pause')) for (const c of rythme(mesure, style)) if (c.pas === pas) frappe(c.inst, t + h(), c.vel * (0.9 + Math.random() * 0.15), c.pas); };
    if (pas === 0) st.ton.frequency.setTargetAtTime(calme ? 2200 : sec === 'b' ? 9000 : 6500, t, 0.8);
    switch (d.style) {
      case 'rock':
        if (sec === 'intro') { if (pas === 0) guitare([b + 12, b + 19, b + 24], t, P * 15, 0.7); }
        else if (sec === 'b') { if (pas === 0 || pas === 8) guitare([b + 12, b + 19, b + 24], t, P * 7.5, 1); if (pas === 14) guitare([b + 12, b + 19], t, P * 1.6, 0.7, { etouffe: true }); }
        else if (pas % 2 === 0) guitare([b + 12, b + 19], t, P * 1.6, pas % 4 ? 0.6 : 0.8, { etouffe: true });
        if (sec !== 'intro' && pas % 2 === 0) basse(b, t, P * 1.7, pas % 4 ? 0.75 : 0.95);
        joue('rock');
        if (R.melodie) jouerMelodie(t, d.melodie, h);
        break;
      case 'blues':
        if (pas === 0) { if (sec === 'intro') voix.forEach((m, k) => piano(m + 12, t + k * 0.03, P * 12, 0.5)); else orgue(voix, t, P * 15, 0.8); }
        if (!calme && (pas === 6 || pas === 14)) voix.slice(1).forEach((m, k) => piano(m + 12, t + k * 0.008, P * 1.4, 0.5));
        if (sec !== 'intro' && pas % 4 === 0) basse(b - 12 + [0, 4, 7, 9][pas / 4], t, P * 3.6, 0.9);
        joue('blues');
        if (R.melodie) jouerMelodie(t, d.melodie, h);
        break;
      case 'reggae':
        if ((pas === 4 || pas === 12) && sec !== 'intro') { voix.slice(1).forEach((m, k) => piano(m + 12, t + k * 0.004, P * 0.9, 0.55)); orgue(voix.slice(1), t, P * 0.8, 0.5); }
        if (sec === 'intro' && pas % 8 === 4) orgue(voix.slice(1), t, P * 1.2, 0.5);
        if (!calme && pas % 4 === 2) orgue([voix[1], voix[2]], t, P * 0.5, 0.3);
        if (sec !== 'intro') for (const [p, k, l] of [[0, 0, 3], [3, 12, 1], [6, 7, 2], [10, 4, 2], [12, 7, 3]]) if (pas === p) basse(b - 12 + k, t, P * l, 0.95);
        joue('reggae');
        if (R.melodie) jouerMelodie(t, d.melodie, h);
        break;
      case 'rap':
        if (pas === 0) voix.forEach((m, k) => piano(m, t + k * 0.01, P * 5, 0.6));
        if (pas === 6) voix.slice(1).forEach((m, k) => piano(m, t + k * 0.01, P * 3, 0.42));
        if (pas === 10) piano(voix[3] + 12, t, P * 4, 0.42);
        if (sec === 'b' && d.nappe && pas === 0) cordes(voix.slice(1), t, P * 16, 0.008);
        if (sec !== 'intro') for (const [p, l] of [[0, 3], [3, 6], [10, 5]]) if (pas === p) sub(b + (p === 10 && mesure % 2 ? 3 : 0), t, P * l, p ? 0.8 : 1);
        joue('rap');
        if (R.melodie) jouerMelodie(t, d.melodie, h);
        break;
      case 'pop': {
        const ordre = [0, 1, 2, 3, 2, 1, 2, 3, 0, 2, 1, 3, 2, 3, 1, 2];
        if (!calme || pas % 2 === 0) pince(voix[ordre[pas]] + 12, t, P * 1.4, pas % 4 ? 0.45 : 0.6);
        if (sec === 'b' && pas === 0) nappe(voix, t, P * 16);
        if (sec !== 'intro' && pas % 2 === 0) basse(pas % 4 ? b + 12 : b, t, P * 1.5, 0.8);
        joue('pop');
        if (R.melodie) jouerMelodie(t, d.melodie, h);
        break;
      }
      case 'techno': {
        // intro : la grosse caisse seule, puis le charleston ; pause : la cassure (plus de grosse caisse, l'accord tenu monte)
        for (const c of rythme(mesure, 'techno')) if (c.pas === pas) {
          if (sec === 'pause' && (c.inst === 'kick' || c.inst === 'clap')) continue;
          if (sec === 'intro' && c.inst !== 'kick' && !(mesure >= 2 && c.inst === 'ouvert')) continue;
          frappe(c.inst, t, c.vel * (0.94 + Math.random() * 0.08), c.pas);
        }
        if (sec !== 'intro' && sec !== 'pause' && pas % 4 !== 0) basse(b - 12 + (pas % 4 === 3 ? 12 : 0), t, P * 0.7, pas % 4 === 2 ? 0.95 : 0.7); // la basse qui roule entre les temps
        const SEQ = [0, null, 12, 0, 3, null, 7, 12, 0, 0, 10, null, 3, 7, null, 15], n = SEQ[pas];
        if (sec !== 'intro' && n !== null && (sec !== 'pause' || pas % 2 === 0)) {
          const avance = (mesure - 4) % 20, ouverture = sec === 'pause' ? 0.15 : Math.min(1, 0.12 + avance * 0.06);
          acide(b + 12 + n, t, P * (pas === 6 || pas === 14 ? 1.6 : 0.9), 0.9, ouverture, pas % 8 === 6);
        }
        if (sec === 'b' && (pas === 6 || pas === 14)) voix.forEach((m, k) => pince(m + 12, t + k * 0.003, P * 0.6, 0.55)); // stab
        if (sec === 'pause' && pas === 0) nappe(voix, t, P * 16);
        break;
      }
      case 'matsuri':
        if (sec !== 'intro' && [0, 3, 6, 8, 11, 14].includes(pas)) lead('koto', voix[(pas + mesure) % 4] + 12, t + h(), P * 1.5, pas % 8 === 0 ? 0.8 : 0.55);
        if (sec === 'intro' && pas % 4 === 2) frappe('kane', t, 0.5, pas);
        joue('matsuri');
        if (sec === 'a') jouerMelodie(t, d.melodie, h, true); else if (R.melodie) jouerMelodie(t, d.melodie, h);
        break;
      case 'sanctuaire': {
        if (pas === 0 && mesure % 2 === 0 && sec !== 'intro') { cordes([b, b + 7], t, P * 32, 0.009); choeur(voix.slice(1, 3), t, P * 32, sec === 'b' ? 0.007 : 0.005); }
        if (pas === 0 && (mesure === 0 || (sec === 'pause' && (mesure - 4) % 20 === 16))) rin(t, 1047, 0.018);
        if (pas === 0 && sec === 'a' && mesure % 8 === 4) clocheTemple(t, 0.035);
        if (sec !== 'b') { const motif = mesure % 2 ? [[0, 0], [8, 2]] : [[0, 0], [3, 2], [6, 3], [10, 1]]; for (const [p, k] of motif) if (pas === p) lead('koto', voix[k] + 12, t + h(), P * 6, 0.5); }
        else if (pas === 0) lead('koto', voix[0] + 12, t + h(), P * 8, 0.4);
        joue('sanctuaire');
        if (R.melodie) jouerMelodie(t, d.melodie, h);
        if (Math.random() < 0.02) goutte(t + Math.random() * P);
        break;
      }
      case 'prelude': {
        const notes = [b, voix[0], voix[1], voix[2], voix[3]], ordre = [0, 1, 2, 3, 4, 2, 3, 4], i = ordre[pas % 8];
        if (sec !== 'pause' || pas % 2 === 0) piano(notes[i] + (i ? 12 : 0), t + h(), i === 0 ? P * 15 : i === 1 ? P * 7 : P * 2, (pas % 8 === 0 ? 0.55 : 0.4) * (sec === 'intro' ? 0.8 : 1));
        if (sec === 'b' && pas === 0) cordes(voix.slice(1), t, P * 16, 0.011);
        if (R.melodie) jouerMelodie(t, d.melodie, h);
        break;
      }
      case 'nocturne': {
        const main = [b - 12, b - 5, voix[0], voix[1], voix[2], voix[1], voix[0], b - 5];
        if (pas % 2 === 0 && (sec !== 'pause' || pas % 4 === 0)) piano(main[pas / 2], t + h() * 3, P * 5, pas === 0 ? 0.55 : 0.36);
        if (sec === 'a' && mesure % 2) jouerMelodie(t, d.melodie, () => h() * 4, true);
        if (R.melodie) jouerMelodie(t, d.melodie, () => h() * 4);
        break;
      }
      default: break;
    }
  }
  function jouerPas(t) {
    const d = DISQUES[id], sec = section(mesure), R = SECTIONS[sec], [b, voix] = d.accords[mesure % 4], h = () => (Math.random() - 0.5) * 0.012;
    if (STYLES.includes(d.style)) { jouerStyle(t, d, sec, R, b, voix, h); return; }
    if (d.style === 'ballade') {
      jouerBallade(t, d, sec, b, voix, h);
      if (R.melodie) {
        const debutB = mesure - ((mesure - 4) % 20) + 8, n = tour(mesure);
        if (n !== melTour) { mel = melodie(id, n); melTour = n; }
        const p = (mesure - debutB) * 16 + pas;
        for (const x of mel) if (x.pas === p) lead(d.melodie, x.midi - (d.melodie === 'boite' ? 12 : 0), t + h(), x.dur * dPas(), x.vel);
      }
      return;
    }
    if (pas === 0) {
      st.ton.frequency.setTargetAtTime(R.filtre, t, sec === 'intro' || sec === 'pause' ? 0.6 : 1.2);
      const duree = dPas() * (R.batterie ? 9.5 : 15.5);
      voix.forEach((m, k) => rhodes(m, t + k * 0.013 + Math.random() * 0.006, duree, 0.75 + Math.random() * 0.15, bus.accords));
      if (d.nappe && sec !== 'intro') nappe(voix, t, dPas() * 16);
      if (R.basse) basse(b, t, dPas() * 6.5, 1);
    }
    if (pas === 10 && R.batterie) voix.slice(1).forEach((m, k) => rhodes(m, t + k * 0.011, dPas() * 5.5, 0.48 + Math.random() * 0.1, bus.accords));
    if (R.basse && pas === 7) basse(b + (mesure % 2 ? 7 : 12), t, dPas() * 2.5, 0.7);
    if (R.basse && pas === 10) basse(b, t, dPas() * 5, 0.85);
    if (R.batterie) for (const c of batterie(mesure)) if (c.pas === pas) {
      const v = c.vel * (0.88 + Math.random() * 0.2), tt = t + h();
      if (c.inst === 'kick') kick(tt, v); else if (c.inst === 'caisse') caisse(tt + 0.006, v); else hat(tt, v, c.inst === 'ouvert');
    } else if (sec === 'intro' && mesure >= 2 && pas % 4 === 2) hat(t + h(), 0.3, false);
    if (R.melodie) {
      const debutB = mesure - ((mesure - 4) % 20) + 8, n = tour(mesure);
      if (n !== melTour) { mel = melodie(id, n); melTour = n; }
      const p = (mesure - debutB) * 16 + pas;
      for (const x of mel) if (x.pas === p) lead(d.melodie, x.midi, t + h(), x.dur * dPas(), x.vel);
    }
    if (d.pluie && Math.random() < 0.18) goutte(t + Math.random() * dPas());
  }
  function planifier() {
    while (t0 < ac.currentTime + 0.15) {
      const d = DISQUES[id], t = t0 + (pas % 2 ? d.swing * dPas() : 0);
      jouerPas(t);
      t0 += dPas();
      if (++pas === 16) {
        pas = 0; mesure++;
        if (prochainId) { id = prochainId; prochainId = null; mesure = 0; melTour = -1; melATour = -1; majDisque(); }
      }
    }
  }
  return {
    lancer(disque) {
      if (disque && DISQUES[disque]) { if (joue && disque !== id) prochainId = disque; else if (!joue) id = disque; }
      if (joue) return true;
      if (!contexte()) return false;
      joue = true; mesure = 0; pas = 0; melTour = -1; t0 = ac.currentTime + 0.08;
      st.sortie.gain.cancelScheduledValues(ac.currentTime); st.sortie.gain.setTargetAtTime(niveauDisque(), ac.currentTime, 0.25);
      majDisque();
      planifier(); minuteur = setInterval(planifier, 25);
      return true;
    },
    arreter() {
      if (!joue) return;
      joue = false; clearInterval(minuteur); minuteur = 0; prochainId = null;
      st.sortie.gain.setTargetAtTime(0, ac.currentTime, 0.3); st.vinyle(0); majPluie(false);
    },
    /** Change de disque : tout de suite à l'arrêt, à la fin de la mesure en cours pendant la lecture. */
    changer(disque) { if (!DISQUES[disque]) return; if (joue) prochainId = disque === id ? null : disque; else id = disque; },
    joue: () => joue,
    disque: () => prochainId ?? id,
    /** Le volume de la musique, de 0 à 1. */
    volume(v) { niveau = Math.min(1, Math.max(0, Number(v) || 0)); if (ac && st && joue) st.sortie.gain.setTargetAtTime(niveauDisque(), ac.currentTime, 0.1); },
    detruire() { detruit = true; joue = false; clearInterval(minuteur); minuteur = 0; const a = ac; ac = null; try { st?.fermer(); a?.close?.(); } catch { /* déjà fermé */ } },
  };
}
