// KOTONOHA 2.0 · sauvegardes DISTANTES, indépendantes du stockage de l'appareil et distinctes de la synchronisation.
// Ce n'est PAS la synchronisation : la synchronisation échange les opérations (lots) pour que deux appareils convergent ; une
// sauvegarde est une copie datée, vérifiable et restaurable, qui survit à l'effacement des données du navigateur, à une base
// locale corrompue ou à un état de synchronisation abîmé. Elle se restaure par UNION (rien n'est retiré, aperçu puis confirmation).
//
// Stockage (Firestore, offre gratuite, règles en création seule : ni modification ni suppression par le client) :
//   users/{uid}/sauv/{ku:sauv:<uuid>}        tête d'un maillon : appareil, rang, précédent, empreintes, comptes
//   users/{uid}/sauv-m/{ku:sauv:<uuid>~<i>}  morceaux du corps (≤ MORCEAU caractères chacun, sous la limite de 1 Mio d'un document)
// Une chaîne par appareil : le premier maillon contient tout ce que l'appareil connaît, chaque suivant ce qui est nouveau
// (opérations, références de textes, alias, et le corpus Anki s'il a changé). Chaque point d'une chaîne se reconstitue en une
// sauvegarde complète du format de backup.js (vérifiée par verifyBackup, restaurée par planRestore/applyRestore).
//
// Textes de l'apprenant : le maillon n'en garde que la RÉFÉRENCE (identifiant, empreinte salée) ; le texte vit dans `obj/`, déjà
// envoyé par la synchronisation et soumis au cycle de l'effacement définitif (08 §19.16). Ainsi un texte effacé pour de bon ne
// survit pas dans une sauvegarde distante (qui, en création seule, ne pourrait plus être purgée). Un texte encore masqué (effacement
// en préparation) n'est jamais référencé.
// Corps compressé (gzip, puis base64) quand le navigateur sait le faire (CompressionStream), sinon JSON brut (`enc`).
// Pas de chiffrement : les mêmes données sont déjà en clair dans les lots de synchronisation ; une phrase secrète oubliée rendrait la
// sauvegarde inutilisable, alors que le risque traité ici est la PERTE (voir v2/SYNCHRONISATION.md).
import { canonical, hashOf, sha256 } from '../core/canon.js';
import { SCHEMA, validate } from '../core/ops.js';
import { prepare } from '../core/derive.js';
import { newId } from '../core/ids.js';
import { objectValid } from '../core/objects.js';
import { buildBackup } from './backup.js';
import { maskedFromStore } from './effacement-etat.js';

export const FORMAT_SAUV = 1;
/** Taille d'un morceau, en caractères ASCII (base64) ou UTF-16 (JSON brut, ≤ 3 octets par caractère : 2,1 Mo au pire… d'où la limite plus basse). */
export const MORCEAU = 700_000;
export const MORCEAU_BRUT = 300_000;
/** Conservation proposée : chaque point des dernières 48 h, puis le plus récent de chacun des 7 derniers jours, des 4 dernières semaines et des 6 derniers mois. */
export const CONSERVATION = Object.freeze({ jours: 7, semaines: 4, mois: 6, recentsMs: 48 * 3600_000 });
const ETAT = 'sauvd:etat', ENCOURS = 'sauvd:en-cours';
const ID_TETE = /^ku:sauv:[0-9a-f-]{36}$/;

const typed = (code, message) => Object.assign(new Error(message), { code });

// ——— Corps : compression, découpage ———

const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; };
const flux = async (u8, T) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new T('gzip'))).arrayBuffer());

/** @param {string} texte @param {{compression?: boolean}} [o] @returns {Promise<{enc: 'gzip-b64'|'json', data: string}>} */
export async function encoder(texte, { compression = typeof globalThis.CompressionStream === 'function' } = {}) {
  if (!compression) return { enc: 'json', data: texte };
  return { enc: 'gzip-b64', data: b64(await flux(new TextEncoder().encode(texte), globalThis.CompressionStream)) };
}
/** @param {string} enc @param {string} data */
export async function decoder(enc, data) {
  if (enc === 'json') return data;
  if (enc !== 'gzip-b64') throw typed('format', `encodage inconnu : ${enc}`);
  if (typeof globalThis.DecompressionStream !== 'function') throw typed('navigateur', 'ce navigateur ne sait pas décompresser cette sauvegarde');
  return new TextDecoder().decode(await flux(unb64(data), globalThis.DecompressionStream));
}

