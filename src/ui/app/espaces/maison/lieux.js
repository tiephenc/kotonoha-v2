// KOTONOHA 2 · tous les lieux peints, par id : les pièces de la maison (pieces.js), le quartier (quartier.js), la gare,
// l'aéroport et l'escale (voyages.js), le temple de la forêt, son onsen et le port du cap (nature.js). Le moteur (moteur.js) ne connaît que ce registre.
import { PEINTRES as MAISON, normal } from './pieces.js';
import { QUARTIER } from './quartier.js';
import { VOYAGES } from './voyages.js';
import { NATURE } from './nature.js';

export const PEINTRES = Object.freeze({ ...MAISON, ...QUARTIER, ...VOYAGES, ...NATURE });
export { normal };
