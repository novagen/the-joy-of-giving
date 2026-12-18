import * as THREE from 'three';
import { ZoneKit, mat, glow, xmasTree, present, candle, snowman, figure } from '../../engine/kit.js';
import { dungeonZone, buildDungeon } from '../../engine/dungeon.js';
import { tileTex, stainTex, gingerTex, stoneTex, iceTex, plainTex, brickTex, screenTex, wallpaperTex, woodTex, rugTex, linoTex, marbleTex, grateTex, hedgeTex, frostedTex, snowTex, momPortraitTex } from '../../engine/textures.js';
import { cart } from './street.js';
import * as MAPS from './maps.js';

// One zone per album track, each a Diablo-style dungeon drawn as an ASCII map (maps.js, drawn by
// tools/maps/build.py): rooms, corridors and mazes, monster packs spread through it ('m') and the
// champion at the far end ('B'). Two tracks go deeper: the church has a crypt, the freezer house
// has ice caves under it. Monster types live in src/enemyTypes.js, weapons in src/weapons.js.

// ---------- little helpers for placing props on map marks ----------
const each = (D, ch, fn) => (D.marks[ch] || []).forEach((m, n) => fn(m, n));
// a sign hung on the wall next to floor cell m; it hides when that wall is cut away
function wallSign(k, D, m, lines, { up = 2.3, w = 2.6, h = 0.8, opts = {}, emissive = 0.6 } = {}) {
  const p = D.onWall(m.i, m.j, up); if (!p) return null;
  return D.mount(k.sign(lines, p.x, p.y, p.z, { w, h, rotY: p.rotY, opts, emissive }), p.cut[0], p.cut[1]);
}
function wallPic(k, D, m, tex, w, h, up = 1.6) {
  const p = D.onWall(m.i, m.j, up); if (!p) return null;
  return D.mount(k.picture(tex, p.x, p.y, p.z, w, h, p.rotY), p.cut[0], p.cut[1]);
}
const SIGN = (bg, fg, border = fg) => ({ bg, fg, border });

// ---------- Track 2: The Joy of Giving (the MEGAMALL) ----------
// Entrance atrium, a concourse of shops you walk into, the food court, the MEGAMART and Santa's grotto.
export const mall = dungeonZone({
  id: 'mall', name: 'MEGAMALL', track: { n: 2, title: 'The Joy of Giving' },
  map: MAPS.mall, floorMap: MAPS.mallFloors, lootId: 'salesign',
  walls: { '#': {}, '=': {}, '-': {}, k: {}, p: {}, W: {} },
  monsters: [['shopper', 9], ['doorbuster', 4]], champion: { type: 'mallsanta', name: 'Mall Santa, Back From Break' },
  tagline: 'You cut the line? YOU MADE THE LIST!',
  bg: 0x050403, heroLight: 18,
  doors: {
    1: { id: 'street', to: 'street', toDoor: 'mall', label: 'Exit to the street', sub: 'Elm Street', glowColor: 0x6090ff, signText: 'EXIT' },
    2: { id: 'service', to: 'bakery', toDoor: 'mall', label: 'Service corridor', sub: 'Smells like gingerbread and fear', glowColor: 0xffa040, signText: 'STAFF ONLY' },
  },
  build() {
    const k = new ZoneKit(this), L = this.layout;
    const D = buildDungeon(k, L, {
      floor: () => marbleTex(), doors: this.doors, torch: { color: 0xf4f8ff, intensity: 4, distance: 11, style: 'fluoro' },
      floors: {
        a: { tex: () => marbleTex(), tile: 4, rough: 0.35 },
        s: { tex: () => woodTex('#a08060'), tile: 3 },
        f: { tex: () => tileTex('#f0e6c8', '#c8402a', 8), tile: 4 },
        k: { tex: () => linoTex('#d8d8d0'), tile: 4, rough: 0.5 },
        g: { tex: () => rugTex('#7a0a12', '#901420', '#d9a441'), tile: 3 },
      },
      walls: {
        '#': { tex: () => plainTex('#d8d0c0', 0.06), h: 4, cap: 0x6a6460 },
        W: { material: glassMat(), h: 3.2, t: 0.2, low: 0.35, cap: 0xc0c8d0 }, // shop windows
        '=': { tex: shelfTex, h: 2.5, t: 1.1, low: 0.45, tile: 2, cap: 0x9a9aa6 }, // megastore shelving, stuffed with crap
        '-': { color: 0xb01020, h: 0.95, t: 0.12, low: 0.6, cap: 0xd9a441 }, // queue rope
        k: { tex: () => plainTex('#3a3a44', 0.1), h: 1.05, t: 1.2, low: 0.6, cap: 0x8a8a96 }, // counters and checkouts
        p: { tex: () => woodTex('#8a6a3a'), h: 1.3, t: 1.6, low: 0.5, cap: 0x6a4a22 }, // pallets of boxes
      },
    });
    // ---- the shops: a name over the door, the same name inside, and stock that fits ----
    const shops = [
      { door: 14, name: ['BOXING GLOVES', '2 FOR 1'], col: '#a00' },
      { door: 22, name: ['SOCKS.', 'AGAIN.'], col: '#246' },
      { door: 30, name: ['KNUCKLE', 'SANDWICH CO'], col: '#640' },
      { door: 37, name: ['RETURNS', 'FUCK NO'], col: '#000' },
    ];
    shops.forEach(({ door, name, col }, n) => {
      const o = { bg: col, fg: '#fff', border: '#fc0' };
      const sg = k.sign(name, L.x(door), 3.5, L.z(9) + 0.12, { w: 4.4, h: 1.1, opts: o, emissive: 0.9 });
      D.mount(sg, L.x(door), L.z(9));
      const h = D.marks.h[n]; if (h) wallSign(k, D, h, name, { up: 3, w: 3.4, h: 0.85, opts: o });
    });
    // BOXING GLOVES: racks of gloves, hanging in pairs
    each(D, 'R', (m) => {
      k.box(1.6, 0.06, 0.06, mat(0xc0c4cc, { metalness: 0.8, roughness: 0.2 }), m.x, 1.5, m.z, { collide: false });
      for (const dx of [-0.7, 0.7]) k.box(0.06, 1.5, 0.06, mat(0xc0c4cc, { metalness: 0.8 }), m.x + dx, 0, m.z, { collide: false });
      for (let n = 0; n < 6; n++) k.sphere(0.13, mat([0xb01010, 0x1a1a1a, 0x2050c0][n % 3], { roughness: 0.4 }), m.x - 0.6 + n * 0.24, 1.25, m.z + (n % 2 ? 0.08 : -0.08)).scale.set(0.9, 1.2, 0.8);
      k.collider(m.x - 0.8, m.x + 0.8, m.z - 0.3, m.z + 0.3);
    });
    // SOCKS: display tables heaped with socks
    each(D, 'q', (m, n) => {
      k.box(1.6, 0.8, 1, mat(0xe8e0d0), m.x + 1, 0, m.z);
      for (let s = 0; s < 10; s++) k.box(0.3, 0.08, 0.14, mat([0xc01818, 0x20a040, 0xf0f0f0, 0x8a2ab0, 0xd9a441][(s + n) % 5]), m.x + 0.4 + (s % 5) * 0.28, 0.8 + Math.floor(s / 5) * 0.08, m.z - 0.2 + (s % 3) * 0.16, { collide: false, rotY: s });
    });
    // tables with chairs (sandwich shop, food court)
    each(D, 'y', (m) => {
      k.cyl(0.6, 0.6, 0.06, mat(0xe8e0d0), m.x, 0.75, m.z, { collide: false });
      k.cyl(0.06, 0.06, 0.75, mat(0x888888, { metalness: 0.6 }), m.x, 0, m.z);
      for (let c = 0; c < 4; c++) { const a = c * Math.PI / 2 + 0.4; k.box(0.45, 0.45, 0.45, mat(0xc8402a), m.x + Math.cos(a) * 0.95, 0, m.z + Math.sin(a) * 0.95, { collide: false, rotY: a }); }
      k.collider(m.x - 0.7, m.x + 0.7, m.z - 0.7, m.z + 0.7);
    });
    // RETURNS: mountains of returned presents behind the desk
    each(D, 'j', (m) => { for (let n = 0; n < 9; n++) present(k, m.x - 0.8 + (n % 3) * 0.7, m.z - 0.5 + Math.floor(n / 3) * 0.5, 0.5 + (n % 2) * 0.2, [0xb01818, 0x2050c0, 0x20a040, 0xd9a441][n % 4]); k.collider(m.x - 1.1, m.x + 1.1, m.z - 0.8, m.z + 0.8); });
    // food court stalls: a lit sign over each counter
    const stalls = [['MEATBALL', 'HUT'], ['GLÖGG', 'ON TAP'], ['DEEP FRIED', 'ANYTHING']];
    each(D, 'H', (m, n) => k.sign(stalls[n % 3], m.x + 1, 3, m.z + 1.6, { w: 3, h: 0.9, rotY: Math.PI, opts: SIGN(['#a01818', '#4a0a2a', '#d07010'][n % 3], '#fff', '#fc0'), emissive: 1 }));
    // the atrium: trees, benches, and a big banner
    each(D, 'x', (m) => xmasTree(k, m.x, m.z, 1.4));
    each(D, 'b', (m) => { k.box(2, 0.45, 0.6, mat(0x6a4a2a), m.x, 0, m.z); k.box(2, 0.5, 0.1, mat(0x6a4a2a), m.x, 0.45, m.z - 0.28, { collide: false }); });
    wallSign(k, D, { i: 4, j: 10 }, ["IT'S THE JOY OF GIVING!", 'EVERYONE GETS A PUNCH IN THE FACE'], { up: 3.2, w: 6, h: 0.9, opts: { drip: true }, emissive: 1 });
    // the glögg fountain in the middle of the concourse
    each(D, 'F', (m) => {
      k.cyl(2.2, 2.4, 0.6, mat(0xd0ccc4), m.x, 0, m.z, { seg: 16 });
      const pool = k.cyl(2, 2, 0.05, new THREE.MeshStandardMaterial({ color: 0x6a0a1a, roughness: 0.1, metalness: 0.2 }), m.x, 0.56, m.z, { seg: 16, collide: false });
      k.cyl(0.25, 0.35, 1.8, mat(0xd0ccc4), m.x, 0.6, m.z, { collide: false });
      k.cyl(0.9, 0.5, 0.25, mat(0xd0ccc4), m.x, 2.3, m.z, { seg: 12, collide: false });
      const spout = k.cone(0.35, 0.9, new THREE.MeshStandardMaterial({ color: 0x8a1020, roughness: 0.1, transparent: true, opacity: 0.8 }), m.x, 2.9, m.z);
      k.update((dt, t) => { spout.scale.y = 1 + Math.sin(t * 6) * 0.1; pool.material.color.setHSL(0.98, 0.8, 0.2 + 0.03 * Math.sin(t * 2)); });
      k.sign(['GLÖGG FOUNTAIN', 'DO NOT DRINK. (EVERYONE DRINKS)'], m.x, 1.1, m.z + 2.45, { w: 2.6, h: 0.5, opts: SIGN('#fff', '#600'), emissive: 0.3 });
    });
    // the escalator to the upper floor, which is closed
    each(D, 'E', (m) => {
      const g = new THREE.Group(); g.position.set(m.x, 0, m.z);
      const run = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.3, 1.4), mat(0x5a5a64, { metalness: 0.5 })); run.position.set(0, 1.8, 0); run.rotation.z = Math.atan2(3.6, 6.4 - 1); g.add(run);
      for (const dz of [-0.75, 0.75]) { const rail = new THREE.Mesh(new THREE.BoxGeometry(6.6, 0.9, 0.1), mat(0x1a1a1a)); rail.position.set(0, 2.3, dz); rail.rotation.z = run.rotation.z; g.add(rail); }
      const top = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.3, 3.4), mat(0xd0ccc4)); top.position.set(3.9, 3.6, 0); g.add(top);
      g.traverse((o) => { o.castShadow = true; }); k.add(g);
      k.collider(m.x - 3.2, m.x + 5.1, m.z - 0.8, m.z + 0.8);
      const tape = k.box(0.05, 0.08, 1.4, mat(0xf0d020), m.x - 3.1, 0.9, m.z, { collide: false }); void tape;
      k.sign(['OUT OF ORDER', 'SINCE 1997'], m.x - 3.15, 1.4, m.z, { w: 1.4, h: 0.6, rotY: -Math.PI / 2, opts: SIGN('#f0d020', '#000', '#000'), emissive: 0.3 });
    });
    wallSign(k, D, { i: 28, j: 20 }, ['MEGAMART', 'BLACK FRIDAY NEVER ENDS'], { up: 2.8, w: 5, h: 1, opts: SIGN('#ff0', '#a00') });
    const big = k.sign(['MEGAMART'], L.x(36), 3.7, L.z(19) - 0.15, { w: 7, h: 1, rotY: Math.PI, opts: SIGN('#ff0', '#a00'), emissive: 1 });
    D.mount(big, L.x(36), L.z(19));
    // carts all over the place, some tipped over
    const cartSpots = [[33, 20], [40, 22], [30, 26], [38, 26], [44, 24], [27, 29], [20, 12], [12, 22], [8, 14], [43, 13]];
    cartSpots.forEach(([i, j], n) => { if (L.open(i, j)) cart(k, L.x(i) + 0.3, L.z(j) - 0.2, n * 1.3, n % 3 === 0); });
    for (const [i, j, r] of [[20, 13, 0.4], [33, 24, 1], [51, 19, 2], [6, 16, 0], [15, 26, 1.3]]) k.decal(stainTex('blood'), 1.8, 1.8, L.x(i), L.z(j), { rot: r });
    // Santa's grotto: throne, reindeer, presents, and Santa passed out next to it
    each(D, 'g', (m) => {
      k.box(3, 0.5, 2, mat(0x6a0a0a), m.x, 0, m.z + 0.3);
      k.box(1.6, 2.4, 0.4, mat(0xd9a441, { metalness: 0.5 }), m.x, 0.5, m.z + 1.1, { collide: false });
      const santa = figure(k, m.x + 2.2, m.z + 0.4, { body: 0xc0141c, head: 0xf0c0a0, s: 1.05, hat: 0xc0141c, rotY: -0.5 });
      santa.rotation.z = 1.4; santa.position.y = 0.35; k.colliders.pop();
      k.sign(['SANTA IS', 'ON BREAK'], m.x - 1.8, 1.1, m.z + 0.2, { w: 1.2, h: 0.6, opts: SIGN('#fff', '#a00'), emissive: 0.2 });
      [[-1.2, -1.4, 0xb01818], [1.2, -1.3, 0x2050c0], [0, -1.8, 0x20a040], [2.2, -1.6, 0xd9a441]].forEach(([dx, dz, c]) => present(k, m.x + dx, m.z + dz, 0.6, c));
      k.light(0xff3040, 5, m.x, 3, m.z - 1, { distance: 10, flicker: 0.2 });
    });
    wallSign(k, D, { i: 50, j: 5 }, ["SANTA'S GROTTO", 'QUEUE HERE. FOREVER.'], { up: 3, w: 4, opts: SIGN('#7a0a12', '#fff', '#d9a441') });
    each(D, 'r', (m) => figure(k, m.x, m.z, { body: 0x8a5a2a, s: 1.2, eyes: glow(0xff2000, 3), hat: 0x5a3a1a }));
    k.ambient(0xfff4e8, 0x403830, 0.7);
    k.sun(0xfff4e0, 0.4, [5, 16, 8]);
    return k.finish();
  },
});

