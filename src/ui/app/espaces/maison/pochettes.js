// KOTONOHA 2 · pochettes des DVD et couvertures des livres de la maison, en pixel art (32 × 46 pixels). Ce ne sont PAS les
// affiches ni les couvertures des éditeurs (œuvres protégées, et le site n'utilise que des images originales) : chaque pochette
// est une composition originale qui évoque l'œuvre par un motif simple (la pluie, un bol fumant, une comète…), ses couleurs et
// son titre japonais. Aucun personnage des œuvres n'est dessiné.
import { R } from './decor.js';

export const PL = 32, PH = 46;

const ciel = (g, haut, bas, y1 = PH) => { for (let y = 0; y < y1; y++) { const k = y / y1; R(g, 0, y, PL, 1, k < 0.5 ? haut : bas); } };
const degrade = (g, couleurs, y0 = 0, y1 = PH) => { const n = couleurs.length, hb = (y1 - y0) / n; couleurs.forEach((c, i) => R(g, 0, y0 + i * hb, PL, Math.ceil(hb), c)); };
const etoiles = (g, n, graine = 7, c = '#F2EEE6', y1 = 24) => { let s = graine; for (let i = 0; i < n; i++) { s = (s * 9301 + 49297) % 233280; const x = s % PL; s = (s * 9301 + 49297) % 233280; R(g, x, s % y1, 1, 1, c); } };

