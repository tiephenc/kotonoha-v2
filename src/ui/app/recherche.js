// KOTONOHA 2 · recherche rapide (Ctrl+K, ⌘K ou « / ») : aller vers un espace, une rubrique, une leçon, un point de grammaire ou un mot
// (écriture, lecture ou sens). Reprend la recherche de la V1 (palSearch : mots, grammaire, unités). Le contenu vient du catalogue
// CORRIGÉ chargé par la coquille (ctx.cat, corrections appliquées), jamais des fichiers bruts.
// Dialogue natif (<dialog>, focus piégé et Échap gérés par le navigateur), liste filtrée au clavier (flèches, Entrée).
import { h } from './dom.js';
import { ONGLETS } from './onglets.js';
import { etiquetteLecon, NIVEAUX_OUVERTS } from './routeur.js';
import { sansFurigana } from '../../core/catalogue.js';

/** Texte comparable : minuscules, sans accents. */
export const plier = (s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** Entrées de recherche : espaces et rubriques, puis leçons si le catalogue est chargé. */
export function entrees(cat) {
  const out = [];
  for (const o of ONGLETS) for (const r of o.rubriques) out.push({ titre: r.titre, detail: o.titre, hash: r.hash, cle: plier(`${r.titre} ${o.titre}`) });
  for (const l of cat?.lecons?.() ?? []) {
    const t = `Leçon ${etiquetteLecon(l.numero)}${l.titre ? ` · ${l.titre}` : ''}`;
    out.push({ titre: t, detail: l.niveau, hash: `#/lecon/${l.numero}`, cle: plier(`${t} ${l.sousTitre ?? ''} ${l.niveau}`) });
  }
  return out;
}

/** Filtre : tous les mots de la requête présents ; les titres qui commencent par la requête d'abord. */
export function filtrer(liste, requete, max = 12) {
  const q = plier(requete).trim();
  if (!q) return liste.slice(0, max);
  const mots = q.split(/\s+/);
  return liste.filter((e) => mots.every((m) => e.cle.includes(m)))
    .sort((a, b) => Number(!plier(a.titre).startsWith(q)) - Number(!plier(b.titre).startsWith(q)))
    .slice(0, max);
}

/** Index du contenu (grammaire, mots) d'un catalogue, construit une fois. Un mot présent dans plusieurs leçons renvoie à la première. */
const INDEX = new WeakMap();
export function indexContenu(cat) {
  if (!cat?.lecons) return { grammaire: [], mots: [] };
  let x = INDEX.get(cat);
  if (x) return x;
  const grammaire = [], mots = [], vus = new Set();
  for (const l of cat.lecons()) {
    if (!NIVEAUX_OUVERTS.includes(l.niveau)) continue;
    const ou = `Leçon ${etiquetteLecon(l.numero)}`;
    for (const g of l.grammaire ?? []) {
      const motif = sansFurigana(String(g.motif ?? '')).trim();
      if (!motif) continue;
      grammaire.push({ titre: motif, detail: `Grammaire · ${ou}`, sens: g.sens ?? '', hash: `#/lecon/${l.numero}`, groupe: 'grammaire', cle: plier(`${motif} ${g.sens ?? ''}`) });
    }
    for (const v of l.vocabulaire ?? []) {
      const mot = String(v.mot ?? '').trim(), lecture = String(v.lecture ?? '').trim(), cle = `${mot}|${lecture}`;
      if (!mot || vus.has(cle)) continue;
      vus.add(cle);
      mots.push({ titre: mot, lecture, ja: true, detail: `Mot · ${ou}`, sens: v.sens ?? '', hash: '#/vocab', requete: mot, groupe: 'mot', cle: plier(`${mot} ${lecture} ${v.sens ?? ''}`) });
    }
  }
  x = { grammaire, mots };
  INDEX.set(cat, x);
  return x;
}

/** Contenu correspondant à la requête : correspondances exactes (écriture, lecture, motif) d'abord, puis débuts, puis le reste. */
export function filtrerContenu(liste, requete, max) {
  const q = plier(requete).trim();
  if (!q) return [];
  const mots = q.split(/\s+/);
  const rang = (e) => {
    const t = plier(e.titre), l = e.lecture ? plier(e.lecture) : null;
    return t === q || l === q ? 0 : t.startsWith(q) || (l && l.startsWith(q)) ? 1 : 2;
  };
  return liste.filter((e) => mots.every((m) => e.cle.includes(m))).map((e) => [rang(e), e]).sort((a, b) => a[0] - b[0]).slice(0, max).map((x) => x[1]);
}

/** Résultats complets : navigation (espaces, rubriques, leçons), puis points de grammaire, puis mots. */
export function chercherTout(cat, requete) {
  const vide = !plier(requete).trim();
  const nav = filtrer(entrees(cat), requete, vide ? 12 : 8);
  if (vide) return nav;
  const { grammaire, mots } = indexContenu(cat);
  return [...nav, ...filtrerContenu(grammaire, requete, 5), ...filtrerContenu(mots, requete, 8)];
}

const JAPONAIS = /[぀-ヿ㐀-鿿]/;

/** Titre d'une option : simple pour la navigation ; écriture, lecture et sens pour un mot ou un point de grammaire. */
function titreOption(e) {
  if (!e.groupe) return h('span', { class: 'recherche-titre' }, e.titre);
  return h('span', { class: 'recherche-titre recherche-contenu' },
    h('span', e.ja ? { lang: 'ja', class: 'recherche-ja' } : { class: 'recherche-motif' }, e.titre),
    e.lecture && e.lecture !== e.titre ? h('span', { class: 'recherche-lecture', lang: 'ja' }, `（${e.lecture}）`) : null,
    e.sens ? h('span', { class: 'recherche-sens' }, e.sens) : null);
}

/** Installe la recherche ; `ctx` fournit le catalogue s'il est chargé. */
export function installerRecherche(ctx) {
  if (!document.querySelector('link[data-recherche]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./recherche.css', import.meta.url).href; l.dataset.recherche = '1'; document.head.insertBefore(l, document.querySelector('link[data-visage]')); }
  const champ = h('input', { type: 'search', id: 'recherche-champ', class: 'recherche-champ', autocomplete: 'off', spellcheck: 'false', 'aria-controls': 'recherche-liste', 'aria-autocomplete': 'list', role: 'combobox', 'aria-expanded': 'true', placeholder: 'Espace, leçon, grammaire, mot, lecture…' });
  const liste = h('ul', { id: 'recherche-liste', class: 'recherche-liste', role: 'listbox', 'aria-label': 'Résultats' });
  const dlg = h('dialog', { id: 'recherche', class: 'recherche', 'aria-labelledby': 'recherche-titre' },
    h('form', { method: 'dialog', class: 'recherche-forme' },
      h('h2', { id: 'recherche-titre', class: 'kds-masque' }, 'Recherche'),
      h('label', { for: 'recherche-champ', class: 'kds-masque' }, 'Rechercher'),
      champ, liste,
      h('p', { class: 'recherche-aide aide-courte' }, 'Flèches pour choisir, Entrée pour ouvrir, Échap pour fermer.')));
  document.body.append(dlg);
  let resultats = [], actif = 0;
  function rendre() {
    const q = champ.value;
    resultats = chercherTout(ctx.cat, q);
    if (JAPONAIS.test(q)) resultats.unshift({ titre: `Chercher « ${q.trim()} » dans le vocabulaire`, detail: 'Vocabulaire', hash: '#/vocab', requete: q.trim() });
    actif = Math.min(actif, Math.max(resultats.length - 1, 0));
    liste.replaceChildren(...resultats.map((e, i) => h('li', { id: `recherche-${i}`, role: 'option', 'aria-selected': String(i === actif), class: `recherche-option${e.groupe ? ` recherche-option-${e.groupe}` : ''}` },
      titreOption(e), h('span', { class: 'recherche-detail' }, e.detail))));
    if (!ctx.cat && q.trim()) liste.append(h('li', { class: 'recherche-vide', role: 'presentation' }, 'Chargement des mots et de la grammaire…'));
    else if (!resultats.length) liste.append(h('li', { class: 'recherche-vide', role: 'presentation' }, 'Aucun résultat.'));
    champ.setAttribute('aria-activedescendant', resultats.length ? `recherche-${actif}` : '');
  }
  function ouvrirEntree(e) {
    if (!e) return;
    if (e.requete) try { sessionStorage.setItem('kotonoha2.recherche', e.requete); } catch { /* sans mémoire de session */ }
    dlg.close();
    location.hash = e.requete ? '#/vocab' : e.hash;
  }
  champ.addEventListener('input', () => { actif = 0; rendre(); });
  champ.addEventListener('keydown', (ev) => {
    if (ev.key === 'ArrowDown' || ev.key === 'ArrowUp') { ev.preventDefault(); actif = (actif + (ev.key === 'ArrowDown' ? 1 : -1) + resultats.length) % Math.max(resultats.length, 1); rendre(); liste.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); }
    else if (ev.key === 'Enter') { ev.preventDefault(); ouvrirEntree(resultats[actif]); }
    else if (ev.key === 'Escape') { ev.preventDefault(); dlg.close(); }
  });
  liste.addEventListener('click', (ev) => { const li = ev.target.closest('[role="option"]'); if (li) ouvrirEntree(resultats[Number(li.id.split('-')[1])]); });
  dlg.addEventListener('click', (ev) => { if (ev.target === dlg) dlg.close(); });
  const ouvrir = () => {
    if (dlg.open) return; champ.value = ''; actif = 0; rendre(); dlg.showModal(); champ.focus();
    if (!ctx.cat) ctx.chargerCatalogue?.().then(() => { if (dlg.open) rendre(); });
  };
  document.addEventListener('keydown', (ev) => {
    const saisie = ev.target instanceof HTMLElement && (ev.target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(ev.target.tagName));
    if ((ev.key === 'k' || ev.key === 'K') && (ev.ctrlKey || ev.metaKey)) { ev.preventDefault(); ouvrir(); }
    else if (ev.key === '/' && !saisie && !ev.ctrlKey && !ev.metaKey && !ev.altKey) { ev.preventDefault(); ouvrir(); }
  });
  // Bouton visible (tactile, souris) dans l'en-tête, à côté de l'état de synchronisation.
  const btn = h('button', { type: 'button', id: 'btn-recherche', class: 'btn-recherche', 'aria-keyshortcuts': 'Control+K /', title: 'Rechercher (Ctrl+K)' }, h('span', { class: 'kds-masque' }, 'Rechercher'));
  btn.addEventListener('click', ouvrir);
  document.querySelector('.sync-zone')?.before(btn);
  return { ouvrir };
}
