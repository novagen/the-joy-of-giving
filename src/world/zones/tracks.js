import * as THREE from 'three';
import { ZoneKit, mat, glow, xmasTree, present, candle, snowman, figure } from '../../engine/kit.js';
import { tileTex, stainTex, gingerTex, stoneTex, iceTex, plainTex, brickTex, screenTex, wallpaperTex, woodTex } from '../../engine/textures.js';
import { cart } from './street.js';

// One zone per album track: the room, the mood, the doors, a weapon (loot) and its monsters
// (monsters / champion, types in src/enemyTypes.js).

const wallTex = (tex) => new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9, flatShading: true });

// ---------- Track 2: The Joy of Giving (the mall) ----------
export const mall = {
  id: 'mall', name: 'MEGAMALL', track: { n: 2, title: 'The Joy of Giving' },
  loot: [{ id: 'salesign', x: 8, z: -4 }], // a weapon lying around (src/weapons.js)
  monsters: [['shopper', 4], ['doorbuster', 2]], champion: { type: 'mallsanta', name: 'Mall Santa, Back From Break' },
  tagline: 'You cut the line? YOU MADE THE LIST!',
  bg: 0x0d0a08, bounds: { minX: -14, maxX: 14, minZ: -9, maxZ: 9 },
  build() {
    const k = new ZoneKit(this), b = this.bounds;
    k.floor(tileTex('#d8d0c0', '#b8b0a0', 8), b.minX, b.maxX, b.minZ, b.maxZ);
    k.door({ id: 'street', x: b.minX, z: 2, side: 'w', w: 3, to: 'street', toDoor: 'mall', label: 'Exit to the street', sub: 'Elm Street', glowColor: 0x6090ff, signText: 'EXIT' });
    k.door({ id: 'service', x: 10, z: b.minZ, side: 'n', w: 1.8, to: 'bakery', toDoor: 'mall', label: 'Service corridor', sub: 'Smells like gingerbread and fear', glowColor: 0xffa040, signText: 'STAFF ONLY' });
    k.spawn('start', -10, 2);
    k.room({ wallMat: wallTex(plainTex('#9a96a6', 0.08, [6, 1])), h: 4.5, trim: mat(0x6a6676) });
    // shops along the north wall
    const shops = [['BOXING GLOVES', '2 FOR 1', '#a00'], ['SOCKS.', 'AGAIN.', '#246'], ['KNUCKLE', 'SANDWICH CO', '#640'], ['RETURNS', 'FUCK NO', '#000']];
    shops.forEach(([a, c, col], i) => {
      const x = -10 + i * 5.2;
      k.occluder(k.box(4.6, 3.2, 1.2, mat(0x2a2a30), x, 0, b.minZ + 0.6), { side: 'n' });
      k.occluder(k.at(new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2), glow(0xfff0c8, 0.7)), x, 1.4, b.minZ + 1.22), { side: 'n' });
      k.occluder(k.sign([a, c], x, 3.6, b.minZ + 1.25, { w: 4.4, h: 1, opts: { bg: col, fg: '#fff', border: '#fc0' } }), { side: 'n' });
    });
    // queue ropes leading to mall santa
    for (let i = 0; i < 6; i++) { k.cyl(0.05, 0.12, 1, mat(0xd9a441, { metalness: 0.6 }), -4 + i * 1.6, 0, 1.5, { collide: false }); }
    k.box(8, 0.06, 0.06, mat(0x8a0010), -0, 0.9, 1.5, { collide: false });
    k.box(2.2, 0.5, 2, mat(0x6a0a0a), 4, 0, 5); // santa's throne platform
    k.box(1.4, 2.4, 0.4, mat(0xd9a441, { metalness: 0.5 }), 4, 0.5, 5.8, { collide: false });
    const santa = figure(k, 4, 5.2, { body: 0xc0141c, head: 0xf0c0a0, s: 1.05, hat: 0xc0141c });
    santa.rotation.x = 0.35; santa.position.y = 0.5; // passed out
    k.sign(['SANTA IS', 'ON BREAK'], 5.8, 1.1, 4, { w: 1.2, h: 0.6, opts: { bg: '#fff', fg: '#a00' }, emissive: 0.2 });
    xmasTree(k, -9, 5, 1.5);
    k.sign(["IT'S THE JOY OF GIVING!", 'EVERYONE GETS A PUNCH IN THE FACE'], 0, 4.1, b.minZ + 0.25, { w: 9, h: 0.9, opts: { drip: true }, emissive: 1 });
    for (let i = 0; i < 7; i++) cart(k, -6 + (i * 3.3) % 16, -3 + (i * 2.1) % 7, i * 1.3, i % 3 === 0);
    k.decal(stainTex('blood'), 1.6, 1.6, 1, -2, { rot: 0.4 }); k.decal(stainTex('blood'), 1, 1, 9, 3);
    [[8, 6, 0xb01818], [9, 6.5, 0x2050c0], [10, 5.6, 0x20a040]].forEach(([x, z, c]) => present(k, x, z, 0.55, c));
    k.ambient(0xfff0e0, 0x403020, 0.8);
    k.sun(0xfff4e0, 0.8, [5, 16, 8]);
    for (let x = -10; x <= 10; x += 10) k.light(0xfff0d0, 6, x, 4, 0, { distance: 14, flicker: x === 0 ? 0.6 : 0 });
    return k.finish();
  },
};

