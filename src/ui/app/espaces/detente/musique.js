// KOTONOHA 2 · salle lofi : logique musicale pure (gammes pentatoniques japonaises, forme et normalisation d'une composition)
// et moteur Web Audio (séquenceur à anticipation, instruments synthétisés). Aucune ressource externe ; aucun son ne démarre sans
// que l'appelant l'ait demandé après un geste de l'utilisateur (le contexte audio est créé paresseusement).
import { creerStudio } from './studio.js';

export const PAS = 16;
export const TEMPO = Object.freeze({ min: 56, max: 120, defaut: 76 });
export const SWING_MAX = 0.4;

/** Gammes pentatoniques japonaises (intervalles en demi-tons depuis la tonique). */
export const GAMMES = Object.freeze({
  yo: { nom: 'Yo, claire', iv: [0, 2, 5, 7, 9] },
  in: { nom: 'In, voilée', iv: [0, 1, 5, 7, 8] },
  hirajoshi: { nom: 'Hirajoshi, pensive', iv: [0, 2, 3, 7, 8] },
  iwato: { nom: 'Iwato, sombre', iv: [0, 1, 5, 6, 10] },
});
export const TONIQUE = 2; // ré

/** Pistes : koto (pincé), flûte, percussions douces. `base` = note MIDI du premier degré (le plus grave). */
export const PISTES = Object.freeze([
  Object.freeze({ id: 'koto', nom: 'Koto', lignes: 6, base: 57, melodique: true }),
  Object.freeze({ id: 'flute', nom: 'Flûte', lignes: 5, base: 69, melodique: true }),
  Object.freeze({ id: 'perc', nom: 'Percussions', lignes: 3, noms: Object.freeze(['Tambour doux', 'Claves de bois', 'Grelot']), melodique: false }),
]);
export const SCENES = Object.freeze({
  soir: { nom: 'Pièce du soir', desc: 'Une pièce de tatamis, une lanterne allumée, la nuit qui vient.' },
  fenetre: { nom: 'Fenêtre sur la pluie', desc: 'Un shoji entrouvert sur la pluie.' },
  lanterne: { nom: 'Lanterne', desc: 'Une grande lanterne dans le noir, quelques lucioles.' },
  tatami: { nom: 'Tatami', desc: 'Une table basse, un thé, un coussin.' },
});
export const NOMS_NOTES = ['do', 'do♯', 'ré', 'ré♯', 'mi', 'fa', 'fa♯', 'sol', 'sol♯', 'la', 'la♯', 'si'];

const piste = (id) => PISTES.find((p) => p.id === id);
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const vide = (n = PAS) => '0'.repeat(n);

/** Note MIDI du degré `d` (0 = tonique, croissant) d'une gamme pentatonique, depuis la note `base` (la tonique est placée à `base`). */
export function midiDuDegre(gamme, base, d) {
  const iv = (GAMMES[gamme] ?? GAMMES.yo).iv;
  const decalage = (((TONIQUE - base) % 12) + 12) % 12; // la tonique (ré) est la première note à partir de `base`
  return base + decalage + 12 * Math.floor(d / 5) + iv[d % 5];
}
/** Fréquence d'une note MIDI. */
export const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
export const nomNote = (m) => NOMS_NOTES[((m % 12) + 12) % 12];

/** Grille vide : { koto: ['0000…', …6], flute: […5], perc: […3] }. */
export function pistesVides() {
  const o = {};
  for (const p of PISTES) o[p.id] = Array.from({ length: p.lignes }, () => vide());
  return o;
}

const poser = (g, id, ligne, pas) => { const a = g[id][ligne]; g[id][ligne] = a.slice(0, pas) + '1' + a.slice(pas + 1); };
function depuis(def) { const g = pistesVides(); for (const [id, ligne, pas] of def.notes) poser(g, id, ligne, pas); return g; }

