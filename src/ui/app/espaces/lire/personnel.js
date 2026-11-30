// KOTONOHA 2 · espace Lire : les textes de l'apprenant (documents `texte`). Ajout, lecture, modification, corbeille, restauration,
// analyse avec le dictionnaire, et gestion visible d'un conflit (deux appareils ont modifié le même texte hors ligne : les deux
// versions sont montrées, rien n'est écrasé).
import { h, brut, NB, fr, jaFurigana } from '../../dom.js';
import { bouton, lien, note } from '../../composants-app.js';
import { chargerDico } from '../../lecture-dico.js';
import { lecteur } from './lecteur.js';
import { gestionMots } from './mots.js';
import { analyserTexte } from './analyse.js';
import { GUIDE } from './donnees.js';
import { validerTexte, statistiques, paragraphes, segmentDeDoc, docDeSegment, dateFr, versionsEnConflit, fusionnerNotes, urlSure, TITRE_MAX, SOURCE_MAX, TEXTE_MAX, NOTES_MAX, RESUME_MAX, URL_MAX } from './logique.js';

const quand = (t) => { try { return new Date(t).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }); } catch { return ''; } };
const adresseTexte = (id) => `#/lire/texte/${segmentDeDoc(id)}`;
const mentionPrivee = () => h('p', { class: 'aide-courte lire-prive' }, 'Vos textes restent privés : ils sont gardés dans votre journal personnel (sauvegardés avec vos données, jamais publiés ni partagés). KOTONOHA ne récupère aucun article en ligne : vous collez ici l’extrait que vous lisez, et vous restez libre de respecter les droits de son auteur.');

/** Chargement asynchrone d'un document : renvoie le squelette tout de suite, `rendre(doc)` remplit ensuite. */
function chargerDoc(ctx, seg, titre, rendre) {
  const id = docDeSegment(seg);
  const h1 = h('h1', { tabindex: '-1' }, titre);
  const corps = h('div', { class: 'lire-corps' }, h('p', { class: 'chargement', role: 'status' }, h('span', { class: 'chargement-trait', 'aria-hidden': 'true' }), 'Chargement du texte…'));
  const element = h('div', { class: 'vue vue-lire' }, h1, corps);
  const etat = { fin: () => {}, maj: () => {} };
  const lire = async () => (id ? ctx.docs.lire(id) : null);
  lire().then((doc) => {
    if (!doc || doc.type !== 'texte' || !doc.data) { corps.replaceChildren(h('p', {}, doc?.illisible ? 'Ce texte n’a pas pu être lu sur cet appareil.' : 'Ce texte n’existe pas (ou plus).'), lien('#/lire', '← Retour à Lire')); return; }
    Object.assign(etat, rendre(doc, { h1, corps, relire: lire }) ?? {});
  }).catch((e) => { corps.replaceChildren(note({ type: 'erreur', texte: `Le texte n’a pas pu être chargé${NB}: ${e.message}.` })); });
  return { titre: `${titre} · Lire`, element, fin: () => etat.fin(), maj: () => etat.maj() };
}