/** Découpe une chaîne en morceaux de `n` caractères au plus, sans jamais couper une paire de substitution. */
export function decouper(s, n = MORCEAU) {
  const out = [];
  for (let i = 0; i < s.length;) {
    let j = Math.min(s.length, i + n);
    if (j < s.length && /[\uD800-\uDBFF]/.test(s[j - 1])) j = j - 1 > i ? j - 1 : j + 1; // paire entière ; n = 1 : la paire seule
    out.push(s.slice(i, j)); i = j;
  }
  return out.length ? out : [''];
}

/** Empreinte cumulée d'un point (même définition que la chaîne locale de backup.js). */
async function cumOf(opIds, objIds) {
  const o = [...opIds].sort(), b = [...objIds].sort();
  return { cumOps: o.length, cumOpsSha: await hashOf(o), cumObjs: b.length, cumObjsSha: await hashOf(b) };
}

// ——— Préparation et envoi d'un maillon ———

/**
 * Maillon des nouveautés depuis l'état `etat` (null : premier maillon de cet appareil). Renvoie null s'il n'y a rien de nouveau.
 * @param {{journal: any, corpus?: any, etat?: any, t: number, compression?: boolean}} a
 */
export async function preparerMaillon({ journal, corpus = null, etat = null, t, compression }) {
  const st = journal.status;
  if (st.invalid?.length || st.updateRequired) throw typed('backup-incomplete', 'sauvegarde refusée : des opérations sont illisibles par cette version ; mettez KOTONOHA à jour');
  const vusOps = new Set(etat?.ops || []), vusObjs = new Set(etat?.objs || []), vusAl = new Set(etat?.aliases || []);
  const masques = await maskedFromStore(journal.store, journal), effaces = journal.view.erase || {};
  const ops = prepare(journal.ops).sorted.filter((o) => !vusOps.has(o.op));
  const refs = (await journal.objects()).filter((o) => !vusObjs.has(o.id) && !masques.has(o.id) && !effaces[o.id]).map((o) => ({ id: o.id, h: o.h })).sort((a, b) => (a.id < b.id ? -1 : 1));
  const aliases = (await journal.aliases()).filter((a) => !vusAl.has(a.k)).sort((a, b) => (a.k < b.k ? -1 : 1));
  const corpusSha = corpus ? await hashOf(corpus) : '';
  const corpusNeuf = corpus && corpusSha !== (etat?.corpusSha || '') ? corpus : null;
  if (!ops.length && !refs.length && !aliases.length && !corpusNeuf) return null;
  const corps = canonical({ ops, refs, aliases, corpus: corpusNeuf });
  const { enc, data } = await encoder(corps, { compression });
  const tete = { id: newId('ku', 'sauv', t), dev: journal.dev, seq: etat ? etat.seq + 1 : 0, prev: etat?.id || '', at: t, enc, sha256: await sha256(corps), taille: corps.length,
    ops: ops.length, objs: refs.length, aliases: aliases.length, corpusSha: corpusNeuf ? corpusSha : (etat?.corpusSha || ''), schema: SCHEMA, format: FORMAT_SAUV,
    ...(await cumOf([...vusOps, ...ops.map((o) => o.op)], [...vusObjs, ...refs.map((r) => r.id)])) };
  const parts = decouper(data, enc === 'json' ? MORCEAU_BRUT : MORCEAU);
  tete.n = parts.length;
  const morceaux = [];
  for (let i = 0; i < parts.length; i++) morceaux.push({ id: `${tete.id}~${i}`, i, data: parts[i], sha256: await sha256(parts[i]) });
  const suivant = { id: tete.id, seq: tete.seq, at: t, ops: [...vusOps, ...ops.map((o) => o.op)].sort(), objs: [...vusObjs, ...refs.map((r) => r.id)].sort(), aliases: [...vusAl, ...aliases.map((a) => a.k)].sort(), corpusSha: tete.corpusSha };
  return { tete, morceaux, suivant };
}

/** Dernier maillon envoyé par cet appareil (ou null). @param {any} store */
export const etatDistant = async (store) => (await store.getMeta(ETAT)) || null;

/**
 * Fait un maillon et l'envoie. Un envoi interrompu est repris À L'IDENTIQUE au prochain appel (maillon gardé dans `sauvd:en-cours`),
 * avant tout nouveau maillon : aucune tête orpheline, aucun trou dans la chaîne.
 * @param {{journal: any, remote: any, corpus?: any, t: number}} a
 * @returns {Promise<{etat: 'rien'|'faite'|'reprise', tete?: any}>}
 */
