// KOTONOHA 2 · moteur de la maison : une pièce peinte sur un canvas 384 × 216 (voir pieces.js), animée image par image, où
// l'avatar se déplace en point & clic, où les compagnons flânent et où les objets se déplacent à la main (mode « aménager »).
// Souris, toucher et clavier : flèches pour marcher (ou déplacer l'objet choisi), Entrée pour ouvrir le meuble le plus proche.
// Mouvement réduit : rien ne s'anime, l'avatar va directement où l'on clique. Le canvas est doublé par les liens et les
// formulaires de la vue, qui suffisent pour tout faire sans lui.
// Lumière : la pièce (avatar, objets, compagnons compris) est éclairée par lumiere.js selon l'heure, les lampes de la pièce et
// les objets lumineux posés. Passages : l'avatar monte l'escalier, grimpe à l'échelle ou passe la porte, s'efface, et la pièce
// suivante arrive en glissant (escalier, échelle, trappe) ou par un iris (porte), puis l'avatar entre par le passage d'en face.
// Trajets : en train, en taxi, en avion, en bus ou à vélo, la vue du voyage (fenêtre, pare-brise, hublot, guidon) s'intercale
// entre les deux lieux.
import { taille, PALETTE } from './pixel.js';
import { marcher, pattes, miroir } from './avatar.js';
import { PEINTRES, normal } from './lieux.js';
import { trajetMisEnScene } from './trajets.js';
import { TRAJETS_NATURE } from './nature.js';
import { traces, voile } from './archives.js';
import { dessinerMeteo, cielMeteo, couvert } from './meteo.js';
import { apparitionTrajet } from './horreur.js';
import { W, H, GEOMETRIE, borner, destination, chemin, meubleEn, dansObstacle, passageVers, inverse } from './geometrie.js';
import { creerEclairage } from './lumiere.js';
import { relief } from './rendu.js';

/** Position de l'avatar par pièce, gardée tant que la page reste ouverte. */
const POSITIONS = new Map();
const VITESSE = 64, VITESSE_COMPAGNON = 30, DUREE_GLISSE = 900, DUREE_IRIS = 1000, DUREE_TRAJET = 2800;
const TRAJETS = new Set(['train', 'taxi', 'avion', ...TRAJETS_NATURE]);

const CACHE = new WeakMap();
/** Image en pixels → canvas à l'échelle e, avec relief (lumière par le haut, ombre en bas, contour sélectif), en cache. */
function sprite(img, e) {
  let m = CACHE.get(img);
  if (!m) { m = new Map(); CACHE.set(img, m); }
  let c = m.get(e);
  if (!c) {
    const { w, h } = taille(img);
    c = document.createElement('canvas'); c.width = Math.max(1, w * e); c.height = Math.max(1, h * e);
    const g = c.getContext('2d');
    if (g) {
      const r = relief(img.map((l) => Array.from({ length: w }, (_, x) => { const ch = l[x]; return ch && ch !== '.' && ch !== ' ' ? PALETTE[ch] ?? null : null; })));
      r.forEach((ligne, y) => ligne.forEach((p, x) => { if (!p) return; g.globalAlpha = p.a; g.fillStyle = p.c; g.fillRect(x * e, y * e, e, e); }));
      g.globalAlpha = 1;
    }
    m.set(e, c);
  }
  return c;
}
const BOUGIE = [1.0, 0.6, 0.3], ROSE = [1.0, 0.28, 0.6], CHAUD = [1.0, 0.7, 0.4];
const toile = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const reduit = () => document.documentElement.dataset.mouvement === 'reduit' || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
const R = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };

const MARGES = new WeakMap();
/** Lignes vides en haut et en bas d'une image (l'ancrage se fait sur les pixels visibles). */
function marges(img) {
  let m = MARGES.get(img);
  if (!m) {
    const vide = (l) => !/[^. ]/.test(l);
    let haut = 0, bas = 0;
    while (haut < img.length - 1 && vide(img[haut])) haut++;
    while (bas < img.length - 1 - haut && vide(img[img.length - 1 - bas])) bas++;
    m = { haut, bas }; MARGES.set(img, m);
  }
  return m;
}
/** Rectangle d'un objet posé (image entière) : sol et mur ancrés en bas au centre, plafond en haut au centre, sur les pixels visibles. */
function boite(o, pos = o) {
  const { w, h } = taille(o.img), e = o.e ?? 2, sw = w * e, sh = h * e, m = marges(o.img);
  return o.surface === 'plafond' ? { x: pos.x - sw / 2, y: pos.y - m.haut * e, w: sw, h: sh } : { x: pos.x - sw / 2, y: pos.y - sh + m.bas * e, w: sw, h: sh };
}
const dedans = (b, x, y, marge = 0) => x >= b.x - marge && x < b.x + b.w + marge && y >= b.y - marge && y < b.y + b.h + marge;

