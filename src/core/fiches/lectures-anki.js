// KOTONOHA 2 · lectures on et kun des kanji, tirées du CONTENU des paquets Anki importés. Domaine pur, déterministe.
//
// Les paquets n'ont presque jamais de champ « on'yomi » : ils écrivent un mot et sa lecture. Deux écritures sont lues :
//   « 配る (くばる / ハイ) », « 行為 (こうい) » : mot, puis ses lectures entre parenthèses (katakana : lecture on, selon l'usage) ;
//   « 一[ひと]つ », « 話[はなし] » : furigana d'Anki, lecture d'un groupe de kanji suivie de son okurigana.
// Une lecture est attribuée à un kanji seulement quand elle est sûre :
//   - katakana pour un mot d'un seul kanji : lecture on ;
//   - kanji suivi d'okurigana (掲げる → かか-げる) : lecture kun ;
//   - mot de plusieurs kanji : la lecture se découpe kanji par kanji sur les lectures déjà connues (corpus, puis ce qui a été lu),
//     avec au plus un kanji inconnu, et un seul découpage possible ; le kanji inconnu prend la nature (on ou kun) de ses voisins ;
//   - kanji seul sans okurigana : la lecture n'est retenue que si la note donne aussi sa lecture on en katakana (le reste est kun),
//     ou si le corpus connaît déjà cette lecture.
// Rien n'est inventé : une lecture qu'aucune de ces règles n'établit est laissée de côté.

