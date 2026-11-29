// KOTONOHA 2.0 · « Venir de KOTONOHA V1 » (Réglages) : analyse À BLANC d'un export de la V1 sur cet appareil. Le fichier est lu,
// contrôlé (compatibilité, identifiants V1, nid et GUID Anki, 1 890 identifiants bloqués) et converti en mémoire ; le rapport est
// affiché et téléchargeable. RIEN n'est écrit dans la base ni envoyé : le transfert réel reste fermé (garde `base-reelle-refusee`
// de infra/migration-v1.js) tant que l'apprenant n'a pas validé le rapport (MIGRATION-V1.md §9).
import { h } from './dom.js';
import { bouton, note } from './composants-app.js';
import { migrerV1 } from '../../infra/migration-v1.js';
import { catalogueMigration } from '../../core/correspondance-v1.js';
import { chargerBloques } from '../../core/bloques.js';
import { SEUILS } from '../../core/migration-v1-controle.js';
import { telecharger } from './sauvegarde.js';

const NB = ' ';
const CLE_V1 = 'kotonoha.progress.v1';   // clé de la V1 (index.html de la V1, l. 9143)
const fmt = (n) => new Intl.NumberFormat('fr-FR').format(n);
const TYPES = { carte: 'Cartes de révision', 'carte-core': 'Cartes du vocabulaire courant', unite: 'Unités du parcours', mot: 'Mots personnels', erreur: 'Carnet d’erreurs', journal: 'Journal d’activité', texte: 'Textes', reglage: 'Réglages', section: 'Sections de données' };
const STATUTS = { converti: 'transférables', 'sans-etat': 'sans progression à transférer', 'non-rattache': 'gardées dans l’archive, sans équivalent en V2', 'archive-seule': 'gardées dans l’archive' };