// ---------- Track 3: Baste the Beast (mom's kitchen, and what's behind the oven door) ----------
// A real house: kitchen, pantry, larder, the dining room with the julbord, the laundry. Then the oven,
// which is much bigger on the inside.
export const kitchen = dungeonZone({
  id: 'kitchen', name: "Mom's Kitchen", track: { n: 3, title: 'Baste the Beast' },
  map: MAPS.kitchen, floorMap: MAPS.kitchenFloors, lootId: 'pan',
  walls: { '#': {}, '%': {}, '=': {}, c: {}, J: {}, M: {}, X: {}, r: {}, a: {} },
  monsters: [['turkey', 5], ['gravy', 5], ['ham', 3]], champion: { type: 'beast', name: 'THE BEAST (Basted)' },
  tagline: 'Preheat. The oven. NOW!',
  bg: 0x030100,
  doors: {
    1: { id: 'home', to: 'home', toDoor: 'kitchen', label: 'Living room', sub: 'Back to the carpet', glowColor: 0xffc080, signText: 'LIVING ROOM' },
    2: { id: 'cellar', to: 'basement', toDoor: 'kitchen', label: 'Cellar stairs', sub: 'Track 6: Jingle Bells, Death Awaits', glowColor: 0xaa0000, signText: 'CELLAR' },
  },
  build() {
    const k = new ZoneKit(this), L = this.layout;
    const D = buildDungeon(k, L, {
      floor: () => tileTex('#e8e0d0', '#7a1010', 6), doors: this.doors,
      torch: { color: 0xffd8a0, intensity: 4, style: 'sconce', rooms: { h: { style: 'coil', color: 0xff3a00 } } },
      floors: {
        k: { tex: () => tileTex('#e8e0d0', '#7a1010', 6), tile: 4 },
        w: { tex: () => woodTex('#7a5a3a'), tile: 3 },
        c: { tex: () => stoneTex('#6a6260'), tile: 4 },
        p: { tex: () => woodTex('#8a5a2a'), tile: 2.5 },
        l: { tex: () => linoTex('#b8c0a0'), tile: 4 },
        h: { tex: grateTex, tile: 4, rough: 0.6, metal: 0.2 },
      },
      walls: {
        '#': { tex: () => tileTex('#f0ece0', '#e0dccc', 12), h: 3.2, cap: 0x7a1010 },
        '%': { tex: () => wallpaperTex('#7a2a22', '#6a221c', '#d9a441'), h: 3.2, cap: 0x3a1a10 }, // mom's best wallpaper
        '=': { tex: jarShelfTex, h: 2.4, t: 0.9, tile: 2, cap: 0x4a3020 }, // pantry shelves of herring and jam
        c: { tex: () => woodTex('#6a5a4a'), h: 0.95, t: 1.4, low: 0.6, cap: 0xe8e0d0 }, // counters
        J: { tex: () => plainTex('#f4efe6', 0.03), h: 0.8, t: 1.6, low: 0.6, cap: 0xf8f4ec }, // the julbord, white tablecloth
        M: { tex: () => plainTex('#f0f0f0', 0.04), h: 1, t: 1.3, low: 0.6, cap: 0xe0e0e0 }, // washing machines
        X: { color: 0x1a1414, metal: 0.6, rough: 0.35, h: 4.5, cap: 0x0a0808 }, // oven walls, black enamel
        r: { color: 0x8a8a90, metal: 0.8, rough: 0.3, h: 0.5, t: 1.6, low: 0.8, cap: 0x5a2a10 }, // roasting trays
        a: { color: 0x3a1a0a, h: 0.9, t: 1.8, low: 0.6, cap: 0xf4efe6 }, // altar table
      },
    });
    const at = (ch) => D.mark(ch);
    // ---- the kitchen ----
    const gm = at('G');
    const ghost = figure(k, gm.x, gm.z, { body: 0xffffff, s: 1.1, eyes: glow(0x60ffff, 3) });
    ghost.traverse((o) => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.35; o.material.emissive = new THREE.Color(0x406060); } });
    k.colliders.pop();
    k.update((dt, t) => { ghost.position.y = 0.3 + Math.sin(t * 1.7) * 0.2; ghost.rotation.y = Math.sin(t * 0.6); });
    k.sign(['BUTTER!', 'MORE! MORE!'], gm.x, 2.9, gm.z, { w: 1.6, h: 0.7, opts: { bg: null, border: null, fg: '#bff' }, emissive: 1 });
    wallSign(k, D, { i: 2, j: 1 }, ['WIPE YOUR FEET', 'OR DIE'], { up: 2.2, w: 2, h: 0.6, opts: SIGN('#fff', '#7a1010') });
    // the stove: four rings glowing, a pot of meatballs on the boil
    each(D, 's', (m) => {
      k.box(1.8, 0.95, 1.4, mat(0xe8e8e8), m.x, 0, m.z - 0.2);
      for (const [dx, dz] of [[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.1], [0.4, 0.1]]) k.cyl(0.25, 0.25, 0.02, glow(0xff3a00, 1.2), m.x + dx, 0.96, m.z + dz, { collide: false, shadow: false });
      k.cyl(0.35, 0.3, 0.4, mat(0x3a3a3a, { metalness: 0.6 }), m.x - 0.4, 0.98, m.z - 0.4, { collide: false });
      for (let n = 0; n < 5; n++) k.sphere(0.1, mat(0x6a3a1a), m.x - 0.4 + Math.cos(n) * 0.15, 1.4, m.z - 0.4 + Math.sin(n) * 0.15);
    });
    each(D, 'S', (m) => { k.box(1.8, 0.95, 1.4, mat(0x6a5a4a), m.x, 0, m.z - 0.2); k.box(1.2, 0.05, 0.8, mat(0xc0c4cc, { metalness: 0.8, roughness: 0.2 }), m.x, 0.95, m.z - 0.2, { collide: false }); for (let n = 0; n < 5; n++) k.cyl(0.3, 0.3, 0.04, mat(0xf4efe6), m.x - 0.3, 1 + n * 0.05, m.z - 0.2, { collide: false }); });
    each(D, 'F', (m) => { const f = k.box(1.2, 2.2, 1.2, mat(0xf0f0f0), m.x + 0.3, 0, m.z); k.occluder(f); k.box(0.05, 0.6, 0.05, mat(0x888888), m.x - 0.32, 1.2, m.z + 0.3, { collide: false }); });
    for (const [i, j] of [[5, 4], [7, 5]]) { k.cyl(0.4, 0.35, 0.4, mat(0x3a3a3a, { metalness: 0.6 }), L.x(i), 0.95, L.z(j), { collide: false }); for (let n = 0; n < 5; n++) k.sphere(0.12, mat(0x6a3a1a), L.x(i) + Math.cos(n) * 0.2, 1.4, L.z(j) + Math.sin(n) * 0.2); }
    // ---- the larder: hams on hooks, swinging ----
    each(D, 'h', (m, n) => {
      k.box(0.04, 1.2, 0.04, mat(0x555555), m.x, 1.9, m.z, { collide: false });
      const ham = k.sphere(0.45, mat(0xb05a3a, { roughness: 0.4 }), m.x, 1.6, m.z); ham.scale.set(0.8, 1.2, 0.8);
      k.update((dt, t) => { ham.rotation.z = Math.sin(t * 1.2 + n) * 0.12; });
    });
    wallSign(k, D, { i: 22, j: 1 }, ['HAM HAM HAM', 'HAM HAM HAM'], { opts: SIGN('#300', '#f86') });
    // ---- the dining room: the julbord, laid for a family that will never come ----
    const table = L.cellsOf('J');
    for (const c of table) {
      for (const dz of [-1.25, 1.25]) { k.box(0.5, 0.45, 0.5, mat(0x4a2a14), c.x, 0, c.z + dz, { collide: false }); k.box(0.5, 0.6, 0.08, mat(0x4a2a14), c.x, 0.45, c.z + dz * 1.17, { collide: false }); }
      k.cyl(0.22, 0.2, 0.04, mat(0xf4efe6), c.x - 0.4, 0.8, c.z - 0.45, { collide: false });
      k.cyl(0.22, 0.2, 0.04, mat(0xf4efe6), c.x + 0.4, 0.8, c.z + 0.45, { collide: false });
    }
    const t0 = table[0], t1 = table[table.length - 1], tm = (t0.x + t1.x) / 2;
    const roast = k.sphere(0.5, mat(0xa0481a, { roughness: 0.4 }), tm, 1.05, t0.z); roast.scale.set(1.4, 0.7, 0.9);
    k.box(1.6, 0.05, 0.9, mat(0xc0c4cc, { metalness: 0.7 }), tm, 0.8, t0.z, { collide: false });
    for (let n = 0; n < 6; n++) { const x = t0.x + 1 + n * ((t1.x - t0.x - 2) / 5); k.sphere(0.18, mat([0x7a1010, 0xd9a441, 0x6a3a1a][n % 3]), x, 0.9, t0.z + (n % 2 ? 0.3 : -0.3)); candle(k, x + 0.3, 0.8, t0.z, n % 2 === 0); }
    k.decal(stainTex('glogg'), 2, 2, L.x(21), L.z(12), { rot: 1 });
    each(D, 'x', (m) => xmasTree(k, m.x, m.z, 1.2));
    each(D, 'd', (m) => { k.box(2.4, 1, 0.8, mat(0x5a3418), m.x + 1, 0, m.z - 0.4); k.picture(momPortraitTex(), m.x + 1, 2.1, L.z(5) + 0.45, 1.2, 1.5); });
    wallSign(k, D, { i: 20, j: 6 }, ['GOD JUL', 'EAT. OR ELSE.'], { up: 2.4, w: 2.6, h: 0.7, opts: { bg: '#f4efe6', fg: '#7a1010', border: '#d9a441', font: 'Georgia, serif' } });
    // ---- the laundry: drying racks of laundry nobody wanted to touch ----
    each(D, 'D', (m, n) => {
      for (const dx of [-0.8, 0.8]) k.box(0.05, 1.5, 0.05, mat(0xc0c4cc, { metalness: 0.7 }), m.x + dx, 0, m.z, { collide: false });
      k.box(1.7, 0.04, 0.04, mat(0xc0c4cc, { metalness: 0.7 }), m.x, 1.5, m.z, { collide: false });
      for (let s = 0; s < 4; s++) k.box(0.36, 0.6 + (s % 2) * 0.2, 0.03, mat([0xf0f0f0, 0xb01818, 0x2050c0, 0xe8d8a0][(s + n) % 4]), m.x - 0.6 + s * 0.4, 0.95 - (s % 2) * 0.2, m.z, { collide: false });
      k.collider(m.x - 0.9, m.x + 0.9, m.z - 0.2, m.z + 0.2);
    });
    for (let j = 0; j < L.H; j++) for (let i = 0; i < L.W; i++) if (L.get(i, j) === 'M') {
      k.cyl(0.32, 0.32, 0.05, mat(0x223040, { roughness: 0.1 }), L.x(i) + 0.66, 0.55, L.z(j), { collide: false }).rotation.z = Math.PI / 2;
    }
    k.decal(stainTex('gravy'), 3, 3, L.x(6), L.z(15), { rot: 2 });
    // ---- the oven door, hanging open, and the oven beyond ----
    const od = at('O');
    const dx0 = L.x(19) - 1, dz0 = L.z(15);
    const door = k.box(4, 3.2, 0.25, mat(0x1a1a1a, { metalness: 0.6, roughness: 0.3 }), dx0 - 2.1, 0, dz0 + 0.5, { collide: false, rotY: -1.2 });
    k.box(2.6, 1.6, 0.05, new THREE.MeshStandardMaterial({ color: 0x220800, emissive: 0xff4a00, emissiveIntensity: 0.6, roughness: 0.1 }), dx0 - 2.1, 0.9, dz0 + 0.5, { collide: false, rotY: -1.2 });
    void door;
    k.sign(['200°', 'THE OVEN HOWLS'], od.x + 1, 3.9, L.z(15) - 0.45, { w: 2.6, h: 0.6, rotY: 0, opts: SIGN('#000', '#ff6a10') });
    k.light(0xff5010, 6, od.x + 1, 1.5, od.z + 1, { distance: 10, flicker: 0.5 });
    // roasting trays with something roasting on each
    for (let j = 0; j < L.H; j++) for (let i = 0; i < L.W; i++) if (L.get(i, j) === 'r' && L.get(i - 1, j) !== 'r') {
      for (let n = 0; n < 3; n++) { const b = k.sphere(0.45, mat([0xa0481a, 0xc0803a, 0x8a3a1a][n], { roughness: 0.4 }), L.x(i) + 1 + n * 2, 0.75, L.z(j)); b.scale.set(1.3, 0.6, 0.9); }
    }
    for (const [i, j, s] of [[12, 26, 4], [26, 25, 5], [19, 23, 3], [9, 30, 3]]) k.decal(stainTex('gravy'), s, s, L.x(i), L.z(j), { rot: i });
    // the altar with THE HAM, behind the beast
    const am = L.centreOf('a');
    const ham = k.sphere(0.6, mat(0xb05a3a, { roughness: 0.4 }), am.x, 1.4, am.z); ham.scale.set(1.3, 0.8, 0.9);
    k.cyl(0.07, 0.07, 0.7, mat(0xf0e6d0), am.x + 0.8, 1.35, am.z, { collide: false }).rotation.z = Math.PI / 2.5;
    for (let i = 0; i < 12; i++) k.sphere(0.03, mat(0x2a1005), am.x + Math.cos(i) * 0.6, 1.55 + Math.sin(i * 3) * 0.1, am.z + Math.sin(i) * 0.4);
    for (const dx of [-2.6, 2.6]) for (const dz of [-0.5, 0.5]) candle(k, am.x + dx, 0.9, am.z + dz, dx < 0 && dz > 0);
    k.update((dt, t) => { ham.rotation.y = Math.sin(t * 0.5) * 0.15; ham.position.y = 1.4 + Math.sin(t * 2) * 0.03; });
    k.sign(['KNEEL TO THE HAM', 'I AM ITS PRIEST'], am.x, 2.4, am.z - 1.2, { w: 2.6, h: 0.8, opts: { drip: true } });
    k.light(0xff3a00, 8, am.x, 3, am.z - 4, { distance: 16, flicker: 0.3 });
    for (const [i, j] of [[12, 24], [28, 24], [12, 29], [28, 29]]) k.light(0xff6a20, 7, L.x(i), 3, L.z(j), { distance: 14, flicker: 0.2 }); // the oven's own glow
    k.ambient(0xffd0b0, 0x200800, 0.5);
    k.sun(0xffe0c0, 0.3, [4, 12, 8]);
    return k.finish();
  },
});

