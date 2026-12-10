// KOTONOHA 2 · fiches — cartes de révision UNIFIÉES (cartes Anki importées et fiches natives), entrée commune de la file du jour,
// des statistiques et de la recherche (lot B+D1). Domaine pur : l'instant n'intervient pas ici, le fuseau est fourni.
//
// Forme d'une carte :
//   { sujet, source: 'anki'|'natif', paquet (portée des réglages), paquetNom, paquets (chaîne de limites), soeur, etiquettes, type,
//     facette, niveau, lecon, etat (moteur core/planif), genre: 'nouvelle'|'apprentissage'|'revision', intrajour, echeance (ms|null),
//     echeanceJour (jour absolu|null), autorite: 'anki'|'fiches'|'consolidation', options (moteur), limites [{paquet, nouvelles, revisions}],
//     suspendue, enfouieJour, drapeau, position, texte, historique [{t, g, type, ivl, lastIvl, ms, avant, source}], item | fiches }
//
// Échéance unique (voir core/consolidation.js) : pour une fiche native, l'échéance visible est celle de la file des fiches dès que
// le sujet a été révisé en fiche (réponse `g` ou remise à neuf) ; sinon, si la consolidation l'ordonnance, celle de la consolidation
// (au jour près) ; sinon celle du moteur. La consolidation lit la même règle : un sujet n'a jamais deux échéances.
import { consolidate, scheduled } from '../consolidation.js';
import { ordreParcours } from '../carte-parcours.js';
import { texteBrut, presetDuPaquet } from '../anki.js';
import {
  FAMILLES, familleDeFacette, optionsNatives, reglagesDepuisJournal, reglagesEffectifs, gestionDepuisJournal, evenementsParSujet,
  etatNatif, genreDe, apprentissageIntrajour, fuseauLocal, valeurFuseau,
} from './planification.js';

/** Révisions Anki qui comptent (comme core/anki.js) : apprentissage, révision, réapprentissage, paquet filtré ; jamais un report manuel. */
const compte = (r) => [0, 1, 2, 3].includes(r.type ?? 1) && r.ease >= 1 && r.ease <= 4;
const AVANT_REVLOG = { 0: 'apprentissage', 1: 'revision', 2: 'reapprentissage', 3: 'revision' };
const versHistorique = (etapes) => etapes.map((e) => ({ t: e.t, g: e.g, type: e.revlog.type, ivl: e.revlog.ivl, lastIvl: e.revlog.lastIvl, ms: e.ms ?? null, avant: e.avant, source: 'kotonoha' }));

/**
 * Cartes Anki : items de `assemblerCorpus` (core/anki.js), dont l'état est déjà dérivé par le moteur.
 * Limites du jour : réglage de l'apprenant pour ce paquet, sinon celles d'Anki (limite propre au paquet, puis préréglage), sinon 20/200.
 * @param {any[]} items @param {{reglages?: Record<string, any>}} [o]
 */
export function cartesAnki(items, { reglages = {} } = {}) {
  const out = [];
  for (const i of items) {
    if (!i.note) continue;
    const e = i.etat, did = i.carte.odid || i.carte.did, imp = i.version?.options ?? null;
    const pq = imp?.paquets?.find((p) => p.id === did) ?? null;
    const preset = presetDuPaquet(imp, did) ?? imp?.presets?.find((p) => p.id === 1) ?? null;
    const propres = reglages[i.paquetId] || {};
    const limites = [{ paquet: i.paquetId, nouvelles: propres.nouvellesJour ?? pq?.limiteNouvelles ?? preset?.nouvellesParJour ?? 20, revisions: propres.revisionsJour ?? pq?.limiteRevisions ?? preset?.revisionsParJour ?? 200 }];
    const revs = (i.revisions || []).filter(compte).sort((a, b) => a.id - b.id);
    const historique = revs.map((r) => ({ t: r.id, g: r.ease, type: r.type ?? 1, ivl: r.ivl ?? 0, lastIvl: r.lastIvl ?? 0, ms: Number.isFinite(r.time) ? r.time : null, avant: AVANT_REVLOG[r.type ?? 1], source: 'anki' })).concat(versHistorique(e.etapes || []));
    const etat = e.planif;
    out.push({
      sujet: i.sujet, source: 'anki', paquet: i.paquetId, paquetNom: i.paquet, paquets: [i.paquetId], soeur: `${i.lignee}|${i.note.guid}`,
      etiquettes: String(i.note.tags ?? '').split(/\s+/).filter(Boolean), type: i.modele?.nom ?? 'Anki', facette: null, niveau: null, lecon: null,
      etat, genre: e.statut === 'suspendue' ? genreDe(etat) : e.statut === 'nouvelle' ? 'nouvelle' : e.statut === 'revision' ? 'revision' : 'apprentissage',
      intrajour: apprentissageIntrajour(etat, e.etapes, i.carte), echeance: etat.echeance, echeanceJour: etat.echeanceJour, autorite: 'anki',
      options: e.options, limites, suspendue: e.statut === 'suspendue', enfouieJour: e.enfouieJour ?? null, drapeau: e.drapeau ?? 0,
      position: etat.position ?? 0, texte: [...i.note.champs.map(texteBrut), String(i.note.tags ?? '')].join(' ').toLowerCase(), historique, item: i,
    });
  }
  ajouterTranches(out);
  return out;
}

