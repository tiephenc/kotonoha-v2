// KOTONOHA 2 · tous les lieux peints, par id : les pièces de la maison (pieces.js), le quartier (quartier.js), la gare,
// l'aéroport et l'escale (voyages.js). Le moteur (moteur.js) ne connaît que ce registre.
import { PEINTRES as MAISON, normal } from './pieces.js';
import { QUARTIER } from './quartier.js';
import { VOYAGES } from './voyages.js';

export const PEINTRES = Object.freeze({ ...MAISON, ...QUARTIER, ...VOYAGES });
export { normal };
