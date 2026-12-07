// KOTONOHA 2 · la radio lofi de la maison : quatre morceaux lofi originaux, et un pour la boîte de nuit (quatre temps), joués par un petit studio Web Audio (aucun fichier).
//   Piano électrique (synthèse FM, attaque « tine », accords égrenés et anticipés), basse ronde, batterie boom-bap swinguée et
//   humanisée (grosse caisse, caisse claire, notes fantômes, charleston), nappe, mélodie (flûte, vibraphone ou koto) avec écho
//   pointé ; le tout passe par la chaîne du studio (saturation de bande, pleurage, filtre, réverbération, vinyle) avec un
//   « pompage » des accords sur la grosse caisse. Forme : intro (4 mesures, étouffée) → A (8) → B (8, mélodie) → pause (4) → A…
// Les fonctions pures (forme, mélodie, batterie) sont exportées pour les tests ; le son ne démarre que sur un geste.
import { creerStudio } from '../detente/studio.js';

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
  club: Object.freeze({ nom: 'Nuit au club', desc: 'La mineur, quatre temps à 120, nappe et vibraphone : la piste s’allume, la boule à facettes tourne.', tempo: 120, swing: 0.03, graine: 71, style: 'house',
    accords: [[45, [57, 60, 64, 67]], [41, [57, 60, 65, 69]], [48, [55, 60, 64, 67]], [43, [55, 59, 62, 67]]], gamme: [0, 2, 4, 7, 9], melodie: 'vibra', pluie: false, nappe: true }),
});
export const DISQUE_PAR_DEFAUT = 'the';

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
export function batterie(m, style = null) {
  if (style === 'house') { // quatre temps : grosse caisse à chaque temps, claps sur 2 et 4, charleston ouvert à contretemps
    const out = [0, 4, 8, 12].map((pas) => ({ inst: 'kick', pas, vel: 1 }));
    out.push({ inst: 'caisse', pas: 4, vel: 0.8 }, { inst: 'caisse', pas: 12, vel: 0.8 });
    for (let p = 0; p < 16; p++) if (p % 4 === 2) out.push({ inst: 'ouvert', pas: p, vel: 0.42 }); else if (p % 4) out.push({ inst: 'hat', pas: p, vel: 0.3 });
    if (m % 4 === 3) out.push({ inst: 'caisse', pas: 14, vel: 0.5 }, { inst: 'caisse', pas: 15, vel: 0.6 });
    return out;
  }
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
 * @returns {{ lancer(id?: string): boolean, arreter(): void, changer(id: string): void, joue(): boolean, disque(): string, detruire(): void }}
 */
export function creerRadio({ creerContexte } = {}) {
  const fabrique = creerContexte ?? (() => { const C = globalThis.AudioContext || globalThis.webkitAudioContext; return C ? new C() : null; });
  let ac = null, st = null, bus = null, pompe = null, pluie = null, minuteur = 0;
  let id = DISQUE_PAR_DEFAUT, prochainId = null, joue = false, detruit = false, mesure = 0, pas = 0, t0 = 0, mel = [], melTour = -1;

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

  // ——— séquenceur ———
  const dPas = () => 60 / DISQUES[id].tempo / 4;
  function jouerPas(t) {
    const d = DISQUES[id], sec = section(mesure), R = SECTIONS[sec], [b, voix] = d.accords[mesure % 4], h = () => (Math.random() - 0.5) * 0.012;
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
    if (R.batterie) for (const c of batterie(mesure, d.style)) if (c.pas === pas) {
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
        if (prochainId) { id = prochainId; prochainId = null; mesure = 0; melTour = -1; majPluie(DISQUES[id].pluie); }
      }
    }
  }
  return {
    lancer(disque) {
      if (disque && DISQUES[disque]) { if (joue && disque !== id) prochainId = disque; else if (!joue) id = disque; }
      if (joue) return true;
      if (!contexte()) return false;
      joue = true; mesure = 0; pas = 0; melTour = -1; t0 = ac.currentTime + 0.08;
      st.sortie.gain.cancelScheduledValues(ac.currentTime); st.sortie.gain.setTargetAtTime(0.85, ac.currentTime, 0.25);
      st.vinyle(0.55); majPluie(DISQUES[id].pluie);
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
    detruire() { detruit = true; joue = false; clearInterval(minuteur); minuteur = 0; const a = ac; ac = null; try { st?.fermer(); a?.close?.(); } catch { /* déjà fermé */ } },
  };
}
