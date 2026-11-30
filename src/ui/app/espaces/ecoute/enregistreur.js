// KOTONOHA 2 · espace Écoute : enregistrement facultatif de la voix de l'apprenant pendant le shadowing.
// Garde-fous : aucune écriture dans le journal, le stockage ou le réseau ; les prises vivent en mémoire (URL d'objet) et sont
// libérées quand on quitte la vue ou qu'on recommence. Le micro n'est demandé que si l'apprenant active l'enregistrement.

/** Le navigateur sait-il enregistrer ? */
export const microDisponible = () => !!(globalThis.navigator?.mediaDevices?.getUserMedia && globalThis.MediaRecorder);

/**
 * @returns {{demander: () => Promise<boolean>, debut: (cle: number) => void, fin: () => Promise<void>, prises: Map<number, string>, liberer: () => void}}
 */
export function creerEnregistreur() {
  let flux = null, rec = null, morceaux = [], cleCourante = null;
  const prises = new Map();
  /** Demande le micro ; faux si refusé ou impossible (l'appelant continue sans enregistrement). */
  async function demander() {
    if (flux) return true;
    if (!microDisponible()) return false;
    try { flux = await navigator.mediaDevices.getUserMedia({ audio: true }); return true; } catch { flux = null; return false; }
  }
  function debut(cle) {
    if (!flux || rec) return;
    try {
      morceaux = []; cleCourante = cle; rec = new MediaRecorder(flux);
      rec.ondataavailable = (e) => { if (e.data?.size) morceaux.push(e.data); };
      rec.start();
    } catch { rec = null; }
  }
  /** Arrête la prise en cours ; elle est rangée sous la clé donnée au début. */
  function fin() {
    return new Promise((ok) => {
      if (!rec) { ok(); return; }
      const r = rec, cle = cleCourante, type = r.mimeType || 'audio/webm';
      rec = null;
      r.onstop = () => {
        if (morceaux.length) { if (prises.has(cle)) URL.revokeObjectURL(prises.get(cle)); prises.set(cle, URL.createObjectURL(new Blob(morceaux, { type }))); }
        morceaux = []; ok();
      };
      try { r.state !== 'inactive' ? r.stop() : ok(); } catch { ok(); }
    });
  }
  function liberer() {
    if (rec) { try { rec.onstop = null; rec.stop(); } catch { /* déjà arrêté */ } rec = null; }
    if (flux) { for (const t of flux.getTracks()) t.stop(); flux = null; }
    for (const u of prises.values()) URL.revokeObjectURL(u);
    prises.clear(); morceaux = [];
  }
  return { demander, debut, fin, prises, liberer, get actif() { return !!flux; } };
}