// ——— Conflit : deux versions, un choix explicite ———
function panneauConflit(ctx, doc, surResolu) {
  const versions = versionsEnConflit(doc);
  const carte = (v, k) => {
    const d = v.data ?? {};
    const apercu = paragraphes(d.texte ?? '').join('\n');
    return h('article', { class: 'lire-version', 'aria-labelledby': `lire-v${k}-t` },
      h('h3', { id: `lire-v${k}-t` }, `Version ${k + 1}${k === 0 ? ' (la plus récente)' : ''}`),
      h('p', { class: 'aide-courte' }, `Enregistrée le ${quand(v.t)}`),
      h('dl', { class: 'lire-version-def' },
        h('dt', {}, 'Titre'), h('dd', { lang: 'ja' }, brut(d.titre ?? '')),
        h('dt', {}, 'Source'), h('dd', {}, d.source ? brut(d.source) : '—'),
        h('dt', {}, 'Date'), h('dd', {}, d.date ? dateFr(d.date) : '—'),
        h('dt', {}, 'Observations'), h('dd', {}, d.notes ? brut(d.notes.slice(0, 200)) : '—')),
      h('details', { class: 'lire-version-texte' }, h('summary', {}, `Texte (${statistiques(d.texte).caracteres} caractères)`), h('p', { lang: 'ja', class: 'lire-version-pre' }, brut(apercu))),
      bouton(`Garder la version ${k + 1}`, 'btn-secondaire', async () => {
        try { const r = await ctx.docs.resoudre(doc.id, d); ctx.confirmer(r, 'Conflit résolu : la version choisie est gardée (l’autre reste dans l’historique).'); surResolu(); } catch (e) { ctx.echec(e); }
      }));
  };
  return h('section', { class: 'lire-conflit', 'aria-labelledby': 'lire-conflit-t' },
    h('h2', { id: 'lire-conflit-t' }, 'Ce texte existe en deux versions'),
    note({ type: 'avertissement', texte: 'Il a été modifié sur deux appareils sans connexion. KOTONOHA n’a rien écrasé : choisissez la version à garder, ou fusionnez-les à la main. L’autre version reste dans l’historique.' }),
    h('div', { class: 'lire-versions' }, ...versions.map(carte)),
    h('div', { class: 'barre-actions' }, h('a', { class: 'btn btn-principal', href: `#/lire/fusion/${segmentDeDoc(doc.id)}` }, 'Fusionner à la main')));
}

// ——— Résultat de l'analyse ———
function rendreAnalyse(a, mots, majMots) {
  const niv = (m) => (m.niveau ? m.niveau : 'hors parcours');
  const tri = [...a.mots].sort((x, y) => (x.niveau ? 1 : 0) - (y.niveau ? 1 : 0));
  const r = mots.retenus();
  const lignes = tri.slice(0, 80).map((m) => {
    const deja = r.has(`${m.forme}|${m.lecture}`);
    const cmd = bouton(deja ? 'Dans mes mots' : 'Retenir', deja ? 'btn-discret' : 'btn-secondaire', async () => {
      const res = await mots.retenir({ mot: m.forme, lecture: m.lecture, sens: m.sens, langue: m.langue }, '');
      if (res === 'ajoute') { cmd.firstChild.textContent = 'Dans mes mots'; cmd.className = 'btn btn-discret'; }
      majMots();
    });
    cmd.append(h('span', { class: 'sr' }, ` : « ${m.forme} »`));
    return h('li', { class: 'lire-analyse-ligne' }, h('span', { class: 'lire-mot', lang: 'ja' }, brut(m.mot)), m.lecture ? h('span', { class: 'aide-courte', lang: 'ja' }, brut(`【${m.lecture}】`)) : null,
      h('span', m.langue === 'en' ? { lang: 'en', class: 'lire-analyse-sens' } : { class: 'lire-analyse-sens' }, brut(m.sens)), h('span', { class: 'etiquette' }, niv(m)), cmd);
  });
  const rep = Object.entries(a.repartition).filter(([, n]) => n > 0).map(([n, k]) => `${k}${NB}${n}`).join(', ');
  return h('div', {},
    h('dl', { class: 'lire-chiffres' },
      h('div', {}, h('dt', {}, 'Niveau estimé (indicatif)'), h('dd', {}, a.estimation)),
      h('div', {}, h('dt', {}, 'Caractères'), h('dd', {}, a.caracteres.toLocaleString('fr-FR'))),
      h('div', {}, h('dt', {}, 'Mots reconnus'), h('dd', {}, String(a.mots.length))),
      h('div', {}, h('dt', {}, 'Kanji différents'), h('dd', {}, String(a.kanji.length)))),
    h('p', { class: 'aide-courte' }, a.mots.length ? `Répartition des mots reconnus${NB}: ${rep || 'aucun mot du parcours'}${a.horsParcours ? `${rep ? ', ' : ''}${a.horsParcours} hors parcours (sens de JMdict, en anglais)` : ''}.` : 'Aucun mot reconnu : le texte est peut-être très court ou écrit autrement.'),
    a.mots.length ? h('h3', {}, 'Vocabulaire repéré') : null,
    a.mots.length ? h('ul', { class: 'lire-analyse-liste' }, ...lignes) : null,
    a.mots.length > 80 ? h('p', { class: 'aide-courte' }, `${a.mots.length - 80} autres mots non affichés.`) : null,
    h('h3', {}, 'Kanji du texte'),
    h('ul', { class: 'lire-kanji' }, ...a.kanji.map((k) => h('li', { class: k.niveau ? 'dans-parcours' : '' }, h('span', { lang: 'ja', class: 'lire-kanji-c' }, brut(k.c)), h('span', { class: 'aide-courte' }, k.niveau ? `${k.niveau}${k.sens ? `${NB}: ${k.sens}` : ''}` : 'hors parcours')))),
    h('p', { class: 'aide-courte' }, 'Sens : leçons de KOTONOHA (français) puis JMdict (anglais), CC BY-SA 4.0. Un mot absent du dictionnaire n’est pas forcément une erreur : nom propre, mot rare, forme conjuguée.'));
}

