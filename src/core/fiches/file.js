// KOTONOHA 2 · fiches — file du jour et séances, comme Anki (planificateur v3), sur les cartes unifiées de core/fiches/cartes.js.
// Domaine pur, déterministe, SANS HORLOGE : `maintenant` (ms) et le jour (heure de début, fuseau) sont toujours passés. Aucun hasard :
// l'ordre « aléatoire » d'Anki à échéance égale est remplacé par une empreinte stable (sujet, jour), identique sur tous les appareils.
//
// Référence : Anki, rslib/src/scheduler/queue/builder (gathering.rs, intersperser.rs, sibling burying), learning.rs (learn ahead).
//   - Compteurs : nouvelles / apprentissage / à revoir.
//   - Apprentissage en minutes (file 1) : dans l'ordre des échéances ; « dû » jusqu'à `apprendreEnAvance` minutes en avance
//     (20 min dans Anki) ; au-delà, attendu plus tard dans la journée (`prochainApprentissage`). Jamais limité.
//   - Apprentissage au jour (file 3) et révisions : échéance du jour ou passée, par échéance ; limite de révisions par paquet.
//   - Nouvelles : par position ; mêlées aux révisions (défaut d'Anki), après ou avant ; limite de nouvelles par paquet ET limite de révisions restante (Anki v3 : les nouvelles comptent
//     dans la limite de révisions). Les limites d'un paquet sont diminuées de ce qui a déjà été fait aujourd'hui.
//   - Sœurs (même note Anki, même élément pour une fiche native) : une sœur étudiée aujourd'hui enfouit les nouvelles et les
//     révisions de ses sœurs ; une seule carte par fratrie dans la file (l'apprentissage n'est jamais enfoui).
//   - Suspendues et enfouies aujourd'hui : exclues.
import { contexteJour } from '../planif/index.js';
import { chercher } from './recherche.js';

/** Empreinte 32 bits (FNV-1a) d'une chaîne : ordre stable à échéance égale. */
export function empreinte(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}

const jourDe = (t, jour) => contexteJour(t, jour).jour;

/** Faits du jour, par paquet : nouvelles introduites et révisions faites (réponses KOTONOHA du jour Anki courant). */
function faitsDuJour(cartes, aujourdhui, jour) {
  const nouvelles = new Map(), revisions = new Map(), soeurs = new Set(), plus = (m, k) => m.set(k, (m.get(k) || 0) + 1);
  for (const c of cartes) for (const h of c.historique) {
    if (h.source !== 'kotonoha' || jourDe(h.t, jour) !== aujourdhui) continue;
    soeurs.add(c.soeur);
    for (const p of c.paquets) { if (h.avant === 'nouvelle') plus(nouvelles, p); else if (h.avant === 'revision') plus(revisions, p); }
  }
  return { nouvelles, revisions, soeurs };
}

/** Répartit `b` régulièrement dans `a` (nouvelles « mêlées aux révisions », à la manière de l'`Intersperser` d'Anki). */
export function intercaler(a, b) {
  if (!b.length) return [...a];
  if (!a.length) return [...b];
  const out = [], ratio = (a.length + 1) / (b.length + 1);
  let ia = 0;
  for (let ib = 0; ib < b.length; ib++) {
    const jusqua = Math.round((ib + 1) * ratio) - 1;
    while (ia < a.length && ia < jusqua) out.push(a[ia++]);
    out.push(b[ib]);
  }
  while (ia < a.length) out.push(a[ia++]);
  return out;
}

