// KOTONOHA 2 · « Les lanternes du quartier » : une enquête en roman visuel, jouée dans la maison (coin « Jouer »). Trois jours avant
// le matsuri, les lanternes du festival disparaissent de la remise du temple. On interroge les habitants, on note les indices dans
// un carnet, puis on conclut : qui, pourquoi, où. Trois fins. Quelques répliques en japonais simple (relues), le reste en français.
// La partie est gardée sur l'appareil (localStorage), sans rien envoyer.
import { LARGEUR, HAUTEUR, peindre } from './enquete-art.js';

const CLE = 'kotonoha.maison.enquete';

export const NOMS = Object.freeze({
  narr: '', mika: 'Mika', ren: 'Ren', sato: 'M. Sato', moine: 'Le moine', obaasan: 'La dame de l’onsen', vieux: 'Le vieil homme', pecheur: 'Le pêcheur',
});

/** Les indices du carnet. */
export const INDICES = Object.freeze({
  serrure: { titre: 'Une serrure intacte', texte: 'La remise n’a pas été forcée : quelqu’un avait une clé.' },
  fil: { titre: 'Un fil de nylon', texte: 'Par terre, dans la remise, un bout de fil de pêche transparent, noué en boucle. Le comité attache les lanternes avec du chanvre.' },
  cle: { titre: 'Le double de la clé', texte: 'Le moine a confié l’autre clé de la remise à un ancien du quartier, qui prend le bus et marche avec une canne.' },
  commande: { titre: 'Le bon de commande', texte: 'Le comité a commandé quarante lanternes neuves ; les anciennes devaient être jetées après le festival. M. Sato était à Shibuya ce soir-là.' },
  silhouettes: { titre: 'Deux silhouettes', texte: 'Vers 23 h, Ren a vu un homme à canne et un autre en chapeau de paille pousser une charrette bâchée vers le port.' },
  grue: { titre: 'La grue peinte', texte: 'Le défunt mari de la dame de l’onsen a fait les lanternes : chacune porte une petite grue. Son meilleur ami vient la voir en bus, avec sa canne.' },
  colle: { titre: 'De la colle de riz', texte: 'Le vieil homme a les doigts blancs de pâte de riz, celle qui colle le papier washi.' },
  cabane: { titre: 'La cabane du port', texte: 'Un cadenas neuf, des fenêtres masquées de papier journal, et une bobine de fil de nylon sur l’épaule du pêcheur.' },
  lueur: { titre: 'Une lueur, la nuit', texte: 'La nuit, dans la cabane du port : des lanternes ouvertes, du papier neuf qui sèche, une petite grue peinte.' },
});
export const MIN_INDICES = 5;

/** Les trois questions de la déduction. La bonne réponse est la première de chaque liste (l'ordre affiché est fixe, mélangé ici). */
export const DEDUCTION = Object.freeze([
  { id: 'qui', q: 'Qui a pris les lanternes ?', rep: [['duo', 'Le vieil homme et le pêcheur'], ['sato', 'M. Sato'], ['ren', 'Ren'], ['mika', 'Mika elle-même']] },
  { id: 'pourquoi', q: 'Pourquoi ?', rep: [['reparer', 'Pour les réparer, avant qu’on les jette'], ['vendre', 'Pour vendre des lanternes neuves'], ['farce', 'Pour faire une farce'], ['cacher', 'Pour gâcher le festival']] },
  { id: 'ou', q: 'Où sont-elles ?', rep: [['cabane', 'Dans la cabane du port'], ['boutique', 'Dans la boutique de M. Sato'], ['foret', 'Au fond de la forêt'], ['temple', 'Sous le plancher du temple']] },
]);
const ORDRE = { qui: ['sato', 'ren', 'duo', 'mika'], pourquoi: ['vendre', 'farce', 'reparer', 'cacher'], ou: ['boutique', 'foret', 'cabane', 'temple'] };

