// KOTONOHA 2 · boutique (domaine pur) : la monnaie 文 (mon), gagnée avec l'XP, et les achats des échoppes du voyage.
// Le solde n'est jamais stocké : il se recalcule à partir de l'XP (dérivée du journal) et des achats (préférences `boutique.<id>`,
// valeur = prix payé). Il suit donc la synchronisation et les sauvegardes, comme les points du voyage. Dépenser ne retire rien
// au niveau : l'XP reste entière. Rien ne s'achète qui touche à l'apprentissage (pas de leçon, pas d'XP, pas de série).

/** Une pièce pour 10 XP. */
export const XP_PAR_MON = 10;
export const PREFIXE_ACHAT = 'boutique.';
export const sujetAchat = (id) => `${PREFIXE_ACHAT}${id}`;
/**
 * Trace laissée par la première version de « Recommencer la maison » (décembre 2026), qui vidait la bourse au lieu de rembourser
 * les achats. Elle n'est plus retranchée : les pièces sont rendues, et qui l'a utilisée reçoit en plus un dédommagement.
 * Recommencer la maison ne l'écrit plus et ne l'efface pas (le dédommagement reste acquis).
 */
export const SUJET_REMISE = 'maison.remise';
export const DEDOMMAGEMENT = 500;
/** Pièces offertes en dédommagement (0 sans trace de l'ancienne remise à zéro, ou si la valeur est abîmée). */
export function dedommagementDe(prefs = {}) {
  const e = prefs[SUJET_REMISE], v = Number(e && typeof e === 'object' ? e.v : e);
  return Number.isSafeInteger(v) && v > 0 ? DEDOMMAGEMENT : 0;
}

/** Pièces gagnées pour une XP totale. */
export const monGagnes = (xp) => Math.floor(Math.max(0, Number(xp) || 0) / XP_PAR_MON);

/**
 * Achats lus dans les préférences (entrées `{v}` du journal, ou valeurs nues) : id -> prix payé. Une valeur qui n'est pas un prix positif (achat annulé, donnée abîmée)
 * n'est pas un achat.
 * @param {Record<string, any>} prefs
 * @returns {Map<string, number>}
 */
export function achatsDe(prefs = {}) {
  const out = new Map();
  for (const [k, v] of Object.entries(prefs)) {
    if (!k.startsWith(PREFIXE_ACHAT)) continue;
    const prix = Number(v && typeof v === 'object' ? v.v : v);
    if (Number.isFinite(prix) && prix > 0) out.set(k.slice(PREFIXE_ACHAT.length), Math.floor(prix));
  }
  return out;
}

/** Solde du porte-monnaie. @param {number} xp @param {Record<string, any>} prefs */
export function porteMonnaie(xp, prefs = {}) {
  const gagnes = monGagnes(xp) + dedommagementDe(prefs), achats = achatsDe(prefs);
  let depenses = 0;
  for (const p of achats.values()) depenses += p;
  return { gagnes, depenses, solde: gagnes - depenses, achats };
}

/**
 * Peut-on acheter cet objet ? Raisons : `inconnu`, `possede`, `gratuit`, `ferme` (échoppe d'une étape non atteinte),
 * `solde` (pas assez de pièces ; `manque` dit combien).
 * @param {{id: string, prix: number}|null} item @param {{solde: number, achats: Map<string, number>, ouvert: boolean}} etat
 */
export function verifierAchat(item, { solde, achats, ouvert }) {
  if (!item) return { ok: false, raison: 'inconnu' };
  if (!(item.prix > 0)) return { ok: false, raison: 'gratuit' };
  if (achats.has(item.id)) return { ok: false, raison: 'possede' };
  if (!ouvert) return { ok: false, raison: 'ferme' };
  if (solde < item.prix) return { ok: false, raison: 'solde', manque: item.prix - solde };
  return { ok: true };
}

/**
 * L'objet est-il à soi : gratuit (fourni avec la maison), acheté, ou débloqué. Une récompense (trophée : `succes`, carnet :
 * `film`) n'est à soi que si `debloques` la contient ; elle ne s'achète jamais.
 * @param {{id: string, prix: number, succes?: string, film?: string}|null} item @param {Map<string, number>} achats @param {Set<string>} [debloques]
 */
export const possede = (item, achats, debloques = new Set()) => !!item
  && ((item.succes || item.film) ? debloques.has(item.id) : (!(item.prix > 0) || achats.has(item.id)));

/** Choix explicite de « rien » pour un emplacement (une préférence nulle se lirait comme absente). */
export const AUCUN = 'aucun';

/**
 * Choix valide dans une liste d'objets possédés : l'id demandé s'il est possédé et du bon emplacement, sinon le défaut.
 * Protège contre une préférence obsolète (objet retiré du catalogue, achat effacé par une restauration).
 * @param {string|null|undefined} id @param {{id: string, prix: number, emplacement?: string}[]} items
 * @param {Map<string, number>} achats @param {string|null} defaut @param {Set<string>} [debloques]
 */
export function choixValide(id, items, achats, defaut = null, debloques = new Set()) {
  if (id === AUCUN) return null;
  const it = items.find((x) => x.id === id);
  return it && possede(it, achats, debloques) ? it.id : defaut;
}