// ——— Page d'un texte ———
export function vueTexte(ctx, seg) {
  return chargerDoc(ctx, seg, 'Texte', (doc, { h1, corps, relire }) => {
    const id = doc.id, sg = segmentDeDoc(id), pre = `lire-t-${sg.slice(-8)}`;
    let courant = doc;
    const mots = gestionMots(ctx, () => ({ sorte: 'texte', ref: sg, titre: courant.data.titre }));
    h1.lang = 'ja'; h1.textContent = doc.data.titre; document.title = `${doc.data.titre} · Lire · KOTONOHA`;
    const lec = lecteur(ctx, { paras: paragraphes(doc.data.texte), id: pre, retenus: mots.retenus, retenir: async (e, p) => { const r = await mots.retenir(e, p); majMots(); return r; } });
    const zoneConflit = h('div', { class: 'lire-zone-conflit' });
    const conflitEtat = h('p', { class: 'lire-badge', hidden: true }, 'En conflit : deux versions à départager');
    const majConflit = () => {
      zoneConflit.replaceChildren(courant.conflits.length ? panneauConflit(ctx, courant, async () => { courant = (await relire()) ?? courant; majConflit(); }) : '');
      conflitEtat.hidden = !courant.conflits.length;
    };
    const st = statistiques(doc.data.texte), lienSource = urlSure(doc.data.url);
    const meta = h('p', { class: 'lire-meta' }, [doc.data.source ? brut(doc.data.source) : 'Source non précisée', doc.data.date ? ` · publié le ${dateFr(doc.data.date)}` : '', ` · ${st.caracteres.toLocaleString('fr-FR')} caractères · ${st.kanjiDistincts} kanji différents (${Math.round(st.tauxKanji * 100)}${NB}% du texte)`],
      lienSource ? [' · ', h('a', { href: lienSource, target: '_blank', rel: 'noopener noreferrer' }, 'ouvrir la source', h('span', { class: 'sr' }, ' (nouvel onglet)'))] : []);

    const obs = h('textarea', { id: `${pre}-obs`, class: 'fld-input', rows: '5', maxlength: String(NOTES_MAX) });
    obs.value = doc.data.notes ?? '';
    const resume = h('textarea', { id: `${pre}-resume`, class: 'fld-input', rows: '4', maxlength: String(RESUME_MAX) });
    resume.value = doc.data.resume ?? '';
    const msg = h('p', { class: 'aide-courte', role: 'status', id: `${pre}-obs-retour` });
    const enreg = bouton('Enregistrer mon résumé et mes observations', 'btn-secondaire', async () => {
      try {
        const r = await ctx.docs.modifier(id, { ...courant.data, resume: resume.value.trim(), notes: obs.value.trim() }, { depuis: courant.obj });
        ctx.confirmer(r, 'Résumé et observations enregistrés.'); msg.textContent = 'Enregistré.';
        courant = (await relire()) ?? courant; majConflit();
      } catch (e) { if (e.code === 'trop-long') msg.textContent = 'Ces notes sont trop longues pour être enregistrées.'; else ctx.echec(e); }
    });

    // ——— Analyse avec le dictionnaire intégré ———
    const zoneAnalyse = h('div', { class: 'lire-analyse', id: `${pre}-analyse`, tabindex: '-1' });
    const etatAnalyse = h('p', { class: 'aide-courte', role: 'status' });
    const analyser = bouton('Analyser le texte', 'btn-secondaire', async () => {
      etatAnalyse.textContent = 'Chargement du dictionnaire…';
      try {
        const dico = await chargerDico(ctx);
        await mots.charger();
        const a = analyserTexte(dico, courant.data.texte, ctx.cat);
        etatAnalyse.textContent = '';
        zoneAnalyse.replaceChildren(rendreAnalyse(a, mots, majMots));
        zoneAnalyse.focus();
      } catch (e) { etatAnalyse.textContent = `L’analyse n’a pas pu être faite${NB}: ${e.message}.`; }
    });

    const listeMots = h('ul', { class: 'lire-mots-liste' });
    const vide = h('p', { class: 'aide-courte' }, 'Aucun mot retenu pour ce texte. Activez le dictionnaire, touchez un mot, puis « Retenir ce sens ».');
    const majMots = () => {
      const l = mots.duTexte(sg);
      listeMots.replaceChildren(...l.map((d) => h('li', {}, h('span', { lang: 'ja', class: 'lire-mot' }, brut(d.data.mot)), ' ', d.data.lecture ? h('span', { lang: 'ja', class: 'aide-courte' }, brut(`【${d.data.lecture}】`)) : null, ' ', h('span', d.data.langue === 'en' ? { lang: 'en' } : {}, brut(d.data.sens)))));
      vide.hidden = l.length > 0; lec.majRetenus();
    };
    mots.charger().then(majMots).catch((e) => ctx.echec(e));

    const trash = bouton('Mettre à la corbeille', 'btn-discret', async () => {
      try {
        const r = await ctx.docs.corbeille(id);
        if (!r.saved) { ctx.confirmer(r, ''); return; }
        window.KDS.toast(fr('Texte mis à la corbeille.'), { type: 'succes', action: { libelle: 'Annuler', run: async () => { try { await ctx.docs.restaurer(id); location.hash = adresseTexte(id); } catch (e) { ctx.echec(e); } } } });
        location.hash = '#/lire';
      } catch (e) { ctx.echec(e); }
    });
    corps.replaceChildren(
      h('p', { class: 'fil' }, lien('#/lire', '← Retour à Lire')), meta, conflitEtat, zoneConflit,
      doc.corbeille ? note({ type: 'avertissement', texte: 'Ce texte est dans la corbeille.', actions: [{ libelle: 'Restaurer', run: async () => { try { await ctx.docs.restaurer(id); ctx.notifier('Texte restauré.'); location.hash = '#/lire'; } catch (e) { ctx.echec(e); } } }] }) : '',
      lec.element,
      h('section', { class: 'lire-bloc', 'aria-labelledby': `${pre}-at` }, h('h2', { id: `${pre}-at` }, 'Analyser avec le dictionnaire'),
        h('p', { class: 'aide-courte' }, 'Repère les mots et les kanji du texte, leur sens et leur place dans le parcours. L’estimation de niveau est indicative : elle compte les mots reconnus, rien de plus.'),
        h('div', { class: 'barre-actions' }, analyser), etatAnalyse, zoneAnalyse),
      h('section', { class: 'lire-bloc', 'aria-labelledby': `${pre}-gt` }, h('h2', { id: `${pre}-gt` }, 'Comprendre'),
        h('p', { class: 'aide-courte' }, 'Questions-guides à vous poser (KOTONOHA n’invente aucune question sur un texte que vous avez collé) :'),
        h('ul', { class: 'lire-guide' }, ...GUIDE.map(([j, f]) => h('li', {}, jaFurigana(j, 'span'), ' ', h('span', { class: 'aide-courte' }, f)))),
        h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: `${pre}-resume` }, 'Mon résumé (en français ou en japonais)'), resume),
        h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: `${pre}-obs` }, 'Mes observations de lecture (tournures, mots, questions à reprendre)'), obs),
        h('div', { class: 'barre-actions' }, enreg), msg),
      h('section', { class: 'lire-bloc', 'aria-labelledby': `${pre}-mt` }, h('h2', { id: `${pre}-mt` }, 'Mots retenus de ce texte'), vide, listeMots),
      h('div', { class: 'lire-bloc lire-actions' }, h('a', { class: 'btn btn-secondaire', href: `#/lire/modifier/${sg}` }, 'Modifier le texte'), trash),
      mentionPrivee());
    majConflit();
    return {
      fin: lec.fin,
      maj: async () => { try { const d = await relire(); if (d && d.type === 'texte') { courant = d; majConflit(); } await mots.charger(); majMots(); } catch { /* la vue se met à jour au prochain changement */ } },
    };
  });
}

