// KOTONOHA 2 · « Le grand quiz du samedi » : un jeu télévisé de culture japonaise (pas de révision du JLPT), dans la maison.
// Dix questions tirées au hasard parmi quarante, quatre réponses, un joker « 50/50 » par partie, une anecdote après chaque
// réponse. Le meilleur score est gardé sur l'appareil. Faits relus (voir la relecture linguistique du lot).
import { LARGEUR, HAUTEUR, peindre } from './enquete-art.js';

const CLE = 'kotonoha.maison.quiz';
export const PAR_PARTIE = 10;

/** [question, bonne réponse, trois mauvaises, anecdote]. */
export const QUESTIONS = Object.freeze([
  ['Quelle est l’altitude du mont Fuji ?', '3 776 m', ['2 950 m', '4 120 m', '3 333 m'], 'Le Fuji est un volcan actif ; sa dernière éruption date de 1707.'],
  ['Quelle est la plus grande île du Japon ?', 'Honshū', ['Hokkaidō', 'Kyūshū', 'Shikoku'], 'Honshū porte Tokyo, Osaka et Kyoto ; environ huit Japonais sur dix y vivent.'],
  ['En quelle année le premier Shinkansen a-t-il ouvert ?', '1964', ['1952', '1972', '1980'], 'La ligne Tōkaidō a ouvert le 1er octobre 1964, juste avant les Jeux olympiques de Tokyo.'],
  ['Quelle ville fut la capitale impériale de 794 à 1868 ?', 'Kyoto', ['Nara', 'Kamakura', 'Osaka'], 'Elle s’appelait alors Heian-kyō, « la capitale de la paix ».'],
  ['Que contemple-t-on pendant le hanami (花{はな}見{み}) ?', 'Les cerisiers en fleurs', ['La pleine lune', 'Les feuilles rouges', 'Les lucioles'], 'On pique-nique sous les arbres, parfois jusque tard le soir.'],
  ['Quel jour fête-t-on Tanabata (七夕{たなばた}) dans la plupart des régions ?', 'Le 7 juillet', ['Le 1er mai', 'Le 15 août', 'Le 3 mars'], 'On écrit des vœux sur des bandes de papier accrochées à des bambous. Sendai fête plutôt début août.'],
  ['Quel jour est la fête des enfants (kodomo no hi) ?', 'Le 5 mai', ['Le 3 mars', 'Le 7 juillet', 'Le 3 novembre'], 'On y hisse les koinobori (鯉{こい}のぼり), des manches à air en forme de carpe.'],
  ['Qu’est-ce que le bunraku (文楽{ぶんらく}) ?', 'Un théâtre de marionnettes', ['Une danse de rue', 'Un art du thé', 'Un style de calligraphie'], 'Chaque grande marionnette est maniée par trois personnes, à vue.'],
  ['Que dit-on avant de manger ?', 'Itadakimasu', ['Gochisōsama', 'Otsukaresama', 'Ittekimasu'], 'Gochisōsama (deshita) se dit après le repas, pour remercier.'],
  ['Comment s’appelle le chat porte-bonheur qui lève la patte ?', 'Le maneki-neko (招{まね}き猫{ねこ})', ['Le tanuki', 'Le daruma', 'Le kitsune'], 'Patte gauche levée : il attire les clients ; patte droite : la fortune, dit-on.'],
  ['Comment s’appelle l’arène des lutteurs de sumo ?', 'Le dohyō (土俵{どひょう})', ['Le dōjō', 'Le tatami', 'Le torii'], 'C’est un cercle d’argile tassée, bordé de bottes de paille de riz.'],
  ['Combien de mores compte un haïku ?', '17 (5-7-5)', ['14 (7-7)', '31 (5-7-5-7-7)', '21 (7-7-7)'], 'Le 5-7-5-7-7, 31 mores, c’est le tanka, plus ancien.'],
  ['Dans quelle ville se tient le grand festival de la neige, en février ?', 'Sapporo', ['Sendai', 'Nagano', 'Aomori'], 'On y sculpte des bâtiments entiers dans la neige et la glace.'],
  ['Qui a écrit le Dit du Genji, au début du XIe siècle ?', 'Murasaki Shikibu', ['Sei Shōnagon', 'Matsuo Bashō', 'Natsume Sōseki'], 'Une dame de la cour impériale ; le texte passe souvent pour l’un des premiers romans du monde.'],
  ['Que marque un torii ?', 'L’entrée d’un sanctuaire shintō', ['Une frontière entre villages', 'La tombe d’un samouraï', 'Une source chaude'], 'On passe d’un monde ordinaire à un lieu sacré ; certains temples bouddhiques en ont aussi.'],
  ['À quelle famille de plantes appartient le wasabi ?', 'Les crucifères, comme la moutarde', ['Les gingembres', 'Les menthes', 'Les algues'], 'Le vrai wasabi est cher ; celui des tubes est souvent du raifort coloré.'],
  ['Dans quelle ville se trouve le Pavillon d’or (Kinkaku-ji) ?', 'Kyoto', ['Nara', 'Tokyo', 'Nikkō'], 'Ses deux étages supérieurs sont couverts de feuilles d’or.'],
  ['Dans quelle ville des cerfs se promènent-ils librement dans un grand parc ?', 'Nara', ['Hakone', 'Kamakura', 'Kanazawa'], 'On leur vend des galettes spéciales ; certains saluent d’un signe de tête.'],
  ['Combien le Japon compte-t-il de préfectures ?', '47', ['23', '36', '52'], 'Dont Tokyo (都{と}), Hokkaidō (道{どう}), Osaka et Kyoto (府{ふ}).'],
  ['Qu’est-ce que le matcha (抹茶{まっちゃ}) ?', 'Du thé vert en poudre', ['Du thé noir fumé', 'Un riz grillé', 'Un sirop de haricot'], 'On le fouette au chasen, un petit fouet de bambou.'],
  ['Qui a fondé le kabuki, vers 1603 ?', 'Une femme, Izumo no Okuni', ['Un samouraï', 'Un moine zen', 'Un shogun'], 'Les femmes ont été interdites de scène en 1629 ; depuis, les rôles féminins sont joués par des hommes.'],
  ['Dans quelle préfecture se trouve le torii « flottant » d’Itsukushima ?', 'Hiroshima', ['Kyoto', 'Okinawa', 'Nagasaki'], 'À marée haute, il semble posé sur la mer ; à marée basse, on peut marcher jusqu’à lui.'],
  ['Quelle est la hauteur du Tokyo Skytree ?', '634 m', ['333 m', '828 m', '508 m'], 'Le nombre se lit mu-sa-shi, l’ancien nom de la région.'],
  ['De quel côté de la route roule-t-on au Japon ?', 'À gauche', ['À droite', 'Ça dépend des îles', 'Au milieu, sur les petites routes'], 'Comme au Royaume-Uni.'],
  ['Que lance-t-on à Setsubun (節分{せつぶん}), début février ?', 'Des haricots grillés', ['Des pétales', 'Du riz', 'Des pièces'], 'On crie « 鬼{おに}は外{そと}、福{ふく}は内{うち} » : les démons dehors, le bonheur dedans.'],
  ['Qu’honore-t-on pendant Obon (お盆{ぼん}), le plus souvent mi-août ?', 'Les esprits des ancêtres', ['Les récoltes de riz', 'Les enfants', 'La nouvelle année'], 'On danse le bon-odori, et des lanternes guident les esprits.'],
  ['Qu’est-ce que le kintsugi (金継{きんつ}ぎ) ?', 'Réparer une céramique à la laque et à l’or', ['Un pliage de papier', 'Un art floral', 'Une technique de sabre'], 'La cassure devient une ligne d’or : on ne cache pas la réparation.'],
  ['Qu’est-ce qu’un ekiben (駅弁{えきべん}) ?', 'Un bentō vendu dans les gares', ['Un ticket de train', 'Un plat de fête', 'Une boisson chaude'], 'Chaque gare a ses spécialités ; on le mange dans le train.'],
  ['Comment dit-on le jeu de go en japonais ?', 'Igo (囲碁{いご})', ['Shōgi', 'Karuta', 'Hanafuda'], 'On dit aussi simplement go (碁{ご}).'],
  ['Qu’est-ce que le shōgi (将棋{しょうぎ}) ?', 'Les échecs japonais', ['Un jeu de cartes', 'Un jeu de dés', 'Un tir à l’arc'], 'Particularité : on peut remettre en jeu les pièces capturées.'],
  ['Qu’est-ce qu’un furoshiki (風呂敷{ふろしき}) ?', 'Un tissu pour envelopper et porter', ['Un bain de pieds', 'Un futon d’été', 'Un éventail'], 'Une alternative élégante au sac en plastique.'],
  ['Que tire-t-on au sort dans un sanctuaire ou un temple ?', 'Une omikuji (おみくじ)', ['Un ema', 'Un omamori', 'Un goshuin'], 'Si la prédiction est mauvaise, on la noue sur place pour la laisser derrière soi.'],
  ['Que veut dire mottainai (もったいない) ?', 'Quel gâchis !', ['Bon appétit', 'C’est trop cher', 'À demain'], 'Le regret de voir quelque chose perdu sans servir.'],
  ['Avec quoi fait-on le washi (和紙{わし}) ?', 'Des fibres d’écorce, comme le kōzo', ['Du coton', 'Du riz cuit', 'Du bambou seul'], 'Le papier des lanternes et des shōji, très résistant.'],
  ['Qu’est-ce qu’une chōchin (提灯{ちょうちん}) ?', 'Une lanterne de papier pliante', ['Un tambour', 'Une ombrelle', 'Une cloche'], 'Rouges devant les izakaya, blanches pour Obon.'],
  ['Comment appelle-t-on les sources chaudes ?', 'Onsen', ['Ryokan', 'Sentō', 'Ofuro'], 'Le sentō est un bain public chauffé, pas forcément une source naturelle.'],
  ['Que pêche-t-on au kingyo-sukui (金魚{きんぎょ}すくい), dans les fêtes ?', 'Des poissons rouges', ['Des carpes koi', 'Des crabes', 'Des tortues'], 'Avec une poi (ポイ), une raquette de papier qui finit toujours par se déchirer.'],
  ['Quelle monnaie utilise-t-on au Japon ?', 'Le yen', ['Le won', 'Le yuan', 'Le ryō'], 'Le ryō, en or, était la monnaie de l’époque d’Edo.'],
  ['Qu’est-ce qu’un ryokan ?', 'Une auberge traditionnelle', ['Un temple de montagne', 'Un restaurant de nouilles', 'Une école de thé'], 'Tatamis, futons, yukata et souvent un bain.'],
  ['Comment s’appelle la poupée rouge qu’on dessine d’un œil quand on fait un vœu ?', 'Le daruma', ['La kokeshi', 'L’hina', 'Le maneki-neko'], 'On dessine le second œil quand le vœu se réalise.'],
]);

