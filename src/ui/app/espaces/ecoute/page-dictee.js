// KOTONOHA 2 · espace Écoute, mode « Dictée » : on écoute une réplique et on l'écrit en kana (dictée complète) ou on complète les
// mots à kanji manquants (dictée à trous). La correction est faite caractère par caractère, avec une tolérance sur ce qui n'est
// pas de l'orthographe (voir dictee.js). Aucune information n'est portée par la couleur seule : chaque caractère est annoncé.
import { h, jaFurigana, ja } from '../../dom.js';
import { bouton } from '../../composants-app.js';
import { creerLecteur, choixVitesse, vitesseCourante, etatVoix } from './lecteur.js';
import { comparerDictee, dicteeATrous, verifierTrous } from './dictee.js';
import { repliquesDictee } from './ecoutes.js';
import { noter, idDictee, idTrous } from './commun.js';

const ETIQ = { ok: 'juste', faux: 'faux', manque: 'manquant', 'en-trop': 'en trop' };

/** Rendu d'une comparaison : une suite de caractères marqués (juste / faux / manquant / en trop) et un résumé écrit. */
export function rendreComparaison(res) {
  const liste = h('p', { class: 'ec-comp', lang: 'ja' }, ...res.segments.map((s) => h('span', { class: `ec-c ec-c-${s.etat}`, title: ETIQ[s.etat] }, s.c)));
  const lu = h('span', { class: 'sr-seul' }, res.segments.map((s) => `${s.c} ${ETIQ[s.etat]}${s.saisi ? ` (vous avez écrit ${s.saisi})` : ''}`).join(', ') + '.');
  return { liste, lu };
}

