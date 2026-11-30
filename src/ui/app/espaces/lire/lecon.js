// KOTONOHA 2 · espace Lire : un texte du parcours (lecture d'une leçon du catalogue), avec ses questions, ses observations et ses mots.
import { h, jaFurigana, brut, NB } from '../../dom.js';
import { caseACocher, bouton, lien } from '../../composants-app.js';
import { etiquetteLecon } from '../../routeur.js';
import { sansFurigana } from '../../../../core/catalogue.js';
import { enregistrerReponse } from '../../../../app/reponses.js';
import { marquerEtude } from '../../../../app/etude.js';
import { sectionEtudiee } from '../../../../core/parcours.js';
import { lecteur } from './lecteur.js';
import { gestionMots } from './mots.js';
import { NOTES_MAX } from './logique.js';

const introuvable = () => ({ titre: 'Texte introuvable · Lire', element: h('div', { class: 'vue vue-lire' },
  h('h1', { tabindex: '-1' }, 'Texte introuvable'), h('p', {}, 'Ce texte du parcours n’existe pas.'), lien('#/lire', '← Retour à Lire')) });

export function vueLecon(ctx, seg) {
  const n = /^[1-9]\d{0,2}$/.test(seg ?? '') ? Number(seg) : null;
  const l = n ? ctx.cat.lecon(n) : null;
  if (!l?.lecture) return introuvable();
  const t = l.lecture, id = `lire-l${n}`, loc = t.loc;
  const mots = gestionMots(ctx, () => ({ sorte: 'lecon', ref: loc, titre: sansFurigana(t.title) }));
  const lec = lecteur(ctx, { paras: t.paras, id, retenus: mots.retenus, retenir: async (e, phrase) => { const r = await mots.retenir(e, phrase); majMots(); return r; } });

  // ——— Questions de compréhension ———
  const qs = t.qs ?? [];
  const questions = qs.map((q, i) => {
    const nom = `${id}-q${i}`;
    const radios = q.o.map((o, k) => {
      const input = h('input', { type: 'radio', class: 'chk-input', name: nom, value: String(k), id: `${nom}-o${k}` });
      return { input, label: h('label', { class: 'chk chk-radio lire-option', for: `${nom}-o${k}` }, input, h('span', { class: 'chk-boite', 'aria-hidden': 'true' }), jaFurigana(o, 'span')) };
    });
    const retour = h('div', { class: 'lire-retour', role: 'status', id: `${nom}-retour` });
    const fs = h('fieldset', { class: 'chk-groupe lire-question' }, h('legend', { class: 'question' }, `Question ${i + 1} sur ${qs.length}${NB}: `, jaFurigana(q.q, 'span')), ...radios.map((r) => r.label), retour);
    const verifier = bouton('Vérifier', 'btn-secondaire', async () => {
      const c = radios.find((r) => r.input.checked);
      if (!c) { retour.replaceChildren(h('p', { class: 'fld-erreur' }, h('span', { class: 'fld-erreur-icone', 'aria-hidden': 'true' }, '✗'), h('span', {}, 'Choisissez une réponse avant de vérifier.'))); return; }
      const ok = Number(c.input.value) === q.a;
      radios.forEach((r) => { r.input.disabled = true; });
      verifier.hidden = true; refaire.hidden = false;
      retour.replaceChildren(h('p', { class: ok ? 'lire-juste' : 'lire-faux' }, h('strong', {}, ok ? 'Bonne réponse.' : 'Pas tout à fait.'), ok ? '' : [' La réponse attendue : ', jaFurigana(q.o[q.a], 'span'), '.']), q.w ? h('p', { class: 'aide-courte' }, q.w) : null);
      try { const r = await enregistrerReponse(ctx.journal, { id: `lire:l${n}:q${i + 1}`, source: 'lecture' }, { ok, ctx: 'pratique' }); if (!r.saved) ctx.confirmer(r, ''); } catch (e) { ctx.echec(e); }
    });
    const refaire = bouton('Réessayer', 'btn-discret', () => { radios.forEach((r) => { r.input.disabled = false; r.input.checked = false; }); retour.replaceChildren(); verifier.hidden = false; refaire.hidden = true; radios[0].input.focus(); });
    refaire.hidden = true;
    return h('div', { class: 'lire-question-bloc' }, fs, h('div', { class: 'barre-actions' }, verifier, refaire));
  });

  // ——— Lu / observations / mots ———
  const lu = caseACocher(`${id}-lu`, 'J’ai lu ce texte (marque la section « Lecture » de la leçon)', sectionEtudiee(ctx.prefs(), n, 'reading'), async (on, input) => {
    try { const r = await marquerEtude(ctx.journal, n, 'reading', on); ctx.confirmer(r, on ? 'Section « Lecture » marquée comme étudiée.' : 'Marque « Lecture » retirée.'); } catch (e) { ctx.echec(e); input.checked = !on; }
  });
  const zoneObs = h('textarea', { id: `${id}-obs`, class: 'fld-input', rows: '4', maxlength: String(NOTES_MAX) });
  const msgObs = h('p', { class: 'aide-courte', role: 'status', id: `${id}-obs-retour` });
  let noteObs = null;
  const chargerObs = async () => {
    const liste = await ctx.docs.lister('note');
    noteObs = liste.find((d) => d.data?.genre === 'observation-lecture' && d.data.source?.ref === loc) ?? null;
    if (noteObs && document.activeElement !== zoneObs && !zoneObs.value) zoneObs.value = noteObs.data.texte ?? '';
  };
  const enregistrerObs = bouton('Enregistrer mes observations', 'btn-secondaire', async () => {
    const texte = zoneObs.value.trim();
    if (!texte) { msgObs.textContent = 'Écrivez d’abord une observation.'; return; }
    try {
      const data = { genre: 'observation-lecture', titre: `Observations : ${sansFurigana(t.title)}`, texte, source: { sorte: 'lecon', ref: loc, titre: sansFurigana(t.title) } };
      const r = noteObs ? await ctx.docs.modifier(noteObs.id, data, { depuis: noteObs.obj }) : await ctx.docs.creer('note', data);
      ctx.confirmer(r, 'Observations enregistrées.'); msgObs.textContent = 'Enregistré.';
      await chargerObs();
    } catch (e) { if (e.code === 'trop-long') msgObs.textContent = 'Ces observations sont trop longues.'; else ctx.echec(e); }
  });
  const listeMots = h('ul', { class: 'lire-mots-liste', id: `${id}-mots` });
  const vide = h('p', { class: 'aide-courte', id: `${id}-mots-vide` }, 'Aucun mot retenu pour ce texte. Activez le dictionnaire, touchez un mot, puis « Retenir ce sens ».');
  const majMots = () => {
    const l2 = mots.duTexte(loc);
    listeMots.replaceChildren(...l2.map((d) => h('li', {}, h('span', { lang: 'ja', class: 'lire-mot' }, brut(d.data.mot)), ' ', d.data.lecture ? h('span', { lang: 'ja', class: 'aide-courte' }, brut(`【${d.data.lecture}】`)) : null, ' ', h('span', d.data.langue === 'en' ? { lang: 'en' } : {}, brut(d.data.sens)))));
    vide.hidden = l2.length > 0; lec.majRetenus();
  };
  const maj = async () => { await mots.charger(); majMots(); await chargerObs(); };
  maj().catch((e) => ctx.echec(e));

  const meta = `${t.type ? `${sansFurigana(t.type)} · ` : ''}${l.niveau} · leçon ${etiquetteLecon(n)}${qs.length ? ` · ${qs.length} question${qs.length > 1 ? 's' : ''}` : ''}`;
  const element = h('div', { class: 'vue vue-lire lire-page-lecon' },
    h('p', { class: 'fil' }, lien('#/lire', '← Retour à Lire')),
    h('div', { class: 'lire-tete' }, h('p', { class: 'lire-meta' }, meta), h('h1', { tabindex: '-1', lang: 'ja' }, jaFurigana(t.title, 'span'))),
    lec.element,
    qs.length ? h('section', { class: 'lire-bloc', 'aria-labelledby': `${id}-qt` }, h('h2', { id: `${id}-qt` }, 'Comprendre'), h('p', { class: 'aide-courte' }, 'Vos réponses sont enregistrées dans votre journal personnel.'), ...questions) : null,
    h('section', { class: 'lire-bloc', 'aria-labelledby': `${id}-ot` }, h('h2', { id: `${id}-ot` }, 'Mes observations de lecture'),
      h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: `${id}-obs` }, 'Ce que j’ai remarqué (tournures, mots, questions à reprendre)'), zoneObs),
      h('div', { class: 'barre-actions' }, enregistrerObs), msgObs),
    h('section', { class: 'lire-bloc', 'aria-labelledby': `${id}-mt` }, h('h2', { id: `${id}-mt` }, 'Mots retenus de ce texte'), vide, listeMots),
    h('div', { class: 'lire-bloc lire-actions' }, lu.element, h('a', { class: 'btn btn-secondaire', href: `#/lecon/${n}` }, 'Ouvrir la leçon')));
  return { titre: `${sansFurigana(t.title)} · Lire`, element, fin: lec.fin, maj: () => { maj().catch(() => {}); } };
}
