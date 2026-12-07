// KOTONOHA 2 · les ambiances sonores de la maison, du quartier et des excursions, de pure synthèse (Web Audio, aucun fichier).
//  - un fond par lieu : la rumeur de la ville et les voitures dans la rue, le bois qui craque et la ville étouffée dans la maison,
//    le shishi-odoshi et l'eau au jardin, la ville au loin sur le toit (rumeur, voix étouffées, métro, sirènes), la foule, les annonces et les trains à la gare,
//    les halls qui résonnent (gare, aéroport, musée), le projecteur du cinéma, l'horloge et les pages de la bibliothèque ;
//    le ruisseau, les oiseaux et la cloche au temple (aucun vent : il s'entendait comme la mer) ; les vagues et les mouettes au cap ;
//  - les pas de l'avatar, selon le sol (parquet, tatami, gravier, béton, carrelage, moquette, dalles), avec parfois une latte
//    qui craque ; les portes, les shōji qui coulissent, les escaliers, l'échelle, le toboggan, le train, le taxi, le bus, le vélo,
//    l'avion ; les petits bruits des objets (le distributeur, le bassin, le pop-corn, l'oracle, la pièce dans le tronc…).
// Ne démarre que sur un geste (navigateurs). Un réglage (actif, volume) est gardé sur l'appareil ; le son baisse quand la
// musique joue. Les salles et les halls ont leur réverbération (réponse impulsionnelle calculée).

let AC = null, BRUIT = null, MAITRE = null, ATTENUE = false;
const CLE = 'kotonoha.maison.ambiance';
const REGLAGE = (() => {
  try { const r = JSON.parse(localStorage.getItem(CLE) ?? 'null'); if (r && typeof r.actif === 'boolean' && Number.isFinite(r.volume)) return { actif: r.actif, volume: Math.min(1, Math.max(0, r.volume)) }; } catch { /* réglage par défaut */ }
  return { actif: true, volume: 0.7 };
})();
const gainMaitre = () => (REGLAGE.actif ? REGLAGE.volume * 1.4 * (ATTENUE ? 0.5 : 1) : 0);

const ac = () => {
  try {
    if (!AC) {
      AC = new (window.AudioContext ?? window.webkitAudioContext)();
      MAITRE = AC.createGain(); MAITRE.gain.value = gainMaitre(); MAITRE.connect(AC.destination);
      document.addEventListener('visibilitychange', () => { if (!AC) return; if (document.hidden) AC.suspend?.()?.catch?.(() => {}); else if (actuel) AC.resume?.()?.catch?.(() => {}); });
    }
    if (AC.state === 'suspended' && !document.hidden) AC.resume()?.catch?.(() => {});
    return AC;
  } catch { return null; }
};
const majMaitre = () => { if (AC && MAITRE) MAITRE.gain.setTargetAtTime(gainMaitre(), AC.currentTime, 0.2); };
const hasard = (a, b) => a + Math.random() * (b - a);

/** Deux secondes de bruit blanc, bouclées ; chaque son part d'un endroit différent du tampon. */
function bruit(a) {
  if (!BRUIT) {
    BRUIT = a.createBuffer(1, a.sampleRate * 2, a.sampleRate);
    const d = BRUIT.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }
  const s = a.createBufferSource(); s.buffer = BRUIT; s.loop = true; return s;
}
/** Un panoramique (-1 à gauche, 1 à droite), quand le navigateur le permet. */
function pan(a, dest, p) {
  if (!a.createStereoPanner) return dest;
  const n = a.createStereoPanner(); n.pan.value = Math.max(-1, Math.min(1, p)); n.connect(dest); return n;
}
/** Une réverbération : bruit qui décroît, en stéréo. */
function salle(a, duree, decroit) {
  const n = Math.floor(a.sampleRate * duree), b = a.createBuffer(2, n, a.sampleRate);
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** decroit; }
  const v = a.createConvolver(); v.buffer = b; return v;
}

/* ——— briques ——— */
/** Un souffle de bruit filtré, bref ou long (pas, clics, eau, vent, freins). */
function souffle(a, dest, t, { type = 'bandpass', f = 1000, f1 = null, q = 1, d = 0.2, vol = 0.05, att = 0.005 }) {
  const s = bruit(a), fl = a.createBiquadFilter(), g = a.createGain();
  fl.type = type; fl.frequency.setValueAtTime(f, t); if (f1) fl.frequency.exponentialRampToValueAtTime(f1, t + d); fl.Q.value = q;
  g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + att); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
  s.connect(fl).connect(g).connect(dest); s.start(t, Math.random() * 1.5); s.stop(t + d + 0.05);
}
/** Une note glissée (oiseau, cloche, sonnerie, moteur). */
function ton(a, dest, t, { f, f1 = null, type = 'sine', d = 0.2, vol = 0.03, att = null, filtre = null }) {
  const o = a.createOscillator(), g = a.createGain(); o.type = type;
  o.frequency.setValueAtTime(f, t); if (f1) o.frequency.exponentialRampToValueAtTime(f1, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + (att ?? Math.min(0.03, d / 4))); g.gain.exponentialRampToValueAtTime(0.0005, t + d);
  let sortie = dest;
  if (filtre) { const fl = a.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = filtre; fl.connect(dest); sortie = fl; }
  o.connect(g).connect(sortie); o.start(t); o.stop(t + d + 0.05);
}
/** Le bois qui craque : une scie frottée (frottement collé-glissé), filtrée, à peine audible. */
function grincement(a, dest, t, vol = 0.02, d = hasard(0.45, 1.1), grave = false) {
  const o = a.createOscillator(), bp = a.createBiquadFilter(), g = a.createGain(), am = a.createOscillator(), amg = a.createGain();
  const f0 = grave ? hasard(70, 110) : hasard(140, 260);
  o.type = 'sawtooth'; o.frequency.setValueAtTime(f0, t); o.frequency.linearRampToValueAtTime(f0 * hasard(1.1, 1.35), t + d * 0.45); o.frequency.linearRampToValueAtTime(f0 * hasard(0.85, 1), t + d);
  bp.type = 'bandpass'; bp.frequency.value = grave ? hasard(500, 800) : hasard(1000, 1900); bp.Q.value = 3;
  am.type = 'square'; am.frequency.value = hasard(16, 40); amg.gain.value = vol * 0.8;
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.06); g.gain.linearRampToValueAtTime(vol * 0.6, t + d * 0.8); g.gain.linearRampToValueAtTime(0, t + d);
  am.connect(amg).connect(g.gain); o.connect(bp).connect(g).connect(dest);
  o.start(t); am.start(t); o.stop(t + d + 0.05); am.stop(t + d + 0.05);
}
/** Cloche de bronze : partiels inharmoniques, battements, longue résonance. */
function bronze(a, dest, t, vol) {
  for (const [m, v, d] of [[1, 1, 9], [1.004, 0.6, 9], [2.0, 0.5, 6], [2.76, 0.35, 5], [4.07, 0.22, 3.5], [5.4, 0.12, 2.5]]) ton(a, dest, t, { f: 98 * m, d, vol: vol * v, att: 0.02 });
}
/** Une petite cloche de verre ou de métal (fūrin, verre, sonnette, carillon). */
function clochette(a, dest, t, f, vol, d = 1.2) { for (const [m, v] of [[1, 1], [2.76, 0.4], [5.4, 0.15]]) ton(a, dest, t, { f: f * m, d: d / m ** 0.3, vol: vol * v, att: 0.004 }); }

