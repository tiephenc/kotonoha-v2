// KOTONOHA 2 · espace Carnet (#/carnet) : le cahier relié. Notes personnelles (questions, nuances grammaticales, expressions,
// exemples, notes libres, objectifs, observations de lecture) : documents `note` du journal, donc sauvegardés, exportés et
// synchronisés comme le reste. Création, modification, date, étiquettes, recherche, filtre, corbeille restaurable, export
// Markdown et JSON, et conflit entre deux appareils : les deux versions sont montrées, le choix est explicite.
import { h, melange } from '../../dom.js';
import { entete, remplir, chargement, erreur, carteConflit, telecharger, dateInstant, pluriel } from './commun.js';
import { GENRES, nomGenre, LIMITES_NOTE, normaliserNote, lireEtiquettes, filtrerNotes, inventaireEtiquettes, fusionNotes, exporterMarkdown, exporterJson } from './calculs.js';

/** Nombre maximal de notes conservées dans le carnet (comme dans la V1). */
export const MAX_NOTES = 1000;

export function vue(ctx) {
  const racine = h('div', { class: 'vue vue-carnet esp-perso' });
  const cahier = h('div', { class: 'cahier' }, h('div', { class: 'cahier-reliure', 'aria-hidden': 'true' }), h('div', { class: 'cahier-pages' }, chargement('Ouverture du carnet…')));
  racine.append(entete('carnet', { titre: 'Carnet', kanji: '帳', chapeau: 'Vos notes à vous : une question, une nuance, une expression, un exemple. Elles sont datées, étiquetées, retrouvables, exportables, et jamais effacées sans retour possible.' }), cahier);
  const pages = cahier.querySelector('.cahier-pages');
  const zoneOutils = h('div', { class: 'cahier-outils' }), zoneEditeur = h('div', { class: 'cahier-editeur' }), zoneAlerte = h('div', { class: 'cahier-alerte' }), zoneListe = h('section', { class: 'cahier-liste', 'aria-labelledby': 'cn-liste' }), zoneCorbeille = h('div', { class: 'cahier-corbeille' });
  let actif = true;
  const etat = { notes: [], corbeille: [], q: '', etiquette: '', genre: '', edition: null };

  async function charger() {
    try {
      etat.notes = await ctx.docs.lister('note'); etat.corbeille = await ctx.docs.lister('note', { corbeille: true });
      if (actif) dessiner();
    } catch (e) {
      if (actif) pages.replaceChildren(erreur(`Le carnet n’a pas pu être lu : ${e.message}. Rien n’a été modifié.`, charger));
    }
  }
  const agir = async (fn, message) => { try { const r = await fn(); if (message) ctx.confirmer(r ?? { saved: true }, message); return true; } catch (e) { ctx.echec(e); return false; } finally { await charger(); } };

  // ——— Éditeur ———
  function ouvrirEditeur(doc) { etat.edition = doc ? { id: doc.id, obj: doc.obj } : { id: null }; dessinerEditeur(true); }
  function dessinerEditeur(focus) {
    if (!etat.edition) { zoneEditeur.replaceChildren(); return; }
    const doc = etat.edition.id ? etat.notes.find((n) => n.id === etat.edition.id) : null;
    const d = normaliserNote(doc?.data);
    const titre = h('input', { id: 'cn-titre', type: 'text', class: 'champ-texte', maxlength: LIMITES_NOTE.titre, value: d.titre, autocomplete: 'off' });
    const genre = h('select', { id: 'cn-genre', class: 'champ-select' }, GENRES.map(([c, n]) => h('option', { value: c, selected: c === d.genre }, n)));
    const texte = h('textarea', { id: 'cn-texte', class: 'lignes', rows: 8, maxlength: LIMITES_NOTE.texte }); texte.value = d.texte;
    const tags = h('input', { id: 'cn-tags', type: 'text', class: 'champ-texte', maxlength: 120, value: d.etiquettes.join(', '), autocomplete: 'off', 'aria-describedby': 'cn-tags-aide' });
    const form = h('form', { class: 'page-edition', novalidate: true, 'aria-labelledby': 'cn-editeur-titre', on: { submit: async (ev) => {
      ev.preventDefault();
      const data = normaliserNote({ titre: titre.value, genre: genre.value, texte: texte.value, etiquettes: lireEtiquettes(tags.value) });
      if (!data.titre && !data.texte) { ctx.signaler('Écrivez au moins un titre ou un texte avant d’enregistrer.'); titre.focus(); return; }
      if (!etat.edition.id && etat.notes.length >= MAX_NOTES) { ctx.signaler(`Le carnet est plein (${MAX_NOTES} notes). Mettez des notes à la corbeille ou exportez-les.`); return; }
      const ok = await agir(() => (etat.edition.id ? ctx.docs.modifier(etat.edition.id, data, { depuis: etat.edition.obj }) : ctx.docs.creer('note', data)), etat.edition.id ? 'Note enregistrée.' : 'Note ajoutée.');
      if (ok) { etat.edition = null; dessinerEditeur(); document.getElementById('cn-nouvelle')?.focus(); }
    } } },
    h('h2', { id: 'cn-editeur-titre' }, doc ? 'Modifier la note' : 'Nouvelle note'),
    h('div', { class: 'champ' }, h('label', { for: 'cn-titre' }, 'Titre'), titre),
    h('div', { class: 'champ' }, h('label', { for: 'cn-genre' }, 'Sorte de note'), genre),
    h('div', { class: 'champ' }, h('label', { for: 'cn-texte' }, 'Texte'), texte),
    h('div', { class: 'champ' }, h('label', { for: 'cn-tags' }, 'Étiquettes'), tags, h('p', { id: 'cn-tags-aide', class: 'aide-courte' }, 'Séparées par des virgules, par exemple : grammaire, questions (8 au plus).')),
    h('div', { class: 'champ-rang' }, h('button', { type: 'submit', class: 'btn btn-principal' }, 'Enregistrer'), h('button', { type: 'button', class: 'btn btn-secondaire', on: { click: () => { etat.edition = null; dessinerEditeur(); document.getElementById('cn-nouvelle')?.focus(); } } }, 'Annuler')));
    zoneEditeur.replaceChildren(form);
    if (focus) titre.focus();
  }

  // ——— Outils : recherche, filtres, export ———
  function dessinerOutils() {
    const recherche = h('input', { id: 'cn-recherche', type: 'search', class: 'champ-texte', value: etat.q, autocomplete: 'off', on: { input: (e) => { etat.q = e.target.value; dessinerListe(); } } });
    const genre = h('select', { id: 'cn-filtre-genre', class: 'champ-select', on: { change: (e) => { etat.genre = e.target.value; dessinerListe(); } } }, h('option', { value: '' }, 'Toutes les sortes'), GENRES.map(([c, n]) => h('option', { value: c, selected: c === etat.genre }, n)));
    const inv = inventaireEtiquettes(etat.notes);
    const chips = inv.length ? h('ul', { class: 'etiquettes', 'aria-label': 'Filtrer par étiquette' }, inv.map((t) => h('li', {}, h('button', { type: 'button', class: 'puce', 'aria-pressed': etat.etiquette === t.nom ? 'true' : 'false', on: { click: () => { etat.etiquette = etat.etiquette === t.nom ? '' : t.nom; dessinerOutils(); dessinerListe(); } } }, `#${t.nom}`, h('span', { class: 'puce-nb' }, ` ${t.nb}`))))) : null;
    const exporter = (fmt) => {
      const notes = etat.notes.slice().sort((a, b) => a.cree - b.cree), t = ctx.maintenant();
      if (fmt === 'md') telecharger('carnet-kotonoha.md', exporterMarkdown(notes, { exporte: t }), 'text/markdown;charset=utf-8'); else telecharger('carnet-kotonoha.json', exporterJson(notes, { exporte: t }), 'application/json');
      ctx.notifier(`Carnet exporté (${pluriel(notes.length, 'note')}).`, 'succes');
    };
    remplir(zoneOutils, 
      h('div', { class: 'outils-rang' }, h('button', { type: 'button', id: 'cn-nouvelle', class: 'btn btn-principal', on: { click: () => ouvrirEditeur(null) } }, 'Nouvelle note'),
        h('button', { type: 'button', class: 'btn btn-secondaire', disabled: !etat.notes.length, on: { click: () => exporter('md') } }, 'Exporter en Markdown'),
        h('button', { type: 'button', class: 'btn btn-secondaire', disabled: !etat.notes.length, on: { click: () => exporter('json') } }, 'Exporter en JSON')),
      h('div', { class: 'outils-rang outils-filtres' }, h('div', { class: 'champ champ-recherche' }, h('label', { for: 'cn-recherche' }, 'Rechercher dans le carnet'), recherche), h('div', { class: 'champ' }, h('label', { for: 'cn-filtre-genre' }, 'Sorte'), genre)), chips);
  }

  // ——— Liste des notes ———
  function carteNote(doc) {
    const d = normaliserNote(doc.data);
    if (doc.conflits.length) return h('li', {}, carteConflit({ doc, titre: d.titre, fusion: fusionNotes, decrire: (x) => { const n = normaliserNote(x); return h('div', { class: 'conflit-note' }, h('p', {}, h('strong', {}, n.titre || 'Sans titre'), ` · ${nomGenre(n.genre)}`), h('p', { class: 'note-texte' }, melange(n.texte)), n.etiquettes.length ? h('p', { class: 'aide-courte' }, n.etiquettes.map((e) => `#${e}`).join(' ')) : null); },
      choisir: (x) => agir(() => ctx.docs.resoudre(doc.id, normaliserNote(x)), 'Version gardée.') }));
    return h('li', {}, h('article', { class: 'page-note', 'aria-labelledby': `cn-n-${doc.id.slice(-8)}` },
      h('header', {}, h('h3', { id: `cn-n-${doc.id.slice(-8)}` }, d.titre ? melange(d.titre) : 'Sans titre'), h('p', { class: 'note-meta' }, h('span', { class: 'note-genre' }, nomGenre(d.genre)), ` · créée le ${dateInstant(doc.cree)}`, doc.t - doc.cree > 60000 ? `, modifiée le ${dateInstant(doc.t)}` : '')),
      d.texte ? h('p', { class: 'note-texte' }, melange(d.texte)) : null,
      d.etiquettes.length ? h('ul', { class: 'etiquettes etiquettes-note', 'aria-label': 'Étiquettes' }, d.etiquettes.map((e) => h('li', {}, h('button', { type: 'button', class: 'puce', on: { click: () => { etat.etiquette = e; dessinerOutils(); dessinerListe(); } } }, `#${e}`)))) : null,
      h('div', { class: 'note-actions' }, h('button', { type: 'button', class: 'btn btn-secondaire btn-discret', 'aria-label': `Modifier la note « ${d.titre || 'sans titre'} »`, on: { click: () => ouvrirEditeur(doc) } }, 'Modifier'),
        h('button', { type: 'button', class: 'btn btn-secondaire btn-discret', 'aria-label': `Mettre à la corbeille la note « ${d.titre || 'sans titre'} »`, on: { click: () => agir(() => ctx.docs.corbeille(doc.id), 'Note mise à la corbeille : elle se restaure plus bas.') } }, 'Corbeille'))));
  }
  function dessinerListe() {
    const visibles = filtrerNotes(etat.notes, { q: etat.q, etiquette: etat.etiquette, genre: etat.genre });
    const filtre = !!(etat.q || etat.etiquette || etat.genre);
    remplir(zoneListe, h('h2', { id: 'cn-liste' }, `${pluriel(visibles.length, 'note')}${filtre ? ` sur ${etat.notes.length}` : ''}`),
      h('p', { class: 'sr-seul', role: 'status' }, filtre ? `${pluriel(visibles.length, 'note')} correspond${visibles.length > 1 ? 'ent' : ''} à la recherche.` : ''),
      etat.etiquette ? h('p', {}, `Étiquette choisie : #${etat.etiquette} `, h('button', { type: 'button', class: 'btn btn-secondaire btn-discret', on: { click: () => { etat.etiquette = ''; dessinerOutils(); dessinerListe(); } } }, 'Retirer le filtre')) : null,
      visibles.length ? h('ul', { class: 'pages-liste' }, visibles.map(carteNote))
        : h('p', { class: 'aide-courte' }, etat.notes.length ? 'Aucune note ne correspond. Essayez un autre mot, ou retirez un filtre.' : 'Le carnet est vide pour l’instant. Notez ici ce que vous voulez retenir : une règle, une expression, une question à poser.'));
  }

  function dessinerCorbeille() {
    remplir(zoneCorbeille, etat.corbeille.length ? h('details', { class: 'carte cn-corbeille' }, h('summary', {}, `Corbeille (${etat.corbeille.length})`),
      h('p', { class: 'aide-courte' }, 'Les notes de la corbeille ne sont pas perdues : restaurez-les quand vous voulez. L’effacement définitif se fait depuis les réglages du compte.'),
      h('ul', { class: 'pf-liste' }, etat.corbeille.map((doc) => { const d = normaliserNote(doc.data); return h('li', {}, h('span', {}, d.titre || 'Sans titre', h('span', { class: 'aide-courte' }, ` · ${nomGenre(d.genre)}`)), h('button', { type: 'button', class: 'btn btn-secondaire btn-discret', 'aria-label': `Restaurer la note « ${d.titre || 'sans titre'} »`, on: { click: () => agir(() => ctx.docs.restaurer(doc.id), 'Note restaurée.') } }, 'Restaurer')); }))) : null);
  }

  function dessiner() {
    const enConflit = etat.notes.filter((n) => n.conflits.length);
    remplir(zoneAlerte, enConflit.length ? h('p', { class: 'bandeau-conflit', role: 'status' }, `${pluriel(enConflit.length, 'note a', 'notes ont')} deux versions : modifiée${enConflit.length > 1 ? 's' : ''} sur deux appareils. Choisissez ce qu’il faut garder, rien n’est perdu.`) : null);
    if (pages.firstChild?.className?.includes?.('chargement') || !pages.contains(zoneOutils)) pages.replaceChildren(zoneOutils, zoneAlerte, zoneEditeur, zoneListe, zoneCorbeille);
    dessinerOutils(); if (!etat.edition || !zoneEditeur.firstChild) dessinerEditeur(false); dessinerListe(); dessinerCorbeille();
  }

  charger();
  return { titre: 'Carnet', element: racine, fin() { actif = false; }, maj() { if (actif) charger(); } };
}
