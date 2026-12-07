// KOTONOHA 2 · état de la maison, dérivé du journal : porte-monnaie (XP et achats), récompenses débloquées (trophées, carnets),
// avatar, objets posés dans les pièces et compagnons (préférences `maison.*`). Une préférence qui désigne un objet qui n'est plus
// à soi (achat effacé par une restauration, objet retiré) ou une pièce fermée revient au défaut.
// Valeurs du journal : minuscules, chiffres, « . _ - », 32 caractères au plus. Une pose s'écrit donc « piece.x.y » (ou « aucun »).
import { lirePref, reglerPref } from '../../../../app/etude.js';
import { porteMonnaie, possede, choixValide, sujetAchat, verifierAchat, AUCUN, monGagnes, PREFIXE_ACHAT, SUJET_REMISE } from '../../../../core/boutique.js';
import { bilanCourant, trophesAtteints } from '../../jeu.js';
import { OBJETS, OBJET, PIECES, PIECE_ID, RECOMPENSES, surfaceDe } from './catalogue.js';
import { imageAvatar, COMPAGNONS, PEAUX, CHEVEUX, teinteValide } from './avatar.js';
import { SOUVENIRS, DECOS, GENERIQUES } from './images.js';
import { PLANTES, MUSIQUE, MEUBLES, SOUVENIRS_MAISON } from './images-maison.js';
import { borner } from './geometrie.js';

export { reglerPref, AUCUN };
const PIECES_AVATAR = ['tenue', 'coiffure', 'coiffe', 'accessoire'];
/** Défauts : objets fournis avec la maison (null : rien). */
const DEFAUT = { tenue: 'tenue-lin', coiffure: 'coiffure-courts', coiffe: null, accessoire: null };
export const sujetAvatar = (piece) => `maison.avatar.${piece}`;
export const sujetDeco = (emplacement) => `maison.deco.${emplacement}`;
export const sujetPose = (id) => `maison.pose.${id}`;
export const sujetCompagnon = (id) => `maison.compagnon.${id}`;

/** XP totale (0 si le bilan ne peut pas être calculé). */
export function xpTotale(ctx) {
  try { return bilanCourant(ctx).niveau.xp; } catch { return 0; }
}

/** Porte-monnaie courant : {gagnes, depenses, solde, achats}. */
export const bourse = (ctx) => porteMonnaie(xpTotale(ctx), ctx.prefs());

/** Récompenses débloquées : trophée obtenu (`succes`) ou carnet possédé (`film`). */
export function debloquesDe(ctx, achats) {
  let tr = new Set();
  try { tr = trophesAtteints(ctx); } catch { /* trophées indisponibles */ }
  return new Set(RECOMPENSES.filter((o) => (o.succes && tr.has(o.succes)) || (o.film && achats.has(o.film))).map((o) => o.id));
}

/** Objets à soi (gratuits, achetés, débloqués). */
export const possedes = (achats, debloques = new Set()) => OBJETS.filter((o) => possede(o, achats, debloques));

/** Pièces ouvertes : sans clé, ou dont la clé est achetée. */
export const piecesOuvertes = (achats) => PIECES.filter((p) => !p.cle || achats.has(p.cle)).map((p) => p.id);

/** Avatar choisi : ids d'objets (validés) et teintes. */
export function avatarDe(ctx, achats, debloques = new Set()) {
  const a = {};
  for (const p of PIECES_AVATAR) a[p] = choixValide(lirePref(ctx.journal, sujetAvatar(p), DEFAUT[p]), OBJETS.filter((o) => o.type === p), achats, DEFAUT[p], debloques);
  a.peau = teinteValide(PEAUX, lirePref(ctx.journal, sujetAvatar('peau'), null));
  a.cheveux = teinteValide(CHEVEUX, lirePref(ctx.journal, sujetAvatar('cheveux'), null));
  return a;
}

/** Image 16 × 24 d'un avatar choisi (ids d'objets → clés d'images). */
export function imageDe(a) {
  const cle = (id) => (id ? OBJET[id]?.cle ?? null : null);
  return imageAvatar({ peau: a.peau, cheveux: a.cheveux, tenue: cle(a.tenue), coiffure: cle(a.coiffure), coiffe: cle(a.coiffe), accessoire: cle(a.accessoire) });
}

