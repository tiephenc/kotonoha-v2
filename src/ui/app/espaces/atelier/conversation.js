// KOTONOHA 2 · atelier : la scène de conversation. Une mise en situation de la V1 (réplique du partenaire, expressions utiles, réponses
// modèles commentées). L'apprenant écrit (ou dicte, si le navigateur sait reconnaître la voix) sa réplique, puis la compare aux
// réponses modèles. Aucune correction par IA : seule la FORME est examinée (registre voulu par la situation). Chaque séance est gardée
// dans un document `production` de genre « conversation » (journal : sauvegardé, exporté, synchronisé).
import { h, brut, NB, fr, jaFurigana } from '../../dom.js';
import { bouton, lien, note } from '../../composants-app.js';
import { lire as lireVoix, voixJaponaise, surVoix, synthese } from '../../voix.js';
import { scenePar, brutJa, compter, noteRegistre, STATUT, TEXTE_MAX } from './logique.js';
import { cloche } from './decor.js';

export const adresseScene = (id) => `#/atelier/scene/${id}`;
const quand = (t) => { try { return new Date(t).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' }); } catch { return ''; } };
/** Reconnaissance vocale du navigateur, si elle existe (souvent envoyée à un service du navigateur : l'interface le dit). */
export const reconnaissance = () => globalThis.SpeechRecognition ?? globalThis.webkitSpeechRecognition ?? null;
/** Texte d'une séance (une ligne par tour) : partenaire puis réponse de l'apprenant. */
export const transcription = (scene, reponses) => scene.turns.map((t, i) => (reponses[i] ? `${brutJa(t.p)}：${brutJa(t.l)}\n→ ${reponses[i]}` : null)).filter(Boolean).join('\n');
export const seancesDe = (docs, id) => docs.filter((d) => d.data?.genre === 'conversation' && d.data?.sujet === id);

export function vueScene(ctx, id) {
  const scene = scenePar(id);
  const h1 = h('h1', { tabindex: '-1' }, scene ? scene.t : 'Situation introuvable');
  if (!scene) return { titre: 'Introuvable · Atelier', element: h('div', { class: 'vue vue-atelier' }, h1, h('p', {}, 'Cette situation n’existe pas.'), lien('#/atelier', '← Retour à l’atelier')) };

  let courant = null, i = 0, arret = () => {}, enCours = false, ecoute = null;
  const reponses = [];
  const voixOk = () => !!voixJaponaise();
  const scenario = h('div', { class: 'scene-dialogue', 'aria-live': 'polite' });
  const bandeVoix = h('p', { class: 'aide-courte scene-voix', role: 'status' });
  const majVoix = () => {
    bandeVoix.textContent = !synthese() ? 'La lecture à voix haute n’est pas disponible dans ce navigateur.' : voixOk() ? '' : 'Aucune voix japonaise n’est installée sur cet appareil : la lecture à voix haute est indisponible.';
    element.querySelectorAll('.scene-ecouter').forEach((b) => { b.disabled = !voixOk(); });
  };
  const stop = surVoix(majVoix);
  const dire = (texte, btn) => {
    arret(); if (!voixOk()) { majVoix(); return; }
    btn?.setAttribute('aria-pressed', 'true');
    arret = lireVoix([brutJa(texte)], { fin: () => btn?.setAttribute('aria-pressed', 'false'), erreur: () => { btn?.setAttribute('aria-pressed', 'false'); bandeVoix.textContent = 'La lecture à voix haute a échoué sur cet appareil.'; } });
  };
  const boutonEcouter = (texte) => { const b = h('button', { type: 'button', class: 'btn btn-discret scene-ecouter', 'aria-pressed': 'false' }, 'Écouter'); b.disabled = !voixOk(); b.addEventListener('click', () => dire(texte, b)); return b; };

  // ——— Enregistrement de la séance ———
  const statut = h('p', { class: 'aide-courte', role: 'status' });
  const sauver = async (etat) => {
    if (enCours || !reponses.some(Boolean)) return;
    enCours = true;
    try {
      const texte = transcription(scene, reponses).slice(0, TEXTE_MAX);
      const data = { genre: 'conversation', sujet: scene.id, titre: scene.t, niveau: scene.lv, texte, longueur: compter(texte), reponses: scene.turns.map((_, k) => reponses[k] ?? ''), etat };
      const r = courant ? await ctx.docs.modifier(courant.id, data, { depuis: courant.obj }) : await ctx.docs.creer('production', data);
      courant = await ctx.docs.lire(r.id);
      statut.textContent = r.saved ? `Séance enregistrée à ${new Date(ctx.maintenant()).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}.` : 'Séance gardée en attente d’enregistrement sur cet appareil.';
      majSeances().catch(() => {});
    } catch (e) { if (e.code === 'blocked' || e.code === 'read-only') statut.textContent = 'Pas encore enregistrée : des actions précédentes sont en attente.'; else ctx.echec(e); } finally { enCours = false; }
  };

  // ——— Tours ———
  const bulleMoi = (k) => (reponses[k] ? h('div', { class: 'scene-bulle scene-moi' }, h('p', { class: 'scene-nom' }, 'Vous'), h('p', { class: 'scene-phrase', lang: 'ja' }, brut(reponses[k]))) : null);
  const bulle = (p, l) => h('div', { class: 'scene-bulle scene-autre' }, h('p', { class: 'scene-nom' }, jaFurigana(p, 'span')), jaFurigana(l, 'p', { class: 'scene-phrase' }));
  const rendreTour = () => {
    arret(); ecoute?.stop?.();
    const t = scene.turns[i], n = scene.turns.length;
    const histo = scene.turns.slice(0, i).map((tt, k) => [bulle(tt.p, tt.l), bulleMoi(k)]);
    const champ = h('textarea', { id: 'scene-reponse', class: 'fld-input scene-champ', rows: '3', lang: 'ja', spellcheck: 'false', maxlength: '400' });
    const retour = h('div', { class: 'scene-retour', 'aria-live': 'polite', tabindex: '-1' });
    const msg = h('p', { class: 'aide-courte', role: 'status' });
    let comparer, passer;
    const montrer = (v) => {
      reponses[i] = v; ecoute?.stop?.(); champ.readOnly = true; comparer.disabled = true; passer.disabled = true;
      const rm = v ? noteRegistre(v, scene) : null;
      retour.replaceChildren(
        v ? h('p', { class: 'scene-vous' }, 'Votre réplique : ', h('span', { lang: 'ja' }, brut(v)), ` (${compter(v)} caractères)`) : h('p', { class: 'aide-courte' }, 'Réplique passée.'),
        ...(rm ? [note({ type: 'info', texte: rm })] : []),
        h('p', { class: 'aide-courte' }, 'Comparez avec ces réponses : « Naturel », « Possible, mais… » ou « À revoir ». Il n’y a pas une seule bonne phrase : la vôtre peut être juste sans figurer ici.'),
        h('ul', { class: 'scene-modeles' }, ...t.o.map(([jp, st, ex]) => h('li', { class: `scene-modele sm-${st}` },
          h('span', { class: 'scene-statut' }, h('span', { 'aria-hidden': 'true' }, st === 'ok' ? '✓ ' : st === 'mid' ? '≈ ' : '! '), STATUT[st][0]),
          jaFurigana(jp, 'p', { class: 'scene-phrase' }), h('p', { class: 'aide-courte' }, ex), boutonEcouter(jp)))),
        h('div', { class: 'barre-actions' }, i + 1 < n
          ? bouton('Réplique suivante', 'btn-principal', () => { i++; rendreTour(); })
          : bouton('Terminer la scène', 'btn-principal', async () => { await sauver('termine'); i = n; rendreFin(); })));
      retour.focus();
      sauver(i + 1 < n ? 'brouillon' : 'termine');
    };
    comparer = bouton('Comparer avec les réponses modèles', 'btn-principal', () => {
      const v = champ.value.trim();
      if (!v) { msg.textContent = 'Écrivez (ou dictez) votre réplique d’abord, même courte. Vous pouvez aussi passer.'; champ.focus(); return; }
      montrer(v);
    });
    passer = bouton('Passer cette réplique', 'btn-discret', () => montrer(null));
    // dictée (option)
    const R = reconnaissance();
    const dictee = R ? bouton('Dicter ma réplique', 'btn-secondaire', () => {
      if (ecoute) { ecoute.stop(); return; }
      try {
        const rec = new R(); rec.lang = 'ja-JP'; rec.interimResults = false; rec.maxAlternatives = 1;
        rec.onresult = (e) => { champ.value = [...e.results].map((x) => x[0].transcript).join(''); msg.textContent = 'Dictée reçue : relisez-la et corrigez-la au besoin.'; };
        rec.onerror = () => { msg.textContent = 'La reconnaissance vocale n’a pas pu démarrer (micro refusé ou indisponible). Écrivez votre réplique.'; };
        rec.onend = () => { ecoute = null; dictee.textContent = 'Dicter ma réplique'; };
        ecoute = rec; dictee.textContent = 'Arrêter la dictée'; msg.textContent = 'Parlez maintenant…'; rec.start();
      } catch { msg.textContent = 'La reconnaissance vocale n’a pas pu démarrer.'; }
    }) : null;
    scenario.replaceChildren(
      ...histo.flat().filter(Boolean),
      h('div', { class: 'scene-tour' },
        h('p', { class: 'aide-courte' }, `Réplique ${i + 1} sur ${n}`),
        h('div', { class: 'scene-bulle scene-autre scene-actuelle' }, h('p', { class: 'scene-nom' }, jaFurigana(t.p, 'span')), jaFurigana(t.l, 'p', { class: 'scene-phrase' }), boutonEcouter(t.l)),
        h('div', { class: 'fld' }, h('label', { class: 'fld-label', for: 'scene-reponse' }, 'Votre réplique, en japonais'), champ),
        h('div', { class: 'barre-actions' }, comparer, dictee, passer),
        R ? h('p', { class: 'aide-courte' }, 'Dictée : option du navigateur ; selon le navigateur, la voix peut être envoyée à son service de reconnaissance. KOTONOHA, lui, n’envoie rien.')
          : h('p', { class: 'aide-courte' }, 'La reconnaissance vocale n’est pas disponible dans ce navigateur : écrivez votre réplique.'),
        msg, retour));
    majVoix();
  };
  const rendreFin = () => {
    arret();
    const nb = reponses.filter(Boolean).length;
    scenario.replaceChildren(
      ...scene.turns.flatMap((t, k) => [bulle(t.p, t.l), bulleMoi(k)]).filter(Boolean),
      h('section', { class: 'scene-fin', 'aria-labelledby': 'scene-fin-t' }, h('h2', { id: 'scene-fin-t', tabindex: '-1' }, 'Scène terminée'),
        h('p', {}, `Vous avez répondu à ${nb} réplique${nb > 1 ? 's' : ''} sur ${scene.turns.length}. La séance est gardée dans « Mes séances ».`),
        h('div', { class: 'barre-actions' }, bouton('Rejouer la scène', 'btn-secondaire', () => { courant = null; reponses.length = 0; i = 0; rendreTour(); }), lien('#/atelier', 'Retour à l’atelier'))));
    scenario.querySelector('#scene-fin-t')?.focus();
  };
  const lireTout = h('button', { type: 'button', class: 'btn btn-secondaire scene-ecouter' }, 'Écouter la scène entière');
  lireTout.addEventListener('click', () => { arret(); if (!voixOk()) { majVoix(); return; } arret = lireVoix(scene.turns.map((t) => ({ texte: brutJa(t.l), hauteur: 1.1 })), { erreur: () => { bandeVoix.textContent = 'La lecture à voix haute a échoué sur cet appareil.'; } }); });
  lireTout.disabled = !voixOk();

  // ——— Séances précédentes ———
  const seances = h('ul', { class: 'scene-seances' });
  const majSeances = async () => {
    const l = seancesDe(await ctx.docs.lister('production'), scene.id);
    seances.replaceChildren(...(l.length ? l.map((d) => h('li', {}, h('details', {}, h('summary', {}, `${quand(d.t)} · ${d.data.etat === 'termine' ? 'terminée' : 'en cours'}`),
      h('pre', { class: 'scene-transcription', lang: 'ja' }, brut(d.data.texte ?? '')),
      bouton('Mettre à la corbeille', 'btn-discret', async () => {
        try {
          const r = await ctx.docs.corbeille(d.id);
          if (!r.saved) { ctx.confirmer(r, ''); return; }
          window.KDS.toast(fr('Séance mise à la corbeille.'), { type: 'succes', action: { libelle: 'Annuler', run: async () => { try { await ctx.docs.restaurer(d.id); await majSeances(); } catch (e) { ctx.echec(e); } } } });
          await majSeances();
        } catch (e) { ctx.echec(e); }
      })))) : [h('li', { class: 'aide-courte' }, 'Aucune séance enregistrée pour cette situation.')]));
  };
  majSeances().catch(() => {});

  const element = h('div', { class: 'vue vue-atelier atelier-scene' },
    h('p', { class: 'fil' }, lien('#/atelier', '← Retour à l’atelier')),
    h('header', { class: 'scene-entete' }, cloche(), h('div', {}, h1,
      h('p', { class: 'chapeau' }, scene.role),
      h('p', { class: 'aide-courte' }, `${scene.lv} · ${scene.cat} · registre ${scene.reg}`))),
    h('section', { class: 'scene-bloc scene-expr', 'aria-labelledby': 'scene-expr-t' }, h('h2', { id: 'scene-expr-t' }, 'Expressions utiles'),
      h('ul', {}, ...scene.expr.map(([jp, fr_]) => h('li', {}, jaFurigana(jp, 'span', { class: 'scene-expr-jp' }), `${NB}: ${fr_}`)))),
    h('div', { class: 'barre-actions' }, lireTout), bandeVoix,
    h('section', { class: 'scene-scene', 'aria-labelledby': 'scene-dia-t' }, h('h2', { id: 'scene-dia-t', class: 'sr' }, 'La conversation'), scenario),
    statut,
    h('section', { class: 'scene-bloc', 'aria-labelledby': 'scene-seances-t' }, h('h2', { id: 'scene-seances-t' }, 'Mes séances'), seances,
      h('p', { class: 'aide-courte' }, 'Aucun correcteur n’est connecté : la comparaison se fait avec les réponses modèles de KOTONOHA, et vos réponses restent dans votre journal personnel.')));
  rendreTour(); majVoix();
  return { titre: `${scene.t} · Atelier · KOTONOHA`, element, fin: () => { arret(); ecoute?.stop?.(); stop(); }, maj: () => { majSeances().catch(() => {}); } };
}