/** Taille d'une tranche : un gros paquet (Core 2k/6k…) se découpe en tranches de 500 notes, dans l'ordre du paquet. */
export const TAILLE_TRANCHE = 500;
/** Champs d'ordre reconnus, du plus précis au plus général (Core 2k/6k Optimized : « Optimized-Voc-Index », puis « Core-Index »). */
const CHAMPS_ORDRE = [/optimi[sz]ed.*index/i, /index|rank|rang|ordre|order|^n[°o]$|num[ée]ro|number/i, /fr[ée]quen/i];

function rangDeNote(i) {
  const noms = i.modele?.champs || [];
  for (const re of CHAMPS_ORDRE) {
    const k = noms.findIndex((n) => re.test(n));
    if (k < 0) continue;
    const v = Number.parseFloat(texteBrut(i.note.champs[k] ?? '').replace(/[^\d.]/g, ''));
    if (Number.isFinite(v)) return v;
  }
  return null;
}

/**
 * Tranches d'un paquet Anki de plus de TAILLE_TRANCHE notes : chaque carte reçoit la portée `<paquet>~<début>` dans `paquets`
 * (la file du jour et les séances la filtrent comme un sous-paquet ; les limites du jour restent celles du paquet). Ordre des notes :
 * champ d'ordre du paquet s'il existe, sinon ordre de création des notes (celui de l'auteur du paquet).
 */
function ajouterTranches(cartes) {
  const parPaquet = new Map();
  for (const c of cartes) { if (!parPaquet.has(c.paquet)) parPaquet.set(c.paquet, []); parPaquet.get(c.paquet).push(c); }
  for (const [paquet, cs] of parPaquet) {
    const notes = new Map();
    for (const c of cs) { const id = c.item.note.id ?? c.item.note.guid; if (!notes.has(id)) notes.set(id, { id, rang: rangDeNote(c.item), cartes: [] }); notes.get(id).cartes.push(c); }
    if (notes.size <= TAILLE_TRANCHE) continue;
    const ordre = [...notes.values()].sort((a, b) => (a.rang ?? Infinity) - (b.rang ?? Infinity) || (Number(a.id) - Number(b.id)) || String(a.id).localeCompare(String(b.id)));
    ordre.forEach((n, k) => {
      const debut = Math.floor(k / TAILLE_TRANCHE) * TAILLE_TRANCHE + 1;
      for (const c of n.cartes) { const fin = Math.min(debut + TAILLE_TRANCHE - 1, notes.size);
        c.tranche = { id: `${paquet}~${debut}`, debut, fin, nom: `${debut.toLocaleString('fr-FR')} – ${fin.toLocaleString('fr-FR')}` }; c.paquets = [...c.paquets, c.tranche.id]; }
    });
  }
}

/** Textes d'une fiche (invite et lignes du recto et du verso), pour la recherche. */
function textesFiche(f) {
  const t = [];
  for (const cote of [f.recto, f.verso]) { if (cote?.invite) t.push(cote.invite); for (const l of cote?.lignes || []) { if (l.texte) t.push(l.texte); if (l.fr) t.push(l.fr); } }
  return t;
}