export async function sauvegarderMaintenant({ journal, remote, corpus = null, t }) {
  if (typeof remote?.createSauvegarde !== 'function') throw typed('port-absent', 'sauvegarde distante indisponible');
  const store = journal.store;
  const enCours = await store.getMeta(ENCOURS);
  if (enCours) {
    await remote.createSauvegarde(enCours.tete, enCours.morceaux);
    await store.setMeta(ETAT, enCours.suivant); await store.setMeta(ENCOURS, null);
    return { etat: 'reprise', tete: enCours.tete };
  }
  const m = await preparerMaillon({ journal, corpus, etat: await etatDistant(store), t });
  if (!m) return { etat: 'rien' };
  await store.setMeta(ENCOURS, m); // durable AVANT le premier envoi
  await remote.createSauvegarde(m.tete, m.morceaux);
  await store.setMeta(ETAT, m.suivant); await store.setMeta(ENCOURS, null);
  return { etat: 'faite', tete: m.tete };
}

// ——— Lecture : chaînes, conservation, reconstitution ———

/** Têtes valides regroupées par appareil, triées par rang ; une tête mal formée est écartée et signalée. @param {any[]} tetes */
export function chaines(tetes) {
  const par = new Map(), ecartees = [];
  for (const x of tetes) {
    if (!x || !ID_TETE.test(x.id) || typeof x.dev !== 'string' || !Number.isInteger(x.seq) || !Number.isInteger(x.n) || x.n < 1) { ecartees.push(x?.id); continue; }
    (par.get(x.dev) || par.set(x.dev, []).get(x.dev)).push(x);
  }
  for (const l of par.values()) l.sort((a, b) => a.seq - b.seq || a.receivedAt - b.receivedAt);
  return { par, ecartees };
}

const jour = (t) => new Date(t).toISOString().slice(0, 10);
const mois = (t) => jour(t).slice(0, 7);
const semaine = (t) => { const d = new Date(t); d.setUTCHours(0, 0, 0, 0); d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7)); return jour(d.getTime()); };

/**
 * Points proposés à la restauration (rien n'est supprimé du serveur : la conservation dit QUOI proposer, la chaîne incrémentale
 * garde chaque point reconstituable sans copie supplémentaire). Le plus récent de chacun des 7 derniers jours, 4 dernières semaines,
 * 6 derniers mois, tous appareils confondus, et toujours le dernier. Du plus récent au plus ancien.
 * @param {any[]} tetes @param {typeof CONSERVATION} [c]
 */
export function pointsConserves(tetes, c = CONSERVATION) {
  const tous = [...tetes].filter((x) => ID_TETE.test(x?.id || '')).sort((a, b) => b.at - a.at || (a.id < b.id ? 1 : -1));
  const garde = new Map();
  const prendre = (cle, n, quoi) => { const vus = new Set(); for (const x of tous) { const k = cle(x.at); if (vus.has(k)) continue; if (vus.size >= n) break; vus.add(k); if (!garde.has(x.id)) garde.set(x.id, { ...x, raison: quoi }); } };
  // Les dernières 48 heures : chaque point (sauvegarde manuelle, plusieurs appareils), pour revenir sur une erreur du jour même.
  if (tous[0] && c.recentsMs) for (const x of tous) { if (tous[0].at - x.at > c.recentsMs) break; garde.set(x.id, { ...x, raison: 'recent' }); }
  prendre(jour, c.jours, 'jour'); prendre(semaine, c.semaines, 'semaine'); prendre(mois, c.mois, 'mois');
  if (tous[0] && !garde.has(tous[0].id)) garde.set(tous[0].id, { ...tous[0], raison: 'dernier' });
  return [...garde.values()].sort((a, b) => b.at - a.at);
}

/**
 * Reconstitue le point `teteId` : chaîne de son appareil jusqu'à son rang (liens vérifiés), chaque morceau et chaque corps vérifiés
 * par SHA-256, empreinte cumulée comparée, opérations validées, textes retrouvés (appareil, sinon `obj/` du serveur, empreinte
 * salée vérifiée). Aucune écriture. Renvoie une sauvegarde complète au format de backup.js, ou des erreurs.
 * @param {{remote: any, tetes: any[], teteId: string, account: string|null, objetsLocaux?: any[]}} a
 * @returns {Promise<{ok: boolean, erreurs: string[], backup?: any, manquants?: string[], point?: any}>}
 */
