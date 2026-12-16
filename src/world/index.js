import { home } from './zones/home.js';
import { street } from './zones/street.js';
import { mall, kitchen, bakery, dungeon, basement, retirement, hoarfrost, church } from './zones/tracks.js';

// Zone registry. Doors reference zones by id and arrive at a door id in the target zone.
export const ZONES = { home, street, mall, kitchen, bakery, dungeon, basement, retirement, hoarfrost, church };
export const START_ZONE = 'home';
