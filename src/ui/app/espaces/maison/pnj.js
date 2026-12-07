// KOTONOHA 2 · les habitants : quelques personnages peints au pixel près, qui vivent dans les lieux (le moine du temple, la vieille
// dame de l'onsen, le pêcheur du cap, le vieil homme de l'arrêt de bus), et ce qu'ils disent quand on leur parle. Dessins
// procéduraux originaux ; `x` : le milieu, `b` : la ligne des pieds (ou du siège), `t` : secondes (0 en mouvement réduit).
import { R } from './decor.js';
import { clair, ombre } from './rendu.js';

/** Trait d'un pixel de large, d'un point à un autre. */
export function trait(g, x0, y0, x1, y1, c) {
  const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
  for (let i = 0; i <= n; i++) R(g, x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, 1, 1, c);
}

/** Le moine, en robe sombre et étole brune, qui balaie l'allée à petits gestes. */
export function moine(g, x, b, t) {
  const s = t ? Math.sin(t * 1.4) : 0, robe = '#2A2A34', robeC = '#40404E', peau = '#E2B48C', kesa = '#7A5636';
  R(g, x - 4, b - 1, 3, 1, '#6E5A40'); R(g, x + 1, b - 1, 3, 1, '#6E5A40');
  for (let y = 0; y < 17; y++) { const w = 8 + Math.round(y / 4); R(g, x - Math.floor(w / 2), b - 18 + y, w, 1, y === 0 ? robeC : robe); }
  R(g, x - 5, b - 9, 1, 8, robeC);
  for (let k = 0; k < 10; k++) R(g, x - 3 + Math.round(k * 0.7), b - 17 + k, 2, 1, k % 3 ? kesa : clair(kesa, 0.2));
  R(g, x - 1, b - 18, 1, 2, '#F2EEE6'); R(g, x + 1, b - 18, 1, 2, '#F2EEE6');
  R(g, x - 2, b - 23, 5, 5, peau); R(g, x - 2, b - 23, 5, 1, clair(peau, 0.25)); R(g, x - 2, b - 19, 5, 1, ombre(peau, 0.15));
  R(g, x - 1, b - 21, 1, 1, '#4A2E22'); R(g, x + 1, b - 21, 1, 1, '#4A2E22');
  const bx = x + 8 + Math.round(s * 4);
  R(g, x + 1, b - 14, 4, 3, robeC); R(g, x + 4, b - 13, 2, 2, peau);
  trait(g, x + 4, b - 15, bx, b - 3, '#A07A48');
  R(g, bx - 3, b - 3, 7, 1, '#C8AE6A'); R(g, bx - 3, b - 2, 7, 1, '#A88E4E'); R(g, bx - 2, b - 1, 6, 1, '#8A7238');
  if (Math.abs(s) > 0.8 && t) R(g, bx + (s > 0 ? 4 : -5), b - 2, 1, 1, '#B8A47A');
}

/** La vieille dame de l'onsen, assise, en yukata, un éventail à la main (une tasse fumante l'hiver). */
export function obaasan(g, x, b, t, saison) {
  const yk = '#34487A', ykC = '#4E64A0', peau = '#E8C0A0', ch = '#E6E4E0';
  R(g, x - 3, b, 6, 5, yk); R(g, x - 3, b + 5, 2, 1, '#6A4A30'); R(g, x + 1, b + 5, 2, 1, '#6A4A30');
  R(g, x - 4, b - 11, 9, 11, yk); R(g, x - 4, b - 11, 9, 1, ykC);
  for (let k = 0; k < 6; k++) R(g, x - 3 + (k % 3) * 3, b - 9 + Math.floor(k / 3) * 3, 1, 1, '#E8ECF4');
  R(g, x - 4, b - 5, 9, 2, '#B8863A'); R(g, x - 4, b - 5, 9, 1, '#D8A85A');
  R(g, x - 1, b - 11, 3, 2, '#F2EEE6');
  R(g, x - 2, b - 16, 5, 5, peau); R(g, x - 3, b - 17, 7, 2, ch); R(g, x - 1, b - 19, 3, 2, ch); R(g, x - 3, b - 15, 1, 3, ch); R(g, x + 3, b - 15, 1, 2, ch);
  R(g, x - 1, b - 14, 1, 1, '#7A5A4A'); R(g, x + 1, b - 14, 1, 1, '#7A5A4A'); R(g, x, b - 12, 1, 1, ombre(peau, 0.2));
  R(g, x + 2, b - 20, 2, 2, '#FFFFFF'); R(g, x + 3, b - 19, 1, 1, '#F0E2B0');
  if (saison === 'hiver') {
    R(g, x - 2, b - 7, 4, 3, '#E8E2D4'); R(g, x - 2, b - 7, 4, 1, '#8A6A3A');
    if (t) for (let k = 0; k < 3; k++) { const u = ((t * 0.5 + k / 3) % 1); R(g, x - 1 + Math.round(Math.sin(t * 2 + k) * 1.5), b - 9 - u * 8, 1, 1, `rgba(240,240,240,${(0.6 * (1 - u)).toFixed(2)})`); }
  } else {
    const a = t ? Math.round(Math.sin(t * 2.6) * 2) : 0;
    R(g, x + 4, b - 9, 2, 3, peau); trait(g, x + 5, b - 9, x + 7, b - 13 + a, '#6A4A30');
    R(g, x + 6, b - 18 + a, 5, 5, '#D9482E'); R(g, x + 7, b - 17 + a, 3, 3, '#F2EEE6'); R(g, x + 8, b - 16 + a, 1, 1, '#D9482E');
  }
}