// ---------- Track 4: Merry or Else (Gingerdread Bakery) ----------
export const bakery = dungeonZone({
  id: 'bakery', name: 'Gingerdread Bakery', track: { n: 4, title: 'Merry or Else' },
  map: MAPS.bakery, floorMap: MAPS.bakeryFloors, lootId: 'gingerclub',
  walls: { '#': {}, o: {}, f: {}, k: {}, _: {}, c: {}, '=': {} },
  monsters: [['gingerninja', 5], ['gingerbunny', 4], ['gumdrop', 5]], champion: { type: 'muffinking', name: 'The Muffin King' },
  tagline: 'Forty thousand gingerbread men know my name.',
  bg: 0x050302,
  doors: {
    1: { id: 'street', to: 'street', toDoor: 'bakery', label: 'Front door', sub: 'Elm Street', glowColor: 0x6090ff, signText: 'OUT' },
    2: { id: 'mall', to: 'mall', toDoor: 'service', label: 'Back door', sub: 'Service corridor to the MEGAMALL', glowColor: 0xfff0c0, signText: 'DELIVERIES' },
  },
  build() {
    const k = new ZoneKit(this), L = this.layout;
    const D = buildDungeon(k, L, {
      floor: () => tileTex('#f4c0d0', '#fff4f0', 8), doors: this.doors,
      torch: { color: 0xfff0d8, intensity: 4, style: 'fluoro', rooms: { '.': { style: 'sconce', color: 0xff90b0 }, d: { style: 'bulb', color: 0xffc080 } } },
      floors: {
        a: { tex: () => tileTex('#f4c0d0', '#fff4f0', 8), tile: 4 },
        b: { tex: () => tileTex('#c8c8c0', '#b8b8b0', 8), tile: 4 },
        c: { tex: () => plainTex('#8a8680', 0.12), tile: 4 },
        d: { tex: () => woodTex('#a07850'), tile: 3 },
      },
      walls: {
        '#': { tex: gingerTex, h: 3.4, cap: 0xfff6ec, tile: 4 },
        '=': { tex: rackTex, h: 2.8, t: 1.1, low: 0.45, tile: 2, cap: 0x2a5aa0 }, // pallet racking, flour and sugar
        o: { color: 0x5a3a2a, h: 2.6, t: 1.6, low: 0.7, cap: 0x2a1a10 }, // ovens
        f: { tex: sackTex, h: 1.7, t: 1.5, low: 0.5, tile: 1.6, cap: 0xf4f0e8 }, // flour sacks
        k: { tex: () => plainTex('#f4efe6', 0.05), h: 1.1, t: 1.2, low: 0.6, cap: 0xffd0e0 }, // display cases
        _: { color: 0x3a3a3a, metal: 0.6, h: 0.95, t: 1.1, low: 0.6, cap: 0x222222 }, // conveyor lines
        c: { tex: candyTex, h: 3.4, t: 0.9, low: 0.6, tile: 1 }, // candy cane pillars
      },
    });
    // the oven mouths glow
    for (let j = 0; j < L.H; j++) for (let i = 0; i < L.W; i++) if (L.get(i, j) === 'o' && L.get(i - 1, j) !== 'o') {
      const x = L.x(i) + (L.get(i + 1, j) === 'o' ? 1 : 0), z = L.z(j) + 0.82;
      const m = k.box(1.6, 1, 0.08, glow(0xff8a20, 2), x, 0.6, z, { collide: false, shadow: false });
      k.update((dt, t) => { m.material.emissiveIntensity = 1.6 + Math.sin(t * 5 + x) * 0.5; });
    }
    // conveyors carry gingerbread men to their doom
    const gm = [];
    for (const [j, x0, x1] of [[4, 14, 33], [8, 14, 33]]) for (let n = 0; n < 9; n++) {
      const g = figure(k, 0, 0, { body: 0xa5622a, s: 0.35, eyes: glow(0xff1010, 3), rotY: Math.PI / 2 }); k.colliders.pop();
      g.position.set(L.x(x0) + n * 4, 0.95, L.z(j)); gm.push({ g, x0: L.x(x0), x1: L.x(x1) });
    }
    k.update((dt) => { for (const o of gm) { o.g.position.x += dt * 0.8; if (o.g.position.x > o.x1) o.g.position.x = o.x0; } });
    // the army in formation, waiting in the shop
    for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
      const g = figure(k, L.x(6) + c * 0.9, L.z(4) + r * 0.9, { body: 0xa5622a, s: 0.6, eyes: glow(0xff1010, 3), rotY: -Math.PI / 2 });
      const ph = r + c; k.update((dt, t) => { g.position.y = Math.max(0, Math.sin(t * 4 + ph * 0.6)) * 0.08; });
    }
    each(D, 's', (m) => wallSign(k, D, m, ['MERRY', 'OR ELSE'], { w: 3, h: 1.1, opts: { bg: '#fff6ec', fg: '#a00', border: '#a00', drip: true } }));
    wallSign(k, D, { i: 20, j: 1 }, ['40,000 BAKED', 'ICED WITH TEETH'], { up: 3.1, w: 3, opts: SIGN('#300', '#ffd0e0') });
    wallSign(k, D, { i: 20, j: 15 }, ['STOREROOM', 'MIND THE CRUSH'], { up: 2.6, opts: SIGN('#fff', '#a52') });
    // proofing rooms: lumps of rising dough that breathe
    each(D, 'D', (m) => {
      const b = k.sphere(0.9, mat(0xf0d8b0, { roughness: 1 }), m.x, 0.4, m.z, { collide: true }); b.scale.y = 0.6;
      const ph = m.i; k.update((dt, t) => { const s = 1 + 0.08 * Math.sin(t * 1.3 + ph); b.scale.set(s, 0.6 * s, s); });
    });
    for (const [i, j] of [[17, 18], [22, 21], [19, 25], [33, 20]]) k.decal(stainTex('blood'), 1.4, 1.4, L.x(i), L.z(j), { rot: i });
    // the Muffin King's hall: a wedding cake throne, a music box playing the carol
    const g = D.mark('g');
    k.box(3.4, 0.6, 2.4, mat(0xfff0f4), g.x, 0, g.z);
    k.box(2.6, 0.6, 1.8, mat(0xffc0d0), g.x, 0.6, g.z, { collide: false });
    k.box(1.8, 2.2, 0.4, mat(0xfff0f4), g.x, 1.2, g.z - 0.7, { collide: false });
    for (let n = 0; n < 7; n++) k.sphere(0.12, glow(0xff2060, 1.5), g.x - 1.5 + n * 0.5, 1.25, g.z + 0.9);
    k.cyl(0.4, 0.5, 1, mat(0xf4efe6), g.x + 3.5, 0, g.z + 1.5);
    const box = k.box(0.6, 0.35, 0.45, mat(0x7a1a2a), g.x + 3.5, 1, g.z + 1.5, { collide: false });
    const dancer = k.cone(0.1, 0.4, mat(0xffd0e0), g.x + 3.5, 1.35, g.z + 1.5);
    k.update((dt, t) => { dancer.rotation.y = t * 2; box.rotation.y = Math.sin(t) * 0.05; });
    const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.12, 6, 16), mat(0x1f5a2a)); wreath.position.set(g.x, 3.2, g.z - 1); k.add(wreath);
    const wire = new THREE.Mesh(new THREE.TorusKnotGeometry(0.6, 0.02, 64, 4, 9, 2), mat(0x999999, { metalness: 0.8 })); wire.position.copy(wreath.position); k.add(wire);
    k.light(0xff70a0, 6, g.x, 3, g.z + 2, { distance: 12, flicker: 0.15 });
    k.ambient(0xffe0c0, 0x301008, 0.5);
    k.sun(0xffe8d0, 0.35, [4, 12, 8]);
    return k.finish();
  },
});