// ---------- Track 3: Baste the Beast (the kitchen) ----------
export const kitchen = {
  id: 'kitchen', name: "Mom's Kitchen", track: { n: 3, title: 'Baste the Beast' },
  loot: [{ id: 'pan', x: 4, z: -3 }], // a weapon lying around (src/weapons.js)
  monsters: [['turkey', 2], ['gravy', 2], ['ham', 1]], champion: { type: 'beast', name: 'THE BEAST (Basted)' },
  tagline: 'Preheat. The oven. NOW!',
  bg: 0x080302, bounds: { minX: -7, maxX: 7, minZ: -6, maxZ: 6 },
  build() {
    const k = new ZoneKit(this), b = this.bounds;
    k.floor(tileTex('#e8e0d0', '#7a1010', 10), b.minX, b.maxX, b.minZ, b.maxZ);
    k.door({ id: 'home', x: -3.5, z: b.minZ, side: 'n', w: 1.6, to: 'home', toDoor: 'kitchen', label: 'Living room', sub: 'Back to the carpet', glowColor: 0xffc080, signText: 'LIVING ROOM' });
    k.door({ id: 'cellar', x: b.minX, z: 2.5, side: 'w', w: 1.6, to: 'basement', toDoor: 'kitchen', label: 'Cellar stairs', sub: 'Track 6: Jingle Bells, Death Awaits', glowColor: 0xaa0000, signText: 'CELLAR' });
    k.spawn('start', 0, 3);
    k.room({ wallMat: wallTex(tileTex('#f0ece0', '#e0dccc', 12)), h: 3.2, trim: mat(0x7a1010) });
    // the hell oven
    k.occluder(k.box(2.6, 2.4, 1.2, mat(0x2a2a2a, { metalness: 0.5 }), 2.5, 0, b.minZ + 0.6), { side: 'n' });
    const door = k.occluder(k.box(1.8, 1.2, 0.1, glow(0xff4a00, 2.5), 2.5, 0.5, b.minZ + 1.22, { collide: false, shadow: false }), { side: 'n' });
    k.update((dt, t) => { door.material.emissiveIntensity = 2 + Math.sin(t * 7) * 0.8; });
    k.light(0xff5010, 8, 2.5, 1.2, b.minZ + 2.2, { distance: 9, flicker: 0.5 });
    k.occluder(k.sign(['200°', 'THE OVEN HOWLS'], 2.5, 2.8, b.minZ + 1.25, { w: 2.2, h: 0.6, opts: { bg: '#000', fg: '#ff6a10' } }), { side: 'n' });
    // altar table with THE HAM
    k.box(3, 0.9, 1.6, mat(0x3a1a0a), 0.5, 0, 0);
    k.box(3.2, 0.05, 1.8, mat(0xf4efe6), 0.5, 0.9, 0, { collide: false });
    const ham = k.sphere(0.6, mat(0xb05a3a, { roughness: 0.4 }), 0.5, 1.4, 0); ham.scale.set(1.3, 0.8, 0.9);
    k.cyl(0.07, 0.07, 0.7, mat(0xf0e6d0), 1.3, 1.35, 0, { collide: false }).rotation.z = Math.PI / 2.5;
    for (let i = 0; i < 12; i++) k.sphere(0.03, mat(0x2a1005), 0.5 + Math.cos(i) * 0.6, 1.55 + Math.sin(i * 3) * 0.1, Math.sin(i) * 0.4); // cloves
    for (const x of [-0.8, 1.8]) for (const z of [-0.6, 0.6]) candle(k, x, 0.9, z, x === -0.8 && z === 0.6);
    k.update((dt, t) => { ham.rotation.y = Math.sin(t * 0.5) * 0.15; ham.position.y = 1.4 + Math.sin(t * 2) * 0.03; });
    k.sign(['KNEEL TO THE HAM', 'I AM ITS PRIEST'], -0.6, 2.5, b.minZ + 0.2, { w: 2.6, h: 0.8, opts: { drip: true } });
    // gravy flood
    k.decal(stainTex('gravy'), 5, 5, 2.5, 2.5, { rot: 0.7 });
    k.decal(stainTex('gravy'), 3, 3, -4, -1, { rot: 2 });
    // counters, herring jars, pots of meatballs
    k.box(1, 0.95, 4, mat(0x6a5a4a), b.minX + 0.6, 0, -2.5);
    for (let i = 0; i < 5; i++) k.cyl(0.14, 0.14, 0.35, new THREE.MeshStandardMaterial({ color: 0xc0d8c0, transparent: true, opacity: 0.6 }), b.minX + 0.6, 0.95, -4 + i * 0.6, { collide: false });
    for (const [x, z] of [[-3, 3.5], [4.5, 2]]) {
      k.cyl(0.5, 0.45, 0.55, mat(0x3a3a3a, { metalness: 0.6 }), x, 0, z);
      for (let i = 0; i < 6; i++) k.sphere(0.13, mat(0x6a3a1a), x + Math.cos(i) * 0.25, 0.6, z + Math.sin(i) * 0.25);
    }
    // grandma's ghost screaming BUTTER
    const ghost = figure(k, -5.4, 4, { body: 0xffffff, s: 1.1, eyes: glow(0x60ffff, 3) });
    ghost.traverse((o) => { if (o.material) { o.material = o.material.clone(); o.material.transparent = true; o.material.opacity = 0.35; o.material.emissive = new THREE.Color(0x406060); } });
    k.colliders.pop();
    k.update((dt, t) => { ghost.position.y = 0.3 + Math.sin(t * 1.7) * 0.2; ghost.rotation.y = Math.sin(t * 0.6); });
    k.sign(['BUTTER!', 'MORE! MORE!'], -5.4, 2.9, 4, { w: 1.6, h: 0.7, opts: { bg: null, border: null, fg: '#bff' }, emissive: 1 });
    k.ambient(0xffd0b0, 0x200800, 0.5);
    k.sun(0xffe0c0, 0.5, [4, 12, 8]);
    k.light(0xfff0d0, 4, 0, 3, 1, { distance: 10 });
    return k.finish();
  },
};

