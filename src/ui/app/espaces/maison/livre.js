// KOTONOHA 2 · un livre de la bibliothèque, qu'on lit comme un vrai : la couverture (l'affiche en pixel art) s'ouvre, l'histoire
// est mise en pages à la taille de l'écran (double page sur un grand écran, une page sur un téléphone) et les pages se tournent
// (boutons, flèches du clavier, glissé du doigt). La feuille qui tourne est une vraie feuille en 3D : son recto est la page de
// droite, son verso la page de gauche suivante. Mouvement réduit : la page change sans animation. Aucun style en ligne : les
// tailles passent par des propriétés CSS posées avec le CSSOM.
import { afficheEl } from './boitier.js';

/** Coupe un paragraphe en phrases (jamais à l'intérieur d'une lecture {…}). */
export function phrases(t) {
  const out = []; let cur = '', dans = false;
  for (let i = 0; i < t.length; i++) {
    const c = t[i]; cur += c;
    if (c === '{') dans = true; else if (c === '}') dans = false;
    else if (!dans && /[.!?…。！？]/.test(c) && (i + 1 >= t.length || t[i + 1] === ' ')) { out.push(cur.trim()); cur = ''; }
  }
  if (cur.trim()) out.push(cur.trim());
  return out;
}

/**
 * Ouvre le livre par-dessus `hote`. `oeuvre` : { titre, ja?, auteur?, annee?, genre?, type?, texte?: string[], mots?: [ja, sens][], resume? }.
 * `ecrire(t)` rend les nœuds d'un texte (furigana, espaces insécables). Rend une fonction qui le ferme.
 */
