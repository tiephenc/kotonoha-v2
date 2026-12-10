// KOTONOHA 2 · bande sonore de l'ouverture (« La feuille et le soleil levant »), synthétisée en direct (Web Audio, aucun fichier),
// calée sur l'image (ouverture.js, 6,4 s) :
//  0,0 s  vent filtré et nappe grave qui s'installe ; trois notes douces pendant la chute de la feuille ;
//  2,0 s  la goutte : note qui plonge, coup sourd, une note par onde (gamme miyako-bushi : ré, mi♭, sol, la, si♭), écho ;
//  2,3 s  le soleil se lève : accord de dents de scie dont le filtre s'ouvre ; 3,3 s scintillement des reflets ;
//  3,9 s  une note pincée par lettre, en montant ; 4,75 s cloche FM et accord suspendu ; 5,85 s fondu.
// Peut démarrer en cours de route (bouton « ♪ Activer le son ») : les évènements passés sont sautés, les nappes reprennent en fondu.
const HZ = (midi) => 440 * 2 ** ((midi - 69) / 12);
const GAMME = [0, 1, 5, 7, 8]; // ré, mi♭, sol, la, si♭
const note = (degre, octave) => 50 + 12 * (octave - 3) + GAMME[((degre % 5) + 5) % 5] + 12 * Math.floor(degre / 5);
export const FIN = 6.4;
const FONDU = 5.85;

function reverberation(ac, duree = 2.6, decroissance = 2.5) {
  const n = Math.floor(ac.sampleRate * duree), buf = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** decroissance; }
  const conv = ac.createConvolver(); conv.buffer = buf; return conv;
}
const attendre = (ms) => new Promise((r) => setTimeout(r, ms));

/** Prépare la bande (contexte audio, peut-être suspendu par le navigateur). */
export function creerBande({ reduit = false } = {}) {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return { demarrer: async () => false, joue: () => false, eteindre() {}, couper() {} };
  const ac = new AC();
  let programmee = false, eteinte = false, maitre = null;
  const fermer = () => { if (ac.state !== 'closed') ac.close().catch(() => {}); };
  return {
    /** Démarre au temps `depuis` (secondes depuis le début de l'image). Vrai si le son joue. */
    async demarrer(depuis, geste) {
      if (eteinte) return false;
      if (ac.state !== 'running') { try { await Promise.race([ac.resume(), attendre(geste ? 1500 : 300)]); } catch { /* refusé */ } }
      if (ac.state !== 'running') return false;
      if (!programmee) { programmee = true; maitre = programmer(ac, reduit ? Math.max(0, depuis) : depuis, reduit); setTimeout(fermer, (FIN - depuis + 0.8) * 1000); }
      return true;
    },
    joue: () => programmee && !eteinte && ac.state === 'running',
    eteindre() {
      if (eteinte) return; eteinte = true;
      if (maitre) { const t = ac.currentTime; maitre.gain.cancelScheduledValues(t); maitre.gain.setValueAtTime(Math.max(maitre.gain.value, 0.0001), t); maitre.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); setTimeout(fermer, 500); }
      else fermer();
    },
    couper() { eteinte = true; fermer(); },
  };
}

