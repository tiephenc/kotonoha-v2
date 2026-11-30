// KOTONOHA 2 · « Venir de KOTONOHA V1 » (Réglages). 1) Analyse À BLANC d'un export de la V1 (ou de la progression V1 de ce navigateur) :
// lu, contrôlé (compatibilité, identifiants V1, nid et GUID Anki, 1 890 identifiants bloqués), converti en mémoire, rapport affiché et
// téléchargeable ; rien n'est écrit. 2) Import, proposé SEULEMENT si les contrôles d'intégrité réussissent, en trois étapes imposées :
// sauvegarde complète de KOTONOHA 2 téléchargée et vérifiée, accord explicite, import (infra/migration-v1.js prend en plus sa propre
// sauvegarde préalable relue). 3) Annulation en place, réversible et synchronisée (coupure `undo-restore` des opérations importées).
// La V1 n'est jamais modifiée : sa progression n'est que lue.
import { h } from './dom.js';
import { bouton, note } from './composants-app.js';
import { migrerV1 } from '../../infra/migration-v1.js';
import { catalogueMigration } from '../../core/correspondance-v1.js';
import { chargerCatalogueServi } from '../../infra/catalogue-fetch.js';
import { chargerBloques } from '../../core/bloques.js';
import { SEUILS } from '../../core/migration-v1-controle.js';
import { telecharger, sauvegardeComplete, nomSauvegarde } from './sauvegarde.js';

const NB = ' ';
const CLE_V1 = 'kotonoha.progress.v1';   // clé de la V1 (index.html de la V1, l. 9143)
const fmt = (n) => new Intl.NumberFormat('fr-FR').format(n);
const TYPES = { carte: 'Cartes de révision', 'carte-core': 'Cartes du vocabulaire courant', unite: 'Unités du parcours', mot: 'Mots personnels', erreur: 'Carnet d’erreurs', journal: 'Journal d’activité', texte: 'Textes', reglage: 'Réglages', section: 'Sections de données' };
const STATUTS = { converti: 'transférables', 'sans-etat': 'sans progression à transférer', 'non-rattache': 'gardées dans l’archive, sans équivalent en V2', 'archive-seule': 'gardées dans l’archive' };