// ---------- Track 4: Merry or Else (gingerbread bakery) ----------
export const bakery = {
  id: 'bakery', name: 'Gingerdread Bakery', track: { n: 4, title: 'Merry or Else' },
  loot: [{ id: 'gingerclub', x: 4, z: -2 }], // a weapon lying around (src/weapons.js)
  monsters: [['gingerninja', 2], ['gingerbunny', 2], ['gumdrop', 2]], champion: { type: 'muffinking', name: 'The Muffin King' },
  tagline: 'Forty thousand gingerbread men know my name.',
  bg: 0x0a0503, bounds: { minX: -8, maxX: 8, minZ: -6, maxZ: 6 },
  build() {
    const k = new ZoneKit(this), b = this.bounds;
    k.floor(tileTex('#f4c0d0', '#fff4f0', 8), b.minX, b.maxX, b.minZ, b.maxZ);
    k.door({ id: 'street', x: b.minX, z: 2, side: 'w', w: 1.8, to: 'street', toDoor: 'bakery', label: 'Front door', sub: 'Elm Street', glowColor: 0x6090ff, signText: 'OUT' });
    k.door({ id: 'mall', x: 4.5, z: b.minZ, side: 'n', w: 1.6, to: 'mall', toDoor: 'service', label: 'Back door', sub: 'Service corridor to the MEGAMALL', glowColor: 0xfff0c0, signText: 'DELIVERIES' });
    k.spawn('start', -5, 2);
    k.room({ wallMat: wallTex(gingerTex()), h: 3.4, trim: mat(0xfff6ec) });
    // the army, in formation, facing the door you came in from
    for (let r = 0; r < 4; r++) for (let c = 0; c < 6; c++) {
      const g = figure(k, -1 + c * 1.1, -2.5 + r * 1.3, { body: 0xa5622a, s: 0.75, eyes: glow(0xff1010, 3), rotY: -Math.PI / 2 });
      const ph = r + c;
      k.update((dt, t) => { g.position.y = Math.max(0, Math.sin(t * 4 + ph * 0.6)) * 0.08; }); // marching on the spot
    }
    k.sign(['MERRY', 'OR ELSE'], -4.2, 2.6, b.minZ + 0.2, { w: 3, h: 1.1, opts: { bg: '#fff6ec', fg: '#a00', border: '#a00', drip: true } });
    k.sign(['40,000 BAKED', 'ICED WITH TEETH'], 0, 1.3, b.maxZ - 0.3, { w: 2.4, h: 0.7, rotY: Math.PI, opts: {} });
    // big oven + cooling racks
    k.occluder(k.box(3, 2.6, 1.2, mat(0x5a3a2a), 0, 0, b.minZ + 0.6), { side: 'n' });
    k.occluder(k.box(2.2, 1.2, 0.1, glow(0xff8a20, 2), 0, 0.5, b.minZ + 1.22, { collide: false }), { side: 'n' });
    k.light(0xff8a30, 5, 0, 1.2, b.minZ + 2, { distance: 8, flicker: 0.3 });
    // music box on a pedestal, playing the carol
    k.cyl(0.4, 0.5, 1, mat(0xf4efe6), 5.5, 0, 3);
    const box = k.box(0.6, 0.35, 0.45, mat(0x7a1a2a), 5.5, 1, 3, { collide: false });
    const dancer = k.cone(0.1, 0.4, mat(0xffd0e0), 5.5, 1.35, 3);
    k.update((dt, t) => { dancer.rotation.y = t * 2; box.rotation.y = Math.sin(t) * 0.05; });
    // barbed-wire wreath
    const wreath = new THREE.Mesh(new THREE.TorusGeometry(0.6, 0.12, 6, 16), mat(0x1f5a2a)); wreath.position.set(-6, 2.3, b.minZ + 0.25); k.add(wreath);
    const wire = new THREE.Mesh(new THREE.TorusKnotGeometry(0.6, 0.02, 64, 4, 9, 2), mat(0x999999, { metalness: 0.8 })); wire.position.copy(wreath.position); k.add(wire);
    k.lights([[b.minX + 0.3, 3, b.minZ + 0.3], [b.maxX - 0.3, 3, b.minZ + 0.3]]);
    k.ambient(0xffe0c0, 0x301008, 0.6);
    k.sun(0xffe8d0, 0.6, [4, 12, 8]);
    k.light(0xffd0a0, 4, 0, 3, 2, { distance: 12 });
    return k.finish();
  },
};

