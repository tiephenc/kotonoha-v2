// KOTONOHA 2.0 · sauvegarde complète téléchargeable : journal d'étude ET fiches Anki importées (partie « corpus »).
// Plus, pour la rubrique « Sauvegarde et restauration » des réglages : sauvegardes du compte (en ligne) et dossier de sauvegarde local.
import { backupJournal, verifyBackup, serialize } from '../../infra/backup.js';
import { ankiDe } from './anki-etat.js';
import { noterExport } from '../../app/sauvegarde-auto.js';
import { h, fr } from './dom.js';
import { bouton, note } from './composants-app.js';
import { pointsConserves, reconstituer } from '../../infra/sauvegarde-distante.js';
import { dossierPossible, lireDossier, choisirDossier, oublierDossier, autoriserDossier } from '../../app/sauvegarde-dossier.js';

export function telecharger(nom, texte) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([texte], { type: 'application/json' })); a.download = nom;
  document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

/** Sauvegarde vérifiée (construite, relue, contrôlée) de tout ce que l'appareil contient pour ce compte. */
export async function sauvegardeComplete(ctx, t = Date.now()) {
  const corpus = await ankiDe(ctx).pourSauvegarde();
  return backupJournal(ctx.journal, t, 'complete', { corpus });
}

export const nomSauvegarde = () => `kotonoha2-sauvegarde-${new Date().toISOString().slice(0, 10)}.json`;

/** Sauvegarde complète vérifiée, téléchargée, puis notée comme dernier export de cet appareil (rappel d'export). */
export async function exporterSauvegarde(ctx) {
  const r = await sauvegardeComplete(ctx);
  telecharger(nomSauvegarde(), r.text);
  noterExport(ctx.maintenant ? ctx.maintenant() : Date.now());
  return r;
}

// ——— Sauvegardes du compte (en ligne) et dossier de sauvegarde local ———
// La restauration passe par l'aperçu commun des réglages (`proposer`) : union, copie préalable, confirmation explicite.

const NBSP = ' ';
const quand = (t) => new Intl.DateTimeFormat('fr-FR', { dateStyle: 'long', timeStyle: 'short' }).format(t);
const fmtN = (n) => new Intl.NumberFormat('fr-FR').format(n);
const RAISON = { recent: 'récente', jour: 'point du jour', semaine: 'point de la semaine', mois: 'point du mois', dernier: 'la plus récente' };

/**
 * Sauvegardes en ligne du compte (Firestore, création seule) : état, « sauvegarder maintenant », liste des points conservés,
 * restauration d'un point par l'aperçu commun. Sans compte connecté : explication seule.
 * @param {any} ctx @param {{proposer: (backup: any, retour: HTMLElement) => Promise<void>, dire: (t: string) => void}} o
 */