/** @param {any} ctx @returns {HTMLElement} */
export function sectionMigrationV1(ctx) {
  const resultat = h('div', { id: 'reg-v1-resultat', class: 'v1-resultat', 'aria-live': 'polite' });
  const fichier = h('input', { type: 'file', id: 'reg-v1-fichier', accept: 'application/json,.json', hidden: true, tabindex: '-1' });
  let bloques = null;
  const chargerManifeste = async () => bloques ??= await chargerBloques(await (await fetch('donnees/identifiants-bloques-1890.tsv', { cache: 'no-cache' })).text());

  fichier.addEventListener('change', async () => {
    const f = fichier.files[0]; fichier.value = ''; if (!f) return;
    resultat.replaceChildren(h('p', { role: 'status' }, 'Analyse en cours… rien n’est écrit.'));
    if (f.size > SEUILS.octetsMax) { resultat.replaceChildren(note({ type: 'erreur', texte: `Fichier de plus de ${fmt(SEUILS.octetsMax / 1048576)} Mo : non lu. Rien n’a été modifié.` })); return; }
    analyser(await f.text().catch(() => ''), `Fichier « ${f.name} »`);
  });

  async function analyser(texte, source) {
    try {
      const r = await migrerV1({ entree: texte, catalogue: catalogueMigration(ctx.cat?.lecons() ?? []), bloques: await chargerManifeste() });
      if (!r.ok) { resultat.replaceChildren(note({ type: 'erreur', texte: `Ce fichier ne peut pas être analysé${NB}: ${r.message} Rien n’a été modifié.` })); return; }
      afficher(r, source);
    } catch (e) { resultat.replaceChildren(note({ type: 'erreur', texte: `L’analyse a échoué${NB}: ${e.message}. Rien n’a été modifié.` })); }
  }

  // La V1 et la V2 publiées partagent l’origine tiephenc.github.io : la progression V1 de ce navigateur est lisible ici.
  // LECTURE SEULE : aucune écriture ni suppression dans le stockage de la V1, qui reste utilisable telle quelle.
  let progressionLocale = null;
  try { progressionLocale = localStorage.getItem(CLE_V1); } catch { /* stockage indisponible */ }
  const btnLocal = progressionLocale ? bouton('Analyser la progression V1 de ce navigateur', 'btn-principal', async () => {
    let texte = null; try { texte = localStorage.getItem(CLE_V1); } catch { /* idem */ }
    if (!texte) { resultat.replaceChildren(note({ type: 'erreur', texte: 'La progression V1 n’est plus lisible dans ce navigateur. Rien n’a été modifié.' })); return; }
    resultat.replaceChildren(h('p', { role: 'status' }, 'Analyse en cours… rien n’est écrit.'));
    analyser(texte, 'Progression V1 de ce navigateur');
  }) : null;

  function afficher(r, nom) {
    const rp = r.rapport, av = rp.volumes.avant, parType = rp.volumes.apres.parType;
    const lignes = Object.entries(parType).map(([cle, n]) => { const [type, statut] = cle.split('/'); return [TYPES[type] ?? type, STATUTS[statut] ?? statut, n]; });
    const ok = r.integrite?.ok === true;
    const cartes = Object.entries(parType).filter(([k]) => k.startsWith('carte/')).reduce((s, [, n]) => s + n, 0);
    const transferables = (parType['carte/converti'] ?? 0);
    const titre = h('h3', { tabindex: '-1', id: 'reg-v1-titre' }, 'Rapport d’analyse');
    resultat.replaceChildren(titre,
      h('p', {}, `${nom}${NB}: ${fmt(rp.archive.octets)} octets, progression de la V1${rp.archive.versionV1 != null ? ` (version ${rp.archive.versionV1})` : ''}. Empreinte ${rp.archive.sha256.slice(0, 12)}…`),
      h('p', {}, `Contenu lu${NB}: ${fmt(av.unites)} unités, ${fmt(av.cartes)} cartes de révision, ${fmt(av.cartesCore)} cartes du vocabulaire courant, ${fmt(av.mots)} mots personnels, ${fmt(av.erreurs)} erreurs notées, ${fmt(av.journal)} entrées de journal.`),
      h('p', { class: 'reprise-titre' }, `${fmt(transferables)} carte${transferables > 1 ? 's' : ''} sur ${fmt(cartes)} retrouvent leur équivalent en V2 (vocabulaire et kanji des 210 unités).`),
      h('table', { class: 'examen-resultat v1-tableau' },
        h('caption', {}, 'Ce que deviendrait chaque élément'),
        h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, 'Élément'), h('th', { scope: 'col' }, 'Devenir'), h('th', { scope: 'col' }, 'Nombre'))),
        h('tbody', {}, ...lignes.map(([a, b, n]) => h('tr', {}, h('td', {}, a), h('td', {}, b), h('td', {}, fmt(n)))))),
      note({ type: ok ? 'succes' : 'erreur', texte: ok
        ? `Contrôles d’intégrité réussis${NB}: aucun identifiant de la V1 perdu, identifiants Anki conservés à l’identique, aucun des 1${NB}890 identifiants bloqués produit, chaque élément inventorié une seule fois.`
        : `Contrôles d’intégrité en échec (${Object.entries(r.integrite?.controles ?? {}).filter(([, c]) => !c.ok).map(([k]) => k).join(', ')}) : ce fichier ne serait pas transféré.` }),
      note({ type: 'info', texte: 'Rien n’a été écrit ni envoyé : cette analyse se fait sur cet appareil. Le transfert lui-même sera proposé une fois ce rapport validé. Gardez votre fichier d’export, et la V1 reste disponible telle quelle.' }),
      h('div', { class: 'barre-actions' }, bouton('Télécharger le rapport', 'btn-secondaire', async () => telecharger(`kotonoha-rapport-migration-v1-${rp.archive.sha256.slice(0, 8)}.json`, JSON.stringify({ rapport: rp, integrite: r.integrite, controle: r.controle }, null, 1)))));
    titre.focus();
  }

  return h('section', { class: 'carte', 'aria-labelledby': 'reg-v1' }, h('h2', { id: 'reg-v1' }, 'Venir de KOTONOHA V1'),
    h('p', {}, 'Votre progression de la V1 reste dans la V1 : rien n’y est modifié. Pour préparer son transfert, analysez-la ici, directement si vous utilisez la V1 dans ce navigateur, ou à partir d’un fichier exporté depuis la V1 (bouton « Sauvegarder »).'),
    progressionLocale ? note({ type: 'info', texte: 'Une progression de la V1 est présente dans ce navigateur. Elle est seulement lue, jamais modifiée.' }) : '',
    h('p', { class: 'aide-courte' }, 'L’analyse se fait sur cet appareil : le fichier n’est ni envoyé ni enregistré, et votre progression actuelle n’est pas touchée.'),
    h('div', { class: 'barre-actions' }, btnLocal, bouton('Analyser un export de la V1…', 'btn-secondaire', async () => { fichier.click(); }), fichier), resultat);
}