// ---------- Track 5: Mrs Claus - Queen of the Night (the dungeon) ----------
export const dungeon = {
  id: 'dungeon', name: "Mrs Claus' Dungeon", track: { n: 5, title: 'Mrs Claus - Queen of the Night' },
  loot: [{ id: 'paddle', x: 5, z: -3 }], // a weapon lying around (src/weapons.js)
  monsters: [['naughtyelf', 2], ['naughtyelf_f', 2], ['gimp', 2]], champion: { type: 'dungeonmaster', name: "Mrs Claus' Head Elf" },
  tagline: 'Santa makes the toys. I make the RULES.',
  bg: 0x050001, fog: [0x100003, 30, 60], bounds: { minX: -9, maxX: 9, minZ: -7, maxZ: 7 },
  build() {
    const k = new ZoneKit(this), b = this.bounds;
    k.floor(stoneTex('#3a1a20'), b.minX, b.maxX, b.minZ, b.maxZ);
    k.door({ id: 'street', x: b.minX, z: 3.5, side: 'w', w: 1.6, to: 'street', toDoor: 'annex', label: 'Stairs up', sub: 'Back to the street, if you can still walk', glowColor: 0x6090ff, signText: 'EXIT' });
    k.spawn('start', -6, 3.5);
    k.room({ wallMat: wallTex(brickTex('#3a1014', '#1a0a0a')), h: 3.8, trim: mat(0xd9a441, { metalness: 0.5 }) });
    // red carpet runner to the throne
    k.decal(stripTex(), 2.2, 9, 0, 0, { transparent: false });
    // dais + throne
    k.box(5, 0.5, 2.6, mat(0x2a0a0e), 0, 0, b.minZ + 1.4);
    k.box(1.8, 0.6, 1.2, mat(0x8a0010), 0, 0.5, b.minZ + 1.2, { collide: false });
    k.box(1.8, 2.6, 0.3, mat(0x8a0010), 0, 0.5, b.minZ + 0.6, { collide: false });
    k.box(2.2, 0.3, 0.4, mat(0xd9a441, { metalness: 0.6, roughness: 0.3 }), 0, 3.1, b.minZ + 0.6, { collide: false });
    for (const x of [-1, 1]) k.box(0.25, 1.1, 1.2, mat(0xd9a441, { metalness: 0.6, roughness: 0.3 }), x, 0.5, b.minZ + 1.2, { collide: false });
    k.sign(['MRS CLAUS'], 0, 3.3, b.minZ + 0.25, { w: 4, h: 0.8, opts: { bg: '#000', fg: '#ff2050', border: '#ff2050', glow: '#f03', font: '"Brush Script MT", cursive' }, emissive: 1.4 });
    // Santa, on his knees, in chains
    const santa = figure(k, 0, -2.4, { body: 0xb01018, head: 0xf0c0a0, s: 1, hat: 0xb01018, rotY: Math.PI });
    santa.scale.y = 0.7;
    k.update((dt, t) => { santa.rotation.x = 0.25 + Math.sin(t * 2.2) * 0.06; });
    k.sphere(0.25, mat(0xf4efe6), 0, 0.95, -2.15).scale.set(1, 1.3, 0.6);
    chain(k, [-0.3, 0.9, -2.4], [-2.2, 0.05, -3.6]); chain(k, [0.3, 0.9, -2.4], [2.2, 0.05, -3.6]);
    // the naughty bench (stocks)
    k.box(2.2, 0.9, 0.7, mat(0x2a1010), -5, 0, -2.5);
    k.box(2.2, 0.5, 0.25, mat(0x5a0a0a), -5, 1.5, -2.5, { collide: false });
    for (const x of [-6, -4]) k.box(0.2, 1.9, 0.2, mat(0x2a1010), x, 0, -2.5, { collide: false });
    k.sign(['NAUGHTY', 'BENCH'], -5, 2.4, -2.45, { w: 1.4, h: 0.6, opts: { bg: '#000', fg: '#f24' }, emissive: 1 });
    // whip rack on the west wall
    for (let i = 0; i < 5; i++) {
      const w = k.box(0.05, 1.2, 0.05, mat(0x3a1a0a), b.minX + 0.3, 1.2, -4 + i * 0.45, { collide: false });
      w.rotation.x = 0.1 * (i - 2);
    }
    k.box(0.1, 0.1, 2.6, mat(0xd9a441, { metalness: 0.6 }), b.minX + 0.3, 2.45, -3.1, { collide: false });
    // candy cane pillars + chains on walls
    for (const [x, z] of [[-6, -5], [6, -5], [-6, 4.5], [6, 4.5]]) { k.cyl(0.3, 0.3, 3.8, candyMat(), x, 0, z); }
    for (let i = 0; i < 5; i++) chain(k, [-7 + i * 3.4, 3.5, b.minZ + 0.25], [-6.3 + i * 3.4, 1.4, b.minZ + 0.3]);
    // toy soldiers / nutcrackers at attention, elves in leather
    for (let i = 0; i < 4; i++) figure(k, 3 + i * 1.3, 4.6, { body: 0xa01018, head: 0xf0d0b0, s: 1.1, hat: 0x111111, rotY: Math.PI });
    for (let i = 0; i < 3; i++) {
      const e = figure(k, 4 + i * 1.4, -2 + (i % 2), { body: 0x111111, head: 0xf0c0a0, s: 0.6, hat: 0x1a6a2a, rotY: -0.8 });
      const ph = i * 2; k.update((dt, t) => { e.rotation.z = Math.sin(t * 3 + ph) * 0.05; });
    }
    k.sign(['THERE IS NO SAFE WORD', 'ON THE CHRISTMAS DISPLAY'], 5, 2.6, b.minZ + 0.25, { w: 4, h: 0.8, opts: { bg: '#100', fg: '#fdd' } });
    k.ambient(0xa03040, 0x200008, 0.9);
    k.sun(0xff4060, 0.4, [4, 12, 8]);
    k.light(0xff1030, 7, 0, 3, b.minZ + 2.5, { distance: 12, flicker: 0.2 });
    k.light(0xff2040, 4, -5, 2.5, -1, { distance: 8, flicker: 0.3 });
    k.light(0xff4060, 4, 5, 2.5, 3, { distance: 9 });
    return k.finish();
  },
};