// ---------- Track 5: Mrs Claus - Queen of the Night (the dungeon) ----------
export const dungeon = dungeonZone({
  id: 'dungeon', name: "Mrs Claus' Dungeon", track: { n: 5, title: 'Mrs Claus - Queen of the Night' },
  map: MAPS.dungeon, lootId: 'paddle',
  walls: { '#': {}, '|': {}, k: {} },
  monsters: [['naughtyelf', 5], ['naughtyelf_f', 5], ['gimp', 5]], champion: { type: 'dungeonmaster', name: 'Mrs Claus, Queen of the Night' },
  tagline: 'Santa makes the toys. I make the RULES.',
  bg: 0x030001, fog: [0x100003, 30, 60],
  doors: {
    1: { id: 'street', to: 'street', toDoor: 'annex', label: 'Stairs up', sub: 'Back to the street, if you can still walk', glowColor: 0x6090ff, signText: 'EXIT' },
  },
  build() {
    const k = new ZoneKit(this), L = this.layout;
    const D = buildDungeon(k, L, {
      floor: () => stoneTex('#3a1a20'), doors: this.doors, torch: { color: 0xff3050, intensity: 5 },
      walls: {
        '#': { tex: () => brickTex('#7a2830', '#2a1416'), h: 3.8, cap: 0x2a0a10 },
        '|': { color: 0x2a2a30, metal: 0.8, rough: 0.3, h: 3, t: 0.25, low: 0.6, cap: 0x8a8a90 }, // bars
        k: { tex: () => woodTex('#3a1a10'), h: 0.9, t: 1.3, low: 0.6, cap: 0x2a1010 }, // guards' card tables
      },
    });
    // prisoners behind the bars: elves in leather, waiting their turn
    each(D, 'p', (m, n) => {
      const e = figure(k, m.x, m.z, { body: 0x111111, head: 0xf0c0a0, s: 0.6, hat: 0x1a6a2a, rotY: n % 2 ? Math.PI : 0 });
      const ph = n * 2; k.update((dt, t) => { e.rotation.z = Math.sin(t * 3 + ph) * 0.06; });
    });
    wallSign(k, D, { i: 12, j: 1 }, ['GUARD ROOM', 'SAFE WORD: "NO"'], { opts: SIGN('#000', '#f24') });
    wallSign(k, D, { i: 24, j: 5 }, ['NAUGHTY LIST', 'HOLDING CELLS'], { up: 2.6, opts: SIGN('#100', '#fdd') });
    // the punishment hall: naughty benches (stocks) and a whip rack
    each(D, 'n', (m) => {
      k.box(2.2, 0.9, 0.7, mat(0x2a1010), m.x, 0, m.z);
      k.box(2.2, 0.5, 0.25, mat(0x5a0a0a), m.x, 1.5, m.z, { collide: false });
      for (const dx of [-1, 1]) k.box(0.2, 1.9, 0.2, mat(0x2a1010), m.x + dx, 0, m.z, { collide: false });
      k.sign(['NAUGHTY', 'BENCH'], m.x, 2.4, m.z + 0.05, { w: 1.4, h: 0.6, opts: SIGN('#000', '#f24'), emissive: 1 });
    });
    each(D, 'w', (m) => {
      const p = D.onWall(m.i, m.j, 1.2); if (!p) return;
      const g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.rotY;
      for (let i = 0; i < 6; i++) { const w = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.2, 0.05), mat(0x3a1a0a)); w.position.set(-1.2 + i * 0.45, 1.8, 0.1); w.rotation.z = 0.1 * (i - 2.5); g.add(w); }
      const bar = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.1, 0.1), mat(0xd9a441, { metalness: 0.6 })); bar.position.set(0, 2.45, 0.1); g.add(bar);
      k.add(g); D.mount(g, p.cut[0], p.cut[1]);
    });
    wallSign(k, D, { i: 7, j: 13 }, ['THERE IS NO SAFE WORD', 'ON THE CHRISTMAS DISPLAY'], { w: 4, opts: SIGN('#100', '#fdd') });
    // the whip gallery: chains on the walls
    for (const [i, j] of [[22, 17], [26, 17], [30, 17]]) {
      const p = D.onWall(i, j, 2.5); if (!p) continue;
      const g = new THREE.Group(); k.add(g); chain({ add: (o) => g.add(o) }, [p.x - 0.4, 3.4, p.z], [p.x + 0.3, 1.3, p.z]); D.mount(g, p.cut[0], p.cut[1]);
    }
    // the throne room: red carpet, throne on a dais, candy cane pillars, Santa on his knees in chains
    const q = D.mark('Q');
    k.decal(stripTex(), 2.2, 12, q.x, q.z + 7, { transparent: false });
    k.box(5, 0.5, 2.6, mat(0x2a0a0e), q.x, 0, q.z - 0.6);
    k.box(1.8, 0.6, 1.2, mat(0x8a0010), q.x, 0.5, q.z - 0.8, { collide: false });
    k.box(1.8, 2.6, 0.3, mat(0x8a0010), q.x, 0.5, q.z - 1.4, { collide: false });
    k.box(2.2, 0.3, 0.4, mat(0xd9a441, { metalness: 0.6, roughness: 0.3 }), q.x, 3.1, q.z - 1.4, { collide: false });
    k.sign(['MRS CLAUS'], q.x, 3.9, q.z - 1.6, { w: 4, h: 0.8, opts: { bg: '#000', fg: '#ff2050', border: '#ff2050', glow: '#f03', font: '"Brush Script MT", cursive' }, emissive: 1.4 });
    const santa = figure(k, q.x - 2.6, q.z + 3, { body: 0xb01018, head: 0xf0c0a0, s: 1, hat: 0xb01018, rotY: Math.PI * 0.8 });
    santa.scale.y = 0.7;
    k.update((dt, t) => { santa.rotation.x = 0.25 + Math.sin(t * 2.2) * 0.06; });
    chain(k, [q.x - 2.9, 0.9, q.z + 3], [q.x - 4.2, 0.05, q.z + 1.6]); chain(k, [q.x - 2.3, 0.9, q.z + 3], [q.x - 1, 0.05, q.z + 1.6]);
    each(D, 'P', (m) => k.cyl(0.35, 0.35, 3.8, candyMat(), m.x, 0, m.z));
    each(D, 'S', (m) => k.sign(['KNEEL.', 'THEN KNEEL LOWER.'], m.x, 2.2, m.z, { w: 2.4, h: 0.7, opts: SIGN('#000', '#ff2050'), emissive: 1 }));
    k.light(0xff1030, 8, q.x, 3, q.z + 2, { distance: 14, flicker: 0.2 });
    k.ambient(0xd06070, 0x401018, 1.1);
    k.sun(0xff6070, 0.45, [4, 12, 8]);
    return k.finish();
  },
});