/**
 * File du jour.
 * @param {any[]} cartes cartes unifiées (core/fiches/cartes.js)
 * @param {{maintenant: number, jour?: {heureDebut?: number, decalageMinutes?: number|((ms: number) => number)}, apprendreEnAvance?: number,
 *   enfouirSoeurs?: boolean, melange?: 'apres'|'avant'|'mele', nouvellesEnPlus?: number, revisionsEnPlus?: number, paquet?: string|null}} o
 *   `paquet` : restreint au paquet (et à ses sous-portées : `fiches` couvre `fiches.vocabulaire`) ; `nouvellesEnPlus` /
 *   `revisionsEnPlus` : « étude personnalisée » d'Anki (augmenter les limites d'aujourd'hui).
 * @returns {{jour: number, compteurs: {nouvelles: number, apprentissage: number, aRevoir: number}, file: {sujet: string, genre: string, carte: any}[],
 *   prochainApprentissage: number|null, exclues: {suspendues: number, enfouies: number, soeurs: number, limite: number}}}
 */
export function fileDuJour(cartes, { maintenant, jour = { heureDebut: 4, decalageMinutes: 0 }, apprendreEnAvance = 20, enfouirSoeurs = true, melange = 'mele', nouvellesEnPlus = 0, revisionsEnPlus = 0, paquet = null } = {}) {
  if (!Number.isFinite(maintenant)) throw new Error('fileDuJour : instant manquant');
  const cj = contexteJour(maintenant, jour), aujourdhui = cj.jour, avance = maintenant + apprendreEnAvance * 60_000;
  const dansPaquet = (c) => !paquet || c.paquet === paquet || c.paquets.includes(paquet) || c.paquet.startsWith(`${paquet}.`);
  const toutes = cartes.filter(dansPaquet);
  // Faits du jour comptés sur TOUTES les cartes (par paquet) : une limite parente partagée (`fiches`) est diminuée de ce qui a été
  // vu dans les autres familles, et une sœur vue dans un autre paquet enfouit la carte, comme Anki v3 qui applique les limites des
  // paquets parents quand on étudie un sous-paquet.
  const faits = faitsDuJour(cartes, aujourdhui, jour);
  const exclues = { suspendues: 0, enfouies: 0, soeurs: 0, limite: 0 };
  const intra = [], plusTard = [], revisions = [], nouvelles = [];
  for (const c of toutes) {
    if (c.suspendue) { exclues.suspendues++; continue; }
    if (c.enfouieJour === aujourdhui) { exclues.enfouies++; continue; }
    if (c.genre === 'apprentissage' && c.intrajour) {
      if (c.echeance !== null && c.echeance <= avance) intra.push(c);
      else if (c.echeance !== null && c.echeance < cj.finDuJour) plusTard.push(c);
      continue;
    }
    // Sœur étudiée aujourd'hui (une AUTRE carte de la même fratrie) : nouvelles et révisions enfouies jusqu'à demain.
    const soeurVue = enfouirSoeurs && faits.soeurs.has(c.soeur) && !c.historique.some((h) => h.source === 'kotonoha' && jourDe(h.t, jour) === aujourdhui);
    if (c.genre === 'nouvelle') { if (soeurVue) exclues.soeurs++; else nouvelles.push(c); continue; }
    if (c.echeanceJour !== null && c.echeanceJour <= aujourdhui) { if (soeurVue && c.genre === 'revision') exclues.soeurs++; else revisions.push(c); }
  }
  const cle = (c) => empreinte(`${c.sujet}|${aujourdhui}`);
  intra.sort((a, b) => a.echeance - b.echeance || (a.sujet < b.sujet ? -1 : 1));
  plusTard.sort((a, b) => a.echeance - b.echeance || (a.sujet < b.sujet ? -1 : 1));
  revisions.sort((a, b) => a.echeanceJour - b.echeanceJour || cle(a) - cle(b) || (a.sujet < b.sujet ? -1 : 1));
  nouvelles.sort((a, b) => a.position - b.position || (a.sujet < b.sujet ? -1 : 1));

  // Limites restantes par paquet (les plus restrictives de la chaîne s'appliquent).
  const reste = new Map();
  const restant = (l, genre) => {
    if (!reste.has(l.paquet)) reste.set(l.paquet, { nouvelles: Math.max(0, l.nouvelles - (faits.nouvelles.get(l.paquet) || 0)) + nouvellesEnPlus, revisions: Math.max(0, l.revisions - (faits.revisions.get(l.paquet) || 0)) + revisionsEnPlus });
    return reste.get(l.paquet)[genre];
  };
  const prendre = (c, genres) => {
    if (!c.limites.every((l) => genres.every((g) => restant(l, g) > 0))) return false;
    for (const l of c.limites) for (const g of genres) reste.get(l.paquet)[g]--;
    return true;
  };
  const fratries = new Set(enfouirSoeurs ? intra.map((c) => c.soeur) : []);
  const garderSoeur = (c) => { if (!enfouirSoeurs) return true; if (fratries.has(c.soeur)) { exclues.soeurs++; return false; } fratries.add(c.soeur); return true; };
  const revs = [], neuves = [];
  let apprJour = 0;
  for (const c of revisions) {
    if (!garderSoeur(c)) continue;
    if (!prendre(c, ['revisions'])) { exclues.limite++; fratries.delete(c.soeur); continue; }
    revs.push(c); if (c.genre === 'apprentissage') apprJour++;
  }
  for (const c of nouvelles) {
    if (!garderSoeur(c)) continue;
    if (!prendre(c, ['nouvelles', 'revisions'])) { exclues.limite++; fratries.delete(c.soeur); continue; }
    neuves.push(c);
  }
  const principal = melange === 'apres' ? [...revs, ...neuves] : melange === 'avant' ? [...neuves, ...revs] : intercaler(revs, neuves);
  const dus = intra.filter((c) => c.echeance <= maintenant), enAvance = intra.filter((c) => c.echeance > maintenant);
  const genreFile = (c) => (c.genre === 'nouvelle' ? 'nouvelle' : c.genre === 'apprentissage' ? 'apprentissage' : 'revision');
  const file = [...dus, ...principal, ...enAvance].map((c) => ({ sujet: c.sujet, genre: genreFile(c), carte: c }));
  return {
    jour: aujourdhui,
    compteurs: { nouvelles: neuves.length, apprentissage: intra.length + apprJour, aRevoir: revs.length - apprJour },
    file, prochainApprentissage: plusTard.length ? plusTard[0].echeance : null, exclues,
  };
}