// ——— Formulaire : ajout, modification, fusion ———
function champ(id, libelle, controle, aide) {
  return h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: id }, libelle), controle, aide ? h('p', { class: 'fld-aide', id: `${id}-aide` }, aide) : null);
}
function formulaire(ctx, { doc = null, autre = null, titreH1, valider: enregistrer }) {
  const v = doc?.data ?? {};
  const ctrl = {
    titre: h('input', { id: 'lire-f-titre', class: 'fld-input', type: 'text', maxlength: String(TITRE_MAX + 20), required: true, autocomplete: 'off', lang: 'ja' }),
    source: h('input', { id: 'lire-f-source', class: 'fld-input', type: 'text', maxlength: String(SOURCE_MAX + 20), autocomplete: 'off' }),
    date: h('input', { id: 'lire-f-date', class: 'fld-input', type: 'date' }),
    url: h('input', { id: 'lire-f-url', class: 'fld-input', type: 'url', maxlength: String(URL_MAX + 100), autocomplete: 'off', placeholder: 'https://…' }),
    texte: h('textarea', { id: 'lire-f-texte', class: 'fld-input lire-saisie', rows: '12', lang: 'ja', spellcheck: 'false', required: true }),
    notes: h('textarea', { id: 'lire-f-notes', class: 'fld-input', rows: '4', maxlength: String(NOTES_MAX + 200) }),
  };
  ctrl.titre.value = v.titre ?? ''; ctrl.source.value = v.source ?? ''; ctrl.date.value = v.date ?? ''; ctrl.url.value = v.url ?? ''; ctrl.texte.value = v.texte ?? ''; ctrl.notes.value = v.notes ?? '';
  const compteur = h('p', { class: 'fld-aide', id: 'lire-f-compteur', 'aria-live': 'polite' });
  const maj = () => { const n = [...ctrl.texte.value.replace(/\s/g, '')].length; compteur.textContent = `${n.toLocaleString('fr-FR')} caractères (au plus ${TEXTE_MAX.toLocaleString('fr-FR')}).`; };
  ctrl.texte.addEventListener('input', maj); maj();
  const retour = h('p', { class: 'aide-courte', role: 'status', id: 'lire-f-retour' });
  const form = h('form', { class: 'lire-formulaire', novalidate: true, 'aria-labelledby': 'lire-f-h1' },
    champ('lire-f-titre', 'Titre', ctrl.titre, 'Pour retrouver ce texte dans votre liste.'),
    h('div', { class: 'lire-f-rangee' }, champ('lire-f-source', 'Source (facultatif)', ctrl.source, 'Un journal, un livre, un site, un message…'), champ('lire-f-date', 'Date de publication (facultatif)', ctrl.date)),
    champ('lire-f-url', 'Adresse de la source (facultatif)', ctrl.url, 'Seulement un lien pour y retourner : KOTONOHA ne télécharge rien depuis cette adresse.'),
    champ('lire-f-texte', 'Texte japonais', ctrl.texte, 'Collez l’extrait que vous lisez. Les paragraphes sont séparés par un retour à la ligne.'), compteur,
    doc ? champ('lire-f-notes', 'Mes observations (facultatif)', ctrl.notes) : null,
    h('div', { class: 'barre-actions' }, h('button', { type: 'submit', class: 'btn btn-principal', id: 'lire-f-ok' }, doc ? 'Enregistrer les modifications' : 'Enregistrer le texte'), h('a', { class: 'btn btn-secondaire', href: doc ? adresseTexte(doc.id) : '#/lire' }, 'Annuler')), retour);
  form.addEventListener('submit', async (ev) => {
    ev.preventDefault();
    const res = validerTexte({ titre: ctrl.titre.value, source: ctrl.source.value, date: ctrl.date.value, url: ctrl.url.value, texte: ctrl.texte.value, notes: doc ? ctrl.notes.value : '' });
    const ordre = ['titre', 'texte', 'source', 'url', 'date', 'notes'];
    for (const k of ordre) window.KDS.erreurChamp(ctrl[k], res.ok ? '' : (res.erreurs[k] ?? ''));
    if (!res.ok) { const k = ordre.find((c) => res.erreurs[c]); retour.textContent = 'Le formulaire contient des erreurs : corrigez les champs signalés.'; ctrl[k].focus(); return; }
    retour.textContent = '';
    const ok = form.querySelector('#lire-f-ok'); ok.setAttribute('aria-disabled', 'true');
    try { await enregistrer(res.data); } catch (e) {
      if (e.code === 'trop-long') window.KDS.erreurChamp(ctrl.texte, 'Ce texte est trop long pour être enregistré : collez-en un extrait plus court.'); else ctx.echec(e);
    } finally { ok.removeAttribute('aria-disabled'); }
  });
  return h('div', { class: 'vue vue-lire' }, h('p', { class: 'fil' }, lien(doc ? adresseTexte(doc.id) : '#/lire', doc ? '← Retour au texte' : '← Retour à Lire')),
    h('h1', { tabindex: '-1', id: 'lire-f-h1' }, titreH1),
    autre ? h('section', { class: 'lire-bloc lire-autre' }, h('h2', {}, 'L’autre version, pour comparer'), h('p', { class: 'aide-courte' }, `Enregistrée le ${quand(autre.t)}. Copiez ce qui vous intéresse dans le formulaire.`), h('p', { class: 'lire-version-pre', lang: 'ja' }, brut(autre.data.texte ?? '')), autre.data.notes ? h('p', { class: 'aide-courte' }, `Observations de cette version${NB}: ${autre.data.notes}`) : null) : null,
    h('div', { class: 'lire-bloc' }, form), mentionPrivee());
}

