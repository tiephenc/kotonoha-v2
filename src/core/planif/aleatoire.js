// KOTONOHA 2.0 · core/planif/aleatoire — tirages DÉTERMINISTES identiques à ceux d'Anki. Domaine pur.
// Anki (rslib/src/scheduler/answering/mod.rs, `get_fuzz_factor`) tire le fuzz avec
//   StdRng::seed_from_u64(card.id + card.reps).random_range(0.0..1.0)   (f32)
// et le fuzz des étapes d'apprentissage (answering/learning.rs, `learning_ivl_with_fuzz`) avec
//   StdRng::seed_from_u64(graine).random_range(secs..upper_exclusive)    (u32).
// Reproduit ici d'après les sources de référence (lues le 30/11/2026) :
//   - rand_core 0.10.1 `SeedableRng::seed_from_u64` (PCG32 : MUL 0x5851F42D4C957F2D, INC 0xA17654E46FBE17F3) ;
//   - rand 0.10.1 `StdRng` = ChaCha12 (crate chacha20), compteur 64 bits, flux 0 ;
//   - rand 0.10.1 `UniformFloat<f32>::sample_single` : (next_u32 >> 9) → [1, 2) − 1 ;
//   - rand 0.10.1 `UniformInt<u32>::sample_single_inclusive` (méthode de Canon, variante biaisée par défaut).
// Le facteur flottant est le même avec rand 0.8 et 0.9 ; le tirage entier (fuzz des étapes) suit 0.9/0.10.
// Aucune horloge, aucun Math.random.

const M64 = (1n << 64n) - 1n;
const MUL = 0x5851F42D4C957F2Dn, INC = 0xA17654E46FBE17F3n;

/** PCG32 de rand_core : avance l'état puis rend 32 bits (petit-boutiste). @param {{s: bigint}} st */
function pcg32(st) {
  st.s = (st.s * MUL + INC) & M64;
  const s = st.s;
  const xorshifted = Number((((s >> 18n) ^ s) >> 27n) & 0xFFFFFFFFn);
  const rot = Number(s >> 59n);
  return ((xorshifted >>> rot) | (xorshifted << ((32 - rot) & 31))) >>> 0;
}

/** Clé ChaCha (8 mots de 32 bits) de `seed_from_u64(graine)`. @param {bigint} graine */
export function cleDepuisGraine(graine) {
  const st = { s: BigInt.asUintN(64, graine) };
  const cle = new Uint32Array(8);
  for (let i = 0; i < 8; i++) cle[i] = pcg32(st); // to_le_bytes puis relecture LE : le mot est inchangé
  return cle;
}

const rotl = (x, n) => ((x << n) | (x >>> (32 - n))) >>> 0;

/** Un bloc ChaCha à `tours` tours (12 pour StdRng) : 16 mots de sortie. */
export function blocChaCha(cle, compteur = 0, tours = 12) {
  const e = new Uint32Array(16);
  e[0] = 0x61707865; e[1] = 0x3320646e; e[2] = 0x79622d32; e[3] = 0x6b206574;
  for (let i = 0; i < 8; i++) e[4 + i] = cle[i];
  e[12] = compteur >>> 0; e[13] = Math.floor(compteur / 2 ** 32) >>> 0; e[14] = 0; e[15] = 0;
  const x = Uint32Array.from(e);
  const qr = (a, b, c, d) => {
    x[a] = (x[a] + x[b]) >>> 0; x[d] = rotl(x[d] ^ x[a], 16);
    x[c] = (x[c] + x[d]) >>> 0; x[b] = rotl(x[b] ^ x[c], 12);
    x[a] = (x[a] + x[b]) >>> 0; x[d] = rotl(x[d] ^ x[a], 8);
    x[c] = (x[c] + x[d]) >>> 0; x[b] = rotl(x[b] ^ x[c], 7);
  };
  for (let r = 0; r < tours; r += 2) {
    qr(0, 4, 8, 12); qr(1, 5, 9, 13); qr(2, 6, 10, 14); qr(3, 7, 11, 15);
    qr(0, 5, 10, 15); qr(1, 6, 11, 12); qr(2, 7, 8, 13); qr(3, 4, 9, 14);
  }
  for (let i = 0; i < 16; i++) x[i] = (x[i] + e[i]) >>> 0;
  return x;
}

/** Générateur équivalent à `StdRng::seed_from_u64(graine)` : `suivant()` rend `next_u32`. @param {bigint} graine */
export function generateur(graine) {
  const cle = cleDepuisGraine(graine);
  let bloc = null, compteur = 0, i = 16;
  return {
    suivant() {
      if (i >= 16) { bloc = blocChaCha(cle, compteur++); i = 0; }
      return bloc[i++];
    },
  };
}

/** `random_range(0.0..1.0)` en f32 : multiple exact de 2⁻²³ dans [0, 1). @param {bigint} graine */
export function facteurFuzz(graine) {
  return (generateur(graine).suivant() >>> 9) / 8388608;
}

/** `random_range(bas..hautExclu)` en u32 (rand 0.9/0.10, Canon biaisé). @param {bigint} graine */
export function entierDansIntervalle(graine, bas, hautExclu) {
  if (!(bas < hautExclu)) throw new Error('intervalle vide');
  const g = generateur(graine);
  const range = BigInt((hautExclu - 1 - bas + 1) >>> 0);
  const produit = BigInt(g.suivant()) * range;
  let resultat = produit >> 32n;
  const lo = produit & 0xFFFFFFFFn;
  if (lo > ((-range) & 0xFFFFFFFFn)) {
    const nouveauHaut = (BigInt(g.suivant()) * range) >> 32n;
    if (lo + nouveauHaut > 0xFFFFFFFFn) resultat += 1n;
  }
  return bas + Number(resultat);
}

/** Empreinte 64 bits FNV-1a d'un identifiant textuel (UTF-8), pour les fiches non Anki. @param {string} s */
function fnv1a64(s) {
  let h = 0xcbf29ce484222325n;
  for (const o of new TextEncoder().encode(s)) { h ^= BigInt(o); h = (h * 0x100000001b3n) & M64; }
  return h;
}

/**
 * Graine du fuzz d'une carte : `card.id + card.reps` (u64, débordement circulaire) comme Anki.
 * Un identifiant numérique entier (identifiant de carte Anki, gardé BRUT) est pris tel quel ; un identifiant
 * textuel (fiche KOTONOHA) passe par FNV-1a 64 bits, stable sur tous les appareils.
 * @param {number|string|bigint} id @param {number} repetitions
 */
export function graineCarte(id, repetitions) {
  let base;
  if (typeof id === 'bigint') base = id;
  else if (typeof id === 'number' && Number.isSafeInteger(id)) base = BigInt(id);
  else if (typeof id === 'string' && /^-?\d+$/.test(id)) base = BigInt(id);
  else if (typeof id === 'string' && id) base = fnv1a64(id);
  else throw new Error(`identifiant de carte invalide : ${String(id)}`);
  return BigInt.asUintN(64, base + BigInt(repetitions >>> 0));
}