/* ——— les pas ——— */
const PAS = {
  bois(a, s, t) { ton(a, s, t, { f: 120, f1: 70, d: 0.09, vol: 0.05 }); souffle(a, s, t, { f: 700, q: 1.2, d: 0.06, vol: 0.025 }); if (Math.random() < 0.08) grincement(a, s, t + 0.04, 0.012, hasard(0.3, 0.6)); },
  tatami(a, s, t) { souffle(a, s, t, { type: 'lowpass', f: 520, d: 0.13, vol: 0.04, att: 0.02 }); souffle(a, s, t + 0.02, { type: 'highpass', f: 3200, d: 0.08, vol: 0.006, att: 0.02 }); },
  gravier(a, s, t) { for (let i = 0; i < 6; i++) souffle(a, s, t + i * 0.012 + Math.random() * 0.01, { f: hasard(2300, 4600), q: 2, d: 0.025, vol: 0.018 }); souffle(a, s, t, { type: 'lowpass', f: 900, d: 0.11, vol: 0.02 }); },
  beton(a, s, t) { souffle(a, s, t, { f: 1800, q: 1.5, d: 0.05, vol: 0.04 }); ton(a, s, t, { f: 170, f1: 110, d: 0.05, vol: 0.02 }); },
  asphalte(a, s, t) { souffle(a, s, t, { f: 1400, q: 1.2, d: 0.06, vol: 0.035 }); ton(a, s, t, { f: 150, f1: 100, d: 0.05, vol: 0.02 }); },
  carrelage(a, s, t) { souffle(a, s, t, { f: 2600, q: 3, d: 0.07, vol: 0.04 }); ton(a, s, t, { f: 880, d: 0.03, vol: 0.006 }); },
  moquette(a, s, t) { souffle(a, s, t, { type: 'lowpass', f: 320, d: 0.1, vol: 0.035, att: 0.02 }); },
  pierre(a, s, t) { souffle(a, s, t, { f: 1300, q: 1, d: 0.06, vol: 0.035 }); souffle(a, s, t, { type: 'lowpass', f: 380, d: 0.08, vol: 0.03 }); },
  mousse(a, s, t) { souffle(a, s, t, { type: 'lowpass', f: 800, d: 0.12, vol: 0.022, att: 0.02 }); },
};
/** Le sol de chaque lieu. */
const SOL = { salon: 'bois', chambre: 'tatami', jardin: 'gravier', toit: 'beton', rue: 'asphalte', cinema: 'moquette', bibliotheque: 'bois', musee: 'carrelage',
  gare: 'carrelage', aeroport: 'carrelage', club: 'beton', foret: 'pierre', onsen: 'pierre', port: 'beton', escale: 'gravier' };