export async function reconstituer({ remote, tetes, teteId, account, objetsLocaux = [] }) {
  const erreurs = [];
  const cible = tetes.find((x) => x.id === teteId);
  if (!cible) return { ok: false, erreurs: ['point introuvable'] };
  if (cible.format > FORMAT_SAUV || cible.schema > SCHEMA) return { ok: false, erreurs: ['sauvegarde faite par une version plus récente : mettez KOTONOHA à jour'] };
  const chaine = (chaines(tetes).par.get(cible.dev) || []).filter((x) => x.seq <= cible.seq);
  for (let i = 0; i < chaine.length; i++) {
    if (chaine[i].seq !== i) { erreurs.push(`maillon de rang ${i} absent`); break; }
    if (chaine[i].prev !== (i ? chaine[i - 1].id : '')) erreurs.push(`maillon ${i} : précédent incorrect`);
  }
  if (erreurs.length) return { ok: false, erreurs };
  const ops = [], refs = [], aliases = [];
  let corpus = null;
  for (const m of chaine) {
    let data = '';
    for (let i = 0; i < m.n; i++) {
      const mc = await remote.getSauvegardeMorceau(`${m.id}~${i}`);
      if (!mc) { erreurs.push(`maillon ${m.seq} : morceau ${i} absent`); break; }
      if (mc.i !== i || (await sha256(mc.data)) !== mc.sha256) { erreurs.push(`maillon ${m.seq} : morceau ${i} altéré`); break; }
      data += mc.data;
    }
    if (erreurs.length) return { ok: false, erreurs };
    let corps;
    try { corps = await decoder(m.enc, data); } catch (e) { return { ok: false, erreurs: [`maillon ${m.seq} : ${e.message}`] }; }
    if ((await sha256(corps)) !== m.sha256) return { ok: false, erreurs: [`maillon ${m.seq} : empreinte du corps incorrecte`] };
    let b;
    try { b = JSON.parse(corps); } catch { return { ok: false, erreurs: [`maillon ${m.seq} : corps illisible`] }; }
    if (!Array.isArray(b.ops) || !Array.isArray(b.refs) || !Array.isArray(b.aliases) || b.ops.length !== m.ops || b.refs.length !== m.objs) return { ok: false, erreurs: [`maillon ${m.seq} : contenu incomplet`] };
    for (const o of b.ops) { const e = validate(o); if (e.length) return { ok: false, erreurs: [`maillon ${m.seq} : opération invalide (${e[0]})`] }; }
    ops.push(...b.ops); refs.push(...b.refs); aliases.push(...b.aliases);
    if (b.corpus) { if ((await hashOf(b.corpus)) !== m.corpusSha) return { ok: false, erreurs: [`maillon ${m.seq} : fiches Anki altérées`] }; corpus = b.corpus; }
  }
  const cum = await cumOf(ops.map((o) => o.op), refs.map((r) => r.id));
  if (cum.cumOps !== cible.cumOps || cum.cumOpsSha !== cible.cumOpsSha || cum.cumObjs !== cible.cumObjs || cum.cumObjsSha !== cible.cumObjsSha) return { ok: false, erreurs: ['empreinte cumulée incorrecte : point non restaurable'] };
  if (cible.corpusSha && !corpus) return { ok: false, erreurs: ['fiches Anki annoncées mais absentes'] };
  // Textes : copie de l'appareil si elle est identique, sinon `obj/` du serveur ; un texte effacé définitivement n'existe plus.
  const locaux = new Map(objetsLocaux.map((o) => [o.id, o])), objs = [], manquants = [];
  for (const r of refs) {
    let o = locaux.get(r.id);
    if (!o || o.h !== r.h) {
      o = null;
      try { const x = await remote.getObj(r.id); if (x) o = { id: x.id, salt: x.salt, content: x.content, h: x.h }; } catch (e) { if (e.code === 'offline' || e.code === 'auth') throw e; }
    }
    if (o && o.h === r.h && (await objectValid(o))) objs.push(o); else manquants.push(r.id);
  }
  const backup = await buildBackup({ account, dev: cible.dev, ops, objs, aliases, t: cible.at, kind: 'sauvegarde-distante', corpus });
  return { ok: true, erreurs: [], backup, manquants, point: cible };
}