// ---------- Track 6: Jingle Bells, Death Awaits (the basement) ----------
export const basement = {
  id: 'basement', name: 'Beneath the Fucking Floor', track: { n: 6, title: 'Jingle Bells, Death Awaits' },
  loot: [{ id: 'flail', x: -6, z: 4 }], // a weapon lying around (src/weapons.js)
  monsters: [['halfelf', 3], ['floorthing', 2], ['pastghost', 2]], champion: { type: 'futureghost', name: 'Ghost of Christmas Yet To Come' },
  tagline: "Not a creature was stirring. Except something beneath the fucking floor.",
  bg: 0x020000, fog: [0x050000, 27, 50], bounds: { minX: -10, maxX: 10, minZ: -8, maxZ: 8 },
  build() {
    const k = new ZoneKit(this), b = this.bounds;
    k.floor(stoneTex('#2a2224'), b.minX, b.maxX, b.minZ, b.maxZ);
    k.door({ id: 'hatch', x: 6, z: b.minZ, side: 'n', w: 1.6, to: 'home', toDoor: 'hatch', label: 'Ladder up', sub: "Mom's living room", glowColor: 0xffc080, signText: 'UP' });
    k.door({ id: 'kitchen', x: b.minX, z: -3, side: 'w', w: 1.6, to: 'kitchen', toDoor: 'cellar', label: 'Cellar stairs', sub: "Up to mom's kitchen", glowColor: 0xff7a20, signText: 'KITCHEN' });
    k.door({ id: 'crypt', x: -5, z: b.minZ, side: 'n', w: 1.8, to: 'church', toDoor: 'crypt', label: 'A tunnel to the crypt', sub: "Under St. Headbang's", glowColor: 0xff2020, signText: 'CRYPT' });
    k.spawn('start', 6, -5);
    k.room({ wallMat: wallTex(stoneTex('#6a5a5c')), h: 3, trim: null });
    // red snow drifting in through cracks
    for (let i = 0; i < 6; i++) k.decal(stainTex('blood'), 1.5 + (i % 3), 1.5 + (i % 3), -6 + i * 2.4, -1 + Math.sin(i * 3) * 4, { rot: i });
    // the rotten sleigh with a skeleton reindeer
    k.box(3, 0.9, 1.6, mat(0x5a1010), 2, 0, 2);
    k.box(0.3, 1.2, 1.6, mat(0x5a1010), 0.6, 0.6, 2, { collide: false });
    for (const z of [1.2, 2.8]) k.box(3.6, 0.1, 0.12, mat(0x8a8a8a, { metalness: 0.7 }), 2, 0.05, z, { collide: false });
    reindeerSkeleton(k, 5.6, 2);
    // dead tree with a twisted star
    xmasTree(k, -6, 4, 1, { lights: false, dead: true });
    // circle of candles around a bloody beard
    for (let i = 0; i < 9; i++) candle(k, -2 + Math.cos(i * 0.7) * 1.8, 0, -3 + Math.sin(i * 0.7) * 1.8, i % 3 === 0);
    k.sphere(0.4, mat(0xd8d0c8), -2, 0.1, -3).scale.set(1.2, 0.4, 0.8);
    k.decal(stainTex('blood'), 1.4, 1.4, -2, -3);
    // hanging church bells
    for (const [x, z] of [[-7, -5], [8, 5], [-3, 6]]) {
      k.box(0.05, 1, 0.05, mat(0x333333), x, 2, z, { collide: false });
      const bell = k.cone(0.4, 0.6, mat(0x8a6a2a, { metalness: 0.7, roughness: 0.4 }), x, 1.4, z, { seg: 10 });
      const ph = x; k.update((dt, t) => { bell.rotation.z = Math.sin(t * 1.3 + ph) * 0.25; });
    }
    k.sign(['SANTA DIED TONIGHT.', 'BUT HE STILL HAS HIS LIST.'], 0, 2.4, b.minZ + 0.2, { w: 4.6, h: 0.9, opts: { bg: null, border: null, fg: '#e33', drip: true } });
    k.ambient(0x603030, 0x100505, 0.7);
    k.sun(0x802020, 0.3, [4, 12, 8]);
    k.light(0xff2010, 4, 2, 2.5, 2, { distance: 10, flicker: 0.5 });
    return k.finish();
  },
};