/* ——— les bruits ponctuels ——— */
const EFFETS = {
  porte(a, s, t) { souffle(a, s, t, { type: 'highpass', f: 3000, d: 0.03, vol: 0.05 }); grincement(a, s, t + 0.05, 0.014, 0.45); ton(a, s, t + 0.55, { f: 95, f1: 60, d: 0.16, vol: 0.07 }); souffle(a, s, t + 0.55, { type: 'lowpass', f: 500, d: 0.15, vol: 0.04 }); },
  coulisse(a, s, t) { souffle(a, s, t, { f: 1300, f1: 700, q: 0.8, d: 0.5, vol: 0.035, att: 0.12 }); ton(a, s, t + 0.48, { f: 320, f1: 260, d: 0.06, vol: 0.03 }); },
  portillon(a, s, t) { grincement(a, s, t, 0.02, 0.8, true); for (let i = 0; i < 5; i++) souffle(a, s, t + 0.1 + i * 0.07, { f: hasard(1500, 2600), q: 4, d: 0.03, vol: 0.02 }); },
  escalier(a, s, t, montee) { for (let i = 0; i < 6; i++) PAS.bois(a, s, t + i * (montee ? 0.2 : 0.16)); grincement(a, s, t + 0.3, 0.012, 0.5); },
  echelle(a, s, t) { for (let i = 0; i < 5; i++) { ton(a, s, t + i * 0.22, { f: 1150 + i * 30, type: 'triangle', d: 0.12, vol: 0.012 }); souffle(a, s, t + i * 0.22, { f: 3000, q: 2, d: 0.04, vol: 0.02 }); } },
  toboggan(a, s, t) { souffle(a, s, t, { f: 2000, f1: 260, q: 0.9, d: 1.5, vol: 0.07, att: 0.25 }); souffle(a, s, t + 0.1, { type: 'lowpass', f: 220, d: 1.3, vol: 0.04, att: 0.3 }); souffle(a, s, t + 1.35, { type: 'lowpass', f: 600, d: 0.25, vol: 0.06 }); },
  train(a, s, t) {
    souffle(a, s, t, { type: 'lowpass', f: 320, d: 3.2, vol: 0.09, att: 0.8 });
    for (let i = 0; i < 8; i++) for (const k of [0, 0.09]) souffle(a, s, t + 0.4 + i * 0.34 + k, { f: 900, q: 2, d: 0.05, vol: 0.045 });
  },
  taxi(a, s, t) { ton(a, s, t, { f: 80, f1: 55, d: 0.2, vol: 0.09 }); souffle(a, s, t, { type: 'lowpass', f: 500, d: 0.15, vol: 0.05 }); ton(a, s, t + 0.5, { f: 50, f1: 95, type: 'sawtooth', d: 2.4, vol: 0.025, att: 0.6, filtre: 380 }); },
  bus(a, s, t) { souffle(a, s, t, { type: 'highpass', f: 2400, d: 0.9, vol: 0.045, att: 0.02 }); ton(a, s, t + 0.6, { f: 42, f1: 72, type: 'sawtooth', d: 2.6, vol: 0.035, att: 0.7, filtre: 300 }); },
  velo(a, s, t) { clochette(a, s, t, 3200, 0.03, 0.6); clochette(a, s, t + 0.18, 3200, 0.025, 0.6); for (let i = 0; i < 14; i++) souffle(a, s, t + 0.5 + i * 0.09, { f: 4200, q: 6, d: 0.015, vol: 0.012 }); },
  avion(a, s, t) { souffle(a, s, t, { type: 'lowpass', f: 300, f1: 1500, d: 3.6, vol: 0.09, att: 1.6 }); souffle(a, s, t + 0.4, { type: 'highpass', f: 4000, d: 3, vol: 0.02, att: 1.4 }); },
  distributeur(a, s, t) { ton(a, s, t, { f: 72, f1: 48, d: 0.28, vol: 0.12 }); souffle(a, s, t, { type: 'lowpass', f: 900, d: 0.2, vol: 0.07 }); for (let i = 0; i < 4; i++) souffle(a, s, t + 0.3 + i * 0.08, { f: 2400, q: 5, d: 0.03, vol: 0.025 }); },
  koi(a, s, t) { ton(a, s, t, { f: 720, f1: 180, d: 0.13, vol: 0.05 }); souffle(a, s, t, { f: 1300, q: 1, d: 0.12, vol: 0.025 }); },
  popcorn(a, s, t) { for (let i = 0; i < 12; i++) souffle(a, s, t + Math.random() * 1.6, { f: hasard(1800, 3600), q: 3, d: 0.03, vol: 0.04 }); },
  eau(a, s, t) { souffle(a, s, t, { f: 950, q: 0.6, d: 1.5, vol: 0.045, att: 0.25 }); for (let i = 0; i < 6; i++) ton(a, s, t + 0.2 + Math.random() * 1.1, { f: hasard(900, 1600), f1: hasard(1800, 2600), d: 0.05, vol: 0.008 }); },
  bain(a, s, t) { souffle(a, s, t, { type: 'lowpass', f: 1500, d: 0.7, vol: 0.08, att: 0.03 }); EFFETS.eau(a, s, t + 0.3); },
  omikuji(a, s, t) { for (let i = 0; i < 14; i++) souffle(a, s, t + i * 0.07 + Math.random() * 0.02, { f: hasard(1300, 2000), q: 4, d: 0.025, vol: 0.04 }); souffle(a, s, t + 1.2, { f: 1600, q: 3, d: 0.05, vol: 0.05 }); },
  piece(a, s, t) { clochette(a, s, t, 2600, 0.02, 0.4); souffle(a, s, t + 0.25, { f: 1500, q: 3, d: 0.04, vol: 0.03 }); souffle(a, s, t + 0.34, { f: 1300, q: 3, d: 0.04, vol: 0.02 }); },
  verre(a, s, t) { clochette(a, s, t, 3100, 0.02, 0.5); },
  corne(a, s, t) { ton(a, s, t, { f: 110, type: 'sawtooth', d: 2.4, vol: 0.035, att: 0.35, filtre: 480 }); ton(a, s, t, { f: 165, type: 'sawtooth', d: 2.2, vol: 0.015, att: 0.35, filtre: 480 }); },
  coque(a, s, t) { grincement(a, s, t, 0.02, 1.2, true); EFFETS.eau(a, s, t + 0.2); },
  futon(a, s, t) { souffle(a, s, t, { type: 'lowpass', f: 700, d: 0.6, vol: 0.04, att: 0.15 }); },
  lanterne(a, s, t) { souffle(a, s, t, { type: 'highpass', f: 2500, d: 0.05, vol: 0.03 }); ton(a, s, t + 0.04, { f: 600, d: 0.08, vol: 0.01 }); },
  page(a, s, t) { souffle(a, s, t, { f: 3000, f1: 1400, q: 0.8, d: 0.32, vol: 0.02, att: 0.08 }); },
  grincement(a, s, t) { grincement(a, s, t, 0.02); },
  juste(a, s, t) { clochette(a, s, t, 1568, 0.03, 0.7); clochette(a, s, t + 0.12, 2093, 0.03, 0.9); },
  faux(a, s, t) { ton(a, s, t, { f: 220, f1: 150, type: 'triangle', d: 0.45, vol: 0.04 }); },
  plouf(a, s, t) { ton(a, s, t, { f: 520, f1: 140, d: 0.12, vol: 0.05 }); souffle(a, s, t, { f: 1100, q: 1, d: 0.18, vol: 0.03 }); },
  /** Un indice ou un évènement étrange : une clochette de cérémonie (suzu), très légère, et le bol qui résonne. */
  rituel(a, s, t) { for (const [k, f] of [[0, 2093], [0.07, 2489], [0.13, 2794]]) clochette(a, s, t + k, f, 0.0045, 1.6); clochette(a, s, t + 0.2, 1046, 0.004, 3.2); },
  dechire(a, s, t) { souffle(a, s, t, { type: 'highpass', f: 2500, d: 0.25, vol: 0.05, att: 0.01 }); },
};