/** Filtre d'une séance personnalisée (tous les critères donnés doivent être vrais). */
function filtrer(c, f, aujourdhui, maintenant) {
  if (!f) return true;
  if (f.paquet && !(c.paquet === f.paquet || c.paquets.includes(f.paquet) || c.paquet.startsWith(`${f.paquet}.`) || c.paquetNom === f.paquet || c.paquetNom.startsWith(`${f.paquet}::`))) return false;
  if (f.etiquettes?.length && !f.etiquettes.every((t) => c.etiquettes.some((e) => e.toLowerCase() === String(t).toLowerCase()))) return false;
  if (f.type && c.type !== f.type && !(c.types || []).includes(f.type)) return false;
  if (f.facette && c.facette !== f.facette) return false;
  if (f.niveau && c.niveau !== f.niveau) return false;
  if (f.lecon !== undefined && f.lecon !== null && c.lecon !== f.lecon) return false;
  if (f.drapeau !== undefined && f.drapeau !== null && c.drapeau !== f.drapeau) return false;
  if (f.etat) {
    const du = c.genre === 'apprentissage' && c.intrajour ? c.echeance !== null && c.echeance <= maintenant : c.genre !== 'nouvelle' && c.echeanceJour !== null && c.echeanceJour <= aujourdhui;
    if (f.etat === 'due' ? !du : f.etat !== c.genre) return false;
  }
  return true;
}