export function blocSauvegardesCompte(ctx, { proposer, dire }) {
  const racine = h('div', { class: 'reg-sauvd' }, h('h3', { id: 'reg-sauvd-titre' }, 'Sauvegardes du compte (en ligne)'));
  const remote = ctx.remote;
  if (!remote || typeof remote.listSauvegardes !== 'function') {
    racine.append(h('p', { class: 'aide-courte', id: 'reg-sauvd-etat' }, fr('Avec un compte KOTONOHA 2, une copie vérifiée est envoyée chaque jour d’étude au service du compte. Elle survit à l’effacement des données du navigateur et ne peut être ni modifiée ni supprimée depuis un appareil. Sans compte, téléchargez régulièrement une sauvegarde.')));
    return { element: racine, fin: () => {} };
  }
  const etat = h('p', { id: 'reg-sauvd-etat', class: 'aide-courte', role: 'status' });
  const liste = h('div', { id: 'reg-sauvd-liste' });
  const dirEtat = () => {
    const r = ctx.sauvegardeDistante || {};
    const t = r.at ? quand(r.at) : '';
    etat.textContent = fr(r.etat === 'faite' || r.etat === 'reprise' ? `Dernière sauvegarde en ligne : ${t}.`
      : r.etat === 'a-jour' ? `La sauvegarde en ligne du jour est faite (${t}).`
      : r.etat === 'rien' ? 'Rien de nouveau depuis la dernière sauvegarde en ligne.'
      : r.etat === 'vide' ? 'Rien à sauvegarder pour l’instant : la première sauvegarde en ligne suit votre première étude.'
      : r.etat === 'echec' ? `La dernière sauvegarde en ligne a échoué (${r.code === 'offline' ? 'hors ligne' : r.message || r.code}). Elle sera retentée automatiquement.`
      : 'Une sauvegarde en ligne est faite automatiquement chaque jour d’étude.');
  };
  dirEtat();
  const btnMaintenant = bouton('Sauvegarder en ligne maintenant', 'btn-secondaire', async () => {
    const r = await ctx.planSauvegardeDistante?.maintenant();
    dirEtat();
    if (r?.etat === 'faite' || r?.etat === 'reprise') ctx.notifier('Sauvegarde en ligne faite.', 'succes');
    else if (r?.etat === 'echec') ctx.signaler(`La sauvegarde en ligne a échoué${NBSP}: ${r.code === 'offline' ? 'hors ligne' : r.message || r.code}.`);
  });
  const btnListe = bouton('Afficher les sauvegardes en ligne', 'btn-secondaire', async () => {
    liste.replaceChildren(h('p', { class: 'aide-courte' }, 'Lecture des sauvegardes du compte…'));
    let tetes;
    try { tetes = await remote.listSauvegardes(); } catch (e) { liste.replaceChildren(note({ type: 'avertissement', texte: e.code === 'offline' ? 'Hors ligne : la liste des sauvegardes en ligne est indisponible.' : `Liste indisponible : ${e.message}.` })); return; }
    const points = pointsConserves(tetes);
    if (!points.length) { liste.replaceChildren(h('p', { class: 'aide-courte' }, 'Aucune sauvegarde en ligne pour ce compte pour l’instant.')); return; }
    liste.replaceChildren(h('p', { class: 'aide-courte' }, fr(`${fmtN(points.length)} point(s) proposé(s) : chacun des deux derniers jours, puis le plus récent de chacun des 7 derniers jours, des 4 dernières semaines et des 6 derniers mois. Restaurer un point ajoute ce qui manque, sans rien retirer.`)),
      h('ul', { class: 'liste-points', id: 'reg-sauvd-points' }, ...points.map((p) => {
        const b = bouton('Restaurer', 'btn-secondaire', async () => {
          dire('');
          try {
            const r = await reconstituer({ remote, tetes, teteId: p.id, account: ctx.journal.account, objetsLocaux: await ctx.journal.objects() });
            if (!r.ok) { ctx.signaler(`Sauvegarde en ligne non restaurable${NBSP}: ${r.erreurs.join(' ; ')}. Rien n’a été modifié.`); return; }
            const v = await verifyBackup(serialize(r.backup));
            if (!v.ok) { ctx.signaler(`Sauvegarde en ligne refusée${NBSP}: ${v.errors.join(' ; ')}. Rien n’a été modifié.`); return; }
            await proposer(v.backup, b);
            if (r.manquants.length) dire(`${fmtN(r.manquants.length)} texte(s) de ce point ont été effacés définitivement depuis : ils ne sont pas réintroduits.`);
          } catch (e) { ctx.signaler(`Sauvegarde en ligne illisible${NBSP}: ${e.code === 'offline' ? 'hors ligne' : e.message}. Rien n’a été modifié.`); }
        });
        b.setAttribute('aria-label', `Restaurer la sauvegarde en ligne du ${quand(p.at)}`);
        return h('li', { 'data-point': p.id }, h('span', {}, `${quand(p.at)} · ${fmtN(p.cumOps)} opérations · ${RAISON[p.raison] || ''}`), b);
      })));
  });
  racine.append(h('p', { class: 'aide-courte' }, fr('Chaque jour d’étude, une copie vérifiée (empreinte SHA-256) est envoyée au service du compte. Elle ne peut être ni modifiée ni supprimée depuis un appareil : une suppression ou une erreur sur un appareil ne l’atteint pas. Ce n’est pas la synchronisation, qui échange vos actions entre appareils.')),
    etat, h('div', { class: 'barre-actions' }, btnMaintenant, btnListe), liste);
  const ecoute = () => dirEtat();
  window.addEventListener('kx:sauvegarde-distante', ecoute);
  return { element: racine, fin: () => window.removeEventListener('kx:sauvegarde-distante', ecoute) };
}