// ---------- Track 7: Wheels of Yule (retirement home) ----------
export const retirement = {
  id: 'retirement', name: 'Sunset Pines Retirement Home', track: { n: 7, title: 'Wheels of Yule' },
  loot: [{ id: 'zimmer', x: 5, z: -3 }], // a weapon lying around (src/weapons.js)
  monsters: [['nana', 2], ['grandpa', 2], ['nanacat', 2], ['bingo', 1]], champion: { type: 'jenkins', name: 'Old Man Jenkins, Wheels of Yule' },
  tagline: "Come here, you little brats. Grandpa's got something for you.",
  bg: 0x050805, bounds: { minX: -9, maxX: 9, minZ: -7, maxZ: 7 },
  build() {
    const k = new ZoneKit(this), b = this.bounds;
    k.floor(tileTex('#b8c8a8', '#a8b898', 10), b.minX, b.maxX, b.minZ, b.maxZ);
    k.door({ id: 'street', x: b.minX, z: 3, side: 'w', w: 1.8, to: 'street', toDoor: 'retire', label: 'Front door', sub: 'Elm Street. Run.', glowColor: 0x6090ff, signText: 'EXIT' });
    k.spawn('start', -6, 3);
    k.room({ wallMat: wallTex(wallpaperTex('#c8b890', '#b8a880', '#8a6a4a')), h: 3, trim: mat(0x6a5a3a) });
    // TV with the Baltic cruise slideshow
    k.box(2.4, 0.7, 0.6, mat(0x4a3a2a), 2, 0, b.minZ + 0.5);
    k.box(1.8, 1.2, 0.4, mat(0x111111), 2, 0.7, b.minZ + 0.5, { collide: false });
    const scr = k.picture(screenTex(['MY BALTIC CRUISE', 'SLIDE 1 OF 4,000']), 2, 1.3, b.minZ + 0.72, 1.6, 1);
    scr.material.emissive = new THREE.Color(0xffffff); scr.material.emissiveMap = scr.material.map; scr.material.emissiveIntensity = 0.8;
    k.light(0x80b0ff, 2, 2, 1.4, b.minZ + 2, { distance: 6, flicker: 0.4 });
    // armchairs facing it
    for (let i = 0; i < 4; i++) armchair(k, -1 + i * 2, -1.5, 0x6a7a5a);
    // Grandpa's V8 wheelchair with reindeer skull
    const x = -3.5, z = 3.2;
    k.box(1, 0.6, 1, mat(0x2a2a2a), x, 0.4, z);
    k.box(1, 1, 0.15, mat(0x2a2a2a), x, 0.9, z - 0.5, { collide: false });
    for (const sx of [-0.6, 0.6]) { const w = k.cyl(0.55, 0.55, 0.1, mat(0xc0c4cc, { metalness: 0.8, roughness: 0.2 }), x + sx, 0.55, z, { collide: false }); w.rotation.z = Math.PI / 2; w.position.y = 0.55; }
    k.cyl(0.18, 0.18, 0.9, mat(0x2050c0, { metalness: 0.5 }), x, 0.6, z - 0.8, { collide: false }).rotation.x = Math.PI / 2; // nitrous
    k.box(0.5, 0.4, 0.5, mat(0x444444, { metalness: 0.7 }), x, 0.1, z - 0.6, { collide: false }); // V8
    k.sphere(0.2, mat(0xe8e0d0), x, 0.9, z + 0.7);
    for (const s of [-1, 1]) { const a = k.cyl(0.03, 0.03, 0.6, mat(0xe8e0d0), x + s * 0.25, 1.0, z + 0.7, { collide: false }); a.rotation.z = s * -0.7; }
    k.box(0.04, 0.04, 1.6, mat(0xff4040), x + 0.5, 1.2, z + 0.4, { collide: false }); // candy cane harpoon
    // stairlift to hell
    k.box(0.15, 3, 0.15, mat(0x888888), b.minX + 0.4, 0, -4, { collide: false }).rotation.x = 0.6;
    const lift = k.box(0.6, 0.6, 0.6, mat(0x5a6a8a), b.minX + 0.6, 0.2, -4.5, { collide: false });
    k.update((dt, t) => { const p = (Math.sin(t * 0.4) + 1) / 2; lift.position.y = 0.5 + p * 2; lift.position.z = -4.5 + p * 1.6; });
    // fruitcake + night nurse desk
    k.box(1.2, 0.7, 0.8, mat(0x6a4a2a), 6, 0, 4);
    k.box(0.6, 0.3, 0.4, mat(0x5a2a10), 6, 0.7, 4, { collide: false });
    k.box(2.2, 1, 0.8, mat(0xe0e0d8), 6.5, 0, -4.5);
    k.sign(['NIGHT NURSE', '(DEAF)'], 6.5, 1.4, -4.05, { w: 1.6, h: 0.6, opts: { bg: '#fff', fg: '#244', border: '#4a6a4a' }, emissive: 0.2 });
    k.sign(['FRUITCAKE FOREVER'], 0, 2.5, b.minZ + 0.2, { w: 3.4, h: 0.6, opts: { bg: '#f0f0e0', fg: '#4a2a1a', border: '#4a6a4a', font: '"Trebuchet MS", sans-serif' } });
    k.lights([[b.minX + 0.3, 2.8, b.minZ + 0.3], [b.maxX - 0.3, 2.8, b.minZ + 0.3]], { spacing: 0.9 });
    k.ambient(0xe0f0d0, 0x202818, 0.6);
    k.sun(0xe0ffe0, 0.5, [4, 12, 8]);
    k.light(0xd0ffd0, 3, 0, 2.8, 0, { distance: 12, flicker: 0.15 });
    return k.finish();
  },
};

