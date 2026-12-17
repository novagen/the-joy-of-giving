import { home } from './zones/home.js';
import { street } from './zones/street.js';
import { shop } from './zones/shop.js';
import { mall, kitchen, bakery, dungeon, basement, retirement, hoarfrost, freezer, church, crypt } from './zones/tracks.js';

// Zone registry. Doors reference zones by id and arrive at a door id in the target zone.
export const ZONES = { home, street, shop, mall, kitchen, bakery, dungeon, basement, retirement, hoarfrost, freezer, church, crypt };
export const START_ZONE = 'home';
