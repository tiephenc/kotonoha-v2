// KOTONOHA 2 · bande sonore de l'ouverture, synthétisée en direct (Web Audio, aucun fichier) et calée sur l'image (ouverture.js) :
//  0,0 s  nappe grave (deux dents de scie désaccordées, filtre qui s'ouvre) et sous-basse ;
//  0,3 s  une note pincée par anneau, gamme miyako-bushi (ré, mi♭, sol, la, si♭), avec écho ;
//  0,9 s  souffle filtré qui balaie (les bandes de la feuille) ;
//  1,45 s arpège montant, une note par lettre ;
//  2,2 s  cloche FM douce et réverbération (filets et 言の葉) ;
//  2,4 s  accord suspendu tenu, léger pleurage de bande ; fondu à la sortie.
// Ne démarre qu'après un geste de l'apprenant (règle des navigateurs) : appelé depuis un clic.
const HZ = (midi) => 440 * 2 ** ((midi - 69) / 12);
// ré mineur japonais (miyako-bushi) : ré, mi♭, sol, la, si♭
const GAMME = [0, 1, 5, 7, 8];
const note = (degre, octave) => 50 + 12 * (octave - 3) + GAMME[((degre % 5) + 5) % 5] + 12 * Math.floor(degre / 5);

function reverberation(ac, duree = 2.4, decroissance = 2.6) {
  const n = Math.floor(ac.sampleRate * duree), buf = ac.createBuffer(2, n, ac.sampleRate);
  for (let c = 0; c < 2; c++) { const d = buf.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n) ** decroissance; }
  const conv = ac.createConvolver(); conv.buffer = buf; return conv;
}