export function ouvrirLivre({ h, jaFurigana, hote, oeuvre, ecrire, reduit, dire, son, retour = null }) {
  const texte = oeuvre.texte?.length ? oeuvre.texte : [oeuvre.resume ?? oeuvre.pourquoi ?? ''].filter(Boolean);
  let simple = false, faces = [], vue = 0, occupe = false, glisse = null;

  const livre = h('div', { class: 'lv-livre ferme', tabindex: '0', role: 'group', 'aria-roledescription': 'livre', 'aria-label': `« ${oeuvre.titre} ». Flèches gauche et droite : tourner les pages.` });
  const gauche = h('div', { class: 'lv-cote lv-gauche' }), droite = h('div', { class: 'lv-cote lv-droite' });
  const mesure = h('div', { class: 'lv-page lv-mesure', 'aria-hidden': 'true' }), corpsMesure = h('div', { class: 'lv-corps' });
  mesure.append(corpsMesure);
  const ruban = h('span', { class: 'lv-ruban', 'aria-hidden': 'true' });
  livre.append(gauche, droite, ruban, mesure);

  const bPrec = h('button', { type: 'button', class: 'btn btn-secondaire', 'data-action': 'lv-prec', on: { click: () => tourner(-1) } }, '‹ Page précédente');
  const bSuiv = h('button', { type: 'button', class: 'btn btn-principal', 'data-action': 'lv-suiv', on: { click: () => tourner(1) } }, 'Ouvrir le livre');
  const folio = h('p', { class: 'lv-folio', 'aria-live': 'polite' });
  const fermerBtn = h('button', { type: 'button', class: 'mai-fen-fermer', 'data-action': 'b3-fermer', 'aria-label': 'Fermer le livre', on: { click: () => fermer() } }, '×');
  const voile = h('div', { class: `b3-voile lv-voile${reduit() ? ' b3-reduit' : ''}`, role: 'dialog', 'aria-modal': 'true', 'aria-label': `Livre : ${oeuvre.titre}` },
    h('div', { class: 'b3-tete' }, h('h3', { class: 'b3-titre' }, oeuvre.titre, oeuvre.ja ? [' · ', jaFurigana(oeuvre.ja, 'span', { class: 'b3-ja' })] : null), fermerBtn),
    h('div', { class: 'lv-scene' }, livre),
    h('div', { class: 'b3-actions lv-nav' }, bPrec, folio, bSuiv));

  // ——— les blocs et les faces ———
  const bloc = (d) => {
    switch (d.k) {
      case 'p': return h('p', { class: d.suite ? 'lv-p lv-suite' : 'lv-p' }, ecrire(d.t));
      case 'h': return h('h4', { class: 'lv-intertitre' }, d.t);
      case 'mot': return h('p', { class: 'lv-mot' }, jaFurigana(d.j, 'span', { class: 'lv-mot-ja' }), h('span', { class: 'lv-mot-sens' }, d.s));
      default: return null;
    }
  };
  function face(i) {
    const f = faces[i];
    if (!f) return h('div', { class: 'lv-page lv-blanche' });
    switch (f.k) {
      case 'couv': return h('div', { class: 'lv-page lv-couv' }, afficheEl(h, oeuvre, 'lv-affiche'));
      case 'garde': return h('div', { class: 'lv-page lv-garde' });
      case 'blanc': return h('div', { class: 'lv-page lv-blanche' });
      case 'titre': return h('div', { class: 'lv-page lv-page-titre' }, h('p', { class: 'lv-genre' }, oeuvre.genre ?? ''),
        h('p', { class: 'lv-grand-titre' }, oeuvre.titre), oeuvre.ja ? jaFurigana(oeuvre.ja, 'p', { class: 'lv-grand-ja' }) : null,
        h('p', { class: 'lv-orne', 'aria-hidden': 'true' }, '❦'), [oeuvre.auteur, oeuvre.annee].some(Boolean) ? h('p', { class: 'lv-meta' }, [oeuvre.auteur, oeuvre.annee].filter(Boolean).join(' · ')) : null);
      case 'fin': return h('div', { class: 'lv-page lv-page-fin' }, h('p', { class: 'lv-orne', 'aria-hidden': 'true' }, '❦'), h('p', { class: 'lv-fin' }, 'Fin'), h('p', { class: 'lv-fin-ja', lang: 'ja' }, 'おわり'));
      default: return h('div', { class: 'lv-page' }, h('div', { class: 'lv-corps' }, f.blocs.map(bloc)), h('span', { class: 'lv-num' }, String(f.n)));
    }
  }

  // ——— la mise en pages : on remplit une page témoin, invisible, de la taille exacte des vraies ———
  function paginer() {
    const pages = []; let cur = [];
    const deborde = () => corpsMesure.scrollHeight > corpsMesure.clientHeight + 1;
    const page = () => { pages.push(cur); cur = []; corpsMesure.replaceChildren(); };
    const poser = (d) => { cur.push(d); corpsMesure.append(bloc(d)); };
    const tient = (d) => { const el = bloc(d); corpsMesure.append(el); const ok = !deborde(); el.remove(); return ok; };
    const ajouter = (d) => { if (tient(d) || !cur.length) poser(d); else { page(); poser(d); } };
    corpsMesure.replaceChildren();
    for (const t of texte) {
      if (tient({ k: 'p', t })) { poser({ k: 'p', t }); continue; }
      let acc = '', suite = false;
      for (const ph of phrases(t)) {
        const essai = acc ? `${acc} ${ph}` : ph;
        if (tient({ k: 'p', t: essai, suite })) { acc = essai; continue; }
        if (acc) { poser({ k: 'p', t: acc, suite }); suite = true; }
        page(); acc = ph;
      }
      if (acc) poser({ k: 'p', t: acc, suite });
    }
    if (oeuvre.mots?.length) {
      if (cur.length) page();
      ajouter({ k: 'h', t: 'Mots à retenir' });
      for (const [j, s] of oeuvre.mots) ajouter({ k: 'mot', j, s });
    }
    if (cur.length) pages.push(cur);
    corpsMesure.replaceChildren();
    return pages;
  }
  function monter() {
    simple = window.matchMedia('(max-width: 700px)').matches;
    livre.classList.toggle('simple', simple);
    const pages = paginer().map((blocs, i) => ({ k: 'page', blocs, n: i + 1 }));
    faces = simple ? [{ k: 'couv' }, { k: 'titre' }, ...pages, { k: 'fin' }] : [{ k: 'couv' }, { k: 'garde' }, { k: 'titre' }, ...pages];
    if (!simple) { faces.push({ k: 'fin' }); if (faces.length % 2 === 0) faces.push({ k: 'garde' }); } // la fin, puis la garde de la quatrième de couverture
  }
  // en double page, la vue v montre à gauche la face 2v-1 et à droite la face 2v ; en page simple, la face v
  const nbVues = () => (simple ? faces.length : Math.ceil((faces.length + 1) / 2));
  const gaucheDe = (v) => (simple ? -1 : 2 * v - 1), droiteDe = (v) => (simple ? v : 2 * v);
  function afficher() {
    gauche.replaceChildren(...(gaucheDe(vue) >= 0 ? [face(gaucheDe(vue))] : []));
    droite.replaceChildren(...(droiteDe(vue) < faces.length ? [face(droiteDe(vue))] : []));
    livre.classList.toggle('ferme', vue === 0);
    livre.classList.toggle('fini', vue === nbVues() - 1);
    bPrec.disabled = vue === 0;
    bSuiv.disabled = vue >= nbVues() - 1;
    bSuiv.textContent = vue === 0 ? 'Ouvrir le livre' : 'Page suivante ›';
    const nums = [gaucheDe(vue), droiteDe(vue)].map((i) => faces[i]).filter((f) => f?.k === 'page').map((f) => f.n);
    const total = faces.filter((f) => f.k === 'page').length;
    folio.textContent = vue === 0 ? 'Couverture' : nums.length ? `Page${nums.length > 1 ? 's' : ''} ${nums.join(' et ')} sur ${total}` : faces[droiteDe(vue)]?.k === 'fin' || faces[gaucheDe(vue)]?.k === 'fin' ? 'Fin' : 'Page de titre';
  }

  /** Tourne une page (sens : 1 en avant, -1 en arrière), avec une feuille en 3D. */
  function tourner(sens) {
    const v = vue + sens;
    if (occupe || v < 0 || v >= nbVues()) return;
    son?.('page');
    if (reduit()) { vue = v; afficher(); dire(folio.textContent); return; }
    occupe = true;
    const recto = sens > 0 ? droiteDe(vue) : simple ? v : droiteDe(v), verso = simple ? -1 : sens > 0 ? gaucheDe(v) : gaucheDe(vue);
    const feuille = h('div', { class: `lv-feuille${sens < 0 ? ' tournee' : ''}` }, face(recto), h('div', { class: 'lv-verso' }, verso >= 0 ? face(verso) : h('div', { class: 'lv-page lv-garde' })));
    // sous la feuille : ce qu'on découvre
    if (sens > 0) droite.replaceChildren(...(droiteDe(v) < faces.length ? [face(droiteDe(v))] : []));
    else if (!simple) gauche.replaceChildren(...(gaucheDe(v) >= 0 ? [face(gaucheDe(v))] : []));
    else droite.replaceChildren(face(droiteDe(vue)));
    livre.append(feuille);
    livre.classList.toggle('ferme', v === 0);
    void feuille.offsetWidth;
    feuille.classList.toggle('tournee', sens > 0);
    let fini = false;
    const finir = () => { if (fini) return; fini = true; feuille.remove(); vue = v; occupe = false; afficher(); dire(folio.textContent); };
    feuille.addEventListener('transitionend', finir, { once: true });
    setTimeout(finir, 900);
  }

  // clavier et glissé
  livre.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'PageDown') { e.preventDefault(); tourner(1); }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); tourner(-1); }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tourner(1); }
    else if (e.key === 'Home') { e.preventDefault(); if (!occupe) { vue = 0; afficher(); } }
  });
  // glisser vers la gauche : page suivante ; toucher la moitié droite du livre : page suivante, la gauche : page précédente
  let aGlisse = false;
  livre.addEventListener('pointerdown', (e) => { glisse = e.clientX; aGlisse = false; });
  livre.addEventListener('pointerup', (e) => { if (glisse === null) return; const dx = e.clientX - glisse; glisse = null; if (Math.abs(dx) > 40) { aGlisse = true; tourner(dx < 0 ? 1 : -1); } });
  livre.addEventListener('click', (e) => { if (aGlisse) { aGlisse = false; return; } const b = livre.getBoundingClientRect(); tourner(vue === 0 || simple || e.clientX > b.left + b.width / 2 ? 1 : -1); });
  voile.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); setTimeout(fermer, 0); } });

  // nouvelle mise en pages si la fenêtre change de taille (on garde à peu près l'endroit lu)
  let attente = 0;
  const auRedimensionnement = () => { clearTimeout(attente); attente = setTimeout(() => { if (occupe || !voile.isConnected) return; const part = vue / Math.max(1, nbVues() - 1); monter(); vue = Math.round(part * (nbVues() - 1)); afficher(); }, 200); };
  window.addEventListener('resize', auRedimensionnement);

  function fermer() {
    if (!voile.isConnected) return;
    window.removeEventListener('resize', auRedimensionnement);
    voile.remove();
    retour?.focus?.();
  }
  hote.append(voile);
  monter(); afficher();
  // les polices arrivent parfois après l'ouverture : la mise en pages se refait avec elles
  document.fonts?.ready?.then(() => { if (!voile.isConnected || occupe) return; const part = vue / Math.max(1, nbVues() - 1); monter(); vue = Math.round(part * (nbVues() - 1)); afficher(); });
  livre.focus();
  return fermer;
}