/** Le pêcheur, de dos, assis au bord du quai, chapeau de paille et canne tendue vers la mer. */
export function pecheur(g, x, b, t) {
  const v = '#4E6A8A', bob = t ? Math.round(Math.sin(t * 1.8)) : 0;
  R(g, x - 12, b - 6, 6, 6, '#6E8AA0'); R(g, x - 12, b - 6, 6, 1, '#9CB4C4'); R(g, x - 11, b - 8, 4, 2, '#C9CDD4');
  R(g, x - 4, b - 11, 9, 11, v); R(g, x - 4, b - 11, 9, 1, clair(v, 0.2)); R(g, x, b - 10, 1, 9, ombre(v, 0.2));
  R(g, x - 2, b - 14, 5, 3, '#C89870');
  R(g, x - 6, b - 15, 13, 2, '#D8C08A'); R(g, x - 6, b - 15, 13, 1, '#EAD6A2'); R(g, x - 3, b - 18, 7, 3, '#D8C08A'); R(g, x - 3, b - 16, 7, 1, '#A3302A');
  R(g, x + 4, b - 10, 3, 2, v);
  trait(g, x + 6, b - 10, x + 20, b - 36, '#5A3A26');
  trait(g, x + 20, b - 36, x + 24, b - 9 + bob, 'rgba(230,230,230,0.6)');
  R(g, x + 23, b - 10 + bob, 2, 2, '#E8463C'); R(g, x + 23, b - 10 + bob, 2, 1, '#FFFFFF');
}

/** Le vieil homme de l'arrêt de bus, un peu voûté, casquette et canne. */
export function vieux(g, x, b, t) {
  const veste = '#7A5A3A', d = t && Math.sin(t * 0.7) > 0.6 ? 1 : 0;
  R(g, x - 2, b - 7, 2, 7, '#5E5E66'); R(g, x + 1, b - 7, 2, 7, '#5E5E66'); R(g, x - 3, b - 1, 3, 1, '#2A2420'); R(g, x + 1, b - 1, 3, 1, '#2A2420');
  R(g, x - 3, b - 15, 7, 8, veste); R(g, x - 2, b - 16, 7, 2, veste); R(g, x - 3, b - 15, 1, 8, ombre(veste, 0.2)); R(g, x, b - 14, 1, 6, clair(veste, 0.2));
  R(g, x - 1 + d, b - 21, 5, 5, '#D8A880'); R(g, x - 2 + d, b - 22, 7, 2, '#5A5A62'); R(g, x + 3 + d, b - 21, 2, 1, '#5A5A62');
  R(g, x + d, b - 19, 1, 1, '#2A2420'); R(g, x + 2 + d, b - 19, 1, 1, '#2A2420'); R(g, x, b - 18, 4, 1, '#B8B4AC');
  R(g, x + 3, b - 10, 2, 2, '#D8A880'); trait(g, x + 4, b - 9, x + 6, b - 1, '#5A3A26');
}

/** Ce que disent les habitants, d'ordinaire (le japonais entre accolades porte sa lecture). */
export const REPLIQUES = Object.freeze({
  moine: [
    'Le moine s’incline, sans lâcher son balai : « Ici, on balaie les feuilles même quand il n’y en a plus. C’est le cœur qu’on balaie. »',
    '« 一期一会{いちごいちえ} : chaque rencontre n’a lieu qu’une fois. Prenez votre temps, la forêt ne presse personne. »',
    '« Le grand cèdre a plus de huit cents ans. Il a vu passer bien des promeneurs, et il ne les juge pas. »',
    '« Respirez. On appelle cela 森林浴{しんりんよく}, le bain de forêt. »',
    '« Au temple, on joint les mains, 合掌{がっしょう}, et l’on s’incline. En général, on ne frappe pas dans ses mains : cela, c’est au sanctuaire. »',
  ],
  obaasan: [
    '« あら、いらっしゃい。 L’eau est bonne aujourd’hui. Un bain, et les épaules se dénouent. »',
    '« Après le bain, un コーヒー牛乳{ぎゅうにゅう} bien frais. C’est la règle, ici. »',
    '« Le singe vient tous les jours. Il ne dit rien, comme moi. »',
    '« On se lave avant d’entrer dans l’eau. Et la petite serviette ne va pas dans le bain : on la pose sur la tête. »',
  ],
  pecheur: [
    '« Ça ne mord pas aujourd’hui. Mais la mer est belle, alors ça va. »',
    '« Mon grand-père pêchait déjà ici. 大漁{たいりょう} : une belle pêche, c’est ce qu’on se souhaite entre pêcheurs. »',
    '« Le phare tourne toute la nuit. Chaque phare a son rythme : les anciens le reconnaissent de loin. »',
    '« En été, pour 灯籠流{とうろうなが}し, on pose des lanternes sur l’eau pour les ancêtres. Elles partent vers le large. »',
  ],
  vieux: [
    '« Le bus de la montagne ? Il passe quand il passe. Au bout, il y a le vieux temple de la forêt et son onsen. »',
    '« バス停{てい}, l’arrêt de bus. Moi, j’attends surtout pour bavarder. »',
    '« Le vélo rouge, là ? Prenez-le, il mène au cap. Dans ce quartier, on ne vole rien. »',
  ],
});
export const SALUTS = Object.freeze({ matin: 'おはようございます。', jour: 'こんにちは。', soir: 'こんばんは。', nuit: 'こんばんは。' });