const TRANSITIONS = new Set(['porte', 'coulisse', 'portillon', 'escalier', 'echelle', 'toboggan', 'train', 'taxi', 'bus', 'velo', 'avion']);

/* ——— les petits événements des fonds sonores ——— */
const EVENEMENTS = {
  /** Le tonnerre, qui roule au loin. */
  tonnerre(a, s) { const t = a.currentTime + 0.05; souffle(a, s, t, { type: 'lowpass', f: 160, d: 3.4, vol: 0.09, att: 0.4 }); souffle(a, s, t + 0.3, { type: 'lowpass', f: 90, d: 2.6, vol: 0.07, att: 0.6 }); ton(a, s, t, { f: 46, f1: 32, d: 3, vol: 0.05, att: 0.5 }); },
  oiseau(a, s) { const t = a.currentTime + 0.05, base = hasard(2300, 3700), n = 3 + Math.floor(Math.random() * 4); for (let i = 0; i < n; i++) ton(a, s, t + i * 0.11, { f: base * (1 + (i % 2) * 0.18), f1: base * (1.25 - (i % 2) * 0.2), d: 0.08, vol: 0.022 }); },
  rossignol(a, s) { const t = a.currentTime + 0.05; ton(a, s, t, { f: 1250, f1: 1320, d: 0.8, vol: 0.028 }); for (let i = 0; i < 4; i++) ton(a, s, t + 1 + i * 0.09, { f: 1900 + i * 160, f1: 2500 + i * 120, d: 0.08, vol: 0.022 }); ton(a, s, t + 1.45, { f: 2200, f1: 1500, d: 0.35, vol: 0.025 }); },
  cloche(a, s) { bronze(a, s, a.currentTime + 0.05, 0.03); },
  grillons(a, s) {
    const t0 = a.currentTime + 0.05;
    for (let k = 0; k < 6; k++) {
      const t = t0 + k * 0.7, o = a.createOscillator(), g = a.createGain(), am = a.createOscillator(), ag = a.createGain();
      o.frequency.value = hasard(4100, 4400); am.frequency.value = 28; ag.gain.value = 0.007;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.007, t + 0.05); g.gain.linearRampToValueAtTime(0, t + 0.45);
      am.connect(ag).connect(g.gain); o.connect(g).connect(s); o.start(t); am.start(t); o.stop(t + 0.5); am.stop(t + 0.5);
    }
  },
  grenouille(a, s) { const t = a.currentTime + 0.05; for (let i = 0; i < 5; i++) ton(a, s, t + i * 0.16, { f: 880, f1: 1260, d: 0.1, vol: 0.018 }); },
  chouette(a, s) { const t = a.currentTime + 0.05; ton(a, s, t, { f: 390, f1: 370, d: 0.45, vol: 0.035 }); ton(a, s, t + 0.7, { f: 395, f1: 360, d: 0.7, vol: 0.035 }); },
  cerf(a, s) { ton(a, s, a.currentTime + 0.05, { f: 1700, f1: 820, d: 0.9, vol: 0.028 }); },
  mouette(a, s) { const t = a.currentTime + 0.05, p = pan(a, s, hasard(-0.8, 0.8)); for (let i = 0; i < 3; i++) ton(a, p, t + i * 0.32, { f: 1500, f1: 950, type: 'sawtooth', d: 0.26, vol: 0.018, filtre: 2400 }); },
  corbeau(a, s) { const t = a.currentTime + 0.05, p = pan(a, s, hasard(-0.9, 0.9)), n = 2 + Math.floor(Math.random() * 2); for (let i = 0; i < n; i++) ton(a, p, t + i * 0.45, { f: 540, f1: 430, type: 'sawtooth', d: 0.3, vol: 0.014, filtre: 1300 }); },
  /** La cigale du plein été (mi-in, min-min), au loin. */
  semi(a, s) {
    const t = a.currentTime + 0.05, p = pan(a, s, hasard(-0.7, 0.7));
    for (let i = 0; i < 7; i++) { const d = i === 6 ? 1.6 : 0.22; ton(a, p, t + i * 0.3, { f: 4300, f1: i === 6 ? 3900 : 4100, type: 'sawtooth', d, vol: 0.004, att: 0.05, filtre: 6000 }); }
  },
  /** Une voiture qui passe, de gauche à droite ou l'inverse ; plus sourde quand elle est loin. */
  voiture(a, s, loin = false) {
    const t = a.currentTime + 0.05, d = hasard(3, 4.5), sens = Math.random() < 0.5 ? 1 : -1, vol = loin ? 0.025 : 0.06;
    const src = bruit(a), fl = a.createBiquadFilter(), g = a.createGain(); fl.type = 'lowpass';
    fl.frequency.setValueAtTime(loin ? 180 : 300, t); fl.frequency.linearRampToValueAtTime(loin ? 360 : 1100, t + d / 2); fl.frequency.linearRampToValueAtTime(loin ? 180 : 280, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + d / 2); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    let sortie = s;
    if (a.createStereoPanner) { const p = a.createStereoPanner(); p.pan.setValueAtTime(-0.9 * sens, t); p.pan.linearRampToValueAtTime(0.9 * sens, t + d); p.connect(s); sortie = p; }
    src.connect(fl).connect(g).connect(sortie); src.start(t, Math.random()); src.stop(t + d + 0.1);
    ton(a, sortie, t, { f: hasard(60, 80), f1: hasard(45, 55), type: 'sawtooth', d, vol: vol * 0.3, att: d / 2, filtre: 220 });
  },
  voitureLoin(a, s) { EVENEMENTS.voiture(a, s, true); },
  /** Le signal sonore d'un passage piéton (pi-yo, pi-yo). */
  piyo(a, s) { const t = a.currentTime + 0.05, p = pan(a, s, hasard(0.2, 0.7)); for (let i = 0; i < 8; i++) { ton(a, p, t + i * 0.5, { f: 2900, f1: 2300, d: 0.09, vol: 0.01 }); ton(a, p, t + i * 0.5 + 0.12, { f: 2500, f1: 2100, d: 0.09, vol: 0.008 }); } },
  /** La cloche d'un passage à niveau, au loin (kan-kan). */
  fumikiri(a, s) { const t = a.currentTime + 0.05, p = pan(a, s, hasard(-0.8, -0.3)); for (let i = 0; i < 12; i++) ton(a, p, t + i * 0.42, { f: i % 2 ? 690 : 750, type: 'square', d: 0.3, vol: 0.004, filtre: 1600 }); },
  sonnette(a, s) { const t = a.currentTime + 0.05, p = pan(a, s, hasard(-0.8, 0.8)); clochette(a, p, t, 3200, 0.012, 0.5); clochette(a, p, t + 0.16, 3200, 0.01, 0.5); },
  /** Des pas d'autres gens, au loin. */
  passants(a, s, sol = 'beton') { const t = a.currentTime + 0.05, p = pan(a, s, hasard(-0.9, 0.9)), n = 4 + Math.floor(Math.random() * 5), g = a.createGain(); g.gain.value = 0.35; g.connect(p); for (let i = 0; i < n; i++) PAS[sol](a, g, t + i * hasard(0.45, 0.55)); },
  passantsHall(a, s) { EVENEMENTS.passants(a, s, 'carrelage'); },
  grincement(a, s) { grincement(a, pan(a, s, hasard(-0.8, 0.8)), a.currentTime + 0.05, hasard(0.006, 0.014)); },
  grincementGrave(a, s) { grincement(a, pan(a, s, hasard(-0.8, 0.8)), a.currentTime + 0.05, 0.01, hasard(0.8, 1.5), true); },
  /** Le fūrin, clochette de verre de l'été. */
  furin(a, s) { const t = a.currentTime + 0.05, p = pan(a, s, hasard(-0.4, 0.4)), n = 1 + Math.floor(Math.random() * 3); for (let i = 0; i < n; i++) clochette(a, p, t + i * hasard(0.25, 0.6), hasard(1750, 1950), 0.008, 2.2); },
  /** Le shishi-odoshi : le bambou bascule et frappe la pierre (kon !). */
  shishi(a, s) { const t = a.currentTime + 0.05, p = pan(a, s, -0.3); ton(a, p, t, { f: 820, f1: 610, d: 0.14, vol: 0.03 }); souffle(a, p, t, { f: 1800, q: 2, d: 0.035, vol: 0.03 }); souffle(a, p, t + 0.05, { f: 1100, q: 0.8, d: 0.4, vol: 0.01 }); },
  /** Des voix au loin, étouffées par la distance : syllabes qui passent par deux formants, sans un mot intelligible. */
  voixLoin(a, s) {
    const t = a.currentTime + 0.05, p = pan(a, s, hasard(-0.9, 0.9)), n = 4 + Math.floor(Math.random() * 6), f0 = hasard(150, 240);
    const f1 = a.createBiquadFilter(), g = a.createGain(); f1.type = 'lowpass'; f1.frequency.value = 900; g.gain.value = 1; f1.connect(g).connect(p);
    for (let i = 0; i < n; i++) ton(a, f1, t + i * hasard(0.16, 0.3), { f: f0 * hasard(0.9, 1.2), f1: f0 * hasard(0.8, 1.05), type: 'sawtooth', d: hasard(0.1, 0.22), vol: 0.0035, filtre: hasard(500, 800) });
    if (Math.random() < 0.3) ton(a, f1, t + n * 0.25, { f: f0 * 1.6, f1: f0 * 1.2, type: 'sawtooth', d: 0.35, vol: 0.003, filtre: 700 }); // un rire, très loin
  },
  /** Le métro aérien, au loin : roulement, le tac-tac des joints de rail, et le frein qui chante à l'approche de la station. */
  metro(a, s) {
    const t = a.currentTime + 0.05, p = pan(a, s, hasard(-0.9, 0.9));
    souffle(a, p, t, { type: 'lowpass', f: 320, d: 7, vol: 0.026, att: 2.5 });
    for (let i = 0; i < 14; i++) { const tt = t + 1.4 + i * 0.32 + (i % 2) * 0.09; souffle(a, p, tt, { f: 650, q: 2, d: 0.04, vol: 0.006 }); }
    if (Math.random() < 0.6) ton(a, p, t + 5.2, { f: 2400, f1: 1900, d: 1.6, vol: 0.0016, att: 0.4, filtre: 3000 });
  },
  /** Un klaxon bref, très loin en bas. */
  klaxon(a, s) { const t = a.currentTime + 0.05, p = pan(a, s, hasard(-0.9, 0.9)); for (const k of [0, 0.22].slice(0, 1 + Math.floor(Math.random() * 2))) ton(a, p, t + k, { f: 410, type: 'square', d: 0.16, vol: 0.0025, filtre: 900 }); },
  trainLoin(a, s) { const t = a.currentTime + 0.05, p = pan(a, s, hasard(-0.9, 0.9)); souffle(a, p, t, { type: 'lowpass', f: 260, d: 6, vol: 0.03, att: 2.2 }); for (let i = 0; i < 10; i++) souffle(a, p, t + 1.2 + i * 0.36, { f: 700, q: 2, d: 0.05, vol: 0.008 }); },
  sirene(a, s) {
    const t = a.currentTime + 0.05, o = a.createOscillator(), g = a.createGain(), fl = a.createBiquadFilter(); fl.type = 'lowpass'; fl.frequency.value = 1400;
    for (let i = 0; i < 6; i++) { o.frequency.setValueAtTime(680, t + i * 0.9); o.frequency.linearRampToValueAtTime(930, t + i * 0.9 + 0.45); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.004, t + 1.5); g.gain.linearRampToValueAtTime(0, t + 5.4);
    o.connect(fl).connect(g).connect(pan(a, s, hasard(-0.8, 0.8))); o.start(t); o.stop(t + 5.5);
  },
  avionLoin(a, s) { souffle(a, pan(a, s, hasard(-0.6, 0.6)), a.currentTime + 0.05, { type: 'lowpass', f: 380, d: 8, vol: 0.02, att: 3.5 }); },
  horloge(a, s) { const t = a.currentTime + 0.02; for (let i = 0; i < 4; i++) souffle(a, s, t + i, { f: i % 2 ? 2400 : 3400, q: 6, d: 0.02, vol: 0.012 }); },
  page(a, s) { EFFETS.page(a, pan(a, s, hasard(-0.7, 0.7)), a.currentTime + 0.05); },
  popcorn(a, s) { const g = a.createGain(); g.gain.value = 0.3; g.connect(pan(a, s, hasard(-0.6, 0.6))); EFFETS.popcorn(a, g, a.currentTime + 0.05); },
  verre(a, s) { clochette(a, pan(a, s, hasard(-0.8, 0.8)), a.currentTime + 0.05, hasard(2800, 3400), 0.008, 0.5); },
  /** Le carillon d'annonce de la gare (mélodie originale), puis un murmure de voix. */
  annonce(a, s) { const t = a.currentTime + 0.05; [880, 740, 587, 659].forEach((f, i) => clochette(a, s, t + i * 0.36, f, 0.01, 1)); souffle(a, s, t + 1.8, { f: 700, q: 1.4, d: 3, vol: 0.012, att: 0.4 }); },
  /** La petite mélodie de départ des quais (originale), jouée avant que les portes se ferment. */
  depart(a, s) { const t = a.currentTime + 0.05; [659, 784, 880, 988, 880, 784, 659, 587, 659, 784].forEach((f, i) => ton(a, s, t + i * 0.19, { f, type: 'triangle', d: 0.3, vol: 0.008, filtre: 2600 })); },
  dingdong(a, s) { const t = a.currentTime + 0.05; clochette(a, s, t, 659, 0.014, 1.4); clochette(a, s, t + 0.55, 523, 0.014, 1.6); },
  trainQuai(a, s) {
    const t = a.currentTime + 0.05, p = pan(a, s, hasard(-0.7, 0.7));
    souffle(a, p, t, { type: 'lowpass', f: 200, f1: 520, d: 5, vol: 0.04, att: 2 });
    for (let i = 0; i < 9; i++) souffle(a, p, t + 1.5 + i * 0.32, { f: 900, q: 2, d: 0.05, vol: 0.02 });
    ton(a, p, t + 4, { f: 2600, f1: 2350, d: 1.2, vol: 0.003 });
  },
  valise(a, s) { const t = a.currentTime + 0.05, p = pan(a, s, hasard(-0.9, 0.9)), n = 16 + Math.floor(Math.random() * 10); for (let i = 0; i < n; i++) souffle(a, p, t + i * 0.085, { f: 900, q: 3, d: 0.025, vol: 0.008 }); souffle(a, p, t, { type: 'lowpass', f: 300, d: n * 0.085, vol: 0.012, att: 0.2 }); },
};