/** Boucles d'exemple, une par scène (pas de musique « du commerce » : motifs originaux et courts). */
const EXEMPLES = {
  soir: { gamme: 'yo', tempo: 72, swing: 0.14, notes: [['koto', 2, 0], ['koto', 3, 3], ['koto', 1, 6], ['koto', 4, 8], ['koto', 2, 11], ['koto', 0, 14], ['flute', 2, 4], ['flute', 1, 12], ['perc', 0, 0], ['perc', 0, 8], ['perc', 1, 6], ['perc', 1, 14]] },
  fenetre: { gamme: 'hirajoshi', tempo: 64, swing: 0.08, notes: [['koto', 3, 0], ['koto', 2, 2], ['koto', 4, 5], ['koto', 1, 8], ['koto', 3, 10], ['koto', 2, 13], ['flute', 3, 0], ['flute', 2, 7], ['perc', 2, 4], ['perc', 2, 12], ['perc', 0, 8]] },
  lanterne: { gamme: 'in', tempo: 68, swing: 0.1, notes: [['koto', 1, 0], ['koto', 4, 4], ['koto', 3, 6], ['koto', 0, 8], ['koto', 2, 12], ['flute', 0, 2], ['flute', 4, 9], ['perc', 0, 0], ['perc', 0, 10], ['perc', 1, 12]] },
  tatami: { gamme: 'yo', tempo: 84, swing: 0.2, notes: [['koto', 0, 0], ['koto', 2, 2], ['koto', 3, 4], ['koto', 2, 6], ['koto', 4, 8], ['koto', 3, 10], ['koto', 1, 12], ['koto', 2, 14], ['flute', 1, 0], ['flute', 3, 8], ['perc', 0, 0], ['perc', 1, 4], ['perc', 0, 8], ['perc', 1, 12], ['perc', 2, 2], ['perc', 2, 6], ['perc', 2, 10], ['perc', 2, 14]] },
};
export const NOM_PAR_DEFAUT = 'Ma boucle';

/** Composition d'exemple pour une scène. */
export function exemple(scene = 'soir') {
  const e = EXEMPLES[scene] ?? EXEMPLES.soir;
  return normaliser({ nom: NOM_PAR_DEFAUT, scene, gamme: e.gamme, tempo: e.tempo, swing: e.swing, pistes: depuis(e), pluie: scene === 'fenetre' });
}
/** Composition vierge. */
export const vierge = (scene = 'soir') => normaliser({ nom: NOM_PAR_DEFAUT, scene, pistes: pistesVides() });

/**
 * Ramène des données quelconques (importées, synchronisées, anciennes) à une composition sûre : pas 0/1, nombres bornés,
 * gamme et scène connues, nom court sans caractère de contrôle. Ne lance jamais d'exception.
 */
export function normaliser(d) {
  const src = d && typeof d === 'object' ? d : {};
  const p = {};
  for (const def of PISTES) {
    const lues = Array.isArray(src.pistes?.[def.id]) ? src.pistes[def.id] : [];
    p[def.id] = Array.from({ length: def.lignes }, (_, i) => {
      const s = typeof lues[i] === 'string' ? lues[i] : '';
      return Array.from({ length: PAS }, (__, k) => (s[k] === '1' ? '1' : '0')).join('');
    });
  }
  const vol = (x, def) => { const n = Number(x); return Number.isFinite(n) ? Math.round(clamp(n, 0, 1) * 100) / 100 : def; };
  const nom = String(typeof src.nom === 'string' ? src.nom : NOM_PAR_DEFAUT).replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) || NOM_PAR_DEFAUT;
  const t = Number(src.tempo);
  const sw = Number(src.swing);
  return {
    v: 1, nom,
    scene: Object.prototype.hasOwnProperty.call(SCENES, src.scene) ? src.scene : 'soir',
    gamme: Object.prototype.hasOwnProperty.call(GAMMES, src.gamme) ? src.gamme : 'yo',
    tempo: Number.isFinite(t) ? Math.round(clamp(t, TEMPO.min, TEMPO.max)) : TEMPO.defaut,
    swing: Number.isFinite(sw) ? Math.round(clamp(sw, 0, SWING_MAX) * 100) / 100 : 0.12,
    pistes: p,
    volumes: { koto: vol(src.volumes?.koto, 0.8), flute: vol(src.volumes?.flute, 0.6), perc: vol(src.volumes?.perc, 0.6) },
    pluie: src.pluie === true,
  };
}
export const copier = (c) => normaliser(JSON.parse(JSON.stringify(c)));
/** Nombre de notes posées. */
export const nbNotes = (c) => PISTES.reduce((n, p) => n + c.pistes[p.id].reduce((m, s) => m + [...s].filter((x) => x === '1').length, 0), 0);
export const estVide = (c) => nbNotes(c) === 0;
/** Fusion de deux compositions en conflit : union des notes, valeurs de réglage de la plus récente (premier argument). */
export function fusionner(a, b) {
  const r = copier(a);
  for (const p of PISTES) r.pistes[p.id] = r.pistes[p.id].map((s, i) => [...s].map((x, k) => (x === '1' || b.pistes[p.id][i][k] === '1' ? '1' : '0')).join(''));
  return r;
}
/** Bascule d'un pas ; rend une nouvelle composition. */
export function basculer(c, id, ligne, pas) {
  const r = copier(c);
  const s = r.pistes[id][ligne];
  r.pistes[id][ligne] = s.slice(0, pas) + (s[pas] === '1' ? '0' : '1') + s.slice(pas + 1);
  return r;
}