// ---------- Track 6: Jingle Bells, Death Awaits (tunnels beneath the floor) ----------
export const basement = dungeonZone({
  id: 'basement', name: 'Beneath the Fucking Floor', track: { n: 6, title: 'Jingle Bells, Death Awaits' },
  map: MAPS.basement, floorMap: MAPS.basementFloors, lootId: 'flail',
  walls: { '#': {}, r: {} },
  monsters: [['halfelf', 6], ['floorthing', 3], ['pastghost', 4]], champion: { type: 'futureghost', name: 'Ghost of Christmas Yet To Come' },
  tagline: 'Not a creature was stirring. Except something beneath the fucking floor.',
  bg: 0x000000, fog: [0x050000, 27, 50], heroLight: 18,
  doors: {
    1: { id: 'hatch', to: 'home', toDoor: 'hatch', label: 'Ladder up', sub: "Mom's living room", glowColor: 0xffc080, signText: 'UP' },
    2: { id: 'kitchen', to: 'kitchen', toDoor: 'cellar', label: 'Cellar stairs', sub: "Up to mom's kitchen", glowColor: 0xff7a20, signText: 'KITCHEN' },
    3: { id: 'crypt', to: 'crypt', toDoor: 'tunnel', label: 'A tunnel to the crypt', sub: "Under St. Headbang's", glowColor: 0xff2020, signText: 'CRYPT' },
  },
  build() {
    const k = new ZoneKit(this), L = this.layout;
    const D = buildDungeon(k, L, {
      floor: () => stoneTex('#2a2224'), doors: this.doors,
      torch: { color: 0xff5a20, intensity: 4.5, distance: 8, rooms: { e: { style: 'bulb', color: 0xffc070 }, c: { style: 'bulb', color: 0xffc070 }, k: { style: 'bulb', color: 0xffb060 } } },
      floors: {
        e: { tex: () => plainTex('#3a2a1c', 0.2), tile: 3 },
        c: { tex: () => plainTex('#5a5654', 0.15), tile: 4 },
        k: { tex: () => plainTex('#1a1818', 0.25), tile: 3 },
      },
      walls: {
        '#': { tex: () => stoneTex('#8a7a7c'), h: 3, cap: 0x2a2222 },
        r: { tex: () => woodTex('#4a3a2a'), h: 1.1, t: 1.4, low: 0.5, cap: 0x3a2a10 }, // root crates
      },
    });
    // red snow drifting in through cracks, blood trails along the tunnels
    for (const [i, j] of [[5, 9], [11, 4], [20, 10], [9, 11], [5, 22], [12, 25], [33, 13], [34, 18], [32, 21]]) k.decal(stainTex('blood'), 1.5, 1.5, L.x(i), L.z(j), { rot: i * j });
    each(D, 'r', () => {});
    for (const [i, j] of [[16, 2], [20, 4], [24, 2]]) for (let n = 0; n < 4; n++) k.sphere(0.12, mat(n % 2 ? 0x8a6a2a : 0x6a2a1a), L.x(i) - 0.4 + n * 0.25, 1.2, L.z(j) + (n % 2) * 0.2); // potatoes. probably.
    // the boiler, roaring
    const o = D.mark('O');
    const boiler = k.occluder(k.cyl(1.2, 1.2, 3, mat(0x3a3a3a, { metalness: 0.7, roughness: 0.4 }), o.x, 0, o.z));
    k.box(0.9, 0.6, 0.1, glow(0xff4a00, 2.5), o.x, 0.5, o.z + 1.2, { collide: false, shadow: false });
    for (let n = 0; n < 3; n++) k.cyl(0.15, 0.15, 3, mat(0x5a4a3a, { metalness: 0.6 }), o.x - 2 + n * 2, 0, o.z - 2.6, { collide: false });
    k.light(0xff4010, 6, o.x, 1.4, o.z + 2, { distance: 9, flicker: 0.5 });
    void boiler;
    each(D, 'k', (m) => { for (let n = 0; n < 6; n++) k.sphere(0.35, mat(0x111111, { roughness: 1 }), m.x + Math.cos(n * 2) * 0.7, 0.2, m.z + Math.sin(n * 2) * 0.5); }); // coal
    // the rotten sleigh with a skeleton reindeer
    const s = D.mark('S'), r = D.mark('R');
    k.box(3, 0.9, 1.6, mat(0x5a1010), s.x, 0, s.z);
    k.box(0.3, 1.2, 1.6, mat(0x5a1010), s.x - 1.4, 0.6, s.z, { collide: false });
    for (const dz of [-0.8, 0.8]) k.box(3.6, 0.1, 0.12, mat(0x8a8a8a, { metalness: 0.7 }), s.x, 0.05, s.z + dz, { collide: false });
    reindeerSkeleton(k, r.x, r.z);
    xmasTree(k, L.x(19), L.z(16), 1, { lights: false, dead: true });
    // the candle circle around a bloody beard, the bells, the list
    const b = D.mark('B');
    for (let i = 0; i < 12; i++) candle(k, b.x + Math.cos(i * 0.52) * 2.6, 0, b.z + Math.sin(i * 0.52) * 2.6, i % 4 === 0);
    k.sphere(0.4, mat(0xd8d0c8), b.x, 0.1, b.z).scale.set(1.2, 0.4, 0.8);
    k.decal(stainTex('blood'), 2.4, 2.4, b.x, b.z);
    for (const [dx, dz] of [[-4, -4], [4, -4], [-4, 4], [4, 4]]) {
      k.box(0.05, 1, 0.05, mat(0x333333), b.x + dx, 2, b.z + dz, { collide: false });
      const bell = k.cone(0.4, 0.6, mat(0x8a6a2a, { metalness: 0.7, roughness: 0.4 }), b.x + dx, 1.4, b.z + dz, { seg: 10 });
      const ph = dx + dz; k.update((dt, t) => { bell.rotation.z = Math.sin(t * 1.3 + ph) * 0.25; });
    }
    wallSign(k, D, { i: 41, j: 15 }, ['SANTA DIED TONIGHT.', 'BUT HE STILL HAS HIS LIST.'], { w: 4.6, h: 0.9, opts: { bg: null, border: null, fg: '#e33', drip: true } });
    wallSign(k, D, { i: 2, j: 1 }, ["DON'T GO DOWN THERE"], { w: 2.6, h: 0.5, opts: { bg: null, border: null, fg: '#e33', drip: true } });
    k.ambient(0x907070, 0x201010, 1.3);
    k.sun(0xa04040, 0.35, [4, 12, 8]);
    return k.finish();
  },
});

// ---------- Track 7: Wheels of Yule (Sunset Pines Retirement Home) ----------
export const retirement = dungeonZone({
  id: 'retirement', name: 'Sunset Pines Retirement Home', track: { n: 7, title: 'Wheels of Yule' },
  map: MAPS.retirement, floorMap: MAPS.retirementFloors, lootId: 'zimmer',
  walls: { '#': {}, k: {}, Z: {} },
  monsters: [['nana', 5], ['grandpa', 4], ['nanacat', 5], ['bingo', 3]], champion: { type: 'jenkins', name: 'Old Man Jenkins, Wheels of Yule' },
  tagline: "Come here, you little brats. Grandpa's got something for you.",
  bg: 0x030503,
  doors: {
    1: { id: 'street', to: 'street', toDoor: 'retire', label: 'Front door', sub: 'Elm Street. Run.', glowColor: 0x6090ff, signText: 'EXIT' },
  },
  build() {
    const k = new ZoneKit(this), L = this.layout;
    const D = buildDungeon(k, L, {
      floor: () => tileTex('#b8c8a8', '#a8b898', 10), doors: this.doors,
      torch: { color: 0xe0ffe8, intensity: 3.5, style: 'fluoro', rooms: { g: { style: 'bulb', color: 0xffc070 }, r: { style: 'sconce', color: 0xffd8a0 } } },
      floors: {
        a: { tex: () => linoTex('#b8c8a8'), tile: 4 },
        c: { tex: () => rugTex('#5a6a4a', '#6a7a5a', '#8a7a4a'), tile: 3 },
        r: { tex: () => linoTex('#c8c0a8'), tile: 4 },
        d: { tex: () => rugTex('#7a5a3a', '#8a6a4a', '#c8a870'), tile: 3 },
        w: { tex: () => woodTex('#8a6a4a'), tile: 3 },
        b: { tex: () => tileTex('#c8b8a0', '#a83a3a', 8), tile: 4 },
        g: { tex: () => plainTex('#6a6864', 0.15), tile: 4 },
      },
      walls: {
        '#': { tex: () => wallpaperTex('#c8b890', '#b8a880', '#8a6a4a'), h: 3, cap: 0x6a5a3a },
        k: { tex: () => plainTex('#e8e0d0', 0.06), h: 0.8, t: 1.3, low: 0.5, cap: 0xf0ece0 }, // dining tables
        Z: { tex: () => brickTex('#7a4a3a', '#8a8278'), h: 3.4, cap: 0x3a2a20 }, // Jenkins' garage, bare brick
      },
    });
    each(D, 'k', () => {});
    // lobby: reception desk + the night nurse (deaf)
    wallSign(k, D, { i: 4, j: 1 }, ['SUNSET PINES', 'NOBODY LEAVES'], { opts: { bg: '#f0f0e0', fg: '#4a2a1a', border: '#4a6a4a', font: '"Trebuchet MS", sans-serif' } });
    each(D, 's', (m) => { k.box(2.2, 1, 0.8, mat(0xe0e0d8), m.x, 0, m.z); k.sign(['NIGHT NURSE', '(DEAF)'], m.x, 1.4, m.z + 0.45, { w: 1.6, h: 0.6, opts: SIGN('#fff', '#244', '#4a6a4a'), emissive: 0.2 }); });
    // residents' rooms: a bed each, some still occupied
    each(D, 'b', (m, n) => {
      k.box(1.1, 0.55, 2, mat(0xe8e8e0), m.x, 0, m.z);
      k.box(1.1, 0.25, 0.5, mat(0xffffff), m.x, 0.55, m.z - 0.7, { collide: false });
      if (n % 3 === 0) { const f = figure(k, m.x, m.z, { body: 0xc0c8d0, head: 0xe8c8b0, s: 0.75 }); f.rotation.x = -Math.PI / 2; f.position.y = 0.7; k.colliders.pop(); }
    });
    // the day room: the TV with the Baltic cruise slideshow, armchairs facing it, the stairlift to hell
    const v = D.mark('V');
    k.box(2.4, 0.7, 0.6, mat(0x4a3a2a), v.x, 0, v.z - 1.2);
    k.box(1.8, 1.2, 0.4, mat(0x111111), v.x, 0.7, v.z - 1.2, { collide: false });
    const scr = k.picture(screenTex(['MY BALTIC CRUISE', 'SLIDE 1 OF 4,000']), v.x, 1.3, v.z - 0.98, 1.6, 1);
    scr.material.emissive = new THREE.Color(0xffffff); scr.material.emissiveMap = scr.material.map; scr.material.emissiveIntensity = 0.8;
    k.light(0x80b0ff, 3, v.x, 1.4, v.z + 1, { distance: 8, flicker: 0.4 });
    each(D, 'a', (m) => armchair(k, m.x, m.z, 0x6a7a5a));
    const n = D.mark('N');
    k.box(0.15, 3, 0.15, mat(0x888888), n.x - 0.5, 0, n.z, { collide: false }).rotation.x = 0.6;
    const lift = k.box(0.6, 0.6, 0.6, mat(0x5a6a8a), n.x - 0.3, 0.2, n.z - 0.5, { collide: false });
    k.update((dt, t) => { const p = (Math.sin(t * 0.4) + 1) / 2; lift.position.y = 0.5 + p * 2; lift.position.z = n.z - 0.5 + p * 1.6; });
    // dining hall: fruitcake forever
    wallSign(k, D, { i: 8, j: 15 }, ['FRUITCAKE FOREVER'], { w: 3.4, h: 0.6, opts: { bg: '#f0f0e0', fg: '#4a2a1a', border: '#4a6a4a', font: '"Trebuchet MS", sans-serif' } });
    for (const [i, j] of [[4, 17], [10, 21], [16, 25], [10, 17]]) { k.box(0.6, 0.3, 0.4, mat(0x5a2a10), L.x(i), 0.8, L.z(j), { collide: false }); }
    // bingo hall: the caller's stage
    const c = D.mark('C');
    k.box(4, 0.5, 2, mat(0x6a2a4a), c.x, 0, c.z + 1);
    const cage = k.sphere(0.6, mat(0xd9a441, { wireframe: true }), c.x, 1.4, c.z + 1);
    k.update((dt, t) => { cage.rotation.x = t * 3; });
    wallSign(k, D, { i: 31, j: 15 }, ['B-I-N-G-O', 'B-I-N-G-O-D-I-E'], { w: 3.2, opts: SIGN('#300', '#ff0') });
    // Jenkins' garage: oil drums and the V8 wheelchair on a lift
    const w = D.mark('W');
    wheelchair(k, w.x, w.z);
    each(D, 'X', (m) => { for (let q = 0; q < 3; q++) k.cyl(0.35, 0.35, 0.95, mat([0x2050c0, 0xa01010, 0x3a6a2a][q]), m.x + (q - 1) * 0.8, 0, m.z + (q % 2) * 0.5); });
    for (const [i, j] of [[44, 24], [48, 20], [41, 27]]) k.decal(stainTex('gravy'), 2.5, 2.5, L.x(i), L.z(j), { rot: i }); // oil
    wallSign(k, D, { i: 44, j: 17 }, ['JENKINS', 'NO BRAKES. NO REGRETS.'], { w: 3.6, opts: SIGN('#111', '#fa0') });
    k.lights([[L.x(11), 2.8, L.z(4) - 0.6], [L.x(39), 2.8, L.z(4) - 0.6]], { spacing: 0.9 });
    k.ambient(0xe0f0d0, 0x202818, 0.5);
    k.sun(0xe0ffe0, 0.3, [4, 12, 8]);
    return k.finish();
  },
});