// ---------- Track 8: Hoarfrost (the frozen neighbour) ----------
export const hoarfrost = {
  id: 'hoarfrost', name: "The Neighbour's Freezer House", track: { n: 8, title: 'Hoarfrost' },
  loot: [{ id: 'reindeer', x: 5, z: -2 }], // a weapon lying around (src/weapons.js)
  monsters: [['yeti', 2], ['feralreindeer', 2], ['frostwolf', 2]], champion: { type: 'rudolph', name: 'Rudolph, the Red-Nosed Bastard' },
  tagline: 'I was lonely. It was snowing. I own a cursed hat.',
  bg: 0x0a1420, fog: [0x8ab0d0, 30, 60], bounds: { minX: -8, maxX: 8, minZ: -6, maxZ: 6 },
  build() {
    const k = new ZoneKit(this), b = this.bounds;
    k.floor(iceTex(), b.minX, b.maxX, b.minZ, b.maxZ);
    k.door({ id: 'street', x: b.minX, z: 2, side: 'w', w: 1.8, to: 'street', toDoor: 'hoarfrost', label: 'Front door', sub: 'Elm Street (warmer)', glowColor: 0xffc060, signText: 'OUT' });
    k.spawn('start', -5, 2);
    k.room({ wallMat: wallTex(iceTex()), h: 3.2, trim: mat(0xe8f6ff, { roughness: 0.1 }) });
    // Frosty, the boyfriend
    snowman(k, 1, -1, 1.25, { evil: true });
    k.sign(['FROSTY', 'MY BOYFRIEND MADE OF SLEET'], 1, 3.4, -1, { w: 2.8, h: 0.7, opts: { bg: null, border: null, fg: '#e8f8ff', glow: '#4af' }, emissive: 1 });
    // twelve tiny boyfriends
    for (let i = 0; i < 12; i++) snowman(k, -5 + (i % 6) * 1.1, -4.4 + Math.floor(i / 6) * 1.1, 0.35, { evil: i % 4 === 0 });
    // chest freezer full of peas (and him)
    k.box(2.4, 1, 1.2, mat(0xf0f4f8), 5.5, 0, -4.5);
    k.box(2.4, 0.08, 1.2, mat(0xd0e8f8), 5.5, 1.4, -5.1, { collide: false }).rotation.x = -1.1;
    for (let i = 0; i < 20; i++) k.sphere(0.06, mat(0x40a030), 5 + (i % 5) * 0.25, 1.02, -4.8 + Math.floor(i / 5) * 0.2);
    // the murdered radiator
    const rad = k.box(1.4, 0.7, 0.3, mat(0xd8d8d8, { metalness: 0.5 }), 4.5, 0, 2.5, { rotY: 0.6 });
    rad.rotation.z = Math.PI / 2; rad.position.y = 0.35;
    k.decal(stainTex('blood'), 1.5, 1.5, 4.5, 2.5);
    // Santa as a lawn ornament, face down
    k.box(1.4, 0.45, 0.6, mat(0xb01818), -2.5, 0, 3.8, { rotY: -0.4 });
    k.sphere(0.25, mat(0xf4efe6), -3.2, 0.25, 4.1);
    // the wet-and-dry vac
    k.cyl(0.3, 0.3, 0.7, mat(0xe0c020), 6.5, 0, 3.8); k.box(0.06, 0.06, 1.4, mat(0x222222), 6.5, 0.7, 3, { collide: false });
    k.sign(['WHAT DO WE WANT?', 'MINUS TEN!'], -3, 2.4, b.minZ + 0.2, { w: 3.2, h: 0.8, opts: { bg: '#e8f6ff', fg: '#1a4a8a', border: '#4a8ac0' } });
    k.snow(700, 0xffffff, 0.6);
    k.ambient(0xc0e0ff, 0x203050, 0.8);
    k.sun(0xd0f0ff, 0.9, [4, 12, 8]);
    k.light(0x60c0ff, 4, 1, 3, 1, { distance: 10, flicker: 0.1 });
    return k.finish();
  },
};