// ——— Objets posés ———
/** Place des décorations du premier fonds dans le salon (ancien réglage « un objet par emplacement »). */
const ANCIENNE_PLACE = { fenetre: [170, 10], mur: [314, 70], plafond: [62, 10], sol: [314, 152], lampe: [260, 156], table: [138, 204] };

/** Lit une pose « piece.x.y ». @returns {{piece: string, x: number, y: number}|null} */
export function lirePose(v) {
  const m = typeof v === 'string' ? /^([a-z]+)\.(\d{1,3})\.(\d{1,3})$/.exec(v) : null;
  return m && PIECE_ID[m[1]] ? { piece: m[1], x: Number(m[2]), y: Number(m[3]) } : null;
}
export const textePose = (piece, x, y) => `${piece}.${Math.round(x)}.${Math.round(y)}`;

/**
 * Objets posés : id → {piece, x, y} (point d'ancrage borné à la surface de l'objet). Sans préférence `maison.pose.<id>`, une
 * décoration choisie avec l'ancien réglage (`maison.deco.<emplacement>`) reste à sa place dans le salon ; la table basse y est
 * fournie. Un objet qui n'est plus à soi, ou posé dans une pièce fermée, n'est pas posé.
 */
export function posesDe(ctx, miens, ouvertes) {
  const out = new Map();
  for (const o of miens) {
    if (o.type !== 'deco') continue;
    const v = lirePref(ctx.journal, sujetPose(o.id), null);
    let p = null;
    if (v === null && o.emplacement) {
      const ancien = lirePref(ctx.journal, sujetDeco(o.emplacement), o.id === 'deco-table' ? 'deco-table' : null);
      if (ancien === o.id) p = { piece: 'salon', x: ANCIENNE_PLACE[o.emplacement][0], y: ANCIENNE_PLACE[o.emplacement][1] };
    } else p = lirePose(v);
    if (!p || !ouvertes.includes(p.piece)) continue;
    const b = borner(p.piece, surfaceDe(o), p.x, p.y);
    if (b) out.set(o.id, { piece: p.piece, x: b.x, y: b.y });
  }
  return out;
}

/** Pose un objet dans une pièce (point borné à sa surface). */
export function poser(ctx, o, piece, x, y) {
  const b = borner(piece, surfaceDe(o), x, y);
  if (!b) return Promise.reject(new Error('surface absente de cette pièce'));
  return reglerPref(ctx.journal, sujetPose(o.id), textePose(piece, b.x, b.y));
}
/** Range un objet (il reste à soi, dans le coffre). */
export const ranger = (ctx, o) => reglerPref(ctx.journal, sujetPose(o.id), AUCUN);

// ——— Compagnons ———
/**
 * Compagnons présents : id → pièce. Sans préférence `maison.compagnon.<id>`, le compagnon choisi avec l'ancien réglage
 * (`maison.avatar.compagnon`, le chat par défaut) vit au salon.
 */
export function compagnonsDe(ctx, miens, ouvertes) {
  const ancien = lirePref(ctx.journal, sujetAvatar('compagnon'), 'compagnon-chat');
  const out = new Map();
  for (const o of miens) {
    if (o.type !== 'compagnon') continue;
    const v = lirePref(ctx.journal, sujetCompagnon(o.id), null);
    const piece = v === null ? (ancien === o.id ? 'salon' : null) : v;
    if (piece && piece !== AUCUN && ouvertes.includes(piece)) out.set(o.id, piece);
  }
  return out;
}
export const placerCompagnon = (ctx, o, piece) => reglerPref(ctx.journal, sujetCompagnon(o.id), piece ?? AUCUN);