export function vueNouveau(ctx) {
  const el = formulaire(ctx, { titreH1: 'Ajouter un texte', valider: async (data) => {
    const r = await ctx.docs.creer('texte', data);
    ctx.confirmer(r, 'Texte enregistré.');
    location.hash = adresseTexte(r.id);
  } });
  return { titre: 'Ajouter un texte · Lire', element: el };
}

function vueFormModifier(ctx, seg, fusion) {
  const id = docDeSegment(seg);
  const element = h('div', { class: 'vue vue-lire' }, h('h1', { tabindex: '-1' }, fusion ? 'Fusionner deux versions' : 'Modifier le texte'), h('p', { class: 'chargement', role: 'status' }, 'Chargement du texte…'));
  (id ? ctx.docs.lire(id) : Promise.resolve(null)).then((doc) => {
    if (!doc || doc.type !== 'texte' || !doc.data) { element.replaceChildren(h('h1', { tabindex: '-1' }, 'Texte introuvable'), h('p', {}, 'Ce texte n’existe pas (ou plus).'), lien('#/lire', '← Retour à Lire')); return; }
    let contenu;
    if (fusion) {
      if (!doc.conflits.length) { location.hash = adresseTexte(doc.id); return; }
      const [a, b] = versionsEnConflit(doc);
      const base = { ...doc, data: { ...a.data, notes: fusionnerNotes(a.data.notes, b.data.notes) } };
      contenu = formulaire(ctx, { doc: base, autre: b, titreH1: 'Fusionner deux versions', valider: async (data) => {
        const r = await ctx.docs.resoudre(doc.id, { ...a.data, ...data });
        ctx.confirmer(r, 'Versions fusionnées : le conflit est résolu.');
        location.hash = adresseTexte(doc.id);
      } });
    } else {
      // La modification part de la version affichée : si une autre apparaît entre-temps, elle est enregistrée à côté (conflit), jamais écrasée.
      contenu = formulaire(ctx, { doc, titreH1: 'Modifier le texte', valider: async (data) => {
        const r = await ctx.docs.modifier(doc.id, { ...doc.data, ...data }, { depuis: doc.obj });
        ctx.confirmer(r, 'Modifications enregistrées.');
        location.hash = adresseTexte(doc.id);
      } });
    }
    element.replaceChildren(...contenu.childNodes);
    element.querySelector('h1')?.focus?.();
  }).catch((e) => element.replaceChildren(h('h1', { tabindex: '-1' }, 'Chargement impossible'), note({ type: 'erreur', texte: `Le texte n’a pas pu être chargé${NB}: ${e.message}.` })));
  return { titre: `${fusion ? 'Fusionner' : 'Modifier'} · Lire`, element };
}
export const vueModifier = (ctx, seg) => vueFormModifier(ctx, seg, false);
export const vueFusion = (ctx, seg) => vueFormModifier(ctx, seg, true);