// ---------- Track 9: Sleigh Bells of Slaughter (the church) ----------
export const church = {
  id: 'church', name: "St. Headbang's Church", track: { n: 9, title: 'Sleigh Bells of Slaughter' },
  loot: [{ id: 'flyingv', x: 0, z: -6 }], // a weapon lying around (src/weapons.js)
  monsters: [['choirimp', 3], ['altardemon', 2], ['hellbat', 2], ['cultist', 2]], champion: { type: 'satanclaus', name: 'SATAN CLAUS' },
  tagline: 'The Christmas tree is now a portal to hell.',
  bg: 0x050000, fog: [0x100000, 30, 60], bounds: { minX: -9, maxX: 9, minZ: -10, maxZ: 10 },
  build() {
    const k = new ZoneKit(this), b = this.bounds;
    k.floor(stoneTex('#4a4248'), b.minX, b.maxX, b.minZ, b.maxZ);
    k.door({ id: 'street', x: b.minX, z: 6, side: 'w', w: 2.2, to: 'street', toDoor: 'church', label: 'Church doors', sub: 'Elm Street', glowColor: 0x6090ff, signText: 'OUT' });
    k.door({ id: 'crypt', x: -7.3, z: b.minZ, side: 'n', w: 1.6, to: 'basement', toDoor: 'crypt', label: 'Crypt stairs', sub: 'Track 6: Jingle Bells, Death Awaits', glowColor: 0xaa0000, signText: 'CRYPT' });
    k.spawn('start', -6, 6);
    k.room({ wallMat: wallTex(stoneTex('#5a5258')), h: 5, trim: mat(0x2a2a30) });
    // pews
    for (let r = 0; r < 5; r++) for (const x of [-4, 3.5]) {
      k.box(4, 0.5, 0.6, mat(0x4a2a14), x, 0, 1 + r * 1.7);
      k.box(4, 0.7, 0.12, mat(0x4a2a14), x, 0.5, 1.3 + r * 1.7, { collide: false });
    }
    k.decal(stripTex(), 2, 12, -0.25, 3, { transparent: false });
    // altar + the tree portal to hell
    k.box(3, 1, 1.2, mat(0xe8e0d0), 0, 0, -6);
    k.decal(stainTex('blood'), 2.5, 2.5, 0, -6.2, { y: 1.02 });
    const ring = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.18, 8, 32), glow(0xff2000, 3));
    ring.position.set(0, 3.2, b.minZ + 0.6); k.add(ring);
    const portal = new THREE.Mesh(new THREE.CircleGeometry(2.2, 32), new THREE.MeshBasicMaterial({ color: 0x600000, transparent: true, opacity: 0.85 }));
    portal.position.set(0, 3.2, b.minZ + 0.55); k.add(portal);
    xmasTree(k, 0, b.minZ + 1.6, 1.25, { dead: true });
    k.update((dt, t) => { ring.rotation.z = t * 0.6; portal.material.color.setHSL(0, 1, 0.12 + 0.08 * Math.sin(t * 3)); });
    k.light(0xff2000, 10, 0, 3, b.minZ + 2.5, { distance: 16, flicker: 0.4 });
    // Krampus DJ booth with goat-skull turntable
    k.box(2.6, 1, 1, mat(0x111111), 5.5, 0, -6);
    for (const x of [4.9, 6.1]) { const d = k.cyl(0.35, 0.35, 0.06, mat(0x222222), x, 1, -6, { collide: false }); k.update((dt, t) => { d.rotation.y = t * 6; }); }
    const krampus = figure(k, 5.5, -7, { body: 0x2a1a10, s: 1.3, eyes: glow(0xff2000, 3) });
    for (const s of [-1, 1]) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.7, 5), mat(0x1a1a1a)); h.position.set(s * 0.2, 2.2, 0); h.rotation.z = -s * 0.5; krampus.add(h); }
    k.update((dt, t) => { krampus.rotation.x = Math.sin(t * 8) * 0.15; });
    k.sign(['DJ KRAMPUS'], 5.5, 1.05, -5.48, { w: 2.2, h: 0.45, opts: { bg: '#000', fg: '#0f0', border: '#0f0', glow: '#0f0' }, emissive: 1.4 });
    // dragon in the manger, wearing sunglasses
    k.box(1.6, 0.6, 1, mat(0x7a5a2a), -5, 0, -6);
    const dragon = new THREE.Group(); dragon.position.set(-5, 0.6, -6);
    const db = new THREE.Mesh(new THREE.BoxGeometry(1, 0.5, 0.6), mat(0x2a7a3a)); db.position.y = 0.3;
    const dh = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.4, 0.5), mat(0x2a7a3a)); dh.position.set(0.6, 0.7, 0);
    const shades = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.1, 0.5), mat(0x050505, { roughness: 0.1 })); shades.position.set(0.84, 0.78, 0);
    dragon.add(db, dh, shades); dragon.traverse((o) => { o.castShadow = true; }); k.add(dragon);
    // three wise men moshing
    for (let i = 0; i < 3; i++) {
      const w = figure(k, -2 + i * 1.2, 9 - (i % 2) * 0.8, { body: [0x6a2a8a, 0xb08a20, 0x2a4a8a][i], head: 0xc89070, s: 1, hat: 0xd9a441 });
      const ph = i * 1.7; k.update((dt, t) => { w.rotation.x = Math.sin(t * 9 + ph) * 0.3; w.position.y = Math.max(0, Math.sin(t * 9 + ph)) * 0.25; });
    }
    for (const x of [-4.4, 4.4]) k.at(new THREE.Mesh(new THREE.PlaneGeometry(1.4, 3), glow(0xff1a1a, 1.4)), x, 3, b.minZ + 0.2);
    k.sign(['MERRY CHRISTMAS', "YOU'RE ALL FUCKING DEAD"], 0, 0.7, -5.38, { w: 2.8, h: 0.6, opts: { bg: '#fff', fg: '#900', border: '#900', font: 'Georgia, serif' }, emissive: 0.3 });
    k.ambient(0x907080, 0x302020, 1.1);
    k.sun(0xff8080, 0.4, [4, 14, 8]);
    k.light(0xffa060, 3, 0, 4, 5, { distance: 14 });
    return k.finish();
  },
};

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
void woodTex; void figure;