/* ——— les fonds sonores ——— */
/**
 * Une nappe : bruit filtré, gain modulé lentement (ruisseau, rumeur de la ville, foule ; les vagues, seulement au cap).
 */
function nappe(a, sortie, { type = 'bandpass', f = 500, q = 0.7, vol = 0.03, lfo = 0.07, prof = 0.5 }) {
  const s = bruit(a), fl = a.createBiquadFilter(), gn = a.createGain(), o = a.createOscillator(), og = a.createGain();
  fl.type = type; fl.frequency.value = f; fl.Q.value = q; gn.gain.value = vol;
  o.frequency.value = lfo; og.gain.value = vol * prof; o.connect(og).connect(gn.gain);
  s.connect(fl).connect(gn).connect(sortie); s.start(0, Math.random() * 1.5); o.start();
  return [s, o];
}
/** Un bourdonnement de machine (climatiseur, distributeur, néons). */
function bourdon(a, sortie, f, vol) { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.value = vol; o.connect(g).connect(sortie); o.start(); return [o]; }

const DEDANS = { type: 'lowpass', f: 160, q: 0.5, vol: 0.012, lfo: 0.03, prof: 0.3 }; // la rumeur d'une pièce, à peine
/** Ce qu'on entend dans chaque lieu, selon le moment et la saison : nappes, bourdons, événements [nom, période moyenne (s), fixe]. */
function programme(lieu, nuit, saison, meteo = 'beau', dehors = false) {
  const p = programmeLieu(lieu, nuit, saison), m = meteo;
  if (m === 'beau' || m === 'nuages' || m === 'brume' || !m) return p;
  const nappes = [...p.nappes], ev = [...p.ev];
  const pluie = { pluie: 1, orage: 1.4, typhon: 2 }[m];
  if (pluie) nappes.push({ type: 'highpass', f: dehors ? 1400 : 900, q: 0.4, vol: (dehors ? 0.022 : 0.008) * pluie, lfo: 0.9, prof: 0.15 }, { type: 'lowpass', f: 700, q: 0.4, vol: (dehors ? 0.012 : 0.006) * pluie, lfo: 0.5, prof: 0.15 });
  if (m === 'orage' || m === 'typhon') ev.push(['tonnerre', m === 'orage' ? 25 : 40]);
  if (m === 'typhon') nappes.push({ type: 'highpass', f: 2600, q: 0.4, vol: dehors ? 0.02 : 0.006, lfo: 1.3, prof: 0.2 }); // la pluie qui fouette
  if (m === 'canicule' && !nuit) ev.push(['semi', 12]);
  // sous la pluie et la neige, les oiseaux et les cigales se taisent
  const muets = pluie || m === 'neige' ? new Set(['oiseau', 'rossignol', 'semi', 'grillons', 'corbeau', 'mouette']) : new Set();
  return { ...p, nappes, ev: ev.filter(([e]) => !muets.has(e)) };
}
function programmeLieu(lieu, nuit, saison) {
  const ete = saison === 'ete', hiver = saison === 'hiver', jourEte = ete && !nuit;
  const insectes = nuit && !hiver ? [['grillons', ete ? 9 : 14]] : [];
  switch (lieu) {
    case 'salon': case 'chambre':
      return { espace: 'piece', nappes: [DEDANS, { type: 'lowpass', f: 260, q: 0.5, vol: nuit ? 0.006 : 0.012, lfo: 0.05, prof: 0.2 }],
        ev: [['grincement', 18], ['grincementGrave', 40], ['voitureLoin', nuit ? 40 : 22], ...(jourEte ? [['semi', 40]] : []), ...(nuit && !hiver ? [['grillons', 20]] : []),
          ...(lieu === 'chambre' && ete ? [['furin', 18]] : []), ...(!nuit ? [['oiseau', 30]] : [])] };
    case 'jardin':
      return { nappes: [{ type: 'highpass', f: 1800, q: 0.4, vol: 0.006, lfo: 1.7, prof: 0.4 }, { f: 2400, q: 1.1, vol: 0.01, lfo: 0.12, prof: 0.3 }, { type: 'lowpass', f: 240, vol: 0.008, lfo: 0.05, prof: 0.2 }],
        ev: [['shishi', 6, true], ...(nuit ? [] : [['oiseau', 8], ['corbeau', 45]]), ...(jourEte ? [['semi', 18]] : []), ...insectes, ...(ete && nuit ? [['grenouille', 22]] : []), ...(ete ? [['furin', 24]] : []), ['voitureLoin', 30]] };
    case 'toit':
      // la ville en bas : une rumeur continue (presque pas de houle, sinon on croit entendre la mer), des voix, le métro
      return { nappes: [{ type: 'lowpass', f: 240, q: 0.5, vol: nuit ? 0.016 : 0.024, lfo: 0.02, prof: 0.08 }, { f: 520, q: 0.6, vol: nuit ? 0.002 : 0.0035, lfo: 0.4, prof: 0.2 }], bourdons: [[62, 0.003], [124, 0.0015]],
        ev: [['voixLoin', nuit ? 22 : 11], ['metro', nuit ? 60 : 32], ['voitureLoin', 9], ['klaxon', 45], ['sirene', 140], ['avionLoin', 80], ...(nuit ? [] : [['corbeau', 40]]), ...(jourEte ? [['semi', 50]] : [])] };
    case 'rue':
      return { nappes: [{ type: 'lowpass', f: 340, q: 0.5, vol: nuit ? 0.014 : 0.026, lfo: 0.06, prof: 0.25 }, { f: 1400, q: 0.6, vol: nuit ? 0.002 : 0.005, lfo: 0.2, prof: 0.6 }], bourdons: nuit ? [[100, 0.0015]] : [],
        ev: [['voiture', nuit ? 16 : 7], ['passants', nuit ? 30 : 9], ['sonnette', 35], ['fumikiri', 70], ...(nuit ? [] : [['piyo', 45], ['corbeau', 40]]), ...(jourEte ? [['semi', 25]] : []), ...(nuit && !hiver ? [['grillons', 22]] : [])] };
    case 'cinema':
      return { espace: 'salle', nappes: [DEDANS, { f: 1500, q: 2, vol: 0.006, lfo: 24, prof: 0.6 }, { f: 420, q: 1.2, vol: 0.008, lfo: 0.3, prof: 0.8 }], ev: [['popcorn', 25], ['grincement', 50]] };
    case 'bibliotheque':
      return { espace: 'salle', nappes: [DEDANS], ev: [['horloge', 4, true], ['page', 9], ['grincement', 35], ['voitureLoin', 40]] };
    case 'musee':
      return { espace: 'hall', nappes: [DEDANS, { f: 600, q: 1, vol: 0.003, lfo: 0.05, prof: 0.1 }], ev: [['passantsHall', 8], ['grincementGrave', 60]] };
    case 'gare':
      return { espace: 'hall', nappes: [{ f: 650, q: 0.9, vol: 0.016, lfo: 0.15, prof: 0.5 }, { type: 'lowpass', f: 150, vol: 0.02, lfo: 0.03, prof: 0.2 }], ev: [['passantsHall', 4], ['annonce', 45], ['trainQuai', 50], ['depart', 80], ['valise', 25]] };
    case 'aeroport':
      return { espace: 'hall', nappes: [{ f: 600, q: 0.9, vol: 0.012, lfo: 0.12, prof: 0.3 }, { type: 'lowpass', f: 130, vol: 0.02, lfo: 0.03, prof: 0.2 }], bourdons: [[120, 0.0015]], ev: [['dingdong', 35], ['valise', 9], ['passantsHall', 6], ['avionLoin', 40]] };
    case 'club':
      return { espace: 'salle', nappes: [{ f: 700, q: 0.8, vol: 0.02, lfo: 0.2, prof: 0.5 }], ev: [['verre', 12]] };
    case 'port':
      return { nappes: [{ type: 'lowpass', f: 520, q: 0.5, vol: 0.06, lfo: 0.11, prof: 0.8 }, { type: 'highpass', f: 2800, q: 0.4, vol: 0.012, lfo: 0.11, prof: 0.9 }],
        ev: [...(nuit ? [['grillons', 14]] : [['mouette', 16]]), ['grincementGrave', 30], ['sonnette', 80]] };
    case 'escale':
      return { nappes: [{ type: 'lowpass', f: 300, q: 0.5, vol: 0.008, lfo: 0.03, prof: 0.1 }], ev: [...(nuit ? insectes : [['oiseau', 9], ['corbeau', 60]]), ...(jourEte ? [['semi', 30]] : []), ['passants', 25]] };
    default: { // le temple de la forêt et son onsen
      const nappes = [{ f: 1200, q: 0.5, vol: 0.007, lfo: 1.3, prof: 0.2 }, { f: 2400, q: 1.1, vol: lieu === 'onsen' ? 0.012 : 0.016, lfo: 2.3, prof: 0.25 }];
      if (lieu === 'onsen') nappes.push({ f: 900, q: 0.9, vol: 0.026, lfo: 3.1, prof: 0.2 });
      const ev = nuit ? [['grillons', 9], ['grenouille', 22], ['chouette', 50], ['cloche', 90]]
        : [['oiseau', 7], ['cloche', 80], ...(saison === 'printemps' || ete ? [['rossignol', 30]] : []), ...(ete ? [['semi', 35]] : [])];
      if (saison === 'automne') ev.push(['cerf', 60]);
      return { nappes, ev: hiver ? ev.filter(([e]) => e !== 'grillons' && e !== 'grenouille') : ev };
    }
  }
}
const ESPACES = { piece: [0.5, 4, 0.1], salle: [1.2, 3, 0.18], hall: [2.6, 2.2, 0.32] }; // durée, décroissance, part réverbérée