/**
 * @param {{lire: () => any, surCoin: (coin: string) => void, surAction: (action: string, cible: any) => void,
 *   surPose: (id: string, x: number, y: number) => void, surSelection: (id: string|null) => void, surAnnonce: (texte: string) => void}} o
 */
export function creerScene({ lire, surCoin, surAction, surPose, surSelection, surAnnonce, surPassage = () => {}, surPas = () => {} }) {
  const cv = toile(W, H);
  cv.className = 'mai-toile';
  cv.tabIndex = 0;
  cv.setAttribute('role', 'application');
  cv.setAttribute('aria-roledescription', 'pièce de la maison');
  const bulle = document.createElement('p');
  bulle.className = 'mai-bulle'; bulle.hidden = true; bulle.setAttribute('aria-hidden', 'true');
  const cadre = document.createElement('div');
  cadre.className = 'mai-cadre'; cadre.append(cv, bulle);
  const g = cv.getContext('2d');
  const calque = toile(W, H), gc = calque.getContext('2d');
  const fondC = toile(W, H), gf = fondC.getContext('2d');
  const neuve = toile(W, H), gn = neuve.getContext('2d');
  const eclairage = g ? creerEclairage(W, H) : null;
  if (g) g.imageSmoothingEnabled = false;

  let S = lire(), cleFond = '', debut = performance.now(), raf = 0, vivant = true, fige = reduit();
  let av = null, cheminAv = [], arrivee = null, phase = 0, tPas = 0;
  /** passage : l'avatar s'efface (sortie) ou apparaît (entree) ; attendue : par où il arrivera ; trans : glissement ou iris. */
  let passage = null, attendue = null, trans = null, trajetVoulu = null;
  let images = null;
  const compagnons = new Map(), secousses = new Map(), coeurs = [], ondes = [], places = new Map();
  let glisse = null, appui = null, survol = null, minuteurPose = 0;

  const t = () => (fige ? 0 : (performance.now() - debut) / 1000);
  const geo = () => GEOMETRIE[S.piece];
  /** Le point où l'avatar apparaît quand il arrive par ce meuble : la sortie d'un passage, ou l'arrivée d'un passage à sens unique (bas du toboggan). */
  const bout = (m) => m.passage?.sortie ?? m.arrivee ?? m.acces;

  function lireAvatar() {
    const a = S.avatar, cle = a.join('|');
    if (images?.cle === cle) return;
    images = { cle, avatar: [a, marcher(a, 1), marcher(a, 2)] };
  }
  /** Place l'avatar dans la pièce : par le passage d'arrivée s'il y en a un (il entre en apparaissant), sinon là où il était. */
  function placerAvatar(avant) {
    const e = attendue ? geo().meubles.find((m) => m.id === attendue.id) : avant ? passageVers(S.piece, avant) : null;
    attendue = null; arrivee = null; passage = null;
    if (e) {
      const acces = destination(S.piece, e.acces[0], e.acces[1]);
      if (fige) { av = acces; cheminAv = []; }
      else {
        av = { x: bout(e)[0], y: bout(e)[1] }; cheminAv = [acces];
        passage = { mode: 'entree', total: Math.max(1, Math.hypot(acces.x - av.x, acces.y - av.y)) };
        arrivee = () => { passage = null; };
      }
      POSITIONS.set(S.piece, acces);
    } else {
      const p = POSITIONS.get(S.piece) ?? { x: Math.round((geo().sol.x0 + geo().sol.x1) / 2), y: geo().sol.y0 + 22 };
      av = destination(S.piece, p.x, p.y); cheminAv = [];
    }
    marquer();
  }
  /** Opacité de l'avatar pendant un passage. */
  function opacite() {
    if (!passage) return 1;
    const c = cheminAv[cheminAv.length - 1];
    if (!c) return passage.mode === 'sortie' ? 0 : 1;
    const k = Math.min(1, Math.hypot(c.x - av.x, c.y - av.y) / passage.total);
    return passage.mode === 'sortie' ? Math.min(1, k * 1.6) : Math.min(1, (1 - k) * 1.6);
  }
  /** Franchit un passage : pièce fermée (on le dit), ou l'avatar s'y engage, s'efface, et la vue change de pièce. */
  function franchir(m, choisi = null) {
    let p = m.passage;
    if (p.retour && S.retour) p = { ...p, ...S.retour };
    if (choisi) p = { ...p, ...choisi };
    else if (p.choix) { surAction('depart', m); return; }
    if (S.ouvertes && !S.ouvertes.includes(p.vers)) { surAction('ferme', m); return; }
    const partir = () => {
      const ancienne = S.piece;
      attendue = { id: p.entree, sens: p.sens, de: { x: p.sortie[0], y: p.sortie[1] } };
      surPassage(p.vers, m, p);
      if (S.piece === ancienne) { attendue = null; placerAvatar(); }
    };
    if (fige) { partir(); return; }
    const d = { x: p.sortie[0], y: p.sortie[1] };
    cheminAv = [d]; passage = { mode: 'sortie', total: Math.max(1, Math.hypot(d.x - av.x, d.y - av.y)) };
    arrivee = partir;
  }
  /** Commence la transition vers la nouvelle pièce, à partir de la dernière image de l'ancienne. */
  function transition(avant) {
    if (fige || !g) { trajetVoulu = null; return; }
    const snap = toile(W, H), gs = snap.getContext('2d');
    if (!gs) return;
    gs.drawImage(cv, 0, 0);
    const retour = avant ? passageVers(S.piece, avant) : null;
    const sens = attendue?.sens ?? trajetVoulu ?? (retour ? inverse(retour.passage.sens) : 'porte');
    trajetVoulu = null;
    cv.dataset.transition = sens; cv.dataset.enTransition = '1'; // la dernière transition, et si elle dure encore (tests, outils)
    const arrivePar = attendue ? geo().meubles.find((m) => m.id === attendue.id) : retour;
    trans = {
      snap, sens, debut: performance.now(), duree: TRAJETS.has(sens) ? DUREE_TRAJET : sens === 'porte' ? DUREE_IRIS : DUREE_GLISSE,
      de: attendue?.de ?? { x: W / 2, y: H / 2 }, vers: arrivePar ? { x: bout(arrivePar)[0], y: bout(arrivePar)[1] } : { x: W / 2, y: H / 2 },
    };
  }
  /** Position de l'avatar à l'arrêt, lisible par les tests. */
  function marquer() { cv.dataset.avatar = `${Math.round(av.x)},${Math.round(av.y)}`; }
  function lireCompagnons() {
    const ids = new Set(S.compagnons.map((c) => c.id));
    for (const id of [...compagnons.keys()]) if (!ids.has(id)) compagnons.delete(id);
    S.compagnons.forEach((c, i) => {
      const k = compagnons.get(c.id);
      if (k && k.piece === S.piece) { k.img = c.img; k.nom = c.nom; return; }
      const sol = geo().sol, x = sol.x0 + 40 + ((i * 97 + 31) % (sol.x1 - sol.x0 - 80)), y = sol.y0 + 10 + ((i * 23) % (sol.y1 - sol.y0 - 10));
      const d = destination(S.piece, x, y);
      compagnons.set(c.id, { ...c, piece: S.piece, x: d.x, y: d.y, cible: null, attente: 1 + i, dir: 1, frames: null });
    });
    for (const k of compagnons.values()) {
      const f = [k.img, pattes(k.img, 1), pattes(k.img, 2)];
      k.frames = [f, f.map(miroir)];
    }
  }

  function majEtat() {
    const avant = S?.piece;
    S = lire(); fige = reduit();
    lireAvatar();
    if (!av || avant !== S.piece) {
      const depuis = av && avant ? avant : null;
      if (depuis) {
        if (passage?.mode !== 'sortie') POSITIONS.set(depuis, { x: Math.round(av.x), y: Math.round(av.y) });
        transition(depuis);
      }
      placerAvatar(depuis); ondes.length = 0; eclairage?.oublier();
    }
    lireCompagnons();
    // une pose enregistrée remplace la place provisoire
    for (const o of S.objets) { const p = places.get(o.id); if (p && p.x === o.x && p.y === o.y) places.delete(o.id); }
    const { moment, saison } = normal(S);
    const k = [S.piece, moment, saison, S.livres, S.carnets, S.dvd, S.lectures, S.escale?.lieu, S.escale?.par, (S.souvenirs ?? []).length, (S.ouvertes ?? []).join(','), S.lanterne].join('|');
    if (k !== cleFond && gf) { gf.clearRect(0, 0, W, H); PEINTRES[S.piece].fond(gf, S); cleFond = k; }
    cv.setAttribute('aria-label', `${S.nomPiece}. Touchez le sol pour marcher, un meuble pour l’ouvrir. Au clavier : flèches pour marcher, Entrée pour ouvrir le meuble le plus proche.`);
    cadre.dataset.piece = S.piece; cadre.dataset.moment = moment;
    cadre.classList.toggle('mai-cadre-amenager', !!S.amenager);
  }

  // ——— Entités dessinées ———
  const posObjet = (o) => (glisse?.id === o.id ? glisse : places.get(o.id) ?? o);
  function dessiner() {
    if (!g || !gc) return;
    const temps = t(), P = PEINTRES[S.piece], sc = { ...S, ondes, musique: S.musique };
    g.clearRect(0, 0, W, H);
    P.ciel(g, sc, temps);
    cielMeteo(g, sc, temps, W, H);
    gc.clearRect(0, 0, W, H);
    gc.drawImage(fondC, 0, 0);
    P.sol(gc, sc, temps);
    traces(gc, sc, temps);
    const liste = [];
    for (const o of S.objets) {
      const p = posObjet(o), ordre = o.surface === 'mur' ? -2000 + p.y : o.surface === 'plafond' ? -1000 : p.y;
      liste.push({ ordre, f: () => dessinerObjet(gc, o, p, temps) });
    }
    for (const k of compagnons.values()) liste.push({ ordre: k.y, f: () => dessinerCompagnon(gc, k, temps) });
    if (av) liste.push({ ordre: av.y + 0.5, f: () => dessinerAvatar(gc, temps) });
    liste.sort((a, b) => a.ordre - b.ordre).forEach((x) => x.f());
    // lumière : celle de la pièce, plus celle des objets lumineux posés
    const ecl = P.eclairage(sc, temps), extra = lampesObjets(temps);
    let def = extra.lampes.length ? { ...ecl.def, lampes: [...(ecl.def.lampes ?? []), ...extra.lampes] } : ecl.def;
    // ciel couvert : les taches de soleil des fenêtres pâlissent
    const gris = couvert(); if (gris && def.flaques) def = { ...def, flaques: def.flaques.map((f) => ({ ...f, i: f.i * 0.2 })) };
    if (eclairage) eclairage.appliquer(g, calque, def, `${ecl.cle}|${extra.cle}|${gris}`); else g.drawImage(calque, 0, 0);
    g.globalCompositeOperation = 'lighter';
    P.reflets(g, sc, temps);
    for (const o of S.objets) lumiereObjet(g, o, posObjet(o), temps);
    g.globalCompositeOperation = 'source-over';
    dessinerMeteo(g, sc, temps, W, H);
    voile(g, sc, temps, W, H);
    // cœurs, sélection, cible
    for (let i = coeurs.length - 1; i >= 0; i--) {
      const c = coeurs[i], d = temps - c.t; if (d > 1.2 || fige) { if (d > 1.2) coeurs.splice(i, 1); if (fige) coeur(g, c.x, c.y - 6); continue; }
      coeur(g, c.x, c.y - d * 18);
    }
    if (S.amenager) for (const o of S.objets) {
      const b = boite(o, posObjet(o)), choisi = S.selection === o.id;
      g.strokeStyle = choisi ? '#E9C46A' : 'rgba(254,250,224,0.7)'; g.lineWidth = 1; g.setLineDash(choisi ? [] : [2, 2]);
      g.strokeRect(Math.round(b.x) + 0.5, Math.round(b.y) + 0.5, Math.round(b.w) - 1, Math.round(b.h) - 1); g.setLineDash([]);
    }
    if (cheminAv.length && !fige && !passage) { const c = cheminAv[cheminAv.length - 1]; R(g, c.x - 2, c.y, 5, 1, 'rgba(254,250,224,0.8)'); R(g, c.x, c.y - 2, 1, 5, 'rgba(254,250,224,0.8)'); }
    if (trans) dessinerTransition();
  }
  /** Lampes des objets posés (le soir et la nuit) : lanterne de papier, andon, néon. */
  function lampesObjets(temps) {
    if (!['soir', 'nuit'].includes(normal(S).moment)) return { lampes: [], cle: '' };
    const lampes = [], cles = [];
    for (const o of S.objets) {
      if (o.effet !== 'lueur' && o.effet !== 'neon' && !(o.effet === 'balance' && o.lumineux)) continue;
      const b = boite(o, posObjet(o)), x = Math.round(b.x + b.w / 2), y = Math.round(b.y + b.h / 2);
      const on = o.effet !== 'neon' || fige || Math.sin(temps * 9) > -0.85;
      lampes.push(o.effet === 'neon' ? { x, y, r: 64, c: ROSE, i: on ? 0.7 : 0.25 } : { x, y, r: o.effet === 'lueur' ? 96 : 80, ry: 0.9, c: o.effet === 'lueur' ? BOUGIE : CHAUD, i: 0.8 });
      cles.push(`${o.id}.${x}.${y}.${on}`);
    }
    return { lampes, cle: cles.join(',') };
  }
  /** Glissement (escalier, échelle, trappe) ou iris (porte) entre l'ancienne pièce et la nouvelle. */
  function dessinerTransition() {
    const p = Math.min(1, (performance.now() - trans.debut) / trans.duree), e = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
    if (!gn) { trans = null; delete cv.dataset.enTransition; return; }
    gn.clearRect(0, 0, W, H); gn.drawImage(cv, 0, 0);
    g.clearRect(0, 0, W, H);
    if (trans.sens === 'haut' || trans.sens === 'bas') {
      const monte = trans.sens === 'haut', d = Math.round(e * H) * (monte ? 1 : -1);
      g.drawImage(trans.snap, 0, d); g.drawImage(neuve, 0, monte ? d - H : d + H);
      const joint = monte ? d - 6 : H + d;
      R(g, 0, joint, W, 6, '#2A1A12'); R(g, 0, joint, W, 1, '#6E4A30'); R(g, 0, joint + 5, W, 1, '#140C08');
    } else if (TRAJETS.has(trans.sens)) {
      // fermeture sur l'ancien lieu, le trajet, ouverture sur le nouveau
      const a = 0.16, iris = (img, c, k) => { g.fillStyle = '#0E0B16'; g.fillRect(0, 0, W, H); g.save(); g.beginPath(); g.arc(c.x, c.y, Math.max(0, k * k * 460), 0, Math.PI * 2); g.clip(); g.drawImage(img, 0, 0); g.restore(); };
      if (p < a) iris(trans.snap, trans.de, 1 - p / a);
      else if (p > 1 - a) iris(neuve, trans.vers, (p - 1 + a) / a);
      else {
        const tt = (performance.now() - trans.debut) / 1000;
        trajetMisEnScene(g, trans.sens, normal(S).moment, tt);
        apparitionTrajet(g, trans.sens, tt, S.archive, normal(S).moment);
        const f = Math.min(1, (p - a) / 0.08, (1 - a - p) / 0.08);
        if (f < 1) { g.fillStyle = `rgba(14,11,22,${(1 - f).toFixed(3)})`; g.fillRect(0, 0, W, H); }
      }
    } else {
      const avant = p < 0.5, k = avant ? 1 - p * 2 : (p - 0.5) * 2, c = avant ? trans.de : trans.vers;
      g.fillStyle = '#0E0B16'; g.fillRect(0, 0, W, H);
      g.save(); g.beginPath(); g.arc(c.x, c.y, Math.max(0, k * k * 460), 0, Math.PI * 2); g.clip(); g.drawImage(avant ? trans.snap : neuve, 0, 0); g.restore();
    }
    if (p >= 1) { trans = null; delete cv.dataset.enTransition; g.clearRect(0, 0, W, H); g.drawImage(neuve, 0, 0); }
  }
  function coeur(gg, x, y) { R(gg, x - 2, y, 2, 2, '#E8467C'); R(gg, x + 1, y, 2, 2, '#E8467C'); R(gg, x - 2, y + 1, 5, 2, '#E8467C'); R(gg, x - 1, y + 3, 3, 1, '#E8467C'); R(gg, x, y + 4, 1, 1, '#E8467C'); }
  function ombre(gg, x, y, l) { gg.fillStyle = 'rgba(22,12,10,0.22)'; gg.beginPath(); gg.ellipse(x, y, l, 3, 0, 0, Math.PI * 2); gg.fill(); }

  function dessinerObjet(gg, o, p, temps) {
    const b = boite(o, p), s = sprite(o.img, o.e ?? 2);
    let dx = 0;
    const sec = secousses.get(o.id);
    if (sec !== undefined) { const d = temps - sec; if (d > 0.5 || fige) secousses.delete(o.id); else dx = Math.round(Math.sin(d * 40) * 2); }
    if (o.surface === 'plafond') R(gg, p.x, 0, 1, Math.max(0, p.y), '#4A3B30');
    if (o.surface === 'sol') ombre(gg, p.x, p.y - 1, b.w * 0.36);
    if (o.effet === 'balance' && !fige) {
      gg.save(); gg.translate(p.x, b.y); gg.rotate(Math.sin(temps * 1.7 + p.x) * 0.07); gg.drawImage(s, -b.w / 2 + dx, 0); gg.restore();
    } else if (o.effet === 'neon') {
      gg.save(); gg.globalAlpha = fige || Math.sin(temps * 9) > -0.85 ? 1 : 0.4; gg.drawImage(s, Math.round(b.x + dx), Math.round(b.y)); gg.restore();
    } else gg.drawImage(s, Math.round(b.x + dx), Math.round(b.y));
    if (o.effet === 'vapeur' && !fige) for (let i = 0; i < 3; i++) {
      const d = (temps * 0.8 + i / 3) % 1;
      R(gg, b.x + b.w / 2 - 1 + Math.sin(temps * 2 + i) * 2, b.y + b.h * 0.25 - d * 14, 2, 2, `rgba(233,226,207,${0.7 * (1 - d)})`);
    }
    if (o.effet === 'poissons') for (let i = 0; i < 2; i++) {
      const a = (fige ? 1 : temps) * (1.2 + i * 0.5) + i * 3;
      R(gg, b.x + b.w / 2 + Math.cos(a) * b.w * 0.22 - 1, b.y + b.h * 0.55 + Math.sin(a * 1.3) * b.h * 0.08, 3, 2, i ? '#E9C46A' : '#BC6C25');
    }
    if (o.effet === 'notes' && S.musique && !fige) for (let i = 0; i < 2; i++) {
      const d = (temps * 0.6 + i / 2) % 1, x = b.x + b.w * (0.3 + i * 0.4) + Math.sin(temps * 3 + i) * 3, y = b.y - d * 18;
      const c = `rgba(254,250,224,${1 - d})`; R(gg, x, y, 2, 2, c); R(gg, x + 1, y - 4, 1, 4, c); R(gg, x + 2, y - 4, 2, 1, c);
    }
  }
  function lumiereObjet(gg, o, p, temps) {
    const nuit = ['soir', 'nuit'].includes(normal(S).moment), b = boite(o, p), cx = b.x + b.w / 2, cy = b.y + b.h / 2;
    const glow = (r, c, a) => { const gr = gg.createRadialGradient(cx, cy, 1, cx, cy, r); gr.addColorStop(0, `rgba(${c},${a})`); gr.addColorStop(1, `rgba(${c},0)`); gg.fillStyle = gr; gg.fillRect(cx - r, cy - r, r * 2, r * 2); };
    if (o.effet === 'lueur' && nuit) glow(56, '254,240,200', 0.3 + (fige ? 0 : 0.03 * Math.sin(temps * 6 + cx)));
    if (o.effet === 'neon') glow(34, '232,70,124', (nuit ? 0.35 : 0.15) * (fige || Math.sin(temps * 9) > -0.85 ? 1 : 0.3));
    if (o.effet === 'balance' && nuit && o.lumineux) glow(40, '252,191,73', 0.25);
  }
  function dessinerAvatar(gg, temps) {
    const f = images.avatar[cheminAv.length && !fige ? 1 + (phase % 2) : 0], s = sprite(f, 2);
    const souffle = !cheminAv.length && !fige && Math.sin(temps * 2) > 0.92 ? 1 : 0, a = opacite();
    if (a <= 0) return;
    gg.save(); gg.globalAlpha = a;
    if (!passage) ombre(gg, av.x, av.y - 1, 10);
    gg.drawImage(s, Math.round(av.x - s.width / 2), Math.round(av.y - s.height + souffle));
    gg.restore();
  }
  function dessinerCompagnon(gg, k) {
    const f = k.frames[k.dir > 0 ? 1 : 0][k.cible && !fige ? 1 + (k.phase ?? 0) % 2 : 0], s = sprite(f, 2);
    ombre(gg, k.x, k.y - 1, 9);
    gg.drawImage(s, Math.round(k.x - s.width / 2), Math.round(k.y - s.height + (k.saut ?? 0)));
  }

  // ——— Mouvement ———
  let dernier = performance.now();
  function avancer(dt) {
    if (cheminAv.length) {
      const c = cheminAv[0], dx = c.x - av.x, dy = c.y - av.y, d = Math.hypot(dx, dy), pas = VITESSE * dt;
      if (d <= pas) { av = { x: c.x, y: c.y }; cheminAv.shift(); }
      else av = { x: av.x + (dx / d) * pas, y: av.y + (dy / d) * pas };
      tPas += dt; if (tPas > 0.14) { tPas = 0; phase++; if (phase % 2 === 0) surPas(av.x / W); }
      if (!cheminAv.length) { if (passage?.mode !== 'sortie') { POSITIONS.set(S.piece, { x: Math.round(av.x), y: Math.round(av.y) }); marquer(); } const a = arrivee; arrivee = null; a?.(); }
    }
    const sol = geo().sol, temps = t();
    for (const k of compagnons.values()) {
      k.saut = k.sautT !== undefined && temps - k.sautT < 0.4 ? -Math.round(Math.sin(((temps - k.sautT) / 0.4) * Math.PI) * 6) : 0;
      if (!k.cible) {
        k.attente -= dt;
        if (k.attente <= 0) {
          const suivre = Math.random() < 0.45, x = suivre ? av.x + (Math.random() < 0.5 ? -28 : 28) : sol.x0 + Math.random() * (sol.x1 - sol.x0);
          const y = suivre ? av.y + 4 : sol.y0 + Math.random() * (sol.y1 - sol.y0);
          k.cible = destination(S.piece, x, y); k.etapes = chemin(S.piece, k, k.cible);
        }
        continue;
      }
      const c = k.etapes?.[0] ?? k.cible, dx = c.x - k.x, dy = c.y - k.y, d = Math.hypot(dx, dy), pas = VITESSE_COMPAGNON * dt;
      if (Math.abs(dx) > 0.5) k.dir = dx > 0 ? 1 : -1;
      k.tp = (k.tp ?? 0) + dt; if (k.tp > 0.18) { k.tp = 0; k.phase = (k.phase ?? 0) + 1; }
      if (d <= pas) { k.x = c.x; k.y = c.y; k.etapes?.shift(); if (!k.etapes?.length) { k.cible = null; k.attente = 2 + Math.random() * 5; } }
      else { k.x += (dx / d) * pas; k.y += (dy / d) * pas; }
    }
  }
  function boucle(maintenant) {
    if (!vivant) return;
    const dt = Math.min(0.1, (maintenant - dernier) / 1000); dernier = maintenant;
    if (fige) { raf = 0; return; }
    if (cv.isConnected && !document.hidden) { avancer(dt); dessiner(); }
    raf = requestAnimationFrame(boucle);
  }

  /** Marche vers un point (direct en mouvement réduit), puis `ensuite`. */
  function allerA(x, y, ensuite = null) {
    const d = destination(S.piece, x, y);
    passage = null;
    if (fige) { av = d; POSITIONS.set(S.piece, d); cheminAv = []; marquer(); ensuite?.(); dessiner(); return; }
    cheminAv = chemin(S.piece, av, d); arrivee = ensuite;
    if (!cheminAv.length) { const a = arrivee; arrivee = null; a?.(); }
  }

  // ——— Ce qui est sous le pointeur ———
  const boiteAvatar = () => ({ x: av.x - 16, y: av.y - 48, w: 32, h: 48 });
  const boiteCompagnon = (k) => ({ x: k.x - 16, y: k.y - 20, w: 32, h: 20 });
  function cibleEn(x, y) {
    if (av && dedans(boiteAvatar(), x, y)) return { type: 'avatar', nom: 'Votre avatar (garde-robe)' };
    for (const k of compagnons.values()) if (dedans(boiteCompagnon(k), x, y)) return { type: 'compagnon', k, nom: k.nom };
    const objs = [...S.objets].sort((a, b) => (b.surface === 'sol' ? b.y : -1) - (a.surface === 'sol' ? a.y : -1));
    for (const o of objs) if (dedans(boite(o, posObjet(o)), x, y)) return { type: 'objet', o, nom: o.nom };
    const m = meubleEn(S.piece, x, y);
    return m ? { type: 'meuble', m, nom: m.nom } : null;
  }
  /** Pendant une transition ou quand l'avatar s'engage dans un passage, les gestes attendent. */
  const occupe = () => !!trans || passage?.mode === 'sortie';
  const point = (e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) * W) / r.width, y: ((e.clientY - r.top) * H) / r.height }; };

  function agir(c, x, y) {
    if (!c) {
      if (S.piece === 'jardin' && dansObstacle('jardin', x, y)) { onde(x, y); surAnnonce('Des ronds dans l’eau : les carpes approchent.'); }
      allerA(x, y); return;
    }
    if (c.type === 'avatar') { surCoin('garde-robe'); return; }
    if (c.type === 'compagnon') { c.k.sautT = t(); coeurs.push({ x: c.k.x, y: c.k.y - 22, t: t() }); surAnnonce(`${c.k.nom} est content de vous voir.`); if (fige) dessiner(); return; }
    if (c.type === 'objet') {
      const o = c.o, p = posObjet(o);
      const vers = o.surface === 'sol' ? { x: p.x + (av.x < p.x ? -18 : 18), y: p.y + 4 } : { x: p.x, y: geo().sol.y0 + 6 };
      allerA(vers.x, vers.y, () => {
        secousses.set(o.id, t());
        if (o.action) surAction(o.action, o);
        else if (o.effet === 'notes') surAction('musique', o);
        else surAnnonce(o.nom);
        if (fige) dessiner();
      });
      return;
    }
    const m = c.m;
    if (m.action === 'koi') onde(x, y);
    allerA(m.acces[0], m.acces[1], () => (m.passage ? franchir(m) : m.coin ? surCoin(m.coin, m) : surAction(m.action, m)));
  }
  function onde(x, y) { if (!fige) ondes.push({ x, y, t: t() }); if (ondes.length > 6) ondes.shift(); }

  function majBulle(c, x, y) {
    survol = c;
    cv.classList.toggle('mai-toile-main', !!c || !!S.amenager);
    if (!c || S.amenager && c.type !== 'objet') { bulle.hidden = true; return; }
    bulle.textContent = c.nom; bulle.hidden = false;
    bulle.style.setProperty('--bx', `${((x / W) * 100).toFixed(2)}%`); bulle.style.setProperty('--by', `${((y / H) * 100).toFixed(2)}%`);
  }

  cv.addEventListener('pointerdown', (e) => {
    const p = point(e);
    if (S.amenager) {
      const c = cibleEn(p.x, p.y);
      if (c?.type === 'objet') {
        const q = posObjet(c.o);
        glisse = { id: c.o.id, o: c.o, x: q.x, y: q.y, dx: q.x - p.x, dy: q.y - p.y, bouge: false };
        cv.setPointerCapture?.(e.pointerId); surSelection(c.o.id); e.preventDefault(); return;
      }
    }
    appui = { x: p.x, y: p.y };
  });
  cv.addEventListener('pointermove', (e) => {
    const p = point(e);
    if (glisse) {
      const b = borner(S.piece, glisse.o.surface, p.x + glisse.dx, p.y + glisse.dy);
      if (b) { glisse.x = b.x; glisse.y = b.y; glisse.bouge = true; }
      if (fige) dessiner();
      return;
    }
    majBulle(cibleEn(p.x, p.y), p.x, p.y);
  });
  cv.addEventListener('pointerleave', () => { if (!glisse) majBulle(null, 0, 0); });
  cv.addEventListener('pointerup', (e) => {
    if (glisse) {
      const gl = glisse; glisse = null;
      if (gl.bouge) { places.set(gl.id, { x: gl.x, y: gl.y }); surPose(gl.id, gl.x, gl.y); }
      if (fige) dessiner();
      return;
    }
    if (!appui) return;
    const p = point(e), a = appui; appui = null;
    if (Math.hypot(p.x - a.x, p.y - a.y) > 6 || occupe()) return;
    if (S.amenager) { surSelection(null); return; }
    agir(cibleEn(p.x, p.y), p.x, p.y);
  });
  cv.addEventListener('pointercancel', () => { glisse = null; appui = null; });

  const FLECHES = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
  cv.addEventListener('keydown', (e) => {
    const f = FLECHES[e.key];
    if (occupe() && (f || e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); return; }
    if (f) {
      e.preventDefault();
      if (S.amenager && S.selection) {
        const o = S.objets.find((x) => x.id === S.selection); if (!o) return;
        const q = posObjet(o), b = borner(S.piece, o.surface, q.x + f[0] * 4, q.y + f[1] * 4); if (!b) return;
        places.set(o.id, b); clearTimeout(minuteurPose); minuteurPose = setTimeout(() => surPose(o.id, b.x, b.y), 500);
        if (fige) dessiner();
        return;
      }
      const base = cheminAv.length ? cheminAv[cheminAv.length - 1] : av;
      allerA(base.x + f[0] * 14, base.y + f[1] * 8);
      return;
    }
    if ((e.key === 'Enter' || e.key === ' ') && !S.amenager) {
      e.preventDefault();
      let mieux = null, dm = 64;
      for (const m of geo().meubles) { const d = Math.hypot(m.acces[0] - av.x, m.acces[1] - av.y); if (d < dm) { dm = d; mieux = { type: 'meuble', m, nom: m.nom }; } }
      for (const o of S.objets) { const p = posObjet(o), d = Math.hypot(p.x - av.x, (o.surface === 'sol' ? p.y : geo().sol.y0) - av.y); if (d < dm) { dm = d; mieux = { type: 'objet', o, nom: o.nom }; } }
      if (mieux) agir(mieux, av.x, av.y); else surAnnonce('Rien à portée : approchez-vous d’un meuble ou d’un objet.');
    }
  });

  const obs = typeof MutationObserver === 'function' ? new MutationObserver(() => maj()) : null;
  obs?.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme', 'data-saison', 'data-mouvement'] });

  function maj() { majEtat(); dessiner(); if (!fige && !raf && vivant && typeof requestAnimationFrame === 'function') { dernier = performance.now(); raf = requestAnimationFrame(boucle); } }
  maj();

  return {
    element: cadre,
    maj,
    /** Fait marcher l'avatar vers un meuble de la pièce (raccourci de la vue). */
    allerVers(id) { const m = geo().meubles.find((x) => x.id === id); if (m) allerA(m.acces[0], m.acces[1]); },
    /** L'avatar va jusqu'à un meuble et s'en sert, comme si on l'avait touché (liste « Autour de vous »). */
    utiliser(id) { const m = geo().meubles.find((x) => x.id === id); if (!m || occupe()) return false; agir({ type: 'meuble', m, nom: m.nom }, m.acces[0], m.acces[1]); return true; },
    /** Part par un passage de la pièce avec une destination choisie ({vers, entree, sens}) : l'avatar y va, puis s'y engage. */
    partir(id, choisi) { const m = geo().meubles.find((x) => x.id === id); if (!m || occupe()) return false; allerA(m.acces[0], m.acces[1], () => franchir(m, choisi)); return true; },
    /** Le prochain changement de lieu sans passage se fera par ce trajet (train, taxi, avion). */
    trajet(sens) { trajetVoulu = TRAJETS.has(sens) ? sens : null; },
    arreter() { vivant = false; cancelAnimationFrame(raf); clearTimeout(minuteurPose); obs?.disconnect(); if (av) POSITIONS.set(S.piece, { x: Math.round(av.x), y: Math.round(av.y) }); },
    /** État de test : position de l'avatar, compagnons, objets. */
    sonde: () => ({ piece: S.piece, avatar: av && { x: Math.round(av.x), y: Math.round(av.y) }, marche: cheminAv.length > 0, passage: passage?.mode ?? null, transition: trans?.sens ?? null, trajet: trans && TRAJETS.has(trans.sens) ? trans.sens : null, compagnons: [...compagnons.keys()], survol: survol?.nom ?? null }),
  };
}
