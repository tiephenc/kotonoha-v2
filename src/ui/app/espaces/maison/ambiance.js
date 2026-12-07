// KOTONOHA 2 · ambiances sonores des excursions, de pure synthèse (Web Audio, aucun fichier) : le vent dans les cèdres, le
// ruisseau, les oiseaux le jour, la cloche du temple au loin, les grillons et les grenouilles la nuit, le brame d'un cerf à
// l'automne ; à l'onsen, l'eau de la source ; au cap, les vagues et les mouettes. Ne démarre que sur un geste (navigateurs),
// monte et s'éteint en fondu ; le volume reste bas, sous la musique.

let AC = null, BRUIT = null;
const ac = () => {
  try {
    AC = AC ?? new (window.AudioContext ?? window.webkitAudioContext)();
    if (AC.state === 'suspended') AC.resume();
    return AC;
  } catch { return null; }
};
/** Deux secondes de bruit blanc, bouclées. */
function bruit(a) {
  if (!BRUIT) {
    BRUIT = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    const d = BRUIT.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = a.createBufferSource(); s.buffer = BRUIT; s.loop = true; return s;
}

let actuel = null;
/** Une nappe : bruit filtré, gain modulé lentement (vent, ruisseau, vagues). */
function nappe(a, sortie, { type = 'bandpass', f = 500, q = 0.7, vol = 0.03, lfo = 0.07, prof = 0.5 }) {
  const s = bruit(a), fl = a.createBiquadFilter(), gn = a.createGain(), o = a.createOscillator(), og = a.createGain();
  fl.type = type; fl.frequency.value = f; fl.Q.value = q; gn.gain.value = vol;
  o.frequency.value = lfo; og.gain.value = vol * prof; o.connect(og).connect(gn.gain);
  s.connect(fl).connect(gn).connect(sortie); s.start(); o.start();
  return [s, o];
}
/** Une note glissée (oiseau, grenouille, mouette, cerf). */
function appel(a, sortie, t, f0, f1, d, vol, type = 'sine') {
  const o = a.createOscillator(), g = a.createGain(); o.type = type;
  o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + Math.min(0.03, d / 4)); g.gain.exponentialRampToValueAtTime(0.0005, t + d);
  o.connect(g).connect(sortie); o.start(t); o.stop(t + d + 0.05);
}
/** Cloche de bronze : partiels inharmoniques, battements, longue résonance. */
function bronze(a, sortie, t, vol) {
  for (const [m, v, d] of [[1, 1, 9], [1.004, 0.6, 9], [2.0, 0.5, 6], [2.76, 0.35, 5], [4.07, 0.22, 3.5], [5.4, 0.12, 2.5]]) {
    const o = a.createOscillator(), g = a.createGain(); o.frequency.value = 98 * m;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol * v, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0003, t + d);
    o.connect(g).connect(sortie); o.start(t); o.stop(t + d + 0.1);
  }
}