export const FINS = Object.freeze({ grues: 'Les grues de lumière', vite: 'Trop tôt, trop fort', blanche: 'La lumière blanche' });
/** La fin que donnent les réponses de la déduction. */
export function finPour(rep) {
  if (rep.qui !== 'duo') return 'blanche';
  return rep.pourquoi === 'reparer' && rep.ou === 'cabane' ? 'grues' : 'vite';
}

/**
 * Les scènes. `lieu` : le décor ; `qui` : les personnages à l'image ; `nuit` ; `lignes` : [locuteur, texte français, japonais ?] ;
 * `indices` : gagnés en arrivant ; `suite` : les choix ({ t, vers, si : indice requis }) ; sans choix, on revient au quartier.
 */
export const SCENES = Object.freeze({
  intro: { lieu: 'temple', qui: ['mika'], nuit: true, lignes: [
    ['narr', 'Fin juillet. Dans trois jours, c’est le matsuri du quartier. Le soir tombe sur le vieux temple de la forêt.'],
    ['mika', 'C’est une catastrophe ! Les lanternes ont disparu !', '大変{たいへん}です！ちょうちんが なくなりました！'],
    ['mika', 'Toutes. Les quarante. Hier soir, je les ai comptées moi-même avant que le moine ferme la remise.'],
    ['narr', 'Mika organise le festival depuis deux ans. Elle a les yeux rouges, et un carnet plein de listes.'],
    ['mika', 'Vous connaissez tout le monde, ici. Vous voulez bien m’aider à les retrouver avant samedi ?'],
  ], suite: [{ t: 'Bien sûr. Montrez-moi la remise.', vers: 'remise' }, { t: 'Qui aurait pu faire ça ?', vers: 'soupcons' }] },
  soupcons: { lieu: 'temple', qui: ['mika'], nuit: true, lignes: [
    ['mika', 'M. Sato, le marchand de lanternes de la rue, voulait nous en vendre des neuves, cette année.'],
    ['mika', 'Et Ren, le lycéen, traînait près du temple hier soir. Il dit qu’il cherchait des lucioles…'],
    ['mika', 'Je ne veux accuser personne. Mais il faut qu’on les retrouve.'],
  ], suite: [{ t: 'Allons voir la remise.', vers: 'remise' }] },
  remise: { lieu: 'remise', qui: [], indices: ['serrure', 'fil'], lignes: [
    ['narr', 'La remise sent le bois sec. Les étagères sont vides ; il reste les crochets, et un peu de poussière.'],
    ['narr', 'La serrure n’est pas forcée. Quelqu’un avait une clé.'],
    ['narr', 'Par terre, un bout de fil de nylon transparent, très solide, noué en boucle.'],
    ['mika', 'Ce fil n’est pas à nous. On attache les lanternes avec de la ficelle de chanvre.'],
  ], suite: [{ t: 'Commencer l’enquête dans le quartier', vers: 'quartier' }] },
  quartier: { lieu: 'rue', qui: [], lignes: [['narr', 'Le quartier s’éveille. Où aller ?']], suite: [
    { t: 'Le temple : parler au moine', vers: 'moine' },
    { t: 'La boutique de M. Sato', vers: 'sato' },
    { t: 'Trouver Ren, dans la rue', vers: 'ren' },
    { t: 'L’onsen : la dame du banc', vers: 'obaasan' },
    { t: 'L’arrêt de bus : le vieil homme', vers: 'vieux' },
    { t: 'Le port : le pêcheur', vers: 'pecheur' },
    { t: 'Retourner au port, à la nuit tombée', vers: 'nuit', si: 'silhouettes' },
    { t: 'Rassembler les indices et conclure', vers: 'deduction', min: MIN_INDICES },
  ] },
  moine: { lieu: 'temple', qui: ['moine'], indices: ['cle'], lignes: [
    ['moine', 'Il y a deux clés.', '鍵{かぎ}が 二{ふた}つ あります。'],
    ['moine', 'L’une est pendue ici, au temple. L’autre, je l’ai confiée il y a des années à un ancien du quartier, qui m’aide à monter les lanternes chaque été.'],
    ['moine', 'Il vient en bus, avec sa canne. Il n’a jamais manqué un festival.'],
    ['narr', 'Le moine reprend son balai. Les feuilles tourbillonnent, puis retombent.'],
  ] },
  sato: { lieu: 'boutique', qui: ['sato'], indices: ['commande'], lignes: [
    ['sato', 'Bienvenue… Ah, c’est pour les lanternes ? Tout le monde me regarde de travers depuis ce matin.', 'いらっしゃい。'],
    ['sato', 'Je n’ai rien pris. Hier soir, j’étais à la foire de Shibuya jusqu’au dernier train.'],
    ['sato', 'Et puis, à quoi bon ? Le comité m’a déjà commandé quarante lanternes neuves, à diodes. Livraison vendredi.'],
    ['narr', 'Il vous tend le bon de commande. En bas, une note de Mika : “Les anciennes seront jetées après le festival.”'],
    ['sato', 'Elles étaient vieilles, ces lanternes. Mais c’était du beau travail, je dois le reconnaître.'],
  ] },
  ren: { lieu: 'rue', qui: ['ren'], indices: ['silhouettes'], lignes: [
    ['ren', 'Hein ? Ce n’est pas moi !', 'えっ？ぼくじゃないよ！'],
    ['ren', 'Je cherchais des lucioles derrière le temple, c’est vrai. Vers onze heures, j’ai vu deux silhouettes sur le chemin du port.'],
    ['ren', 'Une petite, qui marchait avec une canne, et une grande, avec un chapeau de paille. Ils poussaient une charrette couverte d’une bâche.'],
    ['ren', 'J’ai cru que c’étaient des pêcheurs qui rentraient tard. Je n’y ai plus pensé.'],
  ] },
  obaasan: { lieu: 'onsen', qui: ['obaasan'], indices: ['grue'], lignes: [
    ['obaasan', 'Ce sont des lanternes que mon mari a faites, vous savez…', '主人{しゅじん}が 作{つく}った ちょうちんでね…'],
    ['obaasan', 'Il y a quarante ans. Une par année de notre mariage, disait-il ; il a fini en avance.'],
    ['obaasan', 'Sur chacune, il peignait une petite grue, en bas, à gauche. Pour que je les reconnaisse de loin.'],
    ['obaasan', 'Il est parti il y a cinq ans. Son meilleur ami vient encore me voir le dimanche ; il prend le bus, avec sa canne.'],
    ['narr', 'Elle s’évente doucement. Elle ne semble pas savoir que les lanternes ont disparu.'],
  ] },
  vieux: { lieu: 'arret', qui: ['vieux'], indices: ['colle'], lignes: [
    ['vieux', 'Le papier, ça se répare.', '紙{かみ}は 直{なお}せる。'],
    ['narr', 'Il a dit ça sans vous regarder, les yeux sur la route.'],
    ['vieux', 'Les lanternes ? On en parle partout. Moi, je suis trop vieux pour porter quoi que ce soit.'],
    ['narr', 'Ses doigts sont blancs et collants, comme s’il avait pétri de la pâte. Il les cache dans ses poches.'],
    ['vieux', 'De la colle de riz ? Je fais des maquettes. À mon âge, on a bien le droit d’avoir des passe-temps. Tenez, le bus arrive.'],
  ] },
  pecheur: { lieu: 'port', qui: ['pecheur'], indices: ['cabane'], lignes: [
    ['pecheur', 'Je ne sais rien.', '何{なに}も 知{し}らないよ。'],
    ['pecheur', 'Des lanternes ? Ici, on a des lampes de bateau, pas des lanternes de festival.'],
    ['narr', 'Derrière lui, la porte de sa cabane est fermée par un cadenas neuf. Les fenêtres ont été masquées avec du papier journal.'],
    ['narr', 'Sur son épaule, une bobine de fil de nylon transparent.'],
    ['pecheur', 'Le poisson ne mord pas, aujourd’hui. Revenez une autre fois.'],
  ] },
  nuit: { lieu: 'port', qui: [], nuit: true, indices: ['lueur'], lignes: [
    ['narr', 'La nuit est douce. La mer clapote contre le quai.'],
    ['narr', 'Par une fente du papier journal, une lumière chaude filtre de la cabane. Vous approchez sans bruit.'],
    ['narr', 'À l’intérieur, des dizaines de lanternes ouvertes comme des fleurs, et du papier neuf qui sèche, tendu sur des fils de nylon.'],
    ['narr', 'Sur l’une d’elles, en bas à gauche, une petite grue peinte.'],
    ['narr', 'Des pas approchent sur le quai. Vous repartez dans l’ombre.'],
  ] },
  deduction: { lieu: 'temple', qui: ['mika'], lignes: [['mika', 'Alors ? Vous avez compris ce qui s’est passé ?']], deduction: true },
  'fin-grues': { lieu: 'festival', qui: ['obaasan', 'vieux'], nuit: true, fin: 'grues', lignes: [
    ['narr', 'Samedi, avant la fête, vous emmenez Mika et la dame de l’onsen au port.'],
    ['narr', 'Le pêcheur ouvre la cabane. Le vieil homme se tient au milieu de quarante lanternes réparées, le papier neuf, les grues repeintes.'],
    ['vieux', 'Je lui avais fait une promesse. “Si un jour on veut les jeter, répare-les.” Je n’osais pas le dire au comité.', '約束{やくそく}したんだ。'],
    ['obaasan', 'Qu’elles sont belles…', 'きれいですね…'],
    ['mika', 'Merci beaucoup ! On garde les anciennes. Les neuves… on verra. Pardon, M. Sato !', 'ありがとうございます！'],
    ['narr', 'Ce soir-là, quarante grues de lumière éclairent la rue du festival.'],
  ] },
  'fin-vite': { lieu: 'temple', qui: ['vieux', 'pecheur'], nuit: true, fin: 'vite', lignes: [
    ['narr', 'Devant tout le comité, vous annoncez que le vieil homme et le pêcheur ont pris les lanternes.'],
    ['vieux', '… Oui. C’est nous.'],
    ['pecheur', 'On les réparait. Pour elle. Ça devait être une surprise.'],
    ['narr', 'Les vieilles lanternes éclairent bien le festival. Mais la surprise est gâchée, et le vieil homme rentre tôt.'],
    ['narr', 'Peut-être fallait-il comprendre pourquoi, avant d’accuser.'],
  ] },
  'fin-blanche': { lieu: 'festival', qui: ['mika'], fin: 'blanche', lignes: [
    ['narr', 'Votre accusation fait le tour du quartier. On jure n’y être pour rien.'],
    ['narr', 'Samedi, quarante lanternes neuves, à diodes, éclairent la rue. Une lumière blanche, régulière, un peu froide.'],
    ['narr', 'Le dimanche, au port, quelqu’un allume une seule lanterne de papier, avec une petite grue peinte en bas, à gauche.'],
  ] },
});