// ---------- Track 8: Hoarfrost (the neighbour's freezer house, upstairs) ----------
export const hoarfrost = dungeonZone({
  id: 'hoarfrost', name: "The Neighbour's Freezer House", track: { n: 8, title: 'Hoarfrost' },
  map: MAPS.hoarfrost, floorMap: MAPS.hoarfrostFloors, lootId: 'reindeer',
  walls: { '%': {}, H: {}, c: {}, z: {} },
  monsters: [['yeti', 2], ['frostwolf', 4], ['feralreindeer', 2]],
  tagline: 'I was lonely. It was snowing. I own a cursed hat.',
  bg: 0x0a1420, fog: [0x8ab0d0, 30, 60],
  doors: {
    1: { id: 'street', to: 'street', toDoor: 'hoarfrost', label: 'Front door', sub: 'Elm Street (warmer)', glowColor: 0xffc060, signText: 'OUT' },
    3: { id: 'freezer', to: 'freezer', toDoor: 'stairs', label: 'Stairs to the deep freeze', sub: 'Minus forty and dropping', glowColor: 0x60c0ff, signText: 'DEEP FREEZE' },
  },
  build() {
    const k = new ZoneKit(this), L = this.layout;
    const D = buildDungeon(k, L, {
      floor: iceTex, doors: this.doors, torch: { color: 0xc8e8ff, intensity: 4, style: 'sconce', rooms: { g: { style: 'ice', color: 0x60c0ff } } },
      floors: {
        w: { tex: () => woodTex('#7a6a5a'), color: 0xd8e8f8, tile: 3 },
        r: { tex: () => rugTex('#5a6a5a', '#6a7a6a', '#c8d8e0'), color: 0xd8e8f8, tile: 3 },
        k: { tex: () => linoTex('#c8d0d8'), tile: 4 },
        g: { tex: snowTex, tile: 6 },
      },
      walls: {
        '%': { tex: () => frostedTex(), h: 3.2, cap: 0xf4faff }, // the house: wallpaper under frost
        H: { tex: hedgeTex, h: 2.4, t: 1.2, low: 0.5, tile: 2, cap: 0xf4f8fc }, // snowed-over hedges round the yard
        c: { tex: () => woodTex('#5a4a3a'), h: 1, t: 1.2, low: 0.5, cap: 0xe8f6ff }, // frozen furniture
        z: { color: 0xf0f4f8, h: 1, t: 1.3, low: 0.6, cap: 0xd0e8f8 }, // chest freezers
      },
    });
    // Frosty, the boyfriend, and his twelve tiny boyfriends
    const f = D.mark('F');
    snowman(k, f.x, f.z, 1.25, { evil: true });
    k.sign(['FROSTY', 'MY BOYFRIEND MADE OF SLEET'], f.x, 3.4, f.z, { w: 2.8, h: 0.7, opts: { bg: null, border: null, fg: '#e8f8ff', glow: '#4af' }, emissive: 1 });
    each(D, 'y', (m) => { for (let i = 0; i < 6; i++) snowman(k, m.x - 1.4 + (i % 3) * 1.1, m.z - 0.5 + Math.floor(i / 3) * 1.1, 0.35, { evil: i % 4 === 0 }); });
    // the living room, as she left it: sofa, telly, frozen solid
    each(D, 'o', (m) => {
      k.box(3, 0.5, 1.1, mat(0x5a6a7a), m.x + 1, 0, m.z); k.box(3, 0.6, 0.3, mat(0x5a6a7a), m.x + 1, 0.5, m.z + 0.45, { collide: false });
      for (const dx of [-0.2, 2.2]) k.box(0.3, 0.75, 1.1, mat(0x4a5a6a), m.x + dx, 0, m.z, { collide: false });
      k.box(3.1, 0.06, 1.2, mat(0xf4faff), m.x + 1, 1.11, m.z, { collide: false }); // snow on it
    });
    each(D, 'v', (m) => {
      k.box(2, 0.6, 0.6, mat(0x4a3a2a), m.x, 0, m.z - 0.2);
      const scr = k.picture(screenTex(['THE WEATHER', '-40 AND FALLING']), m.x, 1.25, m.z + 0.12, 1.4, 0.8);
      scr.material.emissive = new THREE.Color(0xffffff); scr.material.emissiveMap = scr.material.map; scr.material.emissiveIntensity = 0.7;
      k.box(1.5, 0.9, 0.12, mat(0x111111), m.x, 0.8, m.z + 0.02, { collide: false });
    });
    // snow drifts blown in along the walls, icicles off the ceiling line
    for (const [i, j, w] of [[2, 1, 3], [8, 8, 2.5], [14, 9, 3], [22, 1, 2.5], [37, 2, 3], [26, 11, 3]]) k.decal(snowTex(), w * 1.6, w, L.x(i), L.z(j), { rot: i, opacity: 0.85 });
    // freezers full of peas (and him)
    for (const [i, j] of [[28, 3], [33, 9]]) for (let n = 0; n < 15; n++) k.sphere(0.06, mat(0x40a030), L.x(i) + (n % 5) * 0.25, 1.02, L.z(j) - 0.2 + Math.floor(n / 5) * 0.2);
    k.box(2.4, 0.08, 1.2, mat(0xd0e8f8), L.x(28) + 1, 1.4, L.z(3) - 0.6, { collide: false }).rotation.x = -1.1;
    // the murdered radiator, Santa as a lawn ornament face down in the garden room
    const rad = k.box(1.4, 0.7, 0.3, mat(0xd8d8d8, { metalness: 0.5 }), L.x(5), 0, L.z(7), { rotY: 0.6 });
    rad.rotation.z = Math.PI / 2; rad.position.y = 0.35;
    k.decal(stainTex('blood'), 1.5, 1.5, L.x(5), L.z(7));
    const s = D.mark('S');
    k.box(1.4, 0.45, 0.6, mat(0xb01818), s.x, 0, s.z, { rotY: -0.4 });
    k.sphere(0.25, mat(0xf4efe6), s.x - 0.7, 0.25, s.z + 0.3);
    wallSign(k, D, { i: 3, j: 1 }, ['WHAT DO WE WANT?', 'MINUS TEN!'], { w: 3.2, opts: SIGN('#e8f6ff', '#1a4a8a', '#4a8ac0') });
    k.snow(900, 0xffffff, 0.6);
    k.ambient(0xc0e0ff, 0x203050, 0.65);
    k.sun(0xd0f0ff, 0.6, [4, 12, 8]);
    return k.finish();
  },
});