let actuel = null;
export const AMBIANCE = {
  /** Lance (ou garde) le fond sonore d'un lieu. Sans effet s'il joue déjà pour ce lieu et ce moment. */
  lancer(lieu, { moment = 'jour', saison = 'ete', meteo = 'beau', dehors = false } = {}) {
    const nuit = moment === 'soir' || moment === 'nuit', cle = `${lieu}|${nuit}|${saison}|${meteo}`;
    if (actuel?.cle === cle) { ac(); return true; }
    AMBIANCE.arreter();
    const a = ac(); if (!a) return false;
    const sortie = a.createGain(); sortie.gain.setValueAtTime(0, a.currentTime); sortie.gain.linearRampToValueAtTime(1, a.currentTime + 2.5); sortie.connect(MAITRE);
    const p = programme(lieu, nuit, saison, meteo, dehors);
    // la réverbération du lieu : le fond, les pas et les bruits y passent
    let entree = sortie;
    if (p.espace) {
      const [d, dec, part] = ESPACES[p.espace], rev = salle(a, d, dec), wet = a.createGain(); wet.gain.value = part;
      entree = a.createGain(); entree.connect(sortie); entree.connect(rev).connect(wet).connect(sortie);
    }
    const sources = [...p.nappes.flatMap((n) => nappe(a, entree, n)), ...(p.bourdons ?? []).flatMap(([f, v]) => bourdon(a, entree, f, v))], minuteurs = [];
    for (const [nom, periode, fixe] of p.ev) {
      const suivant = () => { minuteurs.push(setTimeout(() => { if (actuel?.cle !== cle) return; EVENEMENTS[nom](a, entree); suivant(); }, (fixe ? periode : periode * (0.5 + Math.random())) * 1000)); };
      suivant();
    }
    actuel = { cle, lieu, sortie, entree, sources, minuteurs };
    return true;
  },
  /** Un pas de l'avatar, selon le sol du lieu ; `x` : sa position (0 à gauche, 1 à droite). */
  pas(lieu, x = 0.5) {
    if (!REGLAGE.actif || !AC || AC.state !== 'running') return;
    PAS[SOL[lieu] ?? 'bois'](AC, pan(AC, actuel?.entree ?? MAITRE, (x - 0.5) * 1.2), AC.currentTime + 0.01);
  },
  /** Un bruit ponctuel : porte, escalier, transport, objet. */
  effet(nom, ...args) {
    if (!REGLAGE.actif || !EFFETS[nom]) return;
    const a = ac(); if (!a) return;
    // les passages et les transports changent de lieu : ils ne passent pas par le fond sonore, qui va s'éteindre
    EFFETS[nom](a, TRANSITIONS.has(nom) ? MAITRE : actuel?.entree ?? MAITRE, a.currentTime + 0.02, ...args);
  },
  /** Le bruit d'un passage, d'après le meuble franchi (porte, shōji, escalier, échelle, toboggan) ou le transport. */
  passage(m, sens) {
    const id = m?.id ?? '', s = sens ?? m?.passage?.sens;
    if (id === 'toboggan' || id === 'portillon') return AMBIANCE.effet(id);
    if (/^(porte-jardin|porte-salon|sentier-onsen|sentier-temple)$/.test(id)) return AMBIANCE.effet('coulisse');
    if (/^(echelle|trappe)$/.test(id)) return AMBIANCE.effet('echelle');
    if (s === 'haut' || s === 'bas') return AMBIANCE.effet('escalier', s === 'haut');
    if (['train', 'taxi', 'bus', 'velo', 'avion'].includes(s)) return AMBIANCE.effet(s);
    return AMBIANCE.effet('porte');
  },
  /** La cloche du temple, sonnée de près. */
  cloche() { if (!REGLAGE.actif) return; const a = ac(); if (!a) return; bronze(a, actuel?.entree ?? MAITRE, a.currentTime + 0.05, 0.12); },
  /** Baisse les ambiances quand la musique joue. */
  attenuer(oui) { if (ATTENUE === !!oui) return; ATTENUE = !!oui; majMaitre(); },
  reglage: () => ({ ...REGLAGE }),
  /** Règle les ambiances (actives ou non, volume de 0 à 1) ; le réglage est gardé sur l'appareil. */
  regler({ actif = REGLAGE.actif, volume = REGLAGE.volume } = {}) {
    REGLAGE.actif = !!actif; REGLAGE.volume = Math.min(1, Math.max(0, Number(volume) || 0));
    try { localStorage.setItem(CLE, JSON.stringify(REGLAGE)); } catch { /* réglage gardé pour la session */ }
    majMaitre();
  },
  arreter() {
    if (!actuel) return;
    const { sortie, sources, minuteurs } = actuel; actuel = null;
    minuteurs.forEach(clearTimeout);
    try { const a = sortie.context; sortie.gain.cancelScheduledValues(a.currentTime); sortie.gain.setValueAtTime(sortie.gain.value, a.currentTime); sortie.gain.linearRampToValueAtTime(0, a.currentTime + 0.6); } catch { /* déjà coupé */ }
    setTimeout(() => { for (const s of sources) { try { s.stop(); } catch { /* déjà arrêté */ } } try { sortie.disconnect(); } catch { /* déjà coupé */ } }, 700);
  },
  joue: () => !!actuel,
};

/** Pour les tests : les sols, les pas, les événements et le programme de chaque lieu. */
export const INTERNE = { SOL, PAS, EVENEMENTS, EFFETS, programme };