/**
 * Séance personnalisée (« étude personnalisée » et paquets filtrés d'Anki). Les cartes suspendues et enfouies aujourd'hui sont exclues.
 * Modes : `dues` (dues du filtre, sans limite du jour, apprentissage puis révisions puis nouvelles), `avance` (réviser en avance :
 * révisions dont l'échéance tombe dans les `jours` prochains jours), `oubliees` (oubliées récemment : notées « À revoir » dans les
 * `jours` derniers jours), `nouvelles` (nouvelles fiches en plus, par position), `toutes` (tout le filtre, par échéance).
 * @param {any[]} cartes @param {{maintenant: number, jour?: any, mode?: 'dues'|'avance'|'oubliees'|'nouvelles'|'toutes', jours?: number,
 *   filtre?: {paquet?: string, etiquettes?: string[], type?: string, facette?: string, niveau?: string, lecon?: number, etat?: 'nouvelle'|'apprentissage'|'revision'|'due', drapeau?: number},
 *   requete?: string, nombre?: number}} o
 */
export function seancePersonnalisee(cartes, { maintenant, jour = { heureDebut: 4, decalageMinutes: 0 }, mode = 'dues', jours = 1, filtre = null, requete = '', nombre = 100 } = {}) {
  if (!Number.isFinite(maintenant)) throw new Error('seancePersonnalisee : instant manquant');
  const aujourdhui = jourDe(maintenant, jour);
  let l = cartes.filter((c) => !c.suspendue && c.enfouieJour !== aujourdhui && filtrer(c, filtre, aujourdhui, maintenant));
  if (requete) l = chercher(l, requete, { maintenant, jour });
  const parEcheance = (a, b) => (a.echeance ?? Infinity) - (b.echeance ?? Infinity) || a.position - b.position || (a.sujet < b.sujet ? -1 : 1);
  let choisies;
  switch (mode) {
    case 'avance': choisies = l.filter((c) => c.genre === 'revision' && c.echeanceJour !== null && c.echeanceJour > aujourdhui && c.echeanceJour <= aujourdhui + jours).sort((a, b) => a.echeanceJour - b.echeanceJour || (a.sujet < b.sujet ? -1 : 1)); break;
    case 'oubliees': {
      const depuis = aujourdhui - jours + 1, derniere = new Map();
      for (const c of l) for (const h of c.historique) if (h.g === 1 && jourDe(h.t, jour) >= depuis) derniere.set(c.sujet, Math.max(derniere.get(c.sujet) ?? 0, h.t));
      choisies = l.filter((c) => derniere.has(c.sujet)).sort((a, b) => derniere.get(b.sujet) - derniere.get(a.sujet) || (a.sujet < b.sujet ? -1 : 1));
      break;
    }
    case 'nouvelles': choisies = l.filter((c) => c.genre === 'nouvelle').sort((a, b) => a.position - b.position || (a.sujet < b.sujet ? -1 : 1)); break;
    case 'toutes': choisies = [...l].sort(parEcheance); break;
    case 'dues': {
      const intra = l.filter((c) => c.genre === 'apprentissage' && c.intrajour && c.echeance !== null && c.echeance <= maintenant).sort(parEcheance);
      const revs = l.filter((c) => !(c.genre === 'apprentissage' && c.intrajour) && c.genre !== 'nouvelle' && c.echeanceJour !== null && c.echeanceJour <= aujourdhui).sort((a, b) => a.echeanceJour - b.echeanceJour || (a.sujet < b.sujet ? -1 : 1));
      choisies = [...intra, ...revs, ...l.filter((c) => c.genre === 'nouvelle').sort((a, b) => a.position - b.position || (a.sujet < b.sujet ? -1 : 1))];
      break;
    }
    default: throw new Error(`mode de séance inconnu : ${mode}`);
  }
  const file = choisies.slice(0, Math.max(0, nombre)).map((c) => ({ sujet: c.sujet, genre: c.genre, carte: c }));
  return { jour: aujourdhui, mode, total: choisies.length, file };
}