/** Le meilleur score gardé. */
export function lireRecord(stock = globalThis.localStorage) {
  try { const n = Number(JSON.parse(stock?.getItem(CLE) ?? 'null')?.record); return Number.isInteger(n) && n >= 0 && n <= PAR_PARTIE ? n : 0; } catch { return 0; }
}
/** Tire `n` questions distinctes, réponses mélangées. `hasard` : () => [0, 1). */
export function tirer(n = PAR_PARTIE, hasard = Math.random) {
  const idx = QUESTIONS.map((_, i) => i);
  for (let i = idx.length - 1; i > 0; i--) { const j = Math.floor(hasard() * (i + 1)); [idx[i], idx[j]] = [idx[j], idx[i]]; }
  return idx.slice(0, n).map((i) => {
    const [q, bonne, fausses, info] = QUESTIONS[i];
    const reps = [bonne, ...fausses];
    for (let k = reps.length - 1; k > 0; k--) { const j = Math.floor(hasard() * (k + 1)); [reps[k], reps[j]] = [reps[j], reps[k]]; }
    return { q, reps, bonne: reps.indexOf(bonne), info };
  });
}
const MOTS = ['Il faudra revenir samedi prochain !', 'Un début prometteur.', 'Pas mal du tout.', 'Bravo, belle partie !', 'Un vrai connaisseur !', 'Score parfait : le public est debout !'];
export const verdict = (n) => MOTS[n === PAR_PARTIE ? 5 : Math.min(4, Math.floor(n / 2.5))];