// ---------- Track 8, downstairs: the deep freeze (ice caves under the house) ----------
export const freezer = dungeonZone({
  id: 'freezer', name: 'The Deep Freeze', subtitle: 'Track 8: Hoarfrost · below the house', card: { top: 'Track 8 · further down' },
  map: MAPS.freezer,
  walls: { '#': {}, i: {} },
  monsters: [['yeti', 4], ['feralreindeer', 4], ['frostwolf', 6]], champion: { type: 'rudolph', name: 'Rudolph, the Red-Nosed Bastard' },
  tagline: 'Down here the reindeer eat the elves.',
  bg: 0x02060c, fog: [0x2a4a6a, 28, 55], heroLight: 18,
  doors: {
    1: { id: 'stairs', to: 'hoarfrost', toDoor: 'freezer', label: 'Stairs up', sub: "The neighbour's kitchen", glowColor: 0xffc060, signText: 'UP' },
  },
  build() {
    const k = new ZoneKit(this), L = this.layout;
    const D = buildDungeon(k, L, {
      floor: iceTex, floorColor: 0xc0d8f0, doors: this.doors, torch: { color: 0x60c0ff, intensity: 5, style: 'ice' },
      walls: {
        '#': { tex: iceTex, color: 0x9ab8d8, h: 3.6, rough: 0.25, cap: 0x2a4a6a },
        i: { tex: iceTex, color: 0xd8f0ff, h: 2.4, t: 1.2, low: 0.5, rough: 0.2, cap: 0xffffff }, // ice pillars
      },
    });
    // icicles hanging off every pillar
    for (let j = 0; j < L.H; j++) for (let i = 0; i < L.W; i++) if (L.get(i, j) === 'i') {
      const c = k.cone(0.25, 1, mat(0xe8f8ff, { roughness: 0.1 }), L.x(i) + 0.5, 2.4, L.z(j) + 0.5); c.rotation.x = Math.PI;
    }
    // the frozen lake with somebody in it
    const lakeMat = new THREE.MeshStandardMaterial({ color: 0x1a3a5a, roughness: 0.05, metalness: 0.4 });
    each(D, '~', (m, n) => { k.box(L.cell, 0.02, L.cell, lakeMat, m.x, 0, m.z, { collide: false, shadow: false }); if (n % 3 === 0) k.decal(stainTex('blood'), 0.9, 0.9, m.x, m.z, { rot: n, y: 0.03 }); });
    const lake = D.marks['~'][13];
    figure(k, lake.x, lake.z, { body: 0x2050a0, head: 0xc0d0e0, s: 0.9 }).position.y = -1.1; k.colliders.pop();
    // gnawed elf bones in the pens, Rudolph's nest
    for (const m of [...(D.marks.m || [])]) for (let n = 0; n < 4; n++) k.box(0.5, 0.06, 0.08, mat(0xe8e0d0), m.x + Math.cos(n * 1.7) * 1.4, 0.03, m.z + Math.sin(n * 1.7) * 1.4, { collide: false, rotY: n });
    const nest = D.mark('N');
    for (let n = 0; n < 10; n++) k.box(1.4, 0.12, 0.12, mat(0x5a3a1a), nest.x + Math.cos(n) * 0.6, 0.06 + (n % 3) * 0.08, nest.z + Math.sin(n) * 0.4, { collide: false, rotY: n * 0.7 });
    k.sphere(0.25, glow(0xff1010, 4), nest.x, 0.3, nest.z); // a spare nose
    wallSign(k, D, { i: 40, j: 14 }, ['RUDOLPH', 'DOES NOT PLAY GAMES'], { w: 3.4, opts: { bg: null, border: null, fg: '#f33', drip: true }, emissive: 1 });
    k.light(0xff2020, 5, nest.x, 2.5, nest.z - 3, { distance: 12, flicker: 0.3 });
    k.snow(900, 0xe0f0ff, 0.35);
    k.ambient(0x90b8e0, 0x0a1828, 0.8);
    k.sun(0xb0d8ff, 0.3, [4, 12, 8]);
    return k.finish();
  },
});

// ---------- Track 9: Sleigh Bells of Slaughter (St. Headbang's Church, upstairs) ----------
export const church = dungeonZone({
  id: 'church', name: "St. Headbang's Church", track: { n: 9, title: 'Sleigh Bells of Slaughter' },
  map: MAPS.church, floorMap: MAPS.churchFloors, lootId: 'flyingv',
  walls: { '#': {}, '-': {}, c: {} },
  monsters: [['choirimp', 7], ['cultist', 4], ['hellbat', 4]],
  tagline: 'The Christmas tree is now a portal to hell.',
  bg: 0x030000, fog: [0x100000, 30, 60],
  doors: {
    1: { id: 'street', to: 'street', toDoor: 'church', label: 'Church doors', sub: 'Elm Street', glowColor: 0x6090ff, signText: 'OUT' },
    2: { id: 'crypt', to: 'crypt', toDoor: 'church', label: 'Crypt stairs', sub: 'Something down there is singing', glowColor: 0xaa0000, signText: 'CRYPT' },
  },
  build() {
    const k = new ZoneKit(this), L = this.layout;
    const D = buildDungeon(k, L, {
      floor: () => stoneTex('#4a4248'), doors: this.doors, torch: { color: 0xffa040, style: 'candles' },
      floors: {
        c: { tex: () => marbleTex('#d8d0c8', '#b8a8a8'), tile: 4, rough: 0.4 },
        w: { tex: () => woodTex('#5a3a22'), tile: 3 },
      },
      walls: {
        '#': { tex: () => stoneTex('#8a8288'), h: 5, low: 0.6, cap: 0x3a383c, tile: 4 },
        '-': { tex: () => woodTex('#4a2a14'), h: 1, t: 0.7, low: 0.6, cap: 0x3a1a0a }, // pews
        c: { tex: () => stoneTex('#7a7278'), h: 5, t: 1, low: 0.6, cap: 0x2a2a30 }, // columns
      },
    });
    k.decal(stripTex(), 2, 22, L.x(18), L.z(10), { transparent: false });
    // the altar and the tree portal to hell, against the north wall
    const a = D.mark('A');
    k.box(3, 1, 1.2, mat(0xe8e0d0), a.x, 0, a.z + 1);
    k.decal(stainTex('blood'), 2.5, 2.5, a.x, a.z + 1, { y: 1.02 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2, 0.16, 8, 32), glow(0xff2000, 3));
    const portal = new THREE.Mesh(new THREE.CircleGeometry(1.9, 32), new THREE.MeshBasicMaterial({ color: 0x600000, transparent: true, opacity: 0.85 }));
    ring.position.set(a.x, 3.2, a.z - 1.3); portal.position.set(a.x, 3.2, a.z - 1.35); k.add(ring); k.add(portal);
    xmasTree(k, a.x, a.z - 0.4, 1.1, { dead: true });
    k.update((dt, t) => { ring.rotation.z = t * 0.6; portal.material.color.setHSL(0, 1, 0.12 + 0.08 * Math.sin(t * 3)); });
    k.light(0xff2000, 9, a.x, 3, a.z + 2, { distance: 16, flicker: 0.4 });
    k.sign(['MERRY CHRISTMAS', "YOU'RE ALL FUCKING DEAD"], a.x, 0.7, a.z + 1.62, { w: 2.8, h: 0.6, opts: { bg: '#fff', fg: '#900', border: '#900', font: 'Georgia, serif' }, emissive: 0.3 });
    // Krampus DJ booth with goat-skull turntables
    const x = D.mark('X');
    k.box(2.6, 1, 1, mat(0x111111), x.x, 0, x.z + 0.6);
    for (const dx of [-0.6, 0.6]) { const d = k.cyl(0.35, 0.35, 0.06, mat(0x222222), x.x + dx, 1, x.z + 0.6, { collide: false }); k.update((dt, t) => { d.rotation.y = t * 6; }); }
    const krampus = figure(k, x.x, x.z - 0.3, { body: 0x2a1a10, s: 1.3, eyes: glow(0xff2000, 3) });
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.7, 5), mat(0x1a1a1a)); h.position.set(s * 0.2, 2.2, 0); h.rotation.z = -s * 0.5; krampus.add(h); }
    k.update((dt, t) => { krampus.rotation.x = Math.sin(t * 8) * 0.15; });
    k.sign(['DJ KRAMPUS'], x.x, 1.05, x.z + 1.12, { w: 2.2, h: 0.45, opts: { bg: '#000', fg: '#0f0', border: '#0f0', glow: '#0f0' }, emissive: 1.4 });
    // stained glass, bleeding
    for (const i of [14, 32]) { const p = D.onWall(i, 1, 3); if (p) D.mount(k.at(new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3), glow(0xff1a1a, 1.4)), p.x, p.y, p.z), p.cut[0], p.cut[1]); }
    // narthex: holy water (glögg) fonts, Lady chapel statue, sacristy wardrobes, St. Riff's side chapel
    each(D, 's', (m) => { k.cyl(0.35, 0.2, 1, mat(0xd8d0c8), m.x, 0, m.z); k.cyl(0.3, 0.3, 0.05, mat(0x7a0a2a, { roughness: 0.1 }), m.x, 1, m.z, { collide: false }); });
    each(D, 'x', (m) => xmasTree(k, m.x, m.z, 1.2, { dead: true }));
    const v = D.mark('v');
    const statue = figure(k, v.x, v.z, { body: 0xd8d0c8, s: 1.4, eyes: glow(0xff0000, 3) });
    k.sign(['SHE CRIES GLÖGG'], v.x, 3.2, v.z, { w: 2, h: 0.5, opts: { bg: null, border: null, fg: '#f66' }, emissive: 1 });
    void statue;
    // three wise men moshing in the side chapel
    for (let i = 0; i < 3; i++) {
      const w = figure(k, L.x(16) + i * 1.2, L.z(24) - (i % 2) * 0.8, { body: [0x6a2a8a, 0xb08a20, 0x2a4a8a][i], head: 0xc89070, s: 1, hat: 0xd9a441 });
      const ph = i * 1.7; k.update((dt, t) => { w.rotation.x = Math.sin(t * 9 + ph) * 0.3; w.position.y = Math.max(0, Math.sin(t * 9 + ph)) * 0.25; });
    }
    wallSign(k, D, { i: 13, j: 19 }, ['CHAPEL OF ST. RIFF', 'PATRON SAINT OF THE POWER CHORD'], { w: 4, opts: SIGN('#200', '#fc8') });
    // dragon in the manger, wearing sunglasses (sacristy)
    const dx = L.x(42), dz = L.z(14);
    k.box(1.6, 0.6, 1, mat(0x7a5a2a), dx, 0, dz);
    const dragon = new THREE.Group(); dragon.position.set(dx, 0.6, dz);
    const db = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 0.6), mat(0x2a7a3a)); db.position.y = 0.3;
    const dh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.4, 0.5), mat(0x2a7a3a)); dh.position.set(0.6, 0.7, 0);
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.5), mat(0x050505, { roughness: 0.1 })); shades.position.set(0.84, 0.78, 0);
    dragon.add(db, dh, shades); dragon.traverse((o) => { o.castShadow = true; }); k.add(dragon);
    k.ambient(0xb090a0, 0x403030, 1.1);
    k.sun(0xff9090, 0.45, [4, 14, 8]);
    return k.finish();
  },
});