const vierge = () => ({ scene: 'intro', ligne: 0, indices: [], rep: {}, fins: [], vus: [] });
/** La partie gardée, vérifiée (une valeur abîmée ou inconnue redonne une partie neuve, en gardant les fins trouvées). */
export function lirePartie(stock = globalThis.localStorage) {
  let p;
  try { p = JSON.parse(stock?.getItem(CLE) ?? 'null'); } catch { p = null; }
  const v = vierge();
  if (!p || typeof p !== 'object') return v;
  const liste = (l, ok) => (Array.isArray(l) ? [...new Set(l.filter(ok))] : []);
  v.fins = liste(p.fins, (f) => f in FINS);
  if (!(p.scene in SCENES)) return v;
  v.scene = p.scene;
  v.ligne = Number.isInteger(p.ligne) && p.ligne >= 0 && p.ligne < SCENES[p.scene].lignes.length ? p.ligne : 0;
  v.indices = liste(p.indices, (i) => i in INDICES);
  v.vus = liste(p.vus, (s) => s in SCENES);
  for (const d of DEDUCTION) if (p.rep && ORDRE[d.id].includes(p.rep[d.id])) v.rep[d.id] = p.rep[d.id];
  return v;
}
function garder(p) { try { localStorage.setItem(CLE, JSON.stringify(p)); } catch { /* la partie reste en mémoire */ } }