const EVENEMENTS = {
  oiseau(a, s) {
    const t = a.currentTime + 0.05, base = 2300 + Math.random() * 1400, n = 3 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) appel(a, s, t + i * 0.11, base * (1 + (i % 2) * 0.18), base * (1.25 - (i % 2) * 0.2), 0.08, 0.025);
  },
  rossignol(a, s) {
    // un long appel tenu, puis une petite roulade qui monte
    const t = a.currentTime + 0.05;
    appel(a, s, t, 1250, 1320, 0.8, 0.03);
    for (let i = 0; i < 4; i++) appel(a, s, t + 1.0 + i * 0.09, 1900 + i * 160, 2500 + i * 120, 0.08, 0.025);
    appel(a, s, t + 1.45, 2200, 1500, 0.35, 0.028);
  },
  cloche(a, s) { bronze(a, s, a.currentTime + 0.05, 0.035); },
  grillons(a, s) {
    const t0 = a.currentTime + 0.05;
    for (let k = 0; k < 6; k++) {
      const t = t0 + k * 0.7, o = a.createOscillator(), g = a.createGain(), am = a.createOscillator(), ag = a.createGain();
      o.frequency.value = 4100 + Math.random() * 300; am.frequency.value = 28; ag.gain.value = 0.008;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.008, t + 0.05); g.gain.linearRampToValueAtTime(0, t + 0.45);
      am.connect(ag).connect(g.gain); o.connect(g).connect(s); o.start(t); am.start(t); o.stop(t + 0.5); am.stop(t + 0.5);
    }
  },
  grenouille(a, s) { const t = a.currentTime + 0.05; for (let i = 0; i < 5; i++) appel(a, s, t + i * 0.16, 880, 1260, 0.1, 0.02); },
  chouette(a, s) { const t = a.currentTime + 0.05; appel(a, s, t, 390, 370, 0.45, 0.04); appel(a, s, t + 0.7, 395, 360, 0.7, 0.04); },
  cerf(a, s) { const t = a.currentTime + 0.05; appel(a, s, t, 1700, 820, 0.9, 0.03); },
  mouette(a, s) {
    const t = a.currentTime + 0.05, f = a.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2400; f.connect(s);
    for (let i = 0; i < 3; i++) appel(a, f, t + i * 0.32, 1500, 950, 0.26, 0.02, 'sawtooth');
  },
};
/** Ce qu'on entend dans chaque lieu : nappes et petits événements (période moyenne en secondes). */
function programme(lieu, nuit, saison) {
  if (lieu === 'port') return { nappes: [{ type: 'lowpass', f: 520, q: 0.5, vol: 0.06, lfo: 0.11, prof: 0.8 }, { type: 'highpass', f: 2800, q: 0.4, vol: 0.012, lfo: 0.11, prof: 0.9 }],
    ev: nuit ? [['grillons', 14]] : [['mouette', 16]] };
  const nappes = [{ f: 420, q: 0.5, vol: 0.022, lfo: 0.06, prof: 0.7 }, { f: 2400, q: 1.1, vol: lieu === 'onsen' ? 0.012 : 0.016, lfo: 2.3, prof: 0.25 }];
  if (lieu === 'onsen') nappes.push({ f: 900, q: 0.9, vol: 0.026, lfo: 3.1, prof: 0.2 });
  const ev = nuit ? [['grillons', 9], ['grenouille', 22], ['chouette', 50], ['cloche', 90]]
    : [['oiseau', 7], ['cloche', 80], ...(saison === 'printemps' || saison === 'ete' ? [['rossignol', 30]] : [])];
  if (saison === 'automne') ev.push(['cerf', 60]);
  if (saison === 'hiver') return { nappes, ev: ev.filter(([e]) => e !== 'grillons' && e !== 'grenouille') };
  return { nappes, ev };
}

export const AMBIANCE = {
  /** Lance (ou garde) l'ambiance d'un lieu. Sans effet si elle joue déjà pour ce lieu et ce moment. */
  lancer(lieu, { moment = 'jour', saison = 'ete' } = {}) {
    const nuit = moment === 'soir' || moment === 'nuit', cle = `${lieu}|${nuit}|${saison}`;
    if (actuel?.cle === cle) { ac(); return true; }
    AMBIANCE.arreter();
    const a = ac(); if (!a) return false;
    const sortie = a.createGain(); sortie.gain.setValueAtTime(0, a.currentTime); sortie.gain.linearRampToValueAtTime(1, a.currentTime + 2.5); sortie.connect(a.destination);
    const p = programme(lieu, nuit, saison), sources = p.nappes.flatMap((n) => nappe(a, sortie, n)), minuteurs = [];
    for (const [nom, periode] of p.ev) {
      const suivant = () => { minuteurs.push(setTimeout(() => { if (actuel?.cle !== cle) return; EVENEMENTS[nom](a, sortie); suivant(); }, (periode * (0.5 + Math.random())) * 1000)); };
      suivant();
    }
    actuel = { cle, sortie, sources, minuteurs };
    return true;
  },
  /** La cloche sonnée de près. */
  cloche() { const a = ac(); if (!a) return; const s = a.createGain(); s.gain.value = 1; s.connect(a.destination); bronze(a, s, a.currentTime + 0.05, 0.12); setTimeout(() => s.disconnect(), 10000); },
  arreter() {
    if (!actuel) return;
    const { sortie, sources, minuteurs } = actuel; actuel = null;
    minuteurs.forEach(clearTimeout);
    try { const a = sortie.context; sortie.gain.cancelScheduledValues(a.currentTime); sortie.gain.setValueAtTime(sortie.gain.value, a.currentTime); sortie.gain.linearRampToValueAtTime(0, a.currentTime + 0.6); } catch { /* déjà coupé */ }
    setTimeout(() => { for (const s of sources) { try { s.stop(); } catch { /* déjà arrêté */ } } try { sortie.disconnect(); } catch { /* déjà coupé */ } }, 700);
  },
  joue: () => !!actuel,
};
