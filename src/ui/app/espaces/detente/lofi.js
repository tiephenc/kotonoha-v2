// KOTONOHA 2 · salle lofi (#/detente) : une pièce du soir avec lanterne et pluie. Ambiances sonores mélangées, lecteur à
// minuterie d'arrêt facultative, atelier de composition (séquenceur pentatonique en Web Audio) et compositions personnelles
// (documents `composition` : exportés, synchronisés ; corbeille restaurable, conflits montrés et résolus par l'apprenant).
// Aucun son ne démarre sans action de l'utilisateur ; `fin()` arrête tout (ambiances, boucle, contexte audio, minuterie).
import { h, fr, NB } from '../../dom.js';
import { mouvementReduit } from '../../../pause-jeux.js';
import { AMBIANCES, MINUTERIES, creerMelangeur, creerMinuterie } from './ambiances.js';
import { PAS, GAMMES, PISTES, SCENES, TEMPO, SWING_MAX, creerMoteur, normaliser, exemple, vierge, basculer, fusionner, nomNote, midiDuDegre, nbNotes } from './musique.js';
import { creerScene } from './scene.js';
import { creerSceneMaison } from './scene-pixel.js';
import { momentDe } from '../../art/scene.js';
import { saisonDuMois } from '../../theme.js';

const BASE_SONS = new URL('../../../../../sons/', import.meta.url).href;
const TYPE_DOC = 'composition';
const date = (t) => { try { return new Date(t).toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }); } catch { return ''; } };