const KANJI = /[㐀-䶿一-鿿々]/u;
const HIRA = /^[ぁ-ゖー]+$/u;
const KATA = /^[ァ-ヺー]+$/u;
const versHira = (s) => String(s).replace(/[ァ-ヶ]/gu, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
const versKata = (s) => String(s).replace(/[ぁ-ゖ]/gu, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
/** Radical d'une lecture kun (« かた-る », « かた.る » → « かた »). */
const radical = (r) => versHira(String(r).split(/[-.]/)[0]);
const DAKUTEN = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
const HANDAKUTEN = { は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ' };
/** Formes d'une lecture dans un mot composé : sonorisation de l'initiale (rendaku), gémination finale (いち → いっ). */
function variantes(h) {
  const out = new Set([h]);
  const debut = [DAKUTEN[h[0]], HANDAKUTEN[h[0]]].filter(Boolean).map((c) => c + h.slice(1));
  for (const x of [h, ...debut]) {
    out.add(x);
    if (x.length > 1 && /[くつちき]$/u.test(x)) out.add(x.slice(0, -1) + 'っ');
  }
  return [...out];
}
/** Liste de lectures (« ニチ・ジツ », tableau) ; ce qui n'est pas du kana (« — » du corpus pour « aucune ») est écarté. */
const decoupe = (s) => (Array.isArray(s) ? s : String(s ?? '').split(/[・,、;；/／]/)).map((t) => String(t).trim()).filter((t) => /^[ぁ-ゖァ-ヺー.-]+$/u.test(t));
/** Okurigana de forme de dictionnaire (verbe en -u, adjectif en -i) : gardée avec la lecture kun ; sinon le radical seul. */
const dictionnaire = (t) => t.length <= 3 && /[うくぐすつぬぶむるい]$/u.test(t) && !/[まてっ]/u.test(t) && !/^[はがをでもとのにへや]/u.test(t) && !(t.length === 3 && t.endsWith('ない'));
/** Verbe sino-japonais (命じる, 信ずる) : la lecture qui précède じる/ずる est une lecture on. */
const SINO = /^(じる|ずる|じます|じて|じた)$/u;
/** Forme d'une lecture on : une syllabe (éventuellement contractée), puis au plus une finale ウ, イ, ン, ツ, キ, ク ou チ. */
const FORME_ON = /^[アイウエオカ-ヂツ-モヤユヨラ-ロワ][ャュョ]?[ウインツキクチ]?$/u;
/** Lecture qui ne peut pas commencer un mot (ン, petite kana, allongement) ou qui commence par p (ぱ…) : jamais une lecture de base. */
const DEBUT_IMPOSSIBLE = /^[んっゃゅょぁぃぅぇぉーぱぴぷぺぽ]/u;
const DEVOISE = Object.fromEntries([...Object.entries(DAKUTEN), ...Object.entries(HANDAKUTEN)].map(([a, b]) => [b, a]));
const FINS = /(する|します|した|して|な|に|の|を|が|は|だ|です|さん)$/u;

/**
 * Lectures déduites des notes Anki.
 * @param {string[][]} notes champs de chaque note (texte brut : sans balises ni médias)
 * @param {(car: string) => ({on?: string|string[], kun?: string|string[]}|null)} connu lectures déjà connues d'un kanji (corpus)
 * @returns {Map<string, {on: string[], kun: string[]}>} lectures trouvées dans les paquets (on en katakana, kun en hiragana)
 */
export function lecturesDepuisAnki(notes, connu = () => null) {
  const appris = new Map();
  const ajoute = (car, genre, lecture, compose = false) => {
    if (!lecture) return;
    const h = versHira(lecture);
    if (DEBUT_IMPOSSIBLE.test(h) || /っ$/u.test(radical(h))) return;
    if (genre === 'on' && !FORME_ON.test(versKata(h))) return;
    if (compose && DEVOISE[h[0]]) return; // tirée d'un composé, initiale sonore : sans doute une sonorisation (rendaku)
    if (compose && genre === 'kun' && radical(h).length < 2) return; // une seule kana tirée d'un composé (一人 → り) : trop incertain
    if (!appris.has(car)) appris.set(car, { on: new Set(), kun: new Set() });
    appris.get(car)[genre].add(genre === 'on' ? versKata(lecture) : versHira(lecture));
  };
  const lecturesDe = (car) => {
    const c = connu(car) || {}, a = appris.get(car);
    return { on: [...decoupe(c.on), ...(a ? a.on : [])].map(versHira), kun: [...decoupe(c.kun), ...(a ? a.kun : [])].map(radical) };
  };

  // Couples (expression, lectures) de toutes les notes.
  const couples = [];
  for (const champs of notes) for (const brut of champs) {
    const v = String(brut ?? '');
    for (const m of v.matchAll(/([^\s()（）[\]]*[㐀-䶿一-鿿々][^\s()（）[\]]*)\s*[(（]([^)）]+)[)）]/gu)) {
      // « A・B (a・b) » : deux mots et leurs lectures, appariés un à un ; « 戻 (もど・る) » : le point marque l'okurigana.
      const exprs = m[1].split(/[・、]/u).filter(Boolean);
      const lectures = m[2].split(/[/／,、;；]/u).map((t) => t.replace(/\s+/g, '')).filter(Boolean)
        .map((t) => (KATA.test(t.replace(/・/g, '')) ? t.replace(/・/g, '').replace(/(スル|ナ|ダ|ニ|ノ)$/u, '') : t));
      if (exprs.length > 1) {
        const parties = lectures.length === 1 ? lectures[0].split('・') : lectures;
        if (parties.length === exprs.length) exprs.forEach((e, i) => { if (HIRA.test(parties[i])) couples.push({ expr: e, lectures: [parties[i]], furigana: false }); });
        continue;
      }
      const unKanji = [...m[1]].filter((c) => KANJI.test(c)).length === 1;
      const propres = lectures.map((t) => t.replace(/・/g, unKanji ? '-' : '')).filter((r) => HIRA.test(r.replace('-', '')) || KATA.test(r));
      if (propres.length) couples.push({ expr: m[1], lectures: propres, furigana: false });
    }
    for (const m of v.matchAll(/(?<![0-9０-９A-Za-zＡ-Ｚａ-ｚ])([㐀-䶿一-鿿々]+)\[([ぁ-ゖァ-ヺー]+)\]([ぁ-ゖ]*)/gu)) couples.push({ expr: m[1] + m[3], lectures: [m[2]], furigana: true, groupe: m[1], suite: m[3] });
  }

  // Découpage d'une lecture sur une suite de jetons (kanji ou kana) ; au plus un kanji libre. Renvoie les découpages trouvés.
  function decouper(jetons, lecture, libre) {
    const sols = [];
    const pas = (i, pos, choix) => {
      if (sols.length > 2) return;
      if (i === jetons.length) { if (pos === lecture.length) sols.push(choix.slice()); return; }
      const j = jetons[i];
      if (!KANJI.test(j)) { const h = versHira(j); if (lecture.startsWith(h, pos)) pas(i + 1, pos + h.length, choix); return; }
      if (j === libre) {
        for (let n = 1; n <= 4 && pos + n <= lecture.length; n++) { choix.push({ car: j, lecture: lecture.slice(pos, pos + n), genre: null }); pas(i + 1, pos + n, choix); choix.pop(); }
        return;
      }
      const l = lecturesDe(j === '々' ? jetons[i - 1] : j);
      for (const genre of ['on', 'kun']) for (const r of new Set(l[genre].flatMap(variantes))) {
        if (r && lecture.startsWith(r, pos)) { choix.push({ car: j, lecture: r, genre }); pas(i + 1, pos + r.length, choix); choix.pop(); }
      }
    };
    pas(0, 0, []);
    return sols;
  }

  function lire({ expr, lectures, furigana, groupe, suite }) {
    const mot = expr.replace(FINS, '');
    const kanjis = [...mot].filter((c) => KANJI.test(c) && c !== '々');
    if (!kanjis.length) return;
    const katakana = lectures.some((r) => KATA.test(r));
    const onsDeLaNote = new Set(lectures.filter((r) => KATA.test(r)).map(versHira));
    if (/[0-9０-９A-Za-z]/u.test(mot)) return;
    for (const brute of lectures) {
      if (!KATA.test(brute) && onsDeLaNote.has(versHira(brute))) continue; // la lecture on, redite en hiragana
      // Un seul kanji : katakana → on ; okurigana → kun ; seul, sans okurigana → kun si la note donne aussi la lecture on.
      if (kanjis.length === 1) {
        const car = kanjis[0], i = [...mot].indexOf(car), apres = [...mot].slice(i + 1).join(''), avant = [...mot].slice(0, i).join('');
        if (KATA.test(brute)) { if (!avant && (!apres || dictionnaire(apres))) ajoute(car, 'on', brute); continue; }
        if (brute.includes('-')) { if (!avant) ajoute(car, 'kun', brute); continue; } // « もど・る » : okurigana marquée par l'auteur
        const r = versHira(brute);

        if (furigana) {
          if (r.length > 4) continue; // trop long pour un seul kanji : la lecture couvre autre chose
          // lecture du seul groupe de kanji : l'okurigana suit le crochet
          const ok = suite && /^[ぁ-ゖ]+$/u.test(suite) ? suite.replace(FINS, '') : '';
          if (ok && SINO.test(ok)) ajoute(car, 'on', r);
          else if (ok && dictionnaire(ok)) ajoute(car, 'kun', `${r}-${ok}`);
          else if (ok) ajoute(car, 'kun', r);
          else if (lecturesDe(car).on.includes(r)) ajoute(car, 'on', r);
          else if (lecturesDe(car).kun.includes(r)) ajoute(car, 'kun', r);
          continue;
        }
        if (avant && !HIRA.test(versHira(avant))) continue;
        if (avant && !r.startsWith(versHira(avant))) continue;
        const sansAvant = avant ? r.slice(versHira(avant).length) : r;
        if (apres) {
          if (!HIRA.test(apres) || !sansAvant.endsWith(apres) || sansAvant.length <= apres.length) continue;
          const rad = sansAvant.slice(0, -apres.length);
          if (SINO.test(apres)) { ajoute(car, 'on', rad); continue; }
          if (rad.length > 4) continue;
          ajoute(car, 'kun', dictionnaire(apres) ? `${rad}-${apres}` : rad);
          continue;
        }
        if (sansAvant.length > 4) continue; // trop long pour un seul kanji
        if (katakana) ajoute(car, 'kun', sansAvant);
        else if (lecturesDe(car).on.includes(sansAvant)) ajoute(car, 'on', sansAvant);
        else if (lecturesDe(car).kun.includes(sansAvant)) ajoute(car, 'kun', sansAvant);
        continue;
      }
      if (KATA.test(brute)) continue;
      // Plusieurs kanji : découpage sûr, au plus un kanji libre (inconnu, ou dont aucune lecture connue ne convient).
      const lecture = versHira(brute);
      // La lecture peut ne couvrir que la fin de l'expression (« 勇敢な行為 (こうい) ») : on essaie l'expression entière, puis
      // chacune de ses fins qui commence par un groupe de kanji ; la première qui se découpe décide.
      const tout = [...(furigana ? groupe : mot)];
      const fenetres = [tout];
      for (let i = 1; i < tout.length; i++) if (KANJI.test(tout[i]) && !KANJI.test(tout[i - 1])) fenetres.push(tout.slice(i));
      for (const jetons of fenetres) {
        const nb = jetons.filter((c) => KANJI.test(c) && c !== '々').length;
        if (nb === 1) {
          // fin d'une phrase d'un seul kanji suivi de son okurigana (« 怒りを抑える (おさえる) » → 抑える)
          const queue = jetons.slice(1).join('');
          if (!KANJI.test(jetons[0]) || !queue || !HIRA.test(queue) || !lecture.endsWith(queue)) continue;
          const rad = lecture.slice(0, -queue.length);
          if (rad.length < 1 || rad.length > 4) continue;
          if (SINO.test(queue)) ajoute(jetons[0], 'on', rad); else ajoute(jetons[0], 'kun', dictionnaire(queue) ? `${rad}-${queue}` : rad);
          break;
        }
        if (nb < 2) continue;
        if (decouper(jetons, lecture, null).length) break; // déjà expliqué par les lectures connues : rien à apprendre
        const trouvees = [];
        for (const libre of new Set(jetons.filter((c) => KANJI.test(c) && c !== '々'))) {
          const sols = decouper(jetons, lecture, libre);
          if (sols.length === 1) trouvees.push(sols[0]);
          else if (sols.length > 1) trouvees.push(null, null); // ambigu
        }
        if (trouvees.length !== 1) continue; // aucun découpage, ou plusieurs kanji possibles : incertain
        const sol = trouvees[0], x = sol.find((c) => c.genre === null), autres = sol.filter((c) => c.genre !== null);
        const k = jetons.indexOf(x.car), suivant = jetons[k + 1];
        if (suivant && !KANJI.test(suivant)) ajoute(x.car, 'kun', x.lecture, true); // suivi de kana : okurigana
        else { const genres = new Set(autres.map((c) => c.genre)); if (genres.size === 1) ajoute(x.car, [...genres][0], x.lecture, true); }
        break;
      }
    }
  }
  // Deux passes : une lecture apprise dans une note aide à découper les mots d'une autre.
  for (let passe = 0; passe < 2; passe++) for (const c of couples) lire(c);

  // Une lecture kun qui n'est qu'une lecture on du même kanji, récrite en hiragana (園 えん), n'est pas une lecture kun.
  const out = new Map();
  for (const [car, l] of appris) {
    const ons = new Set([...lecturesDe(car).on.map(versKata)]);
    const kun = [...l.kun].filter((r) => !ons.has(versKata(radical(r))));
    if (l.on.size || kun.length) out.set(car, { on: [...l.on], kun });
  }
  return out;
}

/**
 * Lectures d'un kanji : celles du corpus, complétées de celles des paquets Anki (sans doublon, okurigana comprise).
 * @returns {{on: string[], kun: string[]}}
 */
export function fusionnerLectures(corpus, anki) {
  const on = [], kun = [], vus = { on: new Set(), kun: new Set() };
  const met = (liste, genre, cle) => (r) => { const c = cle(r); if (!vus[genre].has(c)) { vus[genre].add(c); liste.push(r); } };
  decoupe(corpus?.on).forEach(met(on, 'on', versKata)); (anki?.on || []).forEach(met(on, 'on', versKata));
  const cleKun = (r) => versHira(r).replace(/[.]/g, '-');
  decoupe(corpus?.kun).forEach(met(kun, 'kun', cleKun));
  // une lecture kun sans okurigana ne double pas la même avec okurigana (しぼ et しぼ-る) : seule la plus complète reste
  const avecOkurigana = new Set([...decoupe(corpus?.kun), ...(anki?.kun || [])].filter((r) => /[-.]/.test(r)).map(radical));
  for (const r of anki?.kun || []) { if (!/[-.]/.test(r) && avecOkurigana.has(versHira(r))) continue; met(kun, 'kun', cleKun)(r); }
  return { on, kun };
}