/**
 * Monte l'enquête dans `zone`.
 * @param {HTMLElement} zone @param {{ h: Function, jaFurigana: Function, reduit: () => boolean, dire: (t: string) => void, son?: (nom: string) => void }} api
 */
export function monterEnquete(zone, api) {
  const { h, jaFurigana } = api;
  let p = lirePartie(), q = 0, anim = 0, voirCarnet = false;
  const canvas = h('canvas', { class: 'mj-image', width: LARGEUR, height: HAUTEUR, role: 'img' });
  const g = canvas.getContext('2d');
  const corps = h('div', { class: 'mj-vn' });
  /** Remplace le contenu (les listes sont aplaties, les absents ignorés). */
  const remplir = (...k) => corps.replaceChildren(...k.flat(Infinity).filter((x) => x != null && x !== false));
  zone.replaceChildren(h('div', { class: 'mj-cadre' }, canvas), corps);

  const sc = () => SCENES[p.scene];
  function dessiner(t) { if (g) peindre(g, sc().lieu, sc().qui, t, !!sc().nuit); }
  function boucle(ms) { dessiner(ms / 1000); anim = requestAnimationFrame(boucle); }
  function majAnim() { cancelAnimationFrame(anim); anim = 0; if (api.reduit()) dessiner(0); else anim = requestAnimationFrame(boucle); }

  function aller(id) {
    p.scene = id; p.ligne = 0; q = 0;
    const s = SCENES[id];
    if (!p.vus.includes(id)) p.vus.push(id);
    const neufs = (s.indices ?? []).filter((i) => !p.indices.includes(i));
    p.indices.push(...neufs);
    if (s.fin && !p.fins.includes(s.fin)) p.fins.push(s.fin);
    if (s.deduction) p.rep = {};
    garder(p); majAnim(); afficher('.mj-suite, .mj-choix button');
    if (neufs.length) api.dire(`Nouvel indice dans le carnet : ${neufs.map((i) => INDICES[i].titre).join(', ')}.`);
    api.son?.('page');
  }
  function recommencer() { p = { ...vierge(), fins: p.fins }; aller('intro'); }

  function ligneEl(l) {
    const [qui, texte, japonais] = l;
    return h('div', { class: `mj-bulle${qui === 'narr' ? ' mj-narration' : ''}`, 'aria-live': 'polite' },
      qui !== 'narr' ? h('p', { class: 'mj-nom' }, NOMS[qui]) : null,
      japonais ? jaFurigana(japonais, 'p', { class: 'mj-ja' }) : null,
      h('p', { class: 'mj-texte' }, japonais ? `« ${texte} »` : qui === 'narr' ? texte : `« ${texte} »`));
  }
  function carnet() {
    return h('section', { class: 'mj-carnet', 'aria-label': 'Carnet d’indices' },
      h('h3', {}, `Carnet d’indices (${p.indices.length} sur ${Object.keys(INDICES).length})`),
      p.indices.length ? h('ul', {}, p.indices.map((i) => h('li', {}, h('strong', {}, INDICES[i].titre), ' : ', INDICES[i].texte)))
        : h('p', { class: 'mai-aide' }, 'Rien encore. Ouvrez l’œil.'));
  }
  const bouton = (t, action, f, props = {}) => h('button', { type: 'button', class: 'btn btn-secondaire', 'data-action': action, on: { click: f }, ...props }, t);

  function choix() {
    const s = sc();
    if (s.deduction) {
      if (q >= DEDUCTION.length) return [];
      const d = DEDUCTION[q];
      const reps = ORDRE[d.id].map((id) => [id, d.rep.find(([k]) => k === id)[1]]);
      return [h('p', { class: 'mj-question' }, `${q + 1}. ${d.q}`),
        h('div', { class: 'mj-choix' }, reps.map(([id, t]) => bouton(t, `vn-rep-${id}`, () => {
          p.rep[d.id] = id; q += 1; garder(p);
          if (q >= DEDUCTION.length) aller(`fin-${finPour(p.rep)}`);
          else afficher('.mj-choix button');
        })))];
    }
    if (s.fin) {
      return [h('p', { class: 'mj-fin' }, `Fin : « ${FINS[s.fin]} »`), h('p', { class: 'mai-aide' }, `Fins découvertes : ${p.fins.length} sur ${Object.keys(FINS).length}.`),
        h('div', { class: 'mj-choix' }, s.fin !== 'grues' ? bouton('Reprendre la déduction', 'vn-rededuire', () => aller('deduction')) : null,
          bouton('Recommencer l’enquête', 'vn-recommencer', recommencer))];
    }
    const suite = s.suite ?? [{ t: 'Revenir dans le quartier', vers: 'quartier' }];
    return [h('div', { class: 'mj-choix' }, suite.filter((c) => !c.si || p.indices.includes(c.si)).map((c, i) => {
      const manque = c.min && p.indices.length < c.min;
      const vu = c.vers !== 'quartier' && p.vus.includes(c.vers) && s === SCENES.quartier;
      return bouton(`${c.t}${vu ? ' (déjà vu)' : ''}${manque ? ` — il faut ${c.min} indices` : ''}`, `vn-choix-${c.vers}`, () => aller(c.vers), manque ? { disabled: true } : {});
    }))];
  }

  function afficher(focus = null) {
    const s = sc(), l = s.lignes[p.ligne], derniere = p.ligne >= s.lignes.length - 1;
    canvas.setAttribute('aria-label', `Image : ${{ temple: 'le temple de la forêt', remise: 'la remise du temple', rue: 'la rue du quartier', boutique: 'la boutique de lanternes', onsen: 'l’onsen', arret: 'l’arrêt de bus', port: 'le port', festival: 'la rue du festival' }[s.lieu]}${s.nuit ? ', la nuit' : ''}${s.qui.length ? `, avec ${s.qui.map((k) => NOMS[k].replace(/^L[ea] /, (m) => m.toLowerCase())).join(' et ')}` : ''}.`);
    remplir(
      h('p', { class: 'mj-titre-jeu' }, 'Les lanternes du quartier', h('span', { class: 'mj-compte' }, ` · ${p.indices.length} indice${p.indices.length > 1 ? 's' : ''}`)),
      ligneEl(l),
      derniere ? choix() : h('div', { class: 'mj-choix' }, bouton('Suite ▸', 'vn-suite', () => { p.ligne += 1; garder(p); afficher('[data-action="vn-suite"], .mj-choix button'); }, { class: 'btn btn-principal mj-suite' })),
      h('div', { class: 'mj-outils' },
        bouton(voirCarnet ? 'Fermer le carnet' : 'Carnet d’indices', 'vn-carnet', () => { voirCarnet = !voirCarnet; afficher('[data-action="vn-carnet"]'); }, { 'aria-expanded': String(voirCarnet) }),
        p.scene !== 'intro' || p.ligne ? bouton('Recommencer', 'vn-tout-recommencer', () => { if (globalThis.confirm?.('Recommencer l’enquête depuis le début ? Les fins découvertes restent.') !== false) recommencer(); }) : null),
      voirCarnet ? carnet() : null);
    if (focus) corps.querySelector(focus)?.focus();
  }
  if (!p.vus.includes(p.scene)) p.vus.push(p.scene);
  majAnim(); afficher();
  return { detruire() { cancelAnimationFrame(anim); anim = 0; }, pause() { cancelAnimationFrame(anim); anim = 0; }, reprendre: majAnim };
}