/**
 * Dossier de sauvegarde local choisi par l'apprenant (Chrome, Edge de bureau) : une sauvegarde complète par jour, écrite
 * automatiquement hors de la base du navigateur. Ailleurs (Firefox, Safari, iPhone) : explication.
 * @param {any} ctx
 */
export function blocDossier(ctx) {
  const racine = h('div', { class: 'reg-dossier' }, h('h3', { id: 'reg-dossier-titre' }, 'Dossier de sauvegarde sur cet ordinateur'));
  if (!dossierPossible()) {
    racine.append(h('p', { class: 'aide-courte', id: 'reg-dossier-etat' }, fr('Ce navigateur ne permet pas d’écrire automatiquement dans un dossier (c’est possible avec Chrome ou Edge sur ordinateur). Téléchargez une sauvegarde de temps en temps : c’est la copie qui ne dépend de rien.')));
    return { element: racine, fin: () => {} };
  }
  const etat = h('p', { class: 'aide-courte', id: 'reg-dossier-etat', role: 'status' });
  const actions = h('div', { class: 'barre-actions' });
  let maj = async () => {};
  const ecrire = async () => { const r = await ctx.sauvegardeDossierMaintenant?.(); await maj(); return r; };
  maj = async () => {
    const d = await lireDossier();
    const r = ctx.sauvegardeDossier || {};
    if (!d) {
      etat.textContent = fr('Aucun dossier choisi. Choisissez un dossier (par exemple un dossier copié par votre service de fichiers) : une sauvegarde complète vérifiée y sera écrite chaque jour d’étude, les plus anciennes éclaircies (7 jours, 4 semaines, 6 mois).');
      actions.replaceChildren(bouton('Choisir un dossier…', 'btn-secondaire', async () => {
        try { await choisirDossier(); } catch (e) { if (e?.name !== 'AbortError') ctx.signaler(`Dossier refusé${NBSP}: ${e.message}.`); return; }
        const x = await ecrire();
        if (x?.etat === 'faite') ctx.notifier('Sauvegarde écrite dans le dossier choisi.', 'succes');
      }));
      return;
    }
    const perm = await d.queryPermission({ mode: 'readwrite' }).catch(() => 'denied');
    etat.textContent = fr(perm !== 'granted' ? `Dossier « ${d.name} » : le navigateur demande de nouveau l’autorisation d’y écrire.`
      : r.etat === 'faite' ? `Dossier « ${d.name} » : sauvegarde du jour écrite (${r.fichier}).`
      : r.etat === 'a-jour' ? `Dossier « ${d.name} » : la sauvegarde du jour y est déjà.`
      : r.etat === 'echec' ? `Dossier « ${d.name} » : la dernière écriture a échoué (${r.message}).`
      : `Dossier « ${d.name} » : une sauvegarde y est écrite chaque jour d’étude.`);
    actions.replaceChildren(
      perm !== 'granted' ? bouton('Autoriser l’écriture', 'btn-principal', async () => { if (await autoriserDossier()) await ecrire(); else await maj(); })
        : bouton('Écrire maintenant', 'btn-secondaire', async () => { const x = await ecrire(); if (x?.etat === 'faite') ctx.notifier('Sauvegarde écrite dans le dossier.', 'succes'); else if (x?.etat === 'echec') ctx.signaler(`Écriture refusée${NBSP}: ${x.message}.`); }),
      bouton('Ne plus utiliser ce dossier', 'btn-secondaire', async () => { await oublierDossier(); await maj(); }));
  };
  racine.append(etat, actions);
  maj();
  const ecoute = () => { maj(); };
  window.addEventListener('kx:sauvegarde-dossier', ecoute);
  return { element: racine, fin: () => window.removeEventListener('kx:sauvegarde-dossier', ecoute) };
}