// ---------- Track 9, downstairs: the crypt, and the hell mouth where Satan Claus waits ----------
export const crypt = dungeonZone({
  id: 'crypt', name: "The Crypt of St. Headbang's", subtitle: 'Track 9: Sleigh Bells of Slaughter · below', card: { top: 'Track 9 · the crypt' },
  map: MAPS.crypt,
  walls: { '#': {}, s: {}, c: {} },
  monsters: [['altardemon', 4], ['hellbat', 5], ['choirimp', 5], ['cultist', 3]], champion: { type: 'satanclaus', name: 'SATAN CLAUS' },
  tagline: "He sees you when you're sleeping. He eats you when you're dead.",
  bg: 0x020000, fog: [0x140000, 28, 55], heroLight: 18,
  doors: {
    1: { id: 'church', to: 'church', toDoor: 'crypt', label: 'Stairs up', sub: "St. Headbang's", glowColor: 0xffa060, signText: 'CHURCH' },
    3: { id: 'tunnel', to: 'basement', toDoor: 'crypt', label: 'A tunnel', sub: "Under mom's house, somehow", glowColor: 0xff7a20, signText: 'TUNNEL' },
  },
  build() {
    const k = new ZoneKit(this), L = this.layout;
    const D = buildDungeon(k, L, {
      floor: () => stoneTex('#2a2426'), doors: this.doors, torch: { color: 0xff6a20, intensity: 5 },
      walls: {
        '#': { tex: () => stoneTex('#7a6a70'), h: 3.4, cap: 0x2a2224 },
        s: { tex: () => stoneTex('#8a8288'), h: 1.1, t: 1.4, low: 0.6, cap: 0xa8a0a4 }, // sarcophagi
        c: { tex: () => stoneTex('#6a6268'), h: 3.4, t: 1, low: 0.6 }, // pillars
      },
    });
    // the ossuary: skulls stacked in wall niches
    each(D, 'n', (m) => {
      const p = D.onWall(m.i, m.j, 1); if (!p) return;
      const g = new THREE.Group(); g.position.set(p.x, 0, p.z); g.rotation.y = p.rotY;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 4; c++) { const s = new THREE.Mesh(new THREE.SphereGeometry(0.17, 7, 5), mat(0xe8e0d0)); s.position.set(-0.6 + c * 0.4, 0.6 + r * 0.42, 0.12); g.add(s); }
      k.add(g); D.mount(g, p.cut[0], p.cut[1]);
    });
    wallSign(k, D, { i: 5, j: 1 }, ['WE WERE THE CHOIR', 'NOW WE ARE THE WALLS'], { w: 3.6, opts: { bg: null, border: null, fg: '#e33', drip: true }, emissive: 0.8 });
    // the drowned chapel: black water, one statue up to its chest
    each(D, '~', (m, n) => { if (n % 2 === 0) k.decal(stainTex('glogg'), 2.2, 2.2, m.x, m.z, { rot: n }); });
    const s = D.mark('S');
    figure(k, s.x, s.z, { body: 0x5a5258, s: 1.6, eyes: glow(0xff0000, 3) });
    // the hell mouth: a rotating ring, a burning tree, a pit of light
    const p = D.mark('P');
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.22, 8, 36), glow(0xff2000, 3));
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(2.5, 36), new THREE.MeshBasicMaterial({ color: 0x800000, transparent: true, opacity: 0.9 }));
    ring.position.set(p.x, 3, p.z - 0.6); mouth.position.set(p.x, 3, p.z - 0.65); k.add(ring); k.add(mouth);
    k.update((dt, t) => { ring.rotation.z = -t * 0.9; mouth.material.color.setHSL(0.02, 1, 0.15 + 0.1 * Math.sin(t * 4)); });
    xmasTree(k, p.x, p.z + 0.6, 1.3, { dead: true });
    const pit = k.decal(stainTex('blood'), 8, 8, p.x, p.z + 7, { rot: 0.3 });
    void pit;
    k.light(0xff2000, 12, p.x, 3, p.z + 3, { distance: 18, flicker: 0.4 });
    for (let i = 0; i < 16; i++) candle(k, p.x + Math.cos(i * 0.39) * 5, 0, p.z + 7 + Math.sin(i * 0.39) * 4, false);
    wallSign(k, D, { i: 44, j: 13 }, ['HE KNOWS IF YOU', "HAVE BEEN BAD. YOU HAVE."], { w: 4.2, opts: { bg: null, border: null, fg: '#f33', drip: true }, emissive: 1 });
    k.ambient(0xa07070, 0x301010, 1.4);
    k.sun(0xff6040, 0.35, [4, 14, 8]);
    return k.finish();
  },
});

// ---------- textures for the dungeon walls ----------
// shop window glass
function glassMat() { return new THREE.MeshStandardMaterial({ color: 0xa8d0e0, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.3, depthWrite: false }); }
function canvasMat(w, h, draw) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
// megastore shelving: grey uprights, shelves of brightly boxed crap
function shelfTex() {
  return canvasMat(256, 256, (g, w, h) => {
    g.fillStyle = '#5a5a64'; g.fillRect(0, 0, w, h);
    const cols = ['#c01818', '#2050c0', '#20a040', '#d9a441', '#f0f0f0', '#8a2ab0', '#ff7a10'];
    for (let y = 8; y < h; y += 64) {
      g.fillStyle = '#2a2a30'; g.fillRect(0, y + 52, w, 8);
      for (let x = 4; x < w - 10;) { const bw = 14 + Math.random() * 26, bh = 22 + Math.random() * 26; g.fillStyle = cols[Math.floor(Math.random() * cols.length)]; g.fillRect(x, y + 52 - bh, bw - 3, bh); x += bw; }
    }
    g.fillStyle = '#ff0'; g.font = 'bold 20px Impact'; g.fillText('SALE', 12, 124); g.fillText('-0%', 150, 188);
  });
}
// pantry shelves: jars of pickled herring, jam and things best left unnamed
function jarShelfTex() {
  return canvasMat(256, 256, (g, w, h) => {
    g.fillStyle = '#5a3a22'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 64) {
      g.fillStyle = '#3a2412'; g.fillRect(0, y + 56, w, 8);
      for (let x = 6; x < w - 20; x += 30) {
        g.fillStyle = ['#c0d8c0', '#a01828', '#d9a441', '#6a8a3a', '#e8e0d0'][Math.floor(Math.random() * 5)];
        g.fillRect(x, y + 22, 22, 34); g.fillStyle = '#ddd'; g.fillRect(x + 2, y + 18, 18, 5);
      }
    }
  });
}
// pallet racking: orange beams, blue uprights, sacks and boxes on every level
function rackTex() {
  return canvasMat(256, 256, (g, w, h) => {
    g.fillStyle = '#1a1a1c'; g.fillRect(0, 0, w, h);
    for (let y = 0; y < h; y += 85) {
      for (let x = 6; x < w - 30;) { const bw = 34 + Math.random() * 30; g.fillStyle = Math.random() < 0.6 ? '#e8dcc0' : '#b8905a'; g.fillRect(x, y + 30 + Math.random() * 10, bw - 4, 46); if (bw > 50) { g.fillStyle = '#a01818'; g.font = 'bold 12px Impact'; g.fillText('FLOUR', x + 6, y + 60); } x += bw; }
      g.fillStyle = '#e07010'; g.fillRect(0, y + 76, w, 9);
    }
    g.fillStyle = '#2a5aa0'; g.fillRect(0, 0, 8, h); g.fillRect(w - 8, 0, 8, h);
  });
}
function sackTex() {
  return canvasMat(128, 128, (g, w, h) => {
    g.fillStyle = '#e8dcc0'; g.fillRect(0, 0, w, h);
    g.strokeStyle = 'rgba(90,60,30,.4)'; g.lineWidth = 3;
    for (let y = 0; y < h; y += 42) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(40, y + 10, 80, y - 10, w, y); g.stroke(); }
    g.fillStyle = '#a01818'; g.font = 'bold 22px Impact'; g.fillText('FLOUR', 30, 74);
  });
}
function candyTex() {
  return canvasMat(64, 256, (g, w, h) => {
    g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = '#d01010';
    for (let y = -64; y < h; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 32); g.lineTo(w, y + 56); g.lineTo(0, y + 24); g.fill(); }
  });
}

function wheelchair(k, x, z) {
  k.box(1, 0.6, 1, mat(0x2a2a2a), x, 0.4, z);
  k.box(1, 1, 0.15, mat(0x2a2a2a), x, 0.9, z - 0.5, { collide: false });
  for (const sx of [-0.6, 0.6]) { const w = k.cyl(0.55, 0.55, 0.1, mat(0xc0c4cc, { metalness: 0.8, roughness: 0.2 }), x + sx, 0.55, z, { collide: false }); w.rotation.z = Math.PI / 2; w.position.y = 0.55; }
  k.cyl(0.18, 0.18, 0.9, mat(0x2050c0, { metalness: 0.5 }), x, 0.6, z - 0.8, { collide: false }).rotation.x = Math.PI / 2; // nitrous
  k.box(0.5, 0.4, 0.5, mat(0x444444, { metalness: 0.7 }), x, 0.1, z - 0.6, { collide: false }); // V8
  k.sphere(0.2, mat(0xe8e0d0), x, 0.9, z + 0.7);
  for (const s of [-1, 1]) { const a = k.cyl(0.03, 0.03, 0.6, mat(0xe8e0d0), x + s * 0.25, 1.0, z + 0.7, { collide: false }); a.rotation.z = s * -0.7; }
  k.box(0.04, 0.04, 1.6, mat(0xff4040), x + 0.5, 1.2, z + 0.4, { collide: false }); // candy cane harpoon
}

// ---------- helpers ----------
function stripTex() {
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#7a0010'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#d9a441'; g.fillRect(0, 0, 6, 256); g.fillRect(58, 0, 6, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
let _candy;
function candyMat() {
  if (_candy) return _candy;
  const c = document.createElement('canvas'); c.width = 64; c.height = 256;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#d01010';
  for (let y = -64; y < 256; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y + 32); g.lineTo(64, y + 56); g.lineTo(0, y + 24); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapT = THREE.RepeatWrapping; t.repeat.set(1, 3);
  return (_candy = new THREE.MeshStandardMaterial({ map: t, roughness: 0.35 }));
}
function chain(k, a, b) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), n = Math.ceil(A.distanceTo(B) / 0.14);
  const geo = new THREE.TorusGeometry(0.06, 0.018, 4, 8), m = mat(0x8a8a90, { metalness: 0.8, roughness: 0.3 });
  for (let i = 0; i < n; i++) {
    const l = new THREE.Mesh(geo, m); l.position.copy(A).lerp(B, i / n); l.lookAt(B); l.rotation.z += (i % 2) * Math.PI / 2; k.add(l);
  }
}
function armchair(k, x, z, color) {
  k.box(1, 0.5, 1, mat(color), x, 0, z);
  k.box(1, 0.9, 0.25, mat(color), x, 0.3, z + 0.45, { collide: false });
}
function reindeerSkeleton(k, x, z) {
  const bone = mat(0xe8e0d0);
  k.box(1.4, 0.35, 0.4, bone, x, 1, z);
  for (let i = 0; i < 5; i++) k.box(0.06, 0.5, 0.5, bone, x - 0.5 + i * 0.25, 0.8, z, { collide: false });
  for (const [dx, dz] of [[-0.6, -0.15], [-0.6, 0.15], [0.6, -0.15], [0.6, 0.15]]) k.box(0.08, 1, 0.08, bone, x + dx, 0, z + dz, { collide: false });
  k.box(0.5, 0.3, 0.3, bone, x + 0.95, 1.4, z, { collide: false });
  for (const s of [-1, 1]) { const a = k.box(0.05, 0.7, 0.05, bone, x + 0.9, 1.6, z + s * 0.15, { collide: false }); a.rotation.x = s * 0.6; }
  k.sphere(0.07, glow(0xff2000, 4), x + 1.22, 1.45, z);
}
void woodTex; void brickTex; void plainTex;
