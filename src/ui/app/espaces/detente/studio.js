// KOTONOHA 2 · le « studio » lofi commun (Web Audio) : la chaîne par laquelle passe toute musique du site.
//   instruments → saturation douce de bande → filtre passe-bas (chaleur, ouvertures de filtre) → coupe-bas → compresseur → sortie
//   envoi → réverbération (réponse impulsionnelle générée, sombre et stéréo) → même chaîne
//   craquements et souffle de vinyle (boucle générée), après le filtre, à volume réglable
//   flottement : pleurage et scintillement de bande (deux LFO), à brancher sur le désaccord (detune) des oscillateurs.
// Aucun fichier, aucune ressource externe. Le contexte audio est fourni par l'appelant, après un geste de l'utilisateur.

/** Courbe de saturation douce (tangente hyperbolique normalisée). */
export function courbe(k = 2.2, n = 1024) {
  const c = new Float32Array(n), d = Math.tanh(k);
  for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1; c[i] = Math.tanh(k * x) / d; }
  return c;
}

/** Réponse impulsionnelle d'une petite pièce feutrée : bruit stéréo qui décroît et s'assombrit. */
function impulsion(ac, duree = 2.4) {
  const n = Math.floor(ac.sampleRate * duree), b = ac.createBuffer(2, n, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const u = i / n, k = 0.08 + u * 0.85; // le filtre se referme avec le temps : la queue est plus sombre
      lp += (Math.random() * 2 - 1 - lp) * (1 - k);
      d[i] = lp * Math.pow(1 - u, 2.6) * (i < ac.sampleRate * 0.012 ? i / (ac.sampleRate * 0.012) : 1);
    }
  }
  return b;
}

/** Vinyle : souffle léger, petits craquements fréquents, quelques gros « pops ». */
function craquements(ac, duree = 7) {
  const n = Math.floor(ac.sampleRate * duree), b = ac.createBuffer(2, n, ac.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = b.getChannelData(ch);
    let lp = 0, prochain = 0;
    for (let i = 0; i < n; i++) {
      lp += (Math.random() * 2 - 1 - lp) * 0.25;
      d[i] += lp * 0.012;
      if (i >= prochain) {
        const gros = Math.random() < 0.06, a = (gros ? 0.35 : 0.06 + Math.random() * 0.12) * (Math.random() < 0.5 ? -1 : 1), l = gros ? 90 : 12 + Math.floor(Math.random() * 30);
        for (let k = 0; k < l && i + k < n; k++) d[i + k] += a * Math.exp(-k / (l / 4)) * (k % 2 ? -0.6 : 1);
        prochain = i + Math.floor(ac.sampleRate * (0.02 + Math.random() * (ch ? 0.18 : 0.22)));
      }
    }
    for (let i = n - 1; i > 0; i--) d[i] -= d[i - 1] * 0.92; // coupe-bas : le vinyle grésille, il ne gronde pas
  }
  return b;
}

/**
 * Crée le studio sur un contexte audio.
 * @returns {{ entree: GainNode, envoi: GainNode, ton: BiquadFilterNode, sortie: GainNode, flottement: GainNode,
 *   vinyle(v: number): void, bruit(): AudioBuffer, fermer(): void }}
 */
export function creerStudio(ac, { volume = 0.85 } = {}) {
  const entree = ac.createGain(), envoi = ac.createGain(), conv = ac.createConvolver(), retour = ac.createGain();
  conv.buffer = impulsion(ac); retour.gain.value = 0.34;
  envoi.connect(conv); conv.connect(retour);
  const sat = ac.createWaveShaper(); sat.curve = courbe(); sat.oversample = '2x';
  const pre = ac.createGain(); pre.gain.value = 0.9;
  const ton = ac.createBiquadFilter(); ton.type = 'lowpass'; ton.frequency.value = 5200; ton.Q.value = 0.6;
  const grave = ac.createBiquadFilter(); grave.type = 'highpass'; grave.frequency.value = 32;
  const comp = ac.createDynamicsCompressor();
  comp.threshold.value = -16; comp.knee.value = 12; comp.ratio.value = 3; comp.attack.value = 0.008; comp.release.value = 0.25;
  const sortie = ac.createGain(); sortie.gain.value = volume;
  entree.connect(pre); retour.connect(pre); pre.connect(sat); sat.connect(ton); ton.connect(grave); grave.connect(comp); comp.connect(sortie); sortie.connect(ac.destination);
  // vinyle, après le filtre
  const vinyle = ac.createBufferSource(), vg = ac.createGain(), vf = ac.createBiquadFilter();
  vinyle.buffer = craquements(ac); vinyle.loop = true; vg.gain.value = 0; vf.type = 'bandpass'; vf.frequency.value = 3200; vf.Q.value = 0.4;
  vinyle.connect(vf); vf.connect(vg); vg.connect(comp); vinyle.start();
  // pleurage (lent) et scintillement (rapide) de la bande, en cents
  const flottement = ac.createGain(), lent = ac.createOscillator(), vite = ac.createOscillator(), gl = ac.createGain(), gv = ac.createGain();
  lent.frequency.value = 0.31; vite.frequency.value = 5.7; gl.gain.value = 7; gv.gain.value = 1.8;
  lent.connect(gl); vite.connect(gv); gl.connect(flottement); gv.connect(flottement); lent.start(); vite.start();
  let tampon = null;
  return {
    entree, envoi, ton, sortie, flottement,
    vinyle(v) { vg.gain.setTargetAtTime(v, ac.currentTime, 0.4); },
    /** Une seconde de bruit blanc (partagée). */
    bruit() {
      if (tampon) return tampon;
      const b = ac.createBuffer(1, ac.sampleRate, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      return (tampon = b);
    },
    fermer() { for (const n of [vinyle, lent, vite]) { try { n.stop(); } catch { /* déjà arrêté */ } } },
  };
}