// ——— Images ———
const IMAGES_MAISON = { ...PLANTES, ...MUSIQUE, ...MEUBLES, ...SOUVENIRS_MAISON };
/** Image d'un objet pour sa carte d'échoppe, d'inventaire ou la pièce. Les pièces d'avatar se montrent portées. */
export function imageObjet(o) {
  switch (o.type) {
    case 'souvenir': return SOUVENIRS[o.cle];
    case 'deco': return DECOS[o.cle] ?? IMAGES_MAISON[o.cle];
    case 'compagnon': return COMPAGNONS[o.cle];
    case 'piece': return SOUVENIRS_MAISON.cle;
    case 'tenue': return imageAvatar({ tenue: o.cle, coiffure: 'courts' });
    case 'coiffure': return imageAvatar({ coiffure: o.cle });
    case 'coiffe': return imageAvatar({ coiffe: o.cle });
    case 'accessoire': return imageAvatar({ accessoire: o.cle });
    default: return GENERIQUES[o.cle] ?? GENERIQUES.livre;
  }
}

/** Achète un objet après vérification. Rend le résultat de verifierAchat ; écrit l'achat s'il est permis. */
export async function acheter(ctx, item, ouvert) {
  const { solde, achats } = bourse(ctx);
  const v = verifierAchat(item, { solde, achats, ouvert });
  if (!v.ok) return v;
  const res = await reglerPref(ctx.journal, sujetAchat(item.id), item.prix);
  return { ok: true, res };
}

/** Ce que la maison garde sur cet appareil hors du journal (parties des jeux, noms des compagnons) ; le réglage du son reste. */
const CLES_LOCALES = ['kotonoha.maison.enquete', 'kotonoha.maison.quiz', 'kotonoha.maison.kingyo', 'kotonoha.maison.noms'];
/**
 * Remet la maison à zéro : bourse vide (les pièces gagnées jusqu'ici sont mises de côté), achats annulés, objets, avatar,
 * compagnons, archives et parties des jeux effacés. L'apprentissage (leçons, révisions, XP, niveau) n'est pas touché.
 * La remise s'écrit en premier : une écriture interrompue ne rend jamais de pièces.
 * @returns {Promise<{saved: boolean}>} le dernier résultat d'écriture (saved: false au premier refus)
 */
export async function reinitialiserMaison(ctx) {
  const prefs = ctx.journal.view.prefs, val = (k) => prefs[k]?.v;
  const ecritures = [[SUJET_REMISE, monGagnes(xpTotale(ctx))]];
  for (const k of Object.keys(prefs)) {
    if (k.startsWith(PREFIXE_ACHAT) && val(k) !== 0) ecritures.push([k, 0]);
    else if (k.startsWith('maison.') && k !== SUJET_REMISE && val(k) !== null) ecritures.push([k, null]);
  }
  let res = { saved: true };
  for (const [k, v] of ecritures) { res = await reglerPref(ctx.journal, k, v); if (!res.saved) return res; }
  for (const k of CLES_LOCALES) { try { localStorage.removeItem(k); } catch { /* stockage indisponible */ } }
  return res;
}

const nf = (n) => n.toLocaleString('fr-FR');
/** « 30 mon » en toutes lettres (le kanji 文 accompagne l'image de la pièce). */
export const texteMon = (n) => `${nf(n)} mon`;

// ——— Le nom qu'on donne à ses compagnons ———
// Texte libre : il reste sur l'appareil (le journal synchronisé n'accepte que des jetons courts, jamais de texte libre).
const CLE_NOMS = 'kotonoha.maison.noms';
const lireNoms = () => { try { const v = JSON.parse(localStorage.getItem(CLE_NOMS) ?? '{}'); return v && typeof v === 'object' && !Array.isArray(v) ? v : {}; } catch { return {}; } };
/** Un nom propre : sans caractère de contrôle ni chevron, espaces resserrés, 20 caractères au plus. */
export const nettoyerNom = (t) => [...String(t ?? '').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim()].slice(0, 20).join('').trim();
/** Le nom du compagnon : celui qu'on lui a donné sur cet appareil, sinon le nom de l'espèce. */
export const nomCompagnon = (ctx, o) => nettoyerNom(lireNoms()[o.id]) || o.nom;
/** Donne un nom au compagnon (un nom vide lui rend le nom de son espèce). */
export async function nommerCompagnon(ctx, o, nom) {
  const noms = lireNoms(), n = nettoyerNom(nom);
  if (n) noms[o.id] = n; else delete noms[o.id];
  try { localStorage.setItem(CLE_NOMS, JSON.stringify(noms)); return { saved: true }; } catch { return { saved: false }; }
}
