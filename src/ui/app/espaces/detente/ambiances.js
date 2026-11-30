// KOTONOHA 2 · salle lofi : ambiances sonores (fichiers de v2/sons/) et mélangeur. Crédits et licences repris tels quels de
// src/ui/focus.js (ambiances de la V1). Rien ne joue sans appel explicite de `basculer` (donc sans geste de l'utilisateur).

export const AMBIANCES = Object.freeze([
  { id: 'pluie', titre: 'Pluie', fichier: 'rain', credit: 'alex36917 (Freesound n° 524605), édition Porrumentzio', licence: 'CC BY', url: 'https://freesound.org/people/alex36917/sounds/524605/' },
  { id: 'orage', titre: 'Orage', fichier: 'storm', credit: 'Digifish music (Freesound n° 41739), édition Porrumentzio', licence: 'CC BY', url: 'https://freesound.org/people/digifishmusic/sounds/41739/' },
  { id: 'riviere', titre: 'Rivière', fichier: 'stream', credit: 'gluckose (Freesound n° 333987)', licence: 'CC0', url: 'https://freesound.org/people/gluckose/sounds/333987/' },
  { id: 'vagues', titre: 'Vagues', fichier: 'waves', credit: 'Luftrum (Freesound n° 48412), édition Porrumentzio', licence: 'CC BY', url: 'https://freesound.org/people/Luftrum/sounds/48412/' },
  { id: 'vent', titre: 'Vent', fichier: 'wind', credit: 'felix.blume (Freesound n° 217506), édition Porrumentzio', licence: 'CC0', url: 'https://freesound.org/people/felix.blume/sounds/217506/' },
  { id: 'oiseaux', titre: 'Oiseaux', fichier: 'birds', credit: 'kvgarlic (Freesound n° 156826), édition Porrumentzio', licence: 'CC0', url: 'https://freesound.org/people/kvgarlic/sounds/156826/' },
  { id: 'nuit', titre: 'Nuit d’été', fichier: 'summer-night', credit: 'Lisa Redfern (SoundBible n° 2083)', licence: 'domaine public', url: 'https://soundbible.com/2083-Crickets-Chirping-At-Night.html' },
  { id: 'feu', titre: 'Feu de bois', fichier: 'fireplace', credit: 'ezwa (SoundBible n° 1543)', licence: 'domaine public', url: 'https://soundbible.com/1543-Fireplace.html' },
  { id: 'cafe', titre: 'Café', fichier: 'coffee-shop', credit: 'stephan (SoundBible n° 1664)', licence: 'domaine public', url: 'https://soundbible.com/1664-Restaurant-Ambiance.html' },
]);

/** Minuteries d'arrêt proposées (minutes). */
export const MINUTERIES = Object.freeze([15, 30, 45, 60, 90]);
export const VOLUME_DEFAUT = 0.5;

const CLE_VOLUMES = 'kotonoha2.detente.volumes';
const borne = (x, d = VOLUME_DEFAUT) => { const n = Number(x); return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : d; };

/** Volumes par piste : réglage purement local (jamais une donnée d'apprentissage), jeton court. */
export function lireVolumes(stockage = globalThis.localStorage) {
  try { const o = JSON.parse(stockage?.getItem(CLE_VOLUMES) ?? '{}'); return Object.fromEntries(AMBIANCES.map((a) => [a.id, borne(o?.[a.id])])); } catch { return Object.fromEntries(AMBIANCES.map((a) => [a.id, VOLUME_DEFAUT])); }
}
export function ecrireVolumes(v, stockage = globalThis.localStorage) { try { stockage?.setItem(CLE_VOLUMES, JSON.stringify(v)); } catch { /* stockage indisponible : le réglage ne dure pas */ } }

/**
 * Mélangeur : une piste audio par ambiance, volume par piste et volume général, pause et reprise globales.
 * @param {{ base: string, creer?: (url: string) => HTMLAudioElement, surChangement?: () => void, surErreur?: (a: any) => void, volumes?: Record<string, number> }} o
 */