/** Notes à jouer au pas `i` : [{ piste, ligne, midi? }]. */
export function notesDuPas(c, i) {
  const out = [];
  for (const def of PISTES) {
    c.pistes[def.id].forEach((s, ligne) => {
      if (s[i] !== '1') return;
      out.push(def.melodique ? { piste: def.id, ligne, midi: midiDuDegre(c.gamme, def.base, ligne) } : { piste: def.id, ligne });
    });
  }
  return out;
}
/** Durée d'un pas (seconde) ; les pas impairs sont retardés du swing. */
export const dureePas = (tempo) => 60 / tempo / 4;
export const retardPas = (c, i) => (i % 2 ? c.swing * dureePas(c.tempo) : 0);

// ============================================================================================ moteur Web Audio

/** Instruments : chaque fonction programme un son à l'instant `t` du contexte `ac`, branché sur `dest`. */
function enveloppe(g, t, a, crete, dec) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(crete, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + dec); }

export function creerInstruments(ac, bruit) {
  const koto = (m, t, dest, dur) => {
    const f = hz(m), o = ac.createOscillator(), o2 = ac.createOscillator(), filtre = ac.createBiquadFilter(), g = ac.createGain();
    o.type = 'sawtooth'; o2.type = 'triangle';
    o.frequency.setValueAtTime(f * 1.012, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.04); o2.frequency.value = f * 2;
    filtre.type = 'lowpass'; filtre.Q.value = 1.2; filtre.frequency.setValueAtTime(3400, t); filtre.frequency.exponentialRampToValueAtTime(700, t + 0.5);
    enveloppe(g, t, 0.004, 0.2, Math.max(0.6, dur));
    const g2 = ac.createGain(); g2.gain.value = 0.22;
    o.connect(filtre); o2.connect(g2); g2.connect(filtre); filtre.connect(g); g.connect(dest);
    o.start(t); o2.start(t); o.stop(t + dur + 0.9); o2.stop(t + dur + 0.9);
  };
  const flute = (m, t, dest, dur) => {
    const f = hz(m + 12), o = ac.createOscillator(), lfo = ac.createOscillator(), lg = ac.createGain(), g = ac.createGain(), souffle = ac.createBufferSource(), bp = ac.createBiquadFilter(), sg = ac.createGain();
    o.type = 'sine'; o.frequency.value = f; lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.006, t + dur * 0.6); lfo.connect(lg); lg.connect(o.frequency);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.16, t + 0.09); g.gain.setValueAtTime(0.16, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.35);
    souffle.buffer = bruit(); bp.type = 'bandpass'; bp.frequency.value = f * 2; bp.Q.value = 3; sg.gain.setValueAtTime(0.0001, t); sg.gain.linearRampToValueAtTime(0.03, t + 0.05); sg.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.2);
    o.connect(g); souffle.connect(bp); bp.connect(sg); sg.connect(g); g.connect(dest);
    o.start(t); lfo.start(t); souffle.start(t, Math.random() * 0.5); o.stop(t + dur + 0.5); lfo.stop(t + dur + 0.5); souffle.stop(t + dur + 0.5);
  };
  const perc = (ligne, t, dest) => {
    if (ligne === 0) { // tambour doux
      const o = ac.createOscillator(), g = ac.createGain(); o.frequency.setValueAtTime(130, t); o.frequency.exponentialRampToValueAtTime(52, t + 0.22); enveloppe(g, t, 0.004, 0.55, 0.4); o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.5);
    } else if (ligne === 1) { // claves de bois
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(1750, t); o.frequency.exponentialRampToValueAtTime(1500, t + 0.05); enveloppe(g, t, 0.001, 0.3, 0.07); o.connect(g); g.connect(dest); o.start(t); o.stop(t + 0.12);
    } else { // grelot : quelques éclats de bruit aigu
      for (let k = 0; k < 3; k++) { const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = bruit(); f.type = 'highpass'; f.frequency.value = 6500; enveloppe(g, t + k * 0.03, 0.002, 0.07, 0.05); s.connect(f); f.connect(g); g.connect(dest); s.start(t + k * 0.03, Math.random() * 0.5); s.stop(t + k * 0.03 + 0.12); }
    }
  };
  return { koto, flute, perc };
}