/** Les motifs : chacun peint une scène originale sur toute la pochette. `t` : secondes (0 : image fixe). */
const MOTIFS = {
  pluie(g, t) { // un arrêt de bus de campagne sous la pluie, un parapluie
    degrade(g, ['#1E2A22', '#24342A', '#2C3E30', '#34483A']);
    for (let x = 0; x < PL; x += 3) R(g, x, 6 + ((x * 7) % 5), 3, 14, x % 2 ? '#1B2A22' : '#22362A');
    R(g, 0, 34, PL, 12, '#4A4038'); R(g, 0, 34, PL, 1, '#5E5048');
    R(g, 22, 18, 1, 16, '#8A8E96'); R(g, 20, 16, 5, 4, '#C9BFA8'); R(g, 21, 17, 3, 2, '#A3302A');
    R(g, 8, 22, 9, 2, '#E9C46A'); R(g, 7, 24, 11, 1, '#B8862B'); R(g, 12, 25, 1, 8, '#4A3B30');
    for (let k = 0; k < 18; k++) { const x = (k * 11 + Math.floor((t || 0) * 30)) % PL, y = (k * 7 + Math.floor((t || 0) * 60)) % 34; R(g, x, y, 1, 2, 'rgba(168,208,220,0.6)'); }
  },
  mer(g) { // deux silhouettes assises face à la mer calme, un phare au loin
    degrade(g, ['#E8C8A0', '#E8B890', '#D8A880'], 0, 24);
    for (let y = 24; y < 34; y++) R(g, 0, y, PL, 1, y % 2 ? '#6E8AA0' : '#7FA7C9');
    R(g, 26, 17, 2, 7, '#F2EEE6'); R(g, 26, 16, 2, 1, '#A3302A');
    R(g, 0, 34, PL, 12, '#8D7A5A'); R(g, 0, 34, PL, 1, '#A8946E');
    R(g, 9, 29, 3, 5, '#2A2420'); R(g, 9, 27, 3, 2, '#2A2420'); R(g, 14, 30, 3, 4, '#3A3028'); R(g, 14, 28, 3, 2, '#3A3028');
  },
  cerisiers(g) { // des fleurs de cerisier au-dessus d'un petit comptoir à dorayaki
    degrade(g, ['#F7E2E6', '#F2D2D8', '#EAC2CA']);
    for (let i = 0; i < 40; i++) { const x = (i * 13) % PL, y = (i * 7) % 20; R(g, x, y, 2, 2, i % 3 ? '#E8A0A8' : '#F2C9D0'); }
    R(g, 3, 4, 1, 14, '#6B4226'); R(g, 28, 2, 1, 16, '#6B4226');
    R(g, 4, 26, 24, 12, '#8D5A3B'); R(g, 4, 26, 24, 2, '#A87048'); R(g, 4, 24, 24, 2, '#2C4A7E');
    for (const x of [8, 14, 20]) { R(g, x, 30, 5, 3, '#B8762B'); R(g, x, 31, 5, 1, '#6B3A1E'); }
  },
  hanabi(g, t) { // des feux d'artifice derrière les toits, qu'on entend sans les voir
    degrade(g, ['#0E0B1C', '#1E1A33', '#2A2444']);
    const p = t ? (t * 0.6) % 1 : 0.6;
    for (const [cx, cy, c] of [[10, 10, '#E8703A'], [22, 7, '#E9C46A'], [17, 15, '#E8467C']]) for (let a = 0; a < 12; a++) { const r = 2 + p * 6; R(g, cx + Math.round(Math.cos(a / 1.9) * r), cy + Math.round(Math.sin(a / 1.9) * r), 1, 1, c); }
    for (let x = 0; x < PL; x += 8) { R(g, x, 26 - (x % 16 ? 2 : 0), 8, 20, '#1B1626'); R(g, x - 1, 25 - (x % 16 ? 2 : 0), 10, 2, '#2A2420'); }
    R(g, 12, 32, 3, 3, '#F0C070'); R(g, 4, 30, 2, 3, '#F0C070');
  },
  noren(g) { // une ruelle la nuit : la lanterne rouge et le rideau d'un petit restaurant
    degrade(g, ['#0E0B1C', '#1E1A33']);
    R(g, 4, 8, 24, 38, '#3A2A1E'); R(g, 6, 20, 20, 26, '#F0C070');
    for (let i = 0; i < 4; i++) R(g, 6 + i * 5, 14, 4, 10, '#2C3A4A');
    R(g, 6, 14, 20, 1, '#1E1A33');
    R(g, 25, 6, 6, 8, '#A3302A'); R(g, 26, 7, 4, 6, '#D9584F'); R(g, 27, 9, 2, 2, '#F2EEE6');
    R(g, 0, 42, PL, 4, '#2A2420');
  },
  bol(g, t) { // un bol de nouilles fumant sur un comptoir
    degrade(g, ['#E9E2CF', '#DDD2B8']);
    R(g, 0, 30, PL, 16, '#8D5A3B'); R(g, 0, 30, PL, 1, '#A87048');
    R(g, 6, 22, 20, 9, '#A3302A'); R(g, 7, 22, 18, 2, '#F2E2C0'); R(g, 8, 30, 16, 2, '#7A2420'); R(g, 10, 21, 3, 2, '#E9C46A'); R(g, 17, 21, 4, 2, '#606C38');
    R(g, 22, 12, 1, 10, '#4A3B30'); R(g, 24, 11, 1, 11, '#4A3B30');
    for (let k = 0; k < 4; k++) { const u = t ? ((t * 0.5 + k / 4) % 1) : k / 4; R(g, 10 + k * 3 + Math.round(Math.sin((t || 0) * 2 + k)), 18 - u * 12, 1, 2, `rgba(160,150,140,${(0.7 * (1 - u)).toFixed(2)})`); }
  },
  enfance(g) { // une rue d'été, un cerf-volant dans le ciel
    degrade(g, ['#A9C8D4', '#C8DCD8']);
    R(g, 20, 6, 6, 6, '#E8463C'); R(g, 22, 8, 2, 2, '#E9C46A'); for (let k = 0; k < 14; k++) R(g, 18 - k, 12 + k * 1.4, 1, 1, '#4A3B30');
    R(g, 0, 26, PL, 8, '#D8CCB0'); R(g, 0, 26, PL, 2, '#4A3B30'); R(g, 4, 28, 6, 6, '#6E8AA0');
    R(g, 0, 34, PL, 12, '#B8A88A');
  },
  vapeur(g, t) { // un petit train qui traverse une mer peu profonde, des lanternes au loin
    degrade(g, ['#E8A070', '#E8C090', '#7FA7C9'], 0, 22);
    for (let y = 22; y < 46; y++) R(g, 0, y, PL, 1, y % 3 ? '#5E86A6' : '#7FA7C9');
    R(g, 0, 26, PL, 1, '#4A3B30');
    const x = t ? Math.round((t * 4) % 40) - 8 : 6;
    R(g, x, 20, 14, 6, '#A3302A'); R(g, x + 1, 21, 12, 2, '#F0C070'); R(g, x + 14, 22, 2, 4, '#7A2420');
    for (const lx of [24, 28]) { R(g, lx, 14, 2, 3, '#F0A050'); }
  },
  champ(g) { // un champ de fleurs sur une colline, un ciel de fin d'été
    degrade(g, ['#C8DCD8', '#D8E4D0'], 0, 22);
    R(g, 0, 18, PL, 4, '#8DB36B'); R(g, 0, 22, PL, 24, '#6E9A50');
    for (let i = 0; i < 30; i++) R(g, (i * 11) % PL, 24 + ((i * 7) % 20), 1, 1, i % 2 ? '#F2EEE6' : '#E9C46A');
    R(g, 22, 8, 8, 3, '#F2EEE6'); R(g, 4, 5, 6, 2, '#F2EEE6');
  },
  comete(g, t) { // une comète qui se divise dans le ciel du soir, au-dessus d'un lac
    degrade(g, ['#1E1A33', '#3A2E5E', '#7B5CD6', '#E8A0A8'], 0, 30);
    etoiles(g, 18, 3);
    const d = t ? Math.round(Math.sin(t) * 1) : 0;
    for (let k = 0; k < 14; k++) R(g, 6 + k, 4 + k + d, 1, 1, `rgba(255,232,163,${(1 - k / 14).toFixed(2)})`);
    for (let k = 0; k < 10; k++) R(g, 8 + k, 8 + k + d, 1, 1, `rgba(79,216,232,${(1 - k / 10).toFixed(2)})`);
    for (let y = 30; y < 46; y++) R(g, 0, y, PL, 1, y % 2 ? '#2A2444' : '#3A2E5E');
  },
  neige(g, t) { // une forêt sous la neige, des traces qui filent
    degrade(g, ['#C8D4E0', '#E2E8EE']);
    for (const [x, hgt] of [[3, 18], [11, 24], [21, 20], [28, 16]]) { for (let y = 0; y < hgt; y++) R(g, x - Math.floor(y / 4), 30 - hgt + y, 1 + Math.floor(y / 2), 1, '#3E6B48'); }
    R(g, 0, 30, PL, 16, '#F2F4F6');
    for (let i = 0; i < 8; i++) R(g, 4 + i * 3, 36 + (i % 2), 1, 1, '#9AA4B0');
    for (let k = 0; k < 14; k++) R(g, (k * 9 + Math.floor((t || 0) * 6)) % PL, (k * 5 + Math.floor((t || 0) * 10)) % 30, 1, 1, '#FFFFFF');
  },
  tournesol(g) { // un grand tournesol dans un ciel d'été
    degrade(g, ['#7FB8D8', '#A8D0DC']);
    R(g, 15, 22, 2, 24, '#606C38'); R(g, 17, 30, 5, 2, '#8A9A5B');
    for (let a = 0; a < 12; a++) R(g, 15 + Math.round(Math.cos(a / 1.9) * 7), 15 + Math.round(Math.sin(a / 1.9) * 7), 3, 3, '#E9C46A');
    R(g, 12, 12, 8, 8, '#6B4226'); R(g, 13, 13, 6, 6, '#8D5A3B');
  },
  pelote(g) { // une pelote de laine et un bol de lait sur un parquet
    degrade(g, ['#F2E2C0', '#E9D2A8']);
    R(g, 0, 32, PL, 14, '#B8865A'); for (let x = 0; x < PL; x += 6) R(g, x, 32, 1, 14, '#9A6E44');
    R(g, 8, 24, 10, 10, '#C46A78'); R(g, 9, 25, 8, 1, '#E8A0A8'); R(g, 9, 29, 8, 1, '#E8A0A8'); for (let k = 0; k < 10; k++) R(g, 18 + k, 32 + (k % 3), 1, 1, '#C46A78');
    R(g, 20, 34, 9, 3, '#F2EEE6'); R(g, 20, 34, 9, 1, '#FFFFFF');
  },
  cafe(g, t) { // une tasse de café fumante sur une table de bois
    degrade(g, ['#3A2A1E', '#4A3626']);
    R(g, 0, 30, PL, 16, '#6B4226'); R(g, 0, 30, PL, 1, '#8D5A3B');
    R(g, 9, 20, 12, 11, '#F2EEE6'); R(g, 10, 21, 10, 2, '#4A2E1A'); R(g, 21, 23, 3, 5, '#F2EEE6'); R(g, 22, 24, 1, 3, '#4A3626');
    R(g, 6, 31, 18, 2, '#E9E2CF');
    for (let k = 0; k < 3; k++) { const u = t ? ((t * 0.4 + k / 3) % 1) : k / 3; R(g, 12 + k * 3 + Math.round(Math.sin((t || 0) * 2 + k)), 18 - u * 12, 1, 2, `rgba(233,226,207,${(0.7 * (1 - u)).toFixed(2)})`); }
  },
  horloge(g) { // une horloge et une tasse : le café où le temps se replie
    degrade(g, ['#2A2444', '#3A2E4E']);
    R(g, 8, 6, 16, 16, '#C9BFA8'); R(g, 9, 7, 14, 14, '#F2EEE6'); R(g, 15, 9, 2, 6, '#2A2420'); R(g, 16, 14, 5, 2, '#2A2420');
    R(g, 0, 32, PL, 14, '#6B4226'); R(g, 11, 26, 10, 7, '#F2EEE6'); R(g, 12, 27, 8, 1, '#4A2E1A');
  },
  escargot(g) { // un escargot sur une feuille, une cuisine au loin
    degrade(g, ['#E9E2CF', '#D8E4C0']);
    R(g, 2, 30, 28, 8, '#606C38'); R(g, 4, 29, 24, 2, '#8A9A5B');
    R(g, 10, 20, 10, 10, '#B8762B'); R(g, 12, 22, 6, 6, '#E9C46A'); R(g, 14, 24, 2, 2, '#B8762B'); R(g, 20, 26, 6, 3, '#C9BFA8'); R(g, 25, 23, 1, 3, '#C9BFA8'); R(g, 23, 23, 1, 3, '#C9BFA8');
  },
  superette(g) { // une supérette éclairée la nuit
    degrade(g, ['#0E0B1C', '#1E1A33']);
    R(g, 2, 12, 28, 30, '#E9E2CF'); R(g, 2, 12, 28, 4, '#3E6B48'); R(g, 2, 15, 28, 1, '#E8463C');
    R(g, 4, 18, 24, 18, '#FFF4C8'); for (let y = 20; y < 34; y += 4) R(g, 5, y, 22, 1, '#C9BFA8');
    R(g, 13, 26, 6, 10, '#A8D0DC'); R(g, 0, 42, PL, 4, '#2A2420');
  },
  chat(g) { // un chat noir assis sur un mur, sous la lune (un chat quelconque, pas celui du roman)
    degrade(g, ['#1E1A33', '#2A2444']);
    R(g, 22, 5, 6, 6, '#F2EEE6'); R(g, 23, 5, 5, 1, '#C9C2B5');
    R(g, 0, 30, PL, 16, '#8C8C8C'); for (let x = 0; x < PL; x += 6) R(g, x, 30, 1, 16, '#6E6E6E'); R(g, 0, 30, PL, 1, '#A8A8A8');
    R(g, 10, 22, 8, 8, '#0E0B1C'); R(g, 11, 18, 6, 5, '#0E0B1C'); R(g, 11, 17, 1, 2, '#0E0B1C'); R(g, 16, 17, 1, 2, '#0E0B1C'); R(g, 12, 20, 1, 1, '#E9C46A'); R(g, 15, 20, 1, 1, '#E9C46A');
    R(g, 18, 26, 1, 8, '#0E0B1C');
  },
  ours(g) { // un comptoir de café, une tasse et une banquise par la fenêtre
    degrade(g, ['#A8D0DC', '#C8E4EC'], 0, 26);
    R(g, 2, 4, 28, 20, '#E9E2CF'); R(g, 4, 6, 24, 16, '#7FB8D8'); R(g, 4, 16, 24, 6, '#F2F4F6');
    R(g, 0, 26, PL, 20, '#8D5A3B'); R(g, 0, 26, PL, 2, '#A87048'); R(g, 12, 30, 8, 6, '#F2EEE6'); R(g, 13, 31, 6, 1, '#6B4226');
  },
  lanterne(g) { // un livre de contes : une lanterne de papier et des pins
    degrade(g, ['#2C3A4A', '#3A4A5A']);
    R(g, 13, 14, 6, 10, '#E8703A'); R(g, 14, 15, 4, 8, '#FFD08A'); R(g, 13, 13, 6, 1, '#2A2420'); R(g, 13, 24, 6, 1, '#2A2420');
    for (const x of [3, 26]) for (let y = 0; y < 12; y++) R(g, x - Math.floor(y / 3), 26 + y, 1 + Math.floor(y / 1.5), 1, '#3E6B48');
  },
  vague(g) { // un conte de la mer : une vague et une tortue
    degrade(g, ['#E8D8B8', '#E9E2CF'], 0, 20);
    for (let y = 20; y < 46; y++) R(g, 0, y, PL, 1, y % 3 ? '#3B6E8C' : '#4E86A6');
    for (let x = 0; x < PL; x++) R(g, x, 18 + Math.round(Math.sin(x / 3) * 2), 1, 2, '#F2EEE6');
    R(g, 12, 30, 8, 5, '#606C38'); R(g, 13, 30, 6, 1, '#8A9A5B'); R(g, 20, 31, 3, 3, '#8A9A5B');
  },
  bambou(g) { // un conte de la lune : des bambous et une lueur
    degrade(g, ['#1E2A3A', '#2C3E50']);
    R(g, 20, 4, 8, 8, '#F2EEE6');
    for (const x of [4, 10, 16, 25]) { R(g, x, 0, 3, PH, '#3E6B48'); for (let y = 6; y < PH; y += 9) R(g, x, y, 3, 1, '#606C38'); }
    R(g, 10, 30, 3, 6, '#FFE8A3');
  },
  journal(g) { // un journal du jour, plié, et une tasse
    degrade(g, ['#E9E2CF', '#DDD2B8']);
    R(g, 4, 8, 24, 30, '#F7F0E0'); R(g, 4, 8, 24, 5, '#2C4A7E'); R(g, 6, 9, 10, 3, '#F7F0E0');
    for (let y = 16; y < 36; y += 3) { R(g, 6, y, 9, 1, '#8C8C8C'); R(g, 17, y, 9, 1, '#8C8C8C'); }
    R(g, 17, 16, 9, 7, '#A8D0DC');
  },
  etagere(g) { // une bibliothèque numérique : des rayons de livres anciens
    degrade(g, ['#4A3626', '#57402C']);
    const dos = ['#A3302A', '#2C4A7E', '#606C38', '#B8862B', '#5B3A6E', '#8D5A3B'];
    for (const y of [4, 18, 32]) { R(g, 2, y + 11, 28, 2, '#8D5A3B'); for (let i = 0; i < 9; i++) R(g, 3 + i * 3, y + (i % 3), 2, 11 - (i % 3), dos[(i + y) % dos.length]); }
  },
  pile(g) { // une pile de petits livres gradués, du plus simple au plus épais
    degrade(g, ['#E9E2CF', '#F2E2C0']);
    const c = ['#E8463C', '#E9C46A', '#606C38', '#2C4A7E', '#5B3A6E'];
    c.forEach((k, i) => { R(g, 6 + i, 36 - i * 6, 20 - i * 2, 5, k); R(g, 6 + i, 36 - i * 6, 20 - i * 2, 1, '#F7F0E0'); });
  },
  diplome(g) { // un certificat et son sceau rouge
    degrade(g, ['#2A2444', '#3A2E4E']);
    R(g, 4, 8, 24, 30, '#F7F0E0'); R(g, 5, 9, 22, 28, '#E9E2CF'); R(g, 5, 9, 22, 1, '#B8862B'); R(g, 5, 36, 22, 1, '#B8862B');
    for (let y = 14; y < 28; y += 3) R(g, 8, y, 16 - (y % 2) * 4, 1, '#4A3B30');
    R(g, 19, 29, 5, 5, '#A3302A'); R(g, 20, 30, 3, 3, '#D9584F');
  },
  rouleau(g) { // une fiche culture : un rouleau déroulé
    degrade(g, ['#E9E2CF', '#DDD2B8']);
    R(g, 6, 6, 20, 34, '#F7F0E0'); R(g, 5, 5, 22, 2, '#8D5A3B'); R(g, 5, 39, 22, 2, '#8D5A3B');
    for (let y = 11; y < 36; y += 4) R(g, 9, y, 14 - (y % 8 ? 4 : 0), 1, '#4A3B30');
    R(g, 20, 32, 4, 4, '#A3302A');
  },
};
export const NOMS_MOTIFS = Object.freeze(Object.keys(MOTIFS));