export function vue(ctx) {
  let comp = exemple('soir'), docId = null, obj = null, sale = false, pisteActive = 'koto', curseur = [0, 0], boucleDemandee = false, detruite = false;
  let liste = [], corbeille = [], chargement = true, erreurListe = null;
  let sceneEl = null, dernierPas = 0;
  const maintenant = () => (ctx.maintenant ? ctx.maintenant() : Date.now());

  // ------------------------------------------------------------------ moteurs (créés sans bruit ; le son naît d'un geste)
  const moteur = creerMoteur({ lire: () => comp, surPas: (i) => marquerPas(i) });
  const melangeur = creerMelangeur({ base: BASE_SONS, surChangement: () => majLecteur(), surErreur: (a) => annoncer(`L’ambiance « ${a?.titre ?? ''} » n’a pas pu être lue sur cet appareil.`) });
  const minuterie = creerMinuterie({ maintenant, surFin: () => { arreterTout(); annoncer('La minuterie s’est écoulée : les sons sont arrêtés.'); } });

  // ------------------------------------------------------------------ squelette
  const annonce = h('p', { class: 'sd-annonce', role: 'status', 'aria-live': 'polite' });
  const annoncer = (t) => { annonce.textContent = fr(t); };
  const racine = h('div', { class: 'vue vue-detente', dataset: { sons: '0', boucle: '0', scene: comp.scene } });

  // Hero : la pièce, le titre sur une plaque de bois, le choix de la pièce.
  const fond = h('div', { class: 'sd-fond', 'aria-hidden': 'true' });
  const choixScene = h('div', { class: 'sd-pieces', role: 'group', 'aria-label': 'Pièce' });
  const hero = h('header', { class: 'sd-hero' }, fond,
    h('div', { class: 'sd-plaque' },
      h('p', { class: 'sd-latin', 'aria-hidden': 'true' }, 'LOFI'),
      h('h1', { tabindex: '-1' }, 'Salle lofi'),
      h('p', { class: 'sd-chapeau' }, 'Une pièce du soir, la pluie sur le shoji, une lanterne. Mélangez des ambiances, composez une boucle, laissez le temps filer. Rien ne se déclenche sans votre geste.'),
      choixScene));
  function majScene() {
    racine.dataset.scene = comp.scene;
    sceneEl?.remove(); sceneEl = creerScene(comp.scene); fond.append(sceneEl);
    choixScene.replaceChildren(...Object.entries(SCENES).map(([id, s]) => h('button', { type: 'button', class: 'sd-piece', 'aria-pressed': String(id === comp.scene), title: s.desc, on: { click: () => { comp = { ...comp, scene: id }; sale = true; majScene(); majSauvegarde(); } } }, s.nom)));
  }

  // Lecteur
  const btnLecture = h('button', { type: 'button', class: 'btn btn-principal sd-lecture', on: { click: basculerLecture } });
  const volGeneral = h('input', { type: 'range', id: 'sd-vol-general', min: '0', max: '1', step: '0.05', value: String(melangeur.general()), on: { input: (e) => melangeur.volumeGeneral(Number(e.target.value)) } });
  const selMinuterie = h('select', { id: 'sd-minuterie', on: { change: () => { const v = Number(selMinuterie.value); if (!v) { minuterie.arreter(); annoncer('Minuterie désactivée.'); } else { minuterie.demarrer(v); annoncer(`Les sons s’arrêteront dans ${v} minutes.`); } majLecteur(); } } },
    h('option', { value: '0' }, 'Sans minuterie'), ...MINUTERIES.map((m) => h('option', { value: String(m) }, `${m} minutes`)));
  const etatLecteur = h('p', { class: 'sd-etat' });
  const lecteur = h('section', { class: 'sd-lecteur sd-planche', 'aria-labelledby': 'sd-t-lecteur' },
    h('h2', { id: 'sd-t-lecteur' }, 'Lecteur'),
    h('div', { class: 'sd-lecteur-rang' }, btnLecture, etatLecteur),
    h('div', { class: 'sd-champ' }, h('label', { for: 'sd-vol-general' }, 'Volume général'), volGeneral),
    h('div', { class: 'sd-champ' }, h('label', { for: 'sd-minuterie' }, 'Arrêt automatique'), selMinuterie));
  function majLecteur() {
    if (detruite) return;
    const pause = melangeur.enPause(), act = melangeur.actifs(), joue = moteur.joue();
    racine.dataset.sons = String(melangeur.enLecture() + (joue ? 1 : 0));
    racine.dataset.boucle = joue ? '1' : '0';
    racine.classList.toggle('sd-pluie-on', melangeur.actif('pluie') && !pause);
    racine.classList.toggle('sd-joue', melangeur.enLecture() > 0 || joue);
    btnLecture.disabled = act.length === 0 && !joue && !pause;
    btnLecture.textContent = pause ? 'Reprendre' : 'Tout mettre en pause';
    btnLecture.setAttribute('aria-pressed', String(pause));
    const txt = [act.length ? `${act.length} ambiance${act.length > 1 ? 's' : ''} choisie${act.length > 1 ? 's' : ''}` : 'Aucune ambiance choisie'];
    if (joue) txt.push('boucle en lecture');
    if (pause) txt.push('en pause');
    if (minuterie.active()) txt.push(`arrêt dans ${Math.max(1, Math.ceil(minuterie.reste() / 60000))} min`);
    etatLecteur.textContent = fr(`${txt.join(' · ')}.`);
    for (const b of racine.querySelectorAll('[data-amb]')) b.setAttribute('aria-pressed', String(melangeur.actif(b.dataset.amb)));
    for (const el of racine.querySelectorAll('[data-amb-vol]')) el.closest('li')?.classList.toggle('sd-allumee', melangeur.actif(el.dataset.ambVol));
    btnEcouter.setAttribute('aria-pressed', String(joue)); btnEcouter.textContent = joue ? 'Arrêter la boucle' : 'Écouter la boucle';
    if (!minuterie.active() && selMinuterie.value !== '0') selMinuterie.value = '0';
  }
  function basculerLecture() {
    if (melangeur.enPause()) { melangeur.reprendre(); if (boucleDemandee) lancerBoucle(); annoncer('Lecture reprise.'); }
    else { boucleDemandee = moteur.joue(); melangeur.pause(); moteur.arreter(); annoncer('Tout est en pause.'); }
    majLecteur();
  }
  function arreterTout() { melangeur.arreterTout(); moteur.arreter(); boucleDemandee = false; minuterie.arreter(); majLecteur(); }

  // Ambiances
  const listeAmb = h('ul', { class: 'sd-ambiances' }, ...AMBIANCES.map((a) => h('li', { class: 'sd-amb' },
    h('button', { type: 'button', class: 'sd-amb-bouton', 'aria-pressed': 'false', dataset: { amb: a.id }, on: { click: () => { const on = melangeur.basculer(a.id); annoncer(`${a.titre}${NB}: ${on ? 'allumée' : 'éteinte'}.`); majLecteur(); } } },
      h('span', { class: 'sd-amb-nom' }, a.titre), h('span', { class: 'sd-amb-etat', 'aria-hidden': 'true' })),
    h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: String(melangeur.volumeDe(a.id)), 'aria-label': `Volume : ${a.titre}`, dataset: { ambVol: a.id }, on: { input: (e) => melangeur.volume(a.id, Number(e.target.value)) } }))));
  const ambiances = h('section', { class: 'sd-ambiances-zone sd-planche', 'aria-labelledby': 'sd-t-amb' },
    h('h2', { id: 'sd-t-amb' }, 'Ambiances'),
    h('p', { class: 'sd-aide' }, 'Choisissez-en plusieurs : elles se mélangent, chacune avec son volume.'),
    listeAmb,
    h('details', { class: 'sd-credits' }, h('summary', {}, 'Crédits des sons'),
      h('ul', {}, ...AMBIANCES.map((a) => h('li', {}, `${a.titre}${NB}: ${a.credit}, ${a.licence}. `, h('a', { class: 'lnk', href: a.url, target: '_blank', rel: 'noopener noreferrer' }, 'Source', h('span', { class: 'kds-masque' }, ` de l’ambiance ${a.titre} (nouvel onglet)`)))))));

  // ------------------------------------------------------------------ atelier
  const champNom = h('input', { type: 'text', id: 'sd-nom', maxlength: '60', autocomplete: 'off', value: comp.nom, on: { input: (e) => { comp = { ...comp, nom: e.target.value }; sale = true; majSauvegarde(); } } });
  const selGamme = h('select', { id: 'sd-gamme', on: { change: (e) => { comp = { ...comp, gamme: e.target.value }; sale = true; rendreGrille(); majSauvegarde(); } } }, ...Object.entries(GAMMES).map(([id, g]) => h('option', { value: id }, g.nom)));
  const sortieTempo = h('output', { for: 'sd-tempo', class: 'num' }, String(comp.tempo));
  const champTempo = h('input', { type: 'range', id: 'sd-tempo', min: String(TEMPO.min), max: String(TEMPO.max), step: '1', value: String(comp.tempo), on: { input: (e) => { comp = { ...comp, tempo: Number(e.target.value) }; sortieTempo.textContent = e.target.value; sale = true; majSauvegarde(); } } });
  const champSwing = h('input', { type: 'range', id: 'sd-swing', min: '0', max: String(SWING_MAX), step: '0.02', value: String(comp.swing), on: { input: (e) => { comp = { ...comp, swing: Number(e.target.value) }; sale = true; majSauvegarde(); } } });
  const cochePluie = h('input', { type: 'checkbox', id: 'sd-pluie', on: { change: (e) => { comp = { ...comp, pluie: e.target.checked }; sale = true; majSauvegarde(); } } });
  const champVolume = h('input', { type: 'range', id: 'sd-vol-piste', min: '0', max: '1', step: '0.05', on: { input: (e) => { comp = { ...comp, volumes: { ...comp.volumes, [pisteActive]: Number(e.target.value) } }; sale = true; majSauvegarde(); } } });
  const etiqVolume = h('label', { for: 'sd-vol-piste' }, 'Volume de la piste');
  const onglets = h('div', { class: 'sd-instruments', role: 'group', 'aria-label': 'Instrument' });
  const grille = h('div', { class: 'sd-grille', role: 'group' });
  const btnEcouter = h('button', { type: 'button', class: 'btn btn-secondaire', 'aria-pressed': 'false', on: { click: () => { if (moteur.joue()) { moteur.arreter(); boucleDemandee = false; annoncer('Boucle arrêtée.'); } else lancerBoucle(); majLecteur(); } } }, 'Écouter la boucle');
  const etatSauve = h('p', { class: 'sd-sauve', 'aria-live': 'polite' });
  const btnSauver = h('button', { type: 'button', class: 'btn btn-principal', on: { click: () => enregistrer(false) } }, 'Enregistrer');
  const btnCopie = h('button', { type: 'button', class: 'btn btn-secondaire', on: { click: () => enregistrer(true) } }, 'Enregistrer une copie');

  function lancerBoucle() {
    if (!moteur.lancer()) { annoncer('Le son n’est pas disponible sur ce navigateur.'); return; }
    boucleDemandee = true;
    if (comp.pluie && !melangeur.actif('pluie')) melangeur.basculer('pluie');
    annoncer('Boucle en lecture.');
  }
  function marquerPas(i) {
    for (const c of grille.querySelectorAll('.sd-pas-now')) c.classList.remove('sd-pas-now');
    if (i >= 0) for (const c of grille.querySelectorAll(`[data-pas="${i}"]`)) c.classList.add('sd-pas-now');
    if (i >= 0 && i % 4 === 0) dernierPas = performance.now();
    if (i >= 0 && i % 4 === 0 && !mouvementReduit()) { racine.classList.add('sd-battement'); setTimeout(() => racine.classList.remove('sd-battement'), 380); }
  }
  const nomLigne = (def, l) => { if (!def.melodique) return def.noms[l]; const m = midiDuDegre(comp.gamme, def.base, l); return `${nomNote(m)}${Math.floor(m / 12) - 1}`; };

  function rendreOnglets() {
    onglets.replaceChildren(...PISTES.map((p) => h('button', { type: 'button', class: 'sd-instrument', 'aria-pressed': String(p.id === pisteActive), on: { click: () => { pisteActive = p.id; curseur = [0, 0]; rendreOnglets(); rendreGrille(); } } }, p.nom)));
    champVolume.value = String(comp.volumes[pisteActive]);
    etiqVolume.textContent = fr(`Volume : ${PISTES.find((p) => p.id === pisteActive).nom}`);
  }
  function rendreGrille() {
    const def = PISTES.find((p) => p.id === pisteActive);
    grille.setAttribute('aria-label', fr(`Séquenceur, ${def.nom}${NB}: ${PAS} pas par ligne. Flèches pour se déplacer, Espace pour poser ou retirer une note.`));
    const lignes = [];
    for (let l = def.lignes - 1; l >= 0; l--) { // l'aigu en haut
      const pas = [];
      for (let i = 0; i < PAS; i++) {
        const on = comp.pistes[def.id][l][i] === '1';
        pas.push(h('button', { type: 'button', class: `sd-pas${i % 4 === 0 ? ' sd-temps' : ''}${on ? ' sd-on' : ''}`, 'aria-pressed': String(on), 'aria-label': `${nomLigne(def, l)}, pas ${i + 1}`, tabindex: l === curseur[0] && i === curseur[1] ? '0' : '-1', dataset: { ligne: String(l), pas: String(i) } }));
      }
      lignes.push(h('div', { class: 'sd-ligne' }, h('span', { class: 'sd-nom-ligne', 'aria-hidden': 'true' }, nomLigne(def, l)), h('div', { class: 'sd-pas-rang' }, ...pas)));
    }
    grille.replaceChildren(...lignes);
  }
  grille.addEventListener('click', (e) => {
    const b = e.target.closest('.sd-pas'); if (!b) return;
    const l = Number(b.dataset.ligne), i = Number(b.dataset.pas);
    comp = basculer(comp, pisteActive, l, i); sale = true; curseur = [l, i];
    const on = comp.pistes[pisteActive][l][i] === '1';
    b.classList.toggle('sd-on', on); b.setAttribute('aria-pressed', String(on));
    for (const c of grille.querySelectorAll('.sd-pas[tabindex="0"]')) c.tabIndex = -1;
    b.tabIndex = 0;
    if (on && !moteur.joue()) moteur.apercu(pisteActive, l); // aperçu : l'utilisateur vient de cliquer
    majSauvegarde();
  });
  grille.addEventListener('keydown', (e) => {
    const b = e.target.closest('.sd-pas'); if (!b) return;
    const def = PISTES.find((p) => p.id === pisteActive);
    let l = Number(b.dataset.ligne), i = Number(b.dataset.pas);
    const d = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [1, 0], ArrowDown: [-1, 0] }[e.key];
    if (e.key === 'Home') i = 0; else if (e.key === 'End') i = PAS - 1; else if (d) { l = Math.min(def.lignes - 1, Math.max(0, l + d[0])); i = Math.min(PAS - 1, Math.max(0, i + d[1])); } else return;
    e.preventDefault(); curseur = [l, i];
    const n = grille.querySelector(`[data-ligne="${l}"][data-pas="${i}"]`);
    for (const c of grille.querySelectorAll('.sd-pas[tabindex="0"]')) c.tabIndex = -1;
    if (n) { n.tabIndex = 0; n.focus(); }
  });

  function chargerDansAtelier(c, id, o) {
    comp = normaliser(c); docId = id; obj = o; sale = false; moteur.arreter(); boucleDemandee = false; curseur = [0, 0];
    champNom.value = comp.nom; selGamme.value = comp.gamme; champTempo.value = String(comp.tempo); sortieTempo.textContent = String(comp.tempo); champSwing.value = String(comp.swing); cochePluie.checked = comp.pluie;
    majScene(); rendreOnglets(); rendreGrille(); majSauvegarde(); majLecteur();
  }
  function majSauvegarde() {
    etatSauve.textContent = fr(docId ? (sale ? 'Modifications non enregistrées.' : 'Composition enregistrée.') : (sale || nbNotes(comp) ? 'Pas encore enregistrée.' : 'Boucle vierge.'));
    etatSauve.classList.toggle('sd-sale', sale);
    btnCopie.hidden = !docId;
  }
  /** Avant d'abandonner des modifications : un second clic confirme (sans boîte de dialogue). */
  function gardee(bouton, action) {
    bouton.addEventListener('click', () => {
      if (!sale || bouton.dataset.confirme) { delete bouton.dataset.confirme; if (bouton.dataset.libelle) bouton.textContent = bouton.dataset.libelle; action(); return; }
      bouton.dataset.confirme = '1'; bouton.dataset.libelle = bouton.textContent; bouton.textContent = fr('Abandonner les modifications ?');
      annoncer('Des modifications ne sont pas enregistrées. Cliquez à nouveau pour les abandonner.');
      setTimeout(() => { if (bouton.dataset.confirme) { delete bouton.dataset.confirme; bouton.textContent = bouton.dataset.libelle; } }, 6000);
    });
    return bouton;
  }
  const btnNouvelle = gardee(h('button', { type: 'button', class: 'btn btn-secondaire' }, 'Nouvelle boucle vierge'), () => chargerDansAtelier(vierge(comp.scene), null, null));
  const btnExemple = gardee(h('button', { type: 'button', class: 'btn btn-secondaire' }, 'Partir d’un exemple'), () => chargerDansAtelier(exemple(comp.scene), null, null));
  const btnEffacer = h('button', { type: 'button', class: 'btn btn-secondaire', on: { click: () => { comp = normaliser({ ...comp, pistes: {} }); sale = true; rendreGrille(); majSauvegarde(); annoncer('Toutes les notes sont retirées.'); } } }, 'Tout effacer');

  const atelier = h('section', { class: 'sd-atelier sd-partition', 'aria-labelledby': 'sd-t-atelier' },
    h('h2', { id: 'sd-t-atelier' }, 'Atelier de composition'),
    h('p', { class: 'sd-aide' }, 'Seize pas par ligne, trois instruments synthétisés. Toutes les notes appartiennent à une gamme pentatonique japonaise : on ne peut pas sonner faux.'),
    h('div', { class: 'sd-reglages' },
      h('div', { class: 'sd-champ sd-champ-nom' }, h('label', { for: 'sd-nom' }, 'Nom de la composition'), champNom),
      h('div', { class: 'sd-champ' }, h('label', { for: 'sd-gamme' }, 'Gamme'), selGamme),
      h('div', { class: 'sd-champ' }, h('label', { for: 'sd-tempo' }, 'Tempo (battements par minute)'), h('div', { class: 'sd-rang' }, champTempo, sortieTempo)),
      h('div', { class: 'sd-champ' }, h('label', { for: 'sd-swing' }, 'Balancement'), champSwing),
      h('div', { class: 'sd-champ sd-champ-coche' }, cochePluie, h('label', { for: 'sd-pluie' }, 'Mettre la pluie avec cette boucle'))),
    h('div', { class: 'sd-instr-barre' }, onglets, h('div', { class: 'sd-champ sd-champ-vol' }, etiqVolume, champVolume)),
    grille,
    h('div', { class: 'sd-actions' }, btnEcouter, btnEffacer, btnExemple, btnNouvelle),
    h('div', { class: 'sd-actions sd-enregistrer' }, btnSauver, btnCopie, etatSauve));

  // ------------------------------------------------------------------ compositions enregistrées
  const zoneListe = h('div', { class: 'sd-liste-zone' });
  const zoneCorbeille = h('div', { class: 'sd-liste-zone' });
  const detailsCorbeille = h('details', { class: 'sd-corbeille' }, h('summary', {}, 'Corbeille'), zoneCorbeille);
  const mes = h('section', { class: 'sd-mes sd-planche', 'aria-labelledby': 'sd-t-mes' }, h('h2', { id: 'sd-t-mes' }, 'Mes compositions'), zoneListe, detailsCorbeille);

  async function charger() {
    try {
      [liste, corbeille] = await Promise.all([ctx.docs.lister(TYPE_DOC), ctx.docs.lister(TYPE_DOC, { corbeille: true })]);
      erreurListe = null;
    } catch (e) { erreurListe = e; }
    chargement = false;
    if (!detruite) rendreListe();
  }
  const garde = async (f) => { try { const r = await f(); if (r && r.saved !== undefined) ctx.confirmer(r, 'Enregistré.'); await charger(); return r; } catch (e) { ctx.echec(e); return null; } };

  function ligneComposition(d) {
    const c = normaliser(d.data);
    const enConflit = d.conflits?.length > 0;
    const ouvrir = h('button', { type: 'button', class: 'btn btn-secondaire sd-ouvrir', on: { click: () => chargerDansAtelier(c, d.id, d.obj) } }, 'Ouvrir', h('span', { class: 'kds-masque' }, ` « ${c.nom} »`));
    const renommer = h('button', { type: 'button', class: 'btn btn-discret', on: { click: () => editerNom(li, d, c) } }, 'Renommer', h('span', { class: 'kds-masque' }, ` « ${c.nom} »`));
    const suppr = h('button', { type: 'button', class: 'btn btn-discret', on: { click: async () => { if (docId === d.id) { docId = null; obj = null; majSauvegarde(); } await garde(() => ctx.docs.corbeille(d.id)); annoncer(`« ${c.nom} » est à la corbeille.`); } } }, 'Mettre à la corbeille', h('span', { class: 'kds-masque' }, ` « ${c.nom} »`));
    const li = h('li', { class: `sd-comp${enConflit ? ' sd-conflit' : ''}`, dataset: { id: d.id } },
      h('div', { class: 'sd-comp-tete' }, h('strong', { class: 'sd-comp-nom' }, c.nom), h('span', { class: 'sd-comp-meta' }, `${SCENES[c.scene].nom} · ${GAMMES[c.gamme].nom.split(',')[0]} · ${c.tempo} bpm · ${nbNotes(c)} notes${d.t ? ` · ${date(d.t)}` : ''}`)),
      h('div', { class: 'sd-comp-actions' }, ouvrir, renommer, suppr));
    if (enConflit) li.append(blocConflit(d));
    return li;
  }
  function blocConflit(d) {
    const versions = [{ etiquette: 'Version la plus récente', data: d.data, t: d.t }, ...d.conflits.map((x, i) => ({ etiquette: `Autre version ${i + 1}`, data: x.data, t: x.t }))];
    const choisir = (data, texte) => async () => { await garde(() => ctx.docs.resoudre(d.id, normaliser(data))); annoncer(texte); };
    const fusion = versions.slice(1).reduce((a, v) => fusionner(a, normaliser(v.data)), normaliser(d.data));
    return h('div', { class: 'sd-conflit-bloc', role: 'group', 'aria-label': 'Conflit entre deux versions' },
      h('p', {}, 'Cette composition a été modifiée sur deux appareils. Aucune version n’a été écartée : choisissez ce que vous gardez.'),
      h('ul', {}, ...versions.map((v) => { const c = normaliser(v.data); return h('li', {}, h('span', {}, `${v.etiquette}${NB}: « ${c.nom} », ${c.tempo} bpm, ${nbNotes(c)} notes${v.t ? `, ${date(v.t)}` : ''}. `), h('button', { type: 'button', class: 'btn btn-secondaire', on: { click: choisir(v.data, 'Version gardée.') } }, 'Garder celle-ci', h('span', { class: 'kds-masque' }, ` (${v.etiquette})`))); })),
      h('button', { type: 'button', class: 'btn btn-principal', on: { click: choisir(fusion, 'Versions fusionnées.') } }, `Fusionner${NB}: garder les notes des deux`));
  }
  function editerNom(li, d, c) {
    const champ = h('input', { type: 'text', maxlength: '60', value: c.nom, 'aria-label': 'Nouveau nom de la composition' });
    const non = h('button', { type: 'button', class: 'btn btn-discret' }, 'Annuler');
    const form = h('form', { class: 'sd-renommer' }, champ, h('button', { type: 'submit', class: 'btn btn-principal' }, 'Valider'), non);
    li.querySelector('.sd-comp-tete').replaceWith(form); champ.focus(); champ.select();
    non.addEventListener('click', () => rendreListe());
    form.addEventListener('submit', async (e) => {
      e.preventDefault();
      const nouveau = normaliser({ ...d.data, nom: champ.value });
      await garde(() => ctx.docs.modifier(d.id, nouveau, { depuis: d.obj }));
      if (docId === d.id) { comp = { ...comp, nom: nouveau.nom }; champNom.value = nouveau.nom; }
      annoncer('Composition renommée.');
    });
  }
  function rendreListe() {
    if (chargement) { zoneListe.replaceChildren(h('p', { class: 'chargement', role: 'status' }, 'Chargement de vos compositions…')); return; }
    if (erreurListe) { zoneListe.replaceChildren(h('p', { class: 'sd-erreur', role: 'alert' }, 'Vos compositions n’ont pas pu être lues. Rechargez la page ; rien n’est perdu.')); return; }
    zoneListe.replaceChildren(liste.length ? h('ul', { class: 'sd-comps' }, ...liste.map(ligneComposition)) : h('p', { class: 'sd-vide' }, 'Aucune composition enregistrée pour l’instant. Posez quelques notes, donnez un nom à votre boucle, puis « Enregistrer ».'));
    detailsCorbeille.hidden = corbeille.length === 0;
    zoneCorbeille.replaceChildren(h('ul', { class: 'sd-comps' }, ...corbeille.map((d) => {
      const c = normaliser(d.data ?? {});
      return h('li', { class: 'sd-comp' }, h('div', { class: 'sd-comp-tete' }, h('strong', { class: 'sd-comp-nom' }, c.nom)),
        h('div', { class: 'sd-comp-actions' }, h('button', { type: 'button', class: 'btn btn-secondaire', on: { click: async () => { await garde(() => ctx.docs.restaurer(d.id)); annoncer(`« ${c.nom} » est restaurée.`); } } }, 'Restaurer', h('span', { class: 'kds-masque' }, ` « ${c.nom} »`))));
    })));
  }
  async function enregistrer(copie) {
    const base = normaliser({ ...comp, nom: champNom.value });
    const data = copie ? normaliser({ ...base, nom: `${base.nom} (copie)` }) : base;
    try {
      let r;
      if (docId && !copie) r = await ctx.docs.modifier(docId, data, { depuis: obj });
      else { r = await ctx.docs.creer(TYPE_DOC, data); docId = r.id; }
      obj = r.obj; comp = data; champNom.value = comp.nom; sale = false;
      ctx.confirmer(r, 'Composition enregistrée.'); annoncer(`« ${comp.nom} » est enregistrée.`);
      majSauvegarde(); await charger();
    } catch (e) { ctx.echec(e); }
  }

  // ------------------------------------------------------------------ assemblage
  // Maison lofi en pixel art : moment réel (matin, jour, soir, nuit) accordé au thème affiché, saison des couleurs du site,
  // lanternes au rythme de la boucle.
  const momentScene = () => { const m = momentDe(maintenant()).moment, nuit = document.documentElement.dataset.theme === 'nuit'; return nuit ? (m === 'soir' ? 'soir' : 'nuit') : m === 'nuit' ? 'soir' : m; };
  const saisonScene = () => document.documentElement.dataset.saison || saisonDuMois(new Date(maintenant()).getMonth() + 1);
  const izakaya = creerSceneMaison({ moment: momentScene, saison: saisonScene, pluie: () => racine.classList.contains('sd-pluie-on'), joue: () => racine.dataset.boucle === '1', battement: () => dernierPas, reduit: mouvementReduit });
  const pixel = h('figure', { class: 'sd-izakaya' }, izakaya.element, h('figcaption', {}, 'Une maison de campagne en pixel art, qui suit l’heure (matin, jour, soir, nuit) et la saison des couleurs du site : pétales au printemps, lucioles l’été, feuilles rousses l’automne, neige l’hiver. Les lanternes battent la mesure quand la boucle joue. ', h('a', { class: 'sd-maison', href: '#/maison' }, 'Entrer dans la maison'), ' pour l’habiller, la décorer et y ranger vos souvenirs.'));
  racine.append(hero, pixel, annonce, h('div', { class: 'sd-piece-corps' }, h('div', { class: 'sd-colonne-large' }, atelier, mes), h('div', { class: 'sd-colonne-etroite' }, lecteur, ambiances)));
  selGamme.value = comp.gamme; cochePluie.checked = comp.pluie;
  majScene(); rendreOnglets(); rendreGrille(); majSauvegarde(); majLecteur(); rendreListe();
  charger();

  return {
    titre: 'Salle lofi', element: racine,
    maj() { charger(); },
    fin() { detruite = true; izakaya.arreter(); minuterie.arreter(); moteur.detruire(); melangeur.detruire(); },
  };
}