export function creerMelangeur({ base, creer, surChangement, surErreur, volumes }) {
  const fabrique = creer ?? ((url) => { const a = new Audio(url); a.loop = true; a.preload = 'none'; return a; });
  const vols = { ...lireVolumes(), ...(volumes ?? {}) };
  const pistes = new Map(); // id -> { audio, actif }
  let general = 0.8, enPause = false, detruit = false;
  const changer = () => { if (!detruit) surChangement?.(); };
  const volumeReel = (id) => borne(vols[id]) * general;

  function jouer(id) {
    const p = pistes.get(id); if (!p) return;
    p.audio.volume = volumeReel(id);
    const r = p.audio.play?.();
    if (r && typeof r.catch === 'function') r.catch((e) => { if (e?.name === 'AbortError') return; /* interrompu par une pause : pas une erreur */ if (pistes.get(id) === p && !detruit) { try { p.audio.pause(); } catch { /* rien */ } pistes.delete(id); surErreur?.(AMBIANCES.find((a) => a.id === id)); changer(); } });
  }
  return {
    /** Allume ou éteint une ambiance. À appeler depuis un geste. Rend vrai si elle est maintenant allumée. */
    basculer(id) {
      const def = AMBIANCES.find((a) => a.id === id); if (!def || detruit) return false;
      if (pistes.has(id)) { const p = pistes.get(id); try { p.audio.pause(); } catch { /* rien */ } pistes.delete(id); changer(); return false; }
      const audio = fabrique(`${base}${def.fichier}.mp3`); audio.loop = true;
      pistes.set(id, { audio }); enPause = false;
      for (const [k, p] of pistes) if (k !== id) { /* les autres reprennent si la pause générale était active */ if (p.audio.paused) jouer(k); }
      jouer(id); changer(); return true;
    },
    actif: (id) => pistes.has(id),
    actifs: () => [...pistes.keys()],
    enLecture: () => [...pistes.values()].filter((p) => !p.audio.paused).length,
    enPause: () => enPause,
    volume(id, v) { vols[id] = borne(v); ecrireVolumes(vols); const p = pistes.get(id); if (p) p.audio.volume = volumeReel(id); },
    volumeDe: (id) => borne(vols[id]),
    volumeGeneral(v) { general = borne(v, 0.8); for (const [id, p] of pistes) p.audio.volume = volumeReel(id); },
    general: () => general,
    /** Pause générale : les ambiances restent choisies mais se taisent. */
    pause() { enPause = true; for (const p of pistes.values()) { try { p.audio.pause(); } catch { /* rien */ } } changer(); },
    reprendre() { enPause = false; for (const id of pistes.keys()) jouer(id); changer(); },
    arreterTout() { for (const p of pistes.values()) { try { p.audio.pause(); } catch { /* rien */ } } pistes.clear(); enPause = false; changer(); },
    detruire() { for (const p of pistes.values()) { try { p.audio.pause(); p.audio.removeAttribute?.('src'); } catch { /* rien */ } } pistes.clear(); detruit = true; },
  };
}

/** Minuterie d'arrêt facultative : `surFin` est appelée une seule fois à l'échéance (jamais sans avoir été demandée). */
export function creerMinuterie({ planifier = (f, ms) => setTimeout(f, ms), annuler = (id) => clearTimeout(id), maintenant = () => Date.now(), surFin }) {
  let id = 0, echeance = 0;
  const m = {
    demarrer(minutes) { m.arreter(); const ms = Math.max(1, Math.round(minutes * 60000)); echeance = maintenant() + ms; id = planifier(() => { id = 0; echeance = 0; surFin(); }, ms); },
    arreter() { if (id) annuler(id); id = 0; echeance = 0; },
    reste: () => (echeance ? Math.max(0, echeance - maintenant()) : 0),
    active: () => id !== 0,
  };
  return m;
}