export function jouerBande({ reduit = false } = {}) {
  const AC = globalThis.AudioContext || globalThis.webkitAudioContext;
  if (!AC) return null;
  const ac = new AC();
  const t0 = ac.currentTime + 0.05;
  const maitre = ac.createGain(); maitre.gain.value = 0.0001;
  const comp = ac.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3;
  maitre.connect(comp).connect(ac.destination);
  const rev = reverberation(ac), envoi = ac.createGain(); envoi.gain.value = 0.35;
  envoi.connect(rev).connect(maitre);
  const echo = ac.createDelay(1), retour = ac.createGain(), echoSortie = ac.createGain();
  echo.delayTime.value = 0.27; retour.gain.value = 0.32; echoSortie.gain.value = 0.4;
  echo.connect(retour).connect(echo); echo.connect(echoSortie).connect(maitre); echoSortie.connect(envoi);
  // pleurage de bande : léger vibrato commun
  const wow = ac.createOscillator(), wowAmp = ac.createGain(); wow.frequency.value = 0.55; wowAmp.gain.value = 5; wow.connect(wowAmp); wow.start(t0);
  const fin = t0 + (reduit ? 1.6 : 3.75);
  maitre.gain.setValueAtTime(0.0001, t0);
  maitre.gain.exponentialRampToValueAtTime(0.55, t0 + 0.25);
  maitre.gain.setValueAtTime(0.55, fin - 0.55);
  maitre.gain.exponentialRampToValueAtTime(0.0001, fin);

  const osc = (type, f, debut, duree, dest, detune = 0) => {
    const o = ac.createOscillator(); o.type = type; o.frequency.value = f; o.detune.value = detune; wowAmp.connect(o.detune);
    o.connect(dest); o.start(debut); o.stop(debut + duree); return o;
  };
  const enveloppe = (debut, attaque, tenue, relache, niveau) => {
    const g = ac.createGain(); g.gain.setValueAtTime(0.0001, debut);
    g.gain.exponentialRampToValueAtTime(niveau, debut + attaque);
    g.gain.setValueAtTime(niveau, debut + attaque + tenue);
    g.gain.exponentialRampToValueAtTime(0.0001, debut + attaque + tenue + relache);
    return g;
  };
  const pince = (f, debut, niveau = 0.12, type = 'sawtooth', ouverture = 2600) => {
    const filtre = ac.createBiquadFilter(); filtre.type = 'lowpass'; filtre.Q.value = 6;
    filtre.frequency.setValueAtTime(ouverture, debut); filtre.frequency.exponentialRampToValueAtTime(300, debut + 0.35);
    const g = enveloppe(debut, 0.006, 0.02, 0.4, niveau);
    filtre.connect(g); g.connect(maitre); g.connect(echo); g.connect(envoi);
    osc(type, f, debut, 0.5, filtre); osc('square', f / 2, debut, 0.5, filtre, 4);
  };

  if (reduit) {
    // version brève : une nappe et la cloche, sans arpège
    const g = enveloppe(t0, 0.3, 0.6, 0.6, 0.12); g.connect(maitre); g.connect(envoi);
    for (const m of [note(0, 2), note(3, 2), note(0, 3)]) osc('triangle', HZ(m), t0, 1.6, g);
    cloche(t0 + 0.3);
    return controle();
  }

  // 1. nappe grave et sous-basse
  const filtreNappe = ac.createBiquadFilter(); filtreNappe.type = 'lowpass'; filtreNappe.Q.value = 4;
  filtreNappe.frequency.setValueAtTime(140, t0); filtreNappe.frequency.exponentialRampToValueAtTime(1400, t0 + 1.3);
  filtreNappe.frequency.exponentialRampToValueAtTime(600, t0 + 3.2);
  const gNappe = enveloppe(t0, 0.45, 2.7, 0.6, 0.16); filtreNappe.connect(gNappe); gNappe.connect(maitre); gNappe.connect(envoi);
  osc('sawtooth', HZ(38), t0, 3.8, filtreNappe, -7); osc('sawtooth', HZ(38), t0, 3.8, filtreNappe, 7);
  const gSub = enveloppe(t0, 0.3, 2.8, 0.6, 0.2); gSub.connect(maitre); osc('sine', HZ(26), t0, 3.8, gSub);
  // 2. une note par anneau
  [note(0, 3), note(2, 3), note(3, 3), note(4, 3), note(5, 3)].forEach((m, i) => pince(HZ(m), t0 + 0.3 + 0.11 * i, 0.1));
  // 3. souffle filtré
  const n = Math.floor(ac.sampleRate * 0.9), bruitBuf = ac.createBuffer(1, n, ac.sampleRate), d = bruitBuf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  const bruit = ac.createBufferSource(); bruit.buffer = bruitBuf;
  const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3;
  bp.frequency.setValueAtTime(400, t0 + 0.9); bp.frequency.exponentialRampToValueAtTime(5000, t0 + 1.6);
  const gBruit = enveloppe(t0 + 0.9, 0.25, 0.15, 0.4, 0.05);
  bruit.connect(bp).connect(gBruit); gBruit.connect(maitre); gBruit.connect(envoi); bruit.start(t0 + 0.9);
  // 4. arpège montant, une note par lettre
  for (let i = 0; i < 8; i++) pince(HZ(note(i + 3, 4)), t0 + 1.45 + 0.1 * i, 0.07, 'triangle', 4200);
  // 5. cloche
  cloche(t0 + 2.2);
  // 6. accord suspendu (ré, sol, la)
  const filtreAccord = ac.createBiquadFilter(); filtreAccord.type = 'lowpass'; filtreAccord.frequency.value = 1100;
  const gAccord = enveloppe(t0 + 2.3, 0.35, 0.6, 0.6, 0.09); filtreAccord.connect(gAccord); gAccord.connect(maitre); gAccord.connect(envoi);
  for (const m of [50, 55, 57, 62]) { osc('sawtooth', HZ(m), t0 + 2.3, 1.6, filtreAccord, -5); osc('sawtooth', HZ(m), t0 + 2.3, 1.6, filtreAccord, 5); }
  return controle();

  function cloche(debut) {
    // synthèse FM : porteuse ré6 et la5, modulatrice au rapport 3,5, indice qui décroît
    for (const [f, niveau] of [[HZ(86), 0.06], [HZ(81), 0.045]]) {
      const porteuse = ac.createOscillator(), mod = ac.createOscillator(), indice = ac.createGain();
      porteuse.frequency.value = f; mod.frequency.value = f * 3.5;
      indice.gain.setValueAtTime(f * 2.2, debut); indice.gain.exponentialRampToValueAtTime(f * 0.05, debut + 1.4);
      mod.connect(indice).connect(porteuse.frequency);
      const g = enveloppe(debut, 0.004, 0.05, 1.8, niveau); porteuse.connect(g); g.connect(maitre); g.connect(envoi); g.connect(echo);
      porteuse.start(debut); mod.start(debut); porteuse.stop(debut + 2.2); mod.stop(debut + 2.2);
    }
  }
  function controle() {
    const fermer = () => setTimeout(() => ac.close().catch(() => {}), 200);
    setTimeout(fermer, (fin - ac.currentTime + 0.3) * 1000);
    return {
      // sortie anticipée (« Passer ») : fondu court
      eteindre() { const t = ac.currentTime; maitre.gain.cancelScheduledValues(t); maitre.gain.setValueAtTime(Math.max(maitre.gain.value, 0.0001), t); maitre.gain.exponentialRampToValueAtTime(0.0001, t + 0.4); setTimeout(fermer, 500); },
      couper() { fermer(); },
    };
  }
}