/** Monte le quiz dans `zone`. */
export function monterQuiz(zone, api) {
  const { h, jaFurigana } = api;
  let tirage = null, i = 0, score = 0, repondu = null, joker = true, caches = new Set(), anim = 0, record = lireRecord();
  const canvas = h('canvas', { class: 'mj-image', width: LARGEUR, height: HAUTEUR, role: 'img', 'aria-label': 'Image : le plateau du quiz, l’animateur au micro.' });
  const g = canvas.getContext('2d');
  const corps = h('div', { class: 'mj-vn' });
  /** Remplace le contenu (les listes sont aplaties, les absents ignorés). */
  const remplir = (...k) => corps.replaceChildren(...k.flat(Infinity).filter((x) => x != null && x !== false));
  zone.replaceChildren(h('div', { class: 'mj-cadre' }, canvas), corps);
  const dessiner = (t) => g && peindre(g, 'studio', ['animateur'], t);
  function boucle(ms) { dessiner(ms / 1000); anim = requestAnimationFrame(boucle); }
  function majAnim() { cancelAnimationFrame(anim); anim = 0; if (api.reduit()) dessiner(0); else anim = requestAnimationFrame(boucle); }
  const bouton = (t, action, f, props = {}) => h('button', { type: 'button', class: 'btn btn-secondaire', 'data-action': action, on: { click: f }, ...props }, t);
  const bulle = (ja, texte) => h('div', { class: 'mj-bulle', 'aria-live': 'polite' }, h('p', { class: 'mj-nom' }, 'Hoshino, l’animateur'), ja ? jaFurigana(ja, 'p', { class: 'mj-ja' }) : null, h('p', { class: 'mj-texte' }, texte));

  function nouvelle() { tirage = tirer(); i = 0; score = 0; repondu = null; joker = true; caches = new Set(); afficher('.mj-reponses button'); api.son?.('page'); }
  function repondre(k) {
    if (repondu != null) return;
    repondu = k; const ok = k === tirage[i].bonne; if (ok) score += 1;
    api.dire(ok ? 'Bonne réponse !' : `Dommage : c’était « ${tirage[i].reps[tirage[i].bonne]} ».`);
    api.son?.(ok ? 'juste' : 'faux');
    afficher('[data-action="quiz-suivante"]');
  }
  function suivante() {
    i += 1; repondu = null; caches = new Set();
    if (i >= tirage.length && score > record) { record = score; try { localStorage.setItem(CLE, JSON.stringify({ record })); } catch { /* en mémoire */ } }
    afficher(i >= tirage.length ? '[data-action="quiz-rejouer"]' : '.mj-reponses button');
  }
  function cinquante() {
    const t = tirage[i]; joker = false;
    const fausses = t.reps.map((_, k) => k).filter((k) => k !== t.bonne).sort(() => Math.random() - 0.5).slice(0, 2);
    caches = new Set(fausses); afficher('.mj-reponses button:not([disabled])');
  }

  function afficher(focus = null) {
    const titre = h('p', { class: 'mj-titre-jeu' }, 'Le grand quiz du samedi', h('span', { class: 'mj-compte' }, ` · record : ${record} sur ${PAR_PARTIE}`));
    if (!tirage) {
      remplir(titre, bulle('それでは、始{はじ}めましょう！', '« Bonsoir et bienvenue ! Dix questions sur le Japon, quatre réponses à chaque fois, et un joker 50/50. Prêt ? Alors, commençons ! »'),
        h('div', { class: 'mj-choix' }, bouton('Jouer', 'quiz-jouer', nouvelle, { class: 'btn btn-principal' })));
    } else if (i >= tirage.length) {
      remplir(titre, bulle(null, `« ${score} bonne${score > 1 ? 's' : ''} réponse${score > 1 ? 's' : ''} sur ${PAR_PARTIE}. ${verdict(score)} »`),
        h('div', { class: 'mj-choix' }, bouton('Rejouer', 'quiz-rejouer', nouvelle, { class: 'btn btn-principal' })));
    } else {
      const t = tirage[i];
      const reponses = h('div', { class: 'mj-reponses', role: 'group', 'aria-label': 'Réponses' }, t.reps.map((r, k) => {
        const etat = repondu == null ? '' : k === t.bonne ? ' mj-juste' : k === repondu ? ' mj-faux' : '';
        return h('button', { type: 'button', class: `btn btn-secondaire mj-reponse${etat}`, 'data-action': `quiz-rep-${k}`, disabled: repondu != null || caches.has(k), on: { click: () => repondre(k) } },
          h('span', { class: 'mj-lettre', 'aria-hidden': 'true' }, 'ABCD'[k]), ' ', api.melange(r));
      }));
      const apres = repondu == null ? null : [
        bulle(repondu === t.bonne ? '正解{せいかい}！' : '残念{ざんねん}！', repondu === t.bonne ? `« Bonne réponse ! ${t.info} »` : `« Dommage ! C’était : ${t.reps[t.bonne]}. ${t.info} »`),
        h('div', { class: 'mj-choix' }, bouton(i + 1 >= tirage.length ? 'Voir le score' : 'Question suivante ▸', 'quiz-suivante', suivante, { class: 'btn btn-principal' }))];
      remplir(titre, h('p', { class: 'mj-question' }, h('span', { class: 'mj-compte' }, `Question ${i + 1} sur ${tirage.length} · score ${score}`), h('br'), api.melange(t.q)),
        reponses, apres,
        repondu == null ? h('div', { class: 'mj-outils' }, bouton('Joker 50/50', 'quiz-joker', cinquante, { disabled: !joker })) : null);
    }
    if (focus) corps.querySelector(focus)?.focus();
  }
  majAnim(); afficher();
  return { detruire() { cancelAnimationFrame(anim); anim = 0; }, pause() { cancelAnimationFrame(anim); anim = 0; }, reprendre: majAnim };
}