/** @param {any} ctx @returns {HTMLElement} */
export function sectionMigrationV1(ctx) {
  const resultat = h('div', { id: 'reg-v1-resultat', class: 'v1-resultat', 'aria-live': 'polite' });
  const fichier = h('input', { type: 'file', id: 'reg-v1-fichier', accept: 'application/json,.json', hidden: true, tabindex: '-1' });
  let bloques = null, catalogueLocal = null;
  // Le catalogue sert aux correspondances V1 → V2 ; Réglages ne le charge pas : il est lu ici s'il manque (vérifié par empreinte).
  const leconsCatalogue = async () => (ctx.cat ?? (catalogueLocal ??= await chargerCatalogueServi())).lecons();
  const chargerManifeste = async () => bloques ??= await chargerBloques(await (await fetch('donnees/identifiants-bloques-1890.tsv', { cache: 'no-cache' })).text());

  fichier.addEventListener('change', async () => {
    const f = fichier.files[0]; fichier.value = ''; if (!f) return;
    resultat.replaceChildren(h('p', { role: 'status' }, 'Analyse en cours… rien n’est écrit.'));
    if (f.size > SEUILS.octetsMax) { resultat.replaceChildren(note({ type: 'erreur', texte: `Fichier de plus de ${fmt(SEUILS.octetsMax / 1048576)} Mo : non lu. Rien n’a été modifié.` })); return; }
    analyser(await f.text().catch(() => ''), `Fichier « ${f.name} »`);
  });

  async function analyser(texte, source) {
    try {
      const r = await migrerV1({ entree: texte, catalogue: catalogueMigration(await leconsCatalogue()), bloques: await chargerManifeste() });
      if (!r.ok) { resultat.replaceChildren(note({ type: 'erreur', texte: `Ce fichier ne peut pas être analysé${NB}: ${r.message} Rien n’a été modifié.` })); return; }
      r.__texte = texte;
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
      note({ type: 'info', texte: 'Rien n’a été écrit ni envoyé : cette analyse se fait sur cet appareil. L’import, s’il vous convient, se fait ci-dessous en trois étapes. Gardez votre fichier d’export, et la V1 reste disponible telle quelle.' }),
      h('div', { class: 'barre-actions' }, bouton('Télécharger le rapport', 'btn-secondaire', async () => telecharger(`kotonoha-rapport-migration-v1-${rp.archive.sha256.slice(0, 8)}.json`, JSON.stringify({ rapport: rp, integrite: r.integrite, controle: r.controle }, null, 1)))));
    if (ok) resultat.append(etapesImport(r));
    titre.focus();
  }

  // ——— Import réel : trois étapes, dans l'ordre ———
  function etapesImport(r) {
    let empreinte = null;
    const texteAnalyse = r.__texte;
    const etat = h('p', { id: 'reg-v1-import-etat', role: 'status', class: 'aide-courte' });
    const accord = h('input', { type: 'checkbox', id: 'reg-v1-accord', disabled: true });
    const btnImport = h('button', { type: 'button', id: 'reg-v1-importer', class: 'btn btn-principal', disabled: true }, 'Importer ma progression V1');
    const maj = () => { accord.disabled = !empreinte; btnImport.disabled = !(empreinte && accord.checked); };
    accord.addEventListener('change', maj);
    const btnSauve = bouton('Télécharger la sauvegarde de KOTONOHA 2', 'btn-secondaire', async () => {
      try {
        const s = await sauvegardeComplete(ctx, ctx.maintenant());
        telecharger(nomSauvegarde(), s.text);
        empreinte = JSON.parse(s.text).sha256;
        etat.textContent = `Sauvegarde téléchargée et vérifiée (empreinte ${empreinte.slice(0, 12)}…). Gardez ce fichier : il permet de tout restaurer.`;
        maj();
      } catch (e) { etat.textContent = `La sauvegarde a échoué${NB}: ${e.message}. Rien n’a été modifié.`; }
    });
    btnImport.addEventListener('click', async () => {
      btnImport.disabled = true; etat.textContent = 'Import en cours… ne fermez pas la page.';
      try {
        const x = await migrerV1({ entree: texteAnalyse, catalogue: catalogueMigration(await leconsCatalogue()), bloques: await chargerManifeste(), mode: 'ecriture', store: ctx.journal.store, now: ctx.maintenant, accordReel: { accord: true, exportVerifie: empreinte } });
        if (!x.ok) { etat.textContent = `Import refusé${NB}: ${x.message}`; maj(); return; }
        await ctx.journal.reload();
        ctx.cycle?.();
        resultat.replaceChildren(h('h3', { tabindex: '-1', id: 'reg-v1-titre' }, 'Progression V1 importée'),
          note({ type: 'succes', texte: `${fmt(x.ops.length)} élément${x.ops.length > 1 ? 's' : ''} de progression ajouté${x.ops.length > 1 ? 's' : ''} à KOTONOHA 2 ; contrôles d’intégrité réussis après écriture. Une sauvegarde de l’état d’avant est enregistrée sur cet appareil, en plus du fichier téléchargé.` }),
          zoneAnnulation());
        resultat.querySelector('h3').focus();
      } catch (e) { etat.textContent = `L’import a échoué${NB}: ${e.message}. ${e.sauvegarde ? 'Une sauvegarde de l’état d’avant a été prise : restaurez-la depuis les réglages si besoin.' : 'Rien n’a été écrit.'}`; maj(); }
    });
    return h('section', { class: 'v1-import', 'aria-labelledby': 'reg-v1-import' },
      h('h3', { id: 'reg-v1-import' }, 'Importer dans KOTONOHA 2'),
      h('p', {}, 'L’import ajoute votre progression V1 à celle de KOTONOHA 2 sans rien remplacer. Il se fait en trois étapes, dans l’ordre.'),
      h('ol', { class: 'v1-etapes' },
        h('li', {}, h('p', {}, 'Téléchargez une sauvegarde complète de KOTONOHA 2 : elle est vérifiée avant d’être proposée.'), h('div', { class: 'barre-actions' }, btnSauve)),
        h('li', {}, h('label', { class: 'case', for: 'reg-v1-accord' }, accord, h('span', {}, 'J’ai lu le rapport et je veux importer ces éléments dans KOTONOHA 2.'))),
        h('li', {}, h('div', { class: 'barre-actions' }, btnImport))),
      etat);
  }
  const importActif = () => { const neutres = new Set(ctx.journal.derived.neutralized); return ctx.journal.ops.some((o) => o.origin === 'v1-import' && !neutres.has(o.op)); };
  /** Annulation de l'import : neutralise les opérations importées (réversible, synchronisée), ne détruit rien. */
  function zoneAnnulation() {
    const importees = () => ctx.journal.ops.filter((o) => o.origin === 'v1-import').map((o) => o.op);
    const etat = h('p', { role: 'status', class: 'aide-courte' });
    return h('div', { class: 'v1-annulation' },
      h('p', {}, 'Si le résultat ne vous convient pas, vous pouvez annuler l’import : la progression V1 cesse d’être comptée, sans rien effacer, et l’annulation elle-même peut être défaite.'),
      h('div', { class: 'barre-actions' }, bouton('Annuler l’import V1', 'btn-secondaire', async () => {
        const ids = importees();
        if (!ids.length) { etat.textContent = 'Aucun élément importé à annuler.'; return; }
        try { const c = await ctx.journal.undoRestore(ids); etat.textContent = c.saved ? `Import annulé : ${fmt(ids.length)} éléments ne sont plus comptés.` : 'Annulation en attente d’enregistrement : exportez vos actions ou réessayez.'; }
        catch (e) { etat.textContent = `L’annulation a échoué${NB}: ${e.message}.`; }
      })), etat);
  }

  return h('section', { class: 'carte', 'aria-labelledby': 'reg-v1' }, h('h2', { id: 'reg-v1' }, 'Venir de KOTONOHA V1'),
    h('p', {}, 'Votre progression de la V1 reste dans la V1 : rien n’y est modifié. Pour préparer son transfert, analysez-la ici, directement si vous utilisez la V1 dans ce navigateur, ou à partir d’un fichier exporté depuis la V1 (bouton « Sauvegarder »).'),
    progressionLocale ? note({ type: 'info', texte: 'Une progression de la V1 est présente dans ce navigateur. Elle est seulement lue, jamais modifiée.' }) : '',
    h('p', { class: 'aide-courte' }, 'L’analyse se fait sur cet appareil : le fichier n’est ni envoyé ni enregistré, et votre progression actuelle n’est pas touchée.'),
    importActif() ? h('div', { class: 'v1-deja' }, h('h3', {}, 'Import V1 en place'), zoneAnnulation()) : '',
    h('div', { class: 'barre-actions' }, btnLocal, bouton('Analyser un export de la V1…', 'btn-secondaire', async () => { fichier.click(); }), fichier), resultat);
}