/**
 * Fiches natives regroupées par sujet (plusieurs fiches peuvent présenter la même facette : l'unité de planification est le sujet).
 * @param {any[]} fiches `construireFiches` (core/fiches/fiches.js)
 * @param {{sorted: any[], neutralized?: string[]}} derived vue dérivée du journal
 * @param {{fuseau?: number|((ms: number) => number), dayOf?: (t: number) => number, facets?: Record<string, any>}} [o]
 *   `facets` : `consolidate(derived, {dayOf, fuseau}).facets` déjà calculé (sinon calculé ici avec `dayOf`).
 */
export function cartesNatives(fiches, derived, { fuseau = fuseauLocal, dayOf, facets = null } = {}) {
  const parSujet = new Map();
  // La position (ordre d'introduction des nouvelles) suit l'ordre du parcours, N5 d'abord ; le tri est stable dans une leçon.
  // Elle n'est jamais enregistrée : la changer ne touche ni aux sujets ni au journal.
  const rangee = [...fiches].sort((a, b) => ordreParcours({ niveau: a.niveau, numero: a.lecon ?? 0 }, { niveau: b.niveau, numero: b.lecon ?? 0 }));
  for (const f of rangee) (parSujet.get(f.sujet) || parSujet.set(f.sujet, []).get(f.sujet)).push(f);
  const evts = evenementsParSujet(derived, (s) => parSujet.has(s));
  const reglages = reglagesDepuisJournal(derived), gestion = gestionDepuisJournal(derived);
  const jourDe = dayOf || ((t) => Math.floor((t + valeurFuseau(fuseau, t) * 60000) / 864e5));
  const fac = facets || consolidate(derived, { dayOf: jourDe, fuseau }).facets;
  const opts = new Map(), out = [];
  const general = reglagesEffectifs(reglages);
  let position = 0;
  for (const [sujet, liste] of parSujet) {
    const f0 = liste[0], famille = familleDeFacette(f0.facette);
    if (!opts.has(famille)) opts.set(famille, optionsNatives(reglages, famille, fuseau));
    const options = opts.get(famille), ev = evts.get(sujet) || [];
    const { etat, etapes } = etatNatif(sujet, ev, options);
    const enFiche = ev.some((x) => x.avecNote || x.reinitialiser), r = fac[sujet];
    let genre = genreDe(etat), echeance = etat.echeance, echeanceJour = etat.echeanceJour, autorite = 'fiches', intrajour = apprentissageIntrajour(etat, etapes);
    if (!enFiche && r && scheduled(r) && r.due != null) {
      // Facette ordonnancée par la consolidation et jamais révisée en fiche : son échéance (au jour près) est l'échéance visible.
      autorite = 'consolidation'; genre = 'revision'; intrajour = false; echeanceJour = r.due;
      const approx = (r.due * 86400 + options.jour.heureDebut * 3600) * 1000;
      echeance = approx - valeurFuseau(fuseau, approx) * 60000;
    }
    const limites = [{ paquet: 'fiches', nouvelles: general.nouvellesJour, revisions: general.revisionsJour }];
    const propre = famille ? reglages[`fiches.${famille}`] : null;
    if (propre && (propre.nouvellesJour !== undefined || propre.revisionsJour !== undefined)) {
      const eff = reglagesEffectifs(reglages, ['fiches', `fiches.${famille}`]);
      limites.push({ paquet: `fiches.${famille}`, nouvelles: eff.nouvellesJour, revisions: eff.revisionsJour });
    }
    const g = gestion.get(sujet);
    out.push({
      sujet, source: 'natif', paquet: famille ? `fiches.${famille}` : 'fiches', paquetNom: famille ? FAMILLES[famille] : 'Fiches', paquets: limites.map((l) => l.paquet),
      soeur: f0.element, etiquettes: [], type: f0.type, types: [...new Set(liste.map((f) => f.type))], facette: f0.facette, niveau: f0.niveau ?? null, lecon: f0.lecon ?? null,
      etat, genre, intrajour, echeance, echeanceJour, autorite, consolidation: r ? { etat: r.state, due: r.due } : null,
      options, limites, suspendue: g?.suspendue === true, enfouieJour: g?.enfouieJour ?? null, drapeau: g?.drapeau ?? 0,
      position: position++, texte: liste.flatMap(textesFiche).join(' ').toLowerCase(), historique: versHistorique(etapes), fiches: liste,
    });
  }
  return out;
}
