// KOTONOHA 2 · recherche rapide (Ctrl+K, ⌘K ou « / ») : aller vers un espace, une rubrique ou une leçon. Reprend la recherche de la V1.
// Dialogue natif (<dialog>, focus piégé et Échap gérés par le navigateur), liste filtrée au clavier (flèches, Entrée).
import { h } from './dom.js';
import { ONGLETS } from './onglets.js';
import { etiquetteLecon } from './routeur.js';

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

const JAPONAIS = /[぀-ヿ㐀-鿿]/;

/** Installe la recherche ; `ctx` fournit le catalogue s'il est chargé. */
export function installerRecherche(ctx) {
  if (!document.querySelector('link[data-recherche]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = new URL('./recherche.css', import.meta.url).href; l.dataset.recherche = '1'; document.head.append(l); }
  const champ = h('input', { type: 'search', id: 'recherche-champ', class: 'recherche-champ', autocomplete: 'off', spellcheck: 'false', 'aria-controls': 'recherche-liste', 'aria-autocomplete': 'list', role: 'combobox', 'aria-expanded': 'true', placeholder: 'Espace, rubrique, leçon, mot japonais…' });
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
    resultats = filtrer(entrees(ctx.cat), q);
    if (JAPONAIS.test(q)) resultats.unshift({ titre: `Chercher « ${q.trim()} » dans le vocabulaire`, detail: 'Vocabulaire', hash: '#/vocab', requete: q.trim() });
    actif = Math.min(actif, Math.max(resultats.length - 1, 0));
    liste.replaceChildren(...resultats.map((e, i) => h('li', { id: `recherche-${i}`, role: 'option', 'aria-selected': String(i === actif), class: 'recherche-option' },
      h('span', { class: 'recherche-titre' }, e.titre), h('span', { class: 'recherche-detail' }, e.detail))));
    if (!resultats.length) liste.append(h('li', { class: 'recherche-vide', role: 'presentation' }, 'Aucun résultat.'));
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
  const ouvrir = () => { if (dlg.open) return; champ.value = ''; actif = 0; rendre(); dlg.showModal(); champ.focus(); };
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