function programmer(ac, depuis, reduit) {
  const t0 = ac.currentTime + 0.03 - depuis; // temps audio du début de l'image
  const T = (rel) => t0 + rel;
  const maintenant = T(depuis);
  const maitre = ac.createGain();
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 3;
  maitre.connect(comp).connect(ac.destination);
  const rev = reverberation(ac), envoi = ac.createGain(); envoi.gain.value = 0.38; envoi.connect(rev).connect(maitre);
  const echo = ac.createDelay(1), retour = ac.createGain(), echoSortie = ac.createGain();
  echo.delayTime.value = 0.28; retour.gain.value = 0.34; echoSortie.gain.value = 0.42;
  echo.connect(retour).connect(echo); echo.connect(echoSortie).connect(maitre); echoSortie.connect(envoi);
  const wow = ac.createOscillator(), wowAmp = ac.createGain(); wow.frequency.value = 0.5; wowAmp.gain.value = 5; wow.connect(wowAmp); wow.start(maintenant); wow.stop(T(FIN) + 0.5);
  const fin = reduit ? maintenant + 1.6 : T(FIN);
  maitre.gain.setValueAtTime(0.0001, maintenant);
  maitre.gain.exponentialRampToValueAtTime(0.6, maintenant + (depuis > 0.2 ? 0.35 : 0.2));
  maitre.gain.setValueAtTime(0.6, reduit ? fin - 0.5 : T(FONDU));
  maitre.gain.exponentialRampToValueAtTime(0.0001, fin);

  const osc = (type, f, debut, duree, dest, detune = 0) => {
    const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; wowAmp.connect(o.detune);
    o.connect(dest); o.start(debut); o.stop(debut + duree); return o;
  };
  const env = (debut, attaque, tenue, relache, niveau) => {
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, debut);
    g.gain.exponentialRampToValueAtTime(niveau, debut + attaque);
    g.gain.setValueAtTime(niveau, debut + attaque + tenue);
    g.gain.exponentialRampToValueAtTime(0.0001, debut + attaque + tenue + relache);
    return g;
  };
  const vers = (g, ...dest) => { for (const d of dest) g.connect(d); return g; };
  // évènement bref : sauté s'il est passé ; nappe : reprise en fondu si on arrive en cours de route
  const bref = (rel, fn) => { if (rel >= depuis - 0.02) fn(T(rel)); };
  const nappe = (rel, duree, fn) => { const f = rel + duree; if (f <= depuis + 0.1) return; const d = Math.max(rel, depuis); fn(T(d), f - d, d > rel); };
  const pince = (f, debut, niveau, type = 'sawtooth', ouverture = 2600) => {
    const filtre = ac.createBiquadFilter(); filtre.type = 'lowpass'; filtre.Q.value = 6;
    filtre.frequency.setValueAtTime(ouverture, debut); filtre.frequency.exponentialRampToValueAtTime(300, debut + 0.35);
    const g = vers(env(debut, 0.006, 0.02, 0.45, niveau), maitre, echo, envoi);
    filtre.connect(g);
    osc(type, f, debut, 0.55, filtre); osc('square', f / 2, debut, 0.55, filtre, 4);
  };
  const bruit = (duree) => { const n = Math.floor(ac.sampleRate * duree), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; const src = ac.createBufferSource(); src.buffer = b; return src; };
  const cloche = (debut) => {
    for (const [f, niveau] of [[HZ(86), 0.06], [HZ(81), 0.045]]) {
      const p = ac.createOscillator(), mod = ac.createOscillator(), indice = ac.createGain();
      p.frequency.value = f; mod.frequency.value = f * 3.5;
      indice.gain.setValueAtTime(f * 2.2, debut); indice.gain.exponentialRampToValueAtTime(f * 0.05, debut + 1.4);
      mod.connect(indice).connect(p.frequency);
      p.connect(vers(env(debut, 0.004, 0.05, 1.8, niveau), maitre, envoi, echo));
      p.start(debut); mod.start(debut); p.stop(debut + 2.2); mod.stop(debut + 2.2);
    }
  };
  const accord = (debut, duree, notes, niveau, coupure, tard) => {
    const filtre = ac.createBiquadFilter(); filtre.type = 'lowpass'; filtre.frequency.value = coupure;
    const g = vers(env(debut, tard ? 0.3 : 0.5, Math.max(0.1, duree - 1.1), 0.6, niveau), maitre, envoi);
    filtre.connect(g);
    for (const m of notes) { osc('sawtooth', HZ(m), debut, duree, filtre, -6); osc('sawtooth', HZ(m), debut, duree, filtre, 6); }
    return filtre;
  };

  if (reduit) {
    accord(maintenant, 1.6, [50, 55, 57], 0.1, 1100, false);
    cloche(maintenant + 0.25);
    return maitre;
  }

  // vent pendant la chute
  nappe(0, 2.2, (d, duree) => {
    const src = bruit(duree), bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.2;
    bp.frequency.setValueAtTime(500, d); bp.frequency.linearRampToValueAtTime(1600, d + duree * 0.5); bp.frequency.linearRampToValueAtTime(700, d + duree);
    src.connect(bp).connect(vers(env(d, 0.5, Math.max(0.1, duree - 1.1), 0.6, 0.05), maitre, envoi)); src.start(d);
  });
  // nappe grave tout du long, filtre qui s'ouvre au lever du soleil
  nappe(0.2, FIN - 0.2, (d, duree, tard) => {
    const filtre = ac.createBiquadFilter(); filtre.type = 'lowpass'; filtre.Q.value = 4;
    filtre.frequency.setValueAtTime(140, d);
    if (T(2.3) > d) filtre.frequency.setValueAtTime(140, T(2.3));
    filtre.frequency.exponentialRampToValueAtTime(1300, Math.max(d + 0.1, T(3.8)));
    filtre.frequency.exponentialRampToValueAtTime(650, Math.max(d + 0.2, T(5.6)));
    filtre.connect(vers(env(d, tard ? 0.3 : 0.8, Math.max(0.1, duree - 1.4), 0.6, 0.13), maitre, envoi));
    osc('sawtooth', HZ(38), d, duree, filtre, -7); osc('sawtooth', HZ(38), d, duree, filtre, 7);
  });
  // notes de la chute
  [[0.45, note(5, 4)], [0.95, note(3, 4)], [1.5, note(2, 4)]].forEach(([r, m]) => bref(r, (t) => pince(HZ(m), t, 0.045, 'triangle', 3000)));
  // la goutte
  bref(2.0, (t) => {
    const o = ac.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(1400, t); o.frequency.exponentialRampToValueAtTime(260, t + 0.13);
    o.connect(vers(env(t, 0.003, 0.03, 0.25, 0.13), maitre, echo, envoi)); o.start(t); o.stop(t + 0.4);
    const sub = ac.createOscillator(); sub.type = 'sine'; sub.frequency.setValueAtTime(90, t); sub.frequency.exponentialRampToValueAtTime(38, t + 0.35);
    sub.connect(vers(env(t, 0.005, 0.05, 0.5, 0.3), maitre)); sub.start(t); sub.stop(t + 0.7);
  });
  [0, 1, 2, 3, 4].forEach((i) => bref(2.0 + 0.12 * i, (t) => pince(HZ(note(i, 4)), t, 0.06, 'sawtooth', 2200)));
  // lever du soleil, puis accord suspendu après l'éclat
  nappe(2.3, 2.6, (d, duree, tard) => { const f = accord(d, duree, [50, 57, 62], 0.075, 400, tard); f.frequency.setValueAtTime(400, d); f.frequency.exponentialRampToValueAtTime(1800, Math.max(d + 0.2, T(3.8))); });
  nappe(4.75, FIN - 4.75, (d, duree, tard) => accord(d, duree, [50, 55, 57, 62], 0.085, 1200, tard));
  // scintillement des reflets
  bref(3.3, (t) => { const src = bruit(0.8), hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 5000; src.connect(hp).connect(vers(env(t, 0.15, 0.1, 0.5, 0.03), maitre, envoi)); src.start(t); });
  // une note par lettre
  for (let i = 0; i < 8; i++) bref(3.9 + 0.1 * i, (t) => pince(HZ(note(i + 3, 4)), t, 0.065, 'triangle', 4200));
  bref(4.75, cloche);
  return maitre;
}
