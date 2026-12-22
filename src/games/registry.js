import { meta } from './bridge-builder/meta.js';

export const games = [
  { ...meta, load: () => import('./bridge-builder/game.js') },
];