/**
 * Moteur de lecture. `creerContexte` n'est appelé qu'à la première demande de son (donc après un geste).
 * @param {{ creerContexte?: () => AudioContext|null, surPas?: (pas:number|-1) => void, lire: () => any }} o `lire()` rend la composition courante.
 */
export function creerMoteur({ creerContexte, surPas, lire }) {
  const fabrique = creerContexte ?? (() => { const C = globalThis.AudioContext || globalThis.webkitAudioContext; return C ? new C() : null; });
  let ac = null, sortie = null, mix = null, instr = null, tampon = null, minuteur = 0, pas = 0, prochain = 0, joue = false, detruit = false;
  const bruit = () => { if (tampon) return tampon; const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return (tampon = b); };

  function contexte() {
    if (detruit) return null;
    if (ac) { if (ac.state === 'suspended') ac.resume?.(); return ac; }
    ac = fabrique(); if (!ac) return null;
    const st = creerStudio(ac); st.vinyle(0.35); // chaîne lofi commune : bande, filtre, réverbération, vinyle
    sortie = ac.createGain(); sortie.gain.value = 0.9; sortie.connect(st.entree);
    const env = ac.createGain(); env.gain.value = 0.28; sortie.connect(env); env.connect(st.envoi);
    mix = {}; for (const p of PISTES) { mix[p.id] = ac.createGain(); mix[p.id].connect(sortie); }
    instr = creerInstruments(ac, bruit);
    return ac;
  }
  function jouerNote(n, c, t) {
    const dur = dureePas(c.tempo) * 3, dest = mix[n.piste];
    if (n.piste === 'koto') instr.koto(n.midi, t, dest, dur); else if (n.piste === 'flute') instr.flute(n.midi, t, dest, dur); else instr.perc(n.ligne, t, dest);
  }
  function appliquerVolumes(c) { if (!mix) return; for (const p of PISTES) mix[p.id].gain.value = c.volumes[p.id] ?? 0.7; }
  function planifier() {
    const c = lire(); appliquerVolumes(c);
    while (next() < ac.currentTime + 0.12) {
      const t = prochain + retardPas(c, pas);
      for (const n of notesDuPas(c, pas)) jouerNote(n, c, t);
      const s = pas; setTimeout(() => { if (joue && !detruit) surPas?.(s); }, Math.max(0, (t - ac.currentTime) * 1000));
      prochain += dureePas(c.tempo); pas = (pas + 1) % PAS;
    }
  }
  const next = () => prochain;
  return {
    /** Démarre la boucle (à appeler depuis un geste). Rend faux si l'audio est indisponible. */
    lancer() { if (joue) return true; if (!contexte()) return false; joue = true; pas = 0; prochain = ac.currentTime + 0.06; planifier(); minuteur = setInterval(planifier, 25); return true; },
    arreter() { if (!joue) return; joue = false; clearInterval(minuteur); minuteur = 0; surPas?.(-1); },
    /** Aperçu d'une seule note quand on la pose. */
    apercu(id, ligne) {
      if (!contexte()) return;
      const c = lire(); appliquerVolumes(c); const def = piste(id); if (!def) return;
      jouerNote(def.melodique ? { piste: id, ligne, midi: midiDuDegre(c.gamme, def.base, ligne) } : { piste: id, ligne }, c, ac.currentTime + 0.01);
    },
    joue: () => joue,
    contexteCree: () => ac !== null,
    detruire() { detruit = true; joue = false; clearInterval(minuteur); minuteur = 0; const a = ac; ac = null; try { a?.close?.(); } catch { /* déjà fermé */ } },
  };
}
