// KOTONOHA 2 · signalement d'une question (reprise de la V1 : `S.reports`, bouton « Signaler » après la correction).
// Enregistré sur cet appareil seulement (stockage local), jamais envoyé : l'apprenant l'exporte en fichier s'il veut le transmettre.
// Ce n'est pas une donnée de progression : il ne passe pas par le journal et ne se synchronise pas entre appareils.
// Partie pure (normaliser, ajouter, exporter) séparée de l'accès au stockage et au DOM, pour les tests.
import { h } from './dom.js';
import { bouton } from './composants-app.js';

export const CLE_SIGNALEMENTS = 'kotonoha2.signalements';
export const MAX_SIGNALEMENTS = 200;
export const MOTIFS = Object.freeze({ reponse: 'Réponse attendue fausse ou discutable', texte: 'Faute dans la question ou les choix', explication: 'Explication incorrecte ou confuse', autre: 'Autre problème' });

const texteSimple = (s) => String(s ?? '').replace(/\{[^}]*\}/g, '').replace(/\s+/g, ' ').trim().slice(0, 120);

/** Entrée de signalement à partir d'une question du catalogue (identifiant, leçon, niveau, début de l'énoncé, motif). */
export function entreeSignalement(q, motif, t) {
  if (!q || typeof q.id !== 'string') throw new TypeError('question sans identifiant');
  return { item: q.id, lecon: Number.isInteger(q.lecon) ? q.lecon : null, niveau: typeof q.niveau === 'string' ? q.niveau : null,
    question: texteSimple(q.question), motif: Object.hasOwn(MOTIFS, motif) ? motif : 'autre', t: Number.isFinite(t) ? t : 0 };
}

/** Ajoute une entrée : un même item signalé pour le même motif n'est gardé qu'une fois (le plus récent) ; au plus MAX_SIGNALEMENTS. */
export function ajouterSignalement(liste, e) {
  const autres = (Array.isArray(liste) ? liste : []).filter((x) => !(x.item === e.item && x.motif === e.motif));
  return [...autres, e].slice(-MAX_SIGNALEMENTS);
}

/** Fichier d'export (JSON lisible) : rien d'autre que les signalements. */
export const exportSignalements = (liste, t) => JSON.stringify({ format: 'kotonoha2-signalements', version: 1, exporte: new Date(t).toISOString(), signalements: liste }, null, 2);

const valide = (x) => x && typeof x.item === 'string' && typeof x.motif === 'string' && Number.isFinite(x.t);
export function lireSignalements(stockage = globalThis.localStorage) {
  try { const v = JSON.parse(stockage?.getItem(CLE_SIGNALEMENTS) ?? '[]'); return Array.isArray(v) ? v.filter(valide) : []; } catch { return []; }
}
export function ecrireSignalements(liste, stockage = globalThis.localStorage) {
  try { if (liste.length) stockage?.setItem(CLE_SIGNALEMENTS, JSON.stringify(liste)); else stockage?.removeItem(CLE_SIGNALEMENTS); return true; } catch { return false; }
}

/** Télécharge le fichier d'export (lien local `blob:`, aucun envoi). */
export function telechargerSignalements(liste) {
  const u = URL.createObjectURL(new Blob([exportSignalements(liste, Date.now())], { type: 'application/json' }));
  const a = h('a', { href: u, download: 'kotonoha2-signalements.json' });
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 4000);
}

let compteur = 0;
/** Petit formulaire repliable « Signaler cette question » (après la correction d'une question). */
export function signalerQuestion(q) {
  const id = `sig-${++compteur}`;
  const motif = h('select', { id: `${id}-motif`, class: 'fld-input' }, ...Object.entries(MOTIFS).map(([k, t]) => h('option', { value: k }, t)));
  const etat = h('p', { role: 'status', class: 'aide-courte sig-etat' });
  const envoyer = bouton('Enregistrer le signalement', 'btn-secondaire', async () => {
    const ok = ecrireSignalements(ajouterSignalement(lireSignalements(), entreeSignalement(q, motif.value, Date.now())));
    etat.textContent = ok ? 'Signalement enregistré sur cet appareil. Vous pouvez l’exporter depuis le carnet d’erreurs.' : 'Le signalement n’a pas pu être enregistré (stockage local indisponible).';
    if (ok) { envoyer.disabled = true; motif.disabled = true; }
  });
  return h('details', { class: 'sig' }, h('summary', {}, 'Signaler cette question'),
    h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: motif.id }, 'Problème constaté'), motif), envoyer, etat);
}