// ——— Corbeille ———
export function vueCorbeille(ctx) {
  const liste = h('ul', { class: 'lire-feuillets lire-corbeille' });
  const etat = h('p', { class: 'chargement', role: 'status' }, 'Chargement…');
  const charger = async () => {
    const docs = (await ctx.docs.lister('texte', { corbeille: true }));
    etat.textContent = docs.length ? '' : 'La corbeille est vide.';
    liste.replaceChildren(...docs.map((d) => h('li', { class: 'lire-feuillet' },
      h('span', { class: 'lire-feuillet-titre', lang: 'ja' }, brut(d.data.titre)),
      h('span', { class: 'lire-meta' }, `${d.data.source || 'Source non précisée'} · ${statistiques(d.data.texte).caracteres.toLocaleString('fr-FR')} caractères`),
      bouton('Restaurer', 'btn-secondaire', async () => {
        try { await ctx.docs.restaurer(d.id); ctx.notifier(`« ${d.data.titre} » restauré.`); await charger(); } catch (e) { ctx.echec(e); }
      }))));
  };
  charger().catch((e) => { etat.textContent = `La corbeille n’a pas pu être lue${NB}: ${e.message}.`; });
  return { titre: 'Corbeille · Lire', element: h('div', { class: 'vue vue-lire' }, h('p', { class: 'fil' }, lien('#/lire', '← Retour à Lire')), h('h1', { tabindex: '-1' }, 'Corbeille des textes'),
    h('p', { class: 'chapeau' }, 'Les textes mis à la corbeille y restent tant que vous ne les effacez pas définitivement (page « Effacement »). Vous pouvez les restaurer.'), etat, liste), maj: () => { charger().catch(() => {}); } };
}
