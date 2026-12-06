// KOTONOHA 2 · état de la maison, dérivé du journal : porte-monnaie (XP et achats), avatar et décor choisis (préférences
// `maison.*`). Une préférence qui désigne un objet non possédé (achat effacé par une restauration, objet retiré) revient au défaut.
import { lirePref, reglerPref } from '../../../../app/etude.js';
import { porteMonnaie, possede, choixValide, sujetAchat, verifierAchat } from '../../../../core/boutique.js';
import { bilanCourant } from '../../jeu.js';
import { OBJETS, OBJET, EMPLACEMENTS } from './catalogue.js';
import { imageAvatar, COMPAGNONS, PEAUX, CHEVEUX } from './avatar.js';
import { SOUVENIRS, DECOS, GENERIQUES } from './images.js';

export { reglerPref };
const PIECES_AVATAR = ['tenue', 'coiffure', 'coiffe', 'accessoire', 'compagnon'];
/** Défauts : objets fournis avec la maison (null : rien). */
const DEFAUT = { tenue: 'tenue-lin', coiffure: 'coiffure-courts', coiffe: null, accessoire: null, compagnon: 'compagnon-chat' };
export const sujetAvatar = (piece) => `maison.avatar.${piece}`;
export const sujetDeco = (emplacement) => `maison.deco.${emplacement}`;

/** XP totale (0 si le bilan ne peut pas être calculé). */
export function xpTotale(ctx) {
  try { return bilanCourant(ctx).niveau.xp; } catch { return 0; }
}

/** Porte-monnaie courant : {gagnes, depenses, solde, achats}. */
export const bourse = (ctx) => porteMonnaie(xpTotale(ctx), ctx.prefs());

/** Objets possédés (gratuits compris). */
export const possedes = (achats) => OBJETS.filter((o) => possede(o, achats));

/** Avatar choisi : ids d'objets (validés) et teintes libres. */
export function avatarDe(ctx, achats) {
  const a = {};
  for (const p of PIECES_AVATAR) a[p] = choixValide(lirePref(ctx.journal, sujetAvatar(p), DEFAUT[p]), OBJETS.filter((o) => o.type === p), achats, DEFAUT[p]);
  const peau = lirePref(ctx.journal, sujetAvatar('peau'), 'F'), cheveux = lirePref(ctx.journal, sujetAvatar('cheveux'), 'L');
  a.peau = PEAUX.some(([c]) => c === peau) ? peau : 'F';
  a.cheveux = CHEVEUX.some(([c]) => c === cheveux) ? cheveux : 'L';
  return a;
}

/** Image 16 × 24 d'un avatar choisi (ids d'objets → clés d'images). */
export function imageDe(a) {
  const cle = (id) => (id ? OBJET[id]?.cle ?? null : null);
  return imageAvatar({ peau: a.peau, cheveux: a.cheveux, tenue: cle(a.tenue), coiffure: cle(a.coiffure), coiffe: cle(a.coiffe), accessoire: cle(a.accessoire) });
}

/** Décor choisi : emplacement → id d'objet (ou null). La table basse est fournie. */
export function decorDe(ctx, achats) {
  const d = {};
  for (const e of Object.keys(EMPLACEMENTS)) {
    const defaut = e === 'table' ? 'deco-table' : null;
    d[e] = choixValide(lirePref(ctx.journal, sujetDeco(e), defaut), OBJETS.filter((o) => o.type === 'deco' && o.emplacement === e), achats, defaut);
  }
  return d;
}

/** Image d'un objet pour sa carte d'échoppe ou d'inventaire. Les pièces d'avatar se montrent portées. */
export function imageObjet(o) {
  switch (o.type) {
    case 'souvenir': return SOUVENIRS[o.cle];
    case 'deco': return DECOS[o.cle];
    case 'compagnon': return COMPAGNONS[o.cle];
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

const nf = (n) => n.toLocaleString('fr-FR');
/** « 30 mon » en toutes lettres (le kanji 文 accompagne l'image de la pièce). */
export const texteMon = (n) => `${nf(n)}${' '}mon`;