/** @param {{ctx: any, e: any, voix: any}} env */
export function pageDictee({ ctx, e, voix }) {
  const entrees = repliquesDictee(e);
  const trous = e.lignes.map((l, k) => ({ k, ...l, t: dicteeATrous(l.texte) })).filter((l) => l.t);
  const zone = h('div', { class: 'ec-dictee', 'aria-live': 'polite' });
  const lecteur = creerLecteur({ lignes: e.lignes, vitesse: () => vitesseCourante(ctx.journal) });
  const statut = h('p', { class: 'ec-statut', role: 'status', id: 'ec-di-statut' });
  let mode = 'complete', pos = 0, juste = 0, total = 0;

  const ecouter = (k, vitesse) => {
    const v = etatVoix(ctx.journal);
    if (!v.possible) { statut.textContent = v.actif ? 'Dictée indisponible : aucune voix japonaise n’est utilisable ici (voir l’aide plus bas).' : 'La synthèse vocale est désactivée dans les réglages.'; return; }
    statut.textContent = `Lecture de la réplique ${k + 1}.`;
    lecteur.jouer([k]);
    void vitesse;
  };

  const liste = () => (mode === 'complete' ? entrees : trous);

  function choixMode() {
    const g = h('fieldset', { class: 'ec-vitesse ec-mode-di' }, h('legend', {}, 'Type de dictée'));
    for (const [v, nom, n] of [['complete', 'Dictée complète (en kana)', entrees.length], ['trous', 'Dictée à trous', trous.length]]) {
      const input = h('input', { type: 'radio', name: 'ec-di-mode', id: `ec-di-${v}`, value: v, class: 'ec-radio' });
      input.checked = mode === v; input.disabled = n === 0;
      input.addEventListener('change', () => { if (input.checked) { mode = v; pos = 0; juste = 0; total = 0; question(); } });
      g.append(h('label', { class: 'ec-plaque', for: input.id }, input, h('span', {}, `${nom} · ${n}`)));
    }
    return g;
  }

  function question() {
    lecteur.arreter();
    const l = liste();
    if (!l.length) { zone.replaceChildren(h('p', {}, 'Cette écoute n’a pas de réplique utilisable pour ce type de dictée : la lecture en kana de ses phrases n’est pas complète dans le catalogue. Essayez l’autre type, ou une autre écoute.')); return; }
    if (pos >= l.length) { fin(l.length); return; }
    const it = l[pos], k = it.k, debut = performance.now();
    const id = `ec-di-q${pos}`;
    const entete = h('p', { class: 'ex-position' }, `Réplique ${pos + 1} sur ${l.length}`);
    const btnEcouter = h('button', { type: 'button', class: 'btn btn-secondaire', id: `${id}-ecouter` }, 'Écouter la réplique');
    btnEcouter.addEventListener('click', () => ecouter(k));
    const retour = h('div', { class: 'ec-retour', id: `${id}-retour` });
    let champs, lire, verifierBtn, suivante;
    const apresVerif = () => { verifierBtn.hidden = true; suivante.hidden = false; suivante.focus(); };
    if (mode === 'complete') {
      const input = h('input', { type: 'text', id: `${id}-saisie`, class: 'ec-saisie', 'aria-describedby': `${id}-aide` });
      window.KDS.saisieJaponaise(input, () => verifierBtn.click());
      champs = h('div', { class: 'ec-champ' }, h('label', { for: input.id }, 'Écrivez ce que vous entendez, en kana'), input,
        h('p', { class: 'aide-courte', id: `${id}-aide` }, 'Hiragana ou katakana, sans espaces. Les kanji sont acceptés si vous avez un clavier japonais.'));
      lire = () => input.value;
      verifierBtn = bouton('Vérifier', 'btn-principal', async () => {
        const res = comparerDictee(e.lignes[k].texte, input.value);
        if (res.vide) { retour.replaceChildren(h('p', { role: 'alert' }, 'Écrivez d’abord ce que vous avez entendu. Si vous n’avez rien compris, réécoutez la réplique, plus lentement si besoin.')); input.focus(); return; }
        input.disabled = true;
        const ok = await noter(ctx, idDictee(e, k), res.juste, Math.round(performance.now() - debut));
        if (!ok) { input.disabled = false; return; }
        total++; if (res.juste) juste++;
        const { liste: cmp, lu } = rendreComparaison(res);
        retour.replaceChildren(
          h('p', { class: 'ec-verdict', role: 'status' }, res.juste ? 'Juste, bravo.' : res.presque ? `Presque : ${res.distance} caractère${res.distance > 1 ? 's' : ''} d’écart.` : `À reprendre : ${Math.round(res.taux * 100)} % de la phrase est juste.`),
          h('div', { class: 'ec-comparaison' }, h('p', { class: 'aide-courte' }, 'Votre dictée, caractère par caractère (souligné ondulé : faux ; barré : en trop ; pointillé : manquant) :'), cmp, lu),
          h('p', {}, 'Phrase attendue : ', jaFurigana(e.lignes[k].texte, 'span', { class: 'ec-attendue' })));
        apresVerif();
      });
    } else {
      const inputs = [];
      const phrase = h('p', { class: 'ec-trou-phrase', lang: 'ja' });
      it.t.parties.forEach((p) => {
        if (p.trou === undefined) { phrase.append(p.texte); return; }
        const input = h('input', { type: 'text', id: `${id}-t${p.trou}`, class: 'ec-saisie ec-saisie-trou', size: Math.max(4, p.lecture.length + 1), 'aria-label': `Blanc ${p.trou + 1} sur ${it.t.trous.length}, en kana` });
        window.KDS.saisieJaponaise(input, () => verifierBtn.click());
        inputs.push(input); phrase.append(input);
      });
      champs = h('div', { class: 'ec-champ' }, h('p', { class: 'aide-courte' }, 'Écoutez la réplique, puis écrivez en kana la lecture des mots qui manquent.'), phrase);
      lire = () => inputs.map((i) => i.value).join(' ');
      verifierBtn = bouton('Vérifier', 'btn-principal', async () => {
        const saisies = inputs.map((i) => i.value);
        if (saisies.every((s) => !s.trim())) { retour.replaceChildren(h('p', { role: 'alert' }, 'Complétez d’abord au moins un blanc.')); inputs[0].focus(); return; }
        const res = verifierTrous(it.t.trous, saisies);
        inputs.forEach((i) => { i.disabled = true; });
        const ok = await noter(ctx, idTrous(e, k), res.juste, Math.round(performance.now() - debut));
        if (!ok) { inputs.forEach((i) => { i.disabled = false; }); return; }
        total++; if (res.juste) juste++;
        retour.replaceChildren(
          h('p', { class: 'ec-verdict', role: 'status' }, res.juste ? 'Tout est juste, bravo.' : `${res.nb} blanc${res.nb > 1 ? 's' : ''} juste${res.nb > 1 ? 's' : ''} sur ${res.ok.length}.`),
          h('ul', { class: 'ec-trou-liste' }, ...it.t.trous.map((t, i) => h('li', {}, `Blanc ${i + 1} : `, ja(t.lecture), ' (', ja(t.base), ') ', h('strong', {}, res.ok[i] ? '— juste' : `— faux (vous avez écrit « ${saisies[i].trim() || 'rien'} »)`)))),
          h('p', {}, 'Phrase entière : ', jaFurigana(e.lignes[k].texte, 'span', { class: 'ec-attendue' })));
        apresVerif();
      });
    }
    suivante = bouton(pos + 1 < l.length ? 'Réplique suivante' : 'Voir le bilan', 'btn-principal', async () => { pos++; question(); (zone.querySelector('input') ?? zone.querySelector('h3'))?.focus?.(); });
    suivante.hidden = true;
    zone.replaceChildren(entete, h('div', { class: 'barre-actions' }, btnEcouter), champs, retour, h('div', { class: 'barre-actions' }, verifierBtn, suivante));
    void lire;
  }

  function fin(n) {
    const t = h('h3', { tabindex: '-1' }, 'Bilan de la dictée');
    zone.replaceChildren(t,
      h('p', { class: 'ex-score' }, `${juste} réplique${juste > 1 ? 's' : ''} juste${juste > 1 ? 's' : ''} sur ${n}.`),
      h('p', { class: 'aide-courte' }, 'Vos réponses sont enregistrées dans le journal. Une phrase manquée n’est pas une faute grave : réécoutez-la, puis recommencez.'),
      h('div', { class: 'barre-actions' }, bouton('Recommencer', 'btn-principal', async () => { pos = 0; juste = 0; total = 0; question(); }),
        h('a', { class: 'btn btn-secondaire', href: `#/ecoute/${e.id}/comprendre` }, 'Passer aux questions')));
    t.focus();
  }

  question();
  const entete = h('section', { class: 'ec-poste', 'aria-labelledby': 'ec-di-t' },
    h('h2', { id: 'ec-di-t' }, 'Dictée'),
    h('p', { class: 'chapeau' }, 'Écoutez une réplique autant de fois que nécessaire, puis écrivez-la. La correction est tolérante sur la ponctuation, les espaces et le choix hiragana ou katakana ; elle est exacte sur les sons.'),
    h('div', { class: 'ec-poste-corps' }, choixVitesse(ctx, 'ec-div'), choixMode(), statut, voix.element));
  return { noeuds: [entete, h('section', { class: 'carte ec-carte-di', 'aria-label': 'Exercice de dictée' }, zone)], fin: () => lecteur.arreter(), maj: () => {} };
}