/** Le motif de chaque œuvre (titre français) ; à défaut, d'après le genre. */
const PAR_TITRE = {
  'Mon voisin Totoro': ['pluie', '#3E6B48'], 'Voyage à Tokyo': ['mer', '#2A2420'], 'Les Délices de Tokyo': ['cerisiers', '#C46A78'],
  'Une affaire de famille': ['hanabi', '#E8703A'], 'Midnight Diner': ['noren', '#A3302A'], 'Le Gourmet solitaire': ['bol', '#2A2420'],
  'Chibi Maruko-chan': ['enfance', '#E8463C'], 'Le Voyage de Chihiro': ['vapeur', '#A3302A'], 'Dans un recoin de ce monde': ['champ', '#606C38'],
  'Your Name': ['comete', '#7B5CD6'], 'Les Enfants loups, Ame et Yuki': ['neige', '#2C4A7E'],
  'Yotsuba&!': ['tournesol', '#E9C46A'], 'Chi, une vie de chat': ['pelote', '#C46A78'], 'Shirokuma Café': ['ours', '#2C4A7E'],
  'Tant que le café est encore chaud': ['horloge', '#B8862B'], 'Le Restaurant de l’amour retrouvé': ['escargot', '#606C38'],
  'La Fille de la supérette': ['superette', '#3E6B48'], 'Je suis un chat': ['chat', '#2A2420'],
  'NEWS WEB EASY': ['journal', '#2C4A7E'], 'Aozora Bunko': ['etagere', '#8D5A3B'], 'Lectures graduées': ['pile', '#E9C46A'], 'Le site officiel du JLPT': ['diplome', '#A3302A'],
  'Urashima Tarō': ['vague', '#2C4A7E'], 'La princesse Kaguya': ['bambou', '#3E6B48'],
};
/** Le motif et la couleur d'une œuvre. */
export function motifDe(titre, type = '') {
  if (PAR_TITRE[titre]) return PAR_TITRE[titre];
  if (type === 'fiche') return ['rouleau', '#8D5A3B'];
  if (type === 'histoire') return ['lanterne', '#A3302A'];
  return ['cafe', '#4A3B30'];
}

/** Peint la pochette d'une œuvre (le titre japonais s'affiche à côté, en texte, pour rester lisible et accessible). */
export function peindrePochette(g, titre, type = '', t = 0) {
  const [m, c] = motifDe(titre, type);
  g.clearRect(0, 0, PL, PH);
  MOTIFS[m](g, t);
  R(g, 0, 0, PL, 1, c); R(g, 0, PH - 1, PL, 1, c); R(g, 0, 0, 1, PH, c); R(g, PL - 1, 0, 1, PH, c);
}
