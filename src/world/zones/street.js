import * as THREE from 'three';
import { ZoneKit, mat, glow, xmasTree, snowman, lamppost, car, figure, present, candle } from '../../engine/kit.js';
import { snowTex, asphaltTex, brickTex, gingerTex, plainTex, stoneTex, signTex, pavingTex } from '../../engine/textures.js';

// HUB: the home town. A little snowed-in town around a square with a giant tree.
// Every enterable building leads to an album track. Mom's house is down the lane.

export const street = {
  id: 'street',
  loot: [{ id: 'cane', x: -4, z: 6 }], // a weapon lying around (src/weapons.js)
  summon: { x: 0, z: 3.8 }, // the altar where all eight boss trophies summon Krampus (built in main.js)
  name: 'Home Town',
  // townsfolk (src/npcs.js) and the spots they like to wander between
  npcs: [
    { type: 'rolf', x: -6, z: -4 }, { type: 'karen', x: 4, z: 5 }, { type: 'busker', x: -3, z: 3.3, rotY: 0.5, stay: true },
    { type: 'pastor', x: 3, z: -9 }, { type: 'nisse', x: -12.5, z: -11 }, { type: 'elf', x: -12.5, z: 3 },
    { type: 'lucia', x: 7, z: 1 }, { type: 'granny', x: 13, z: -5 },
  ],
  npcSpots: [[-6, 2], [6, 2], [0, 6.8], [-8, -3.5], [8, -3.5], [0, -8.5], [-13, 1], [-13, -2], [13, -6], [0, 13], [-20, -10.2], [-13, -11.5], [22, 5], [9, 6.5]],
  subtitle: 'Population: dwindling',
  card: { top: 'Home Town' },
  tagline: 'Snow is falling. Blood is boiling.',
  bg: 0x0a0e1c,
  fog: [0x0a0e1c, 34, 80],
  heroLight: 5,
  bounds: { minX: -34, maxX: 34, minZ: -26, maxZ: 26 },
  build() {
    const k = new ZoneKit(this);
    const b = this.bounds;
    k.floor(snowTex(), b.minX - 14, b.maxX + 14, b.minZ - 14, b.maxZ + 14);
    // The only car road comes in from the east and stops at the square. Everything people walk
    // on is paving: the mall forecourt, the footpath south to mom's, and a walkway that meets
    // every enterable door head on (see path() below).
    const road = k.floor(asphaltTex(), 11, b.maxX + 14, -1, 4); road.position.y = 0.01; road.material.map.repeat.set(9, 1);
    path(k, -18, -11, -2.5, 5.5, '#7a7066'); // mall forecourt
    path(k, -2.6, 2.6, 8, b.maxZ + 14); // footpath down the lane
    const sq = k.floor(stoneTex('#6a6268'), -11, 11, -12, 8); sq.position.y = 0.02; sq.material.map.repeat.set(5, 5); // reaches the church steps
    path(k, -15.2, -11, -14, -10.5); // alley from the square to the annex door
    path(k, 11, 16, -7.2, -4.8); // square to the bakery door
    path(k, 20.8, 23.2, 4, 9); // road to Sunset Pines
    path(k, -4, -2.6, 17, 19); path(k, 2.6, 4, 17, 19); // lane to mom's and the neighbour
    path(k, -27.2, -15.2, -11, -9.4); path(k, -27.2, -24.8, -13, -11); // round the back of the mall to Fat Lasse's
    k.fence();
    k.spawn('start', 0, 12);

    // ---------- the square ----------
    xmasTree(k, 0, -1, 2.1);
    k.light(0xffc070, 8, 0, 5, -1, { distance: 16, flicker: 0.2 });
    [[1.8, 1.2, 0xb01818], [-2, 0.6, 0x2050c0], [1.2, -3.2, 0x20a040], [-1.6, -3, 0xd0a020], [2.6, -1.8, 0x8a1a8a]].forEach(([x, z, c]) => present(k, x, z, 0.7, c));
    k.sign(['MERRY CHRISTMAS', 'MOTHERFUCKERS'], 0, 5.6, 8.6, { w: 5, h: 1.6, opts: { drip: true }, emissive: 0.9 });
    k.box(0.12, 6.4, 0.12, mat(0x222222), -2.7, 0, 8.6); k.box(0.12, 6.4, 0.12, mat(0x222222), 2.7, 0, 8.6);
    stall(k, -7, -6, 'GLÖGG 24/7', 0xb01818, Math.PI / 4);
    stall(k, 7, -6.5, 'LUTFISK', 0x2050a0, -Math.PI / 4, ['SMELLS LIKE', 'IT DIED TWICE']);
    for (const [x, z, r] of [[-8, 4, Math.PI / 2], [8, 4, -Math.PI / 2], [-4, 6.5, 0], [4, 6.5, 0]]) bench(k, x, z, r);
    for (const [x, z] of [[-10.5, -9.5], [10.5, -9.5], [-10.5, 7.5], [10.5, 7.5]]) lamppost(k, x, z);
    for (let i = 0; i < 3; i++) figure(k, -5.5 - i * 0.9, 1.6 + (i % 2) * 0.4, { body: [0x2a4a8a, 0x6a2a6a, 0x2a6a3a][i], head: 0xf0c0a0, s: 0.95, hat: 0xc0141c, rotY: 0.6 });
    k.sign(['THE CAROLERS', 'HAVE STOPPED BLINKING'], -6.4, 0.6, 3.1, { w: 1.6, h: 0.6, opts: { bg: '#fff', fg: '#222', border: '#888', font: '"Trebuchet MS", sans-serif' }, emissive: 0.15 });
    k.box(0.06, 0.9, 0.06, mat(0x5a3a1a), -6.4, 0, 3.08, { collide: false });
    // signpost to everything
    signpost(k, 4.2, 9, [["MOM'S HOUSE", 0], ['MEGAMALL', Math.PI / 2], ["ST. HEADBANG'S", Math.PI], ['BAKERY', -Math.PI / 2]]);

    // ---------- St. Headbang's (north) ----------
    const stone = new THREE.MeshStandardMaterial({ map: stoneTex('#5a5258'), flatShading: true }); stone.map.repeat.set(2, 2);
    building(k, { x: 0, z: -12, side: 'n', w: 12, depth: 10, h: 7, wallMat: stone, roofColor: 0x2a2a30, roofH: 3.4,
      windows: [[-4, 3.6, 1.3, 2.8, 0xff2020, 1.6], [4, 3.6, 1.3, 2.8, 0xff2020, 1.6]],
      extra: (g) => { // steeple
        const t = new THREE.Mesh(new THREE.BoxGeometry(3, 13, 3), stone); t.position.set(0, 6.5, -2.5); g.add(t);
        const sp = new THREE.Mesh(new THREE.ConeGeometry(2.2, 5, 4), mat(0x2a2a30)); sp.position.set(0, 15.5, -2.5); sp.rotation.y = Math.PI / 4; g.add(sp);
        const cross = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.4, 0.2), glow(0xff2000, 2)); cross.position.set(0, 18.6, -2.5); cross.rotation.z = Math.PI; g.add(cross);
      } });
    enter(k, { id: 'church', x: 0, z: -12, side: 'n', w: 2.4, to: 'church', toDoor: 'street', label: "St. Headbang's", sub: 'Track 9: Sleigh Bells of Slaughter', glowColor: 0xff2020, signText: "ST. HEADBANG'S", h: 3.2 });
    k.sign(['MIDNIGHT MASS(ACRE)', 'TONIGHT 23:00'], 5.5, 0.8, -9.6, { w: 2.6, h: 1, opts: { bg: '#111', fg: '#fff', border: '#600' } });
    k.cyl(0.05, 0.05, 1.3, mat(0x222222), 4.5, 0, -9.62, { collide: false }); k.cyl(0.05, 0.05, 1.3, mat(0x222222), 6.5, 0, -9.62, { collide: false });
    k.light(0xff3030, 5, 0, 3, -10, { distance: 9, flicker: 0.3 });

    // ---------- North Pole Annex, Mrs Claus (north-west alley) ----------
    building(k, { x: -14, z: -14, side: 'n', w: 5, depth: 6, h: 6, wallMat: new THREE.MeshStandardMaterial({ map: brickTex('#2a1214', '#3a2a2a'), flatShading: true }), roofColor: 0x1a0a0a, roofH: 1.2,
      signs: [{ text: ['NORTH POLE ANNEX', 'Safe word: "Rudolph"'], ly: 4.6, w: 4.2, h: 1.1, opts: { bg: '#000', fg: '#ff2050', border: '#ff2050', glow: '#f03', font: '"Brush Script MT", cursive' }, emissive: 1.3 }] });
    enter(k, { id: 'annex', x: -14, z: -14, side: 'n', w: 1.5, to: 'dungeon', toDoor: 'street', label: 'A little red door', sub: 'Track 5: Mrs Claus - Queen of the Night', color: 0x7a0010, style: 'solid', glowColor: 0xff0030, signText: 'STAFF ONLY', h: 2.3 });
    k.light(0xff0030, 6, -14, 2.6, -12.5, { distance: 7, flicker: 0.15 });
    for (let i = 0; i < 3; i++) k.box(0.9, 0.9, 0.9, mat(0x3a2a1a), -17.5 + (i % 2) * 0.5, i === 2 ? 0.9 : 0, -12.8 + i * 0.3, { collide: i < 2 }); // crates
    k.cyl(0.4, 0.35, 1.1, mat(0x2a4a2a, { metalness: 0.4 }), -10.4, 0, -13.2); // bin

    // ---------- MEGAMALL (west) ----------
    const mallMat = new THREE.MeshStandardMaterial({ map: plainTex('#7a7a86', 0.1, [6, 2]), flatShading: true });
    building(k, { x: -18, z: 1.5, side: 'w', w: 18, depth: 12, h: 7.5, wallMat: mallMat, roofStyle: 'flat', roofColor: 0x4a4a56,
      signs: [{ text: ['MEGAMALL'], ly: 6.1, w: 10, h: 1.7, opts: { bg: '#200', fg: '#ff3030', border: '#ff3030', glow: '#f00' }, emissive: 1.2 },
        { text: ['THE JOY OF GIVING', '70% OFF YOUR DIGNITY'], lx: -5.5, ly: 2.3, w: 4.4, h: 1.6, opts: { bg: '#ffe9a0', fg: '#a00', border: '#a00', drip: true } },
        { text: ['NO REFUNDS', 'NO MERCY'], lx: 5.5, ly: 2.3, w: 3.8, h: 1.5, opts: { bg: '#ffe9a0', fg: '#a00', border: '#a00' } }],
      lights: [7.4] });
    enter(k, { id: 'mall', x: -18, z: 1.5, side: 'w', w: 3.2, to: 'mall', toDoor: 'street', label: 'MEGAMALL', sub: 'Track 2: The Joy of Giving', glowColor: 0xfff0c0, signText: 'ENTRANCE', h: 3 });
    k.light(0xfff0d0, 8, -15.5, 3.5, 1.5, { distance: 12 });
    [[-15, -6], [-13.6, -3.6], [-15, 6.5], [-13.5, 8]].forEach(([cx, cz], i) => cart(k, cx, cz, i * 0.9, i === 2));
    car(k, -14.5, 10.5, 0x6a1a1a, Math.PI / 2);

    // ---------- Gingerdread Bakery (east) ----------
    const ginger = new THREE.MeshStandardMaterial({ map: gingerTex(), roughness: 0.9, flatShading: true });
    building(k, { x: 16, z: -6, side: 'e', w: 9, depth: 9, h: 5.5, wallMat: ginger, roofColor: 0xfff6ec, roofH: 2.6,
      windows: [[-3, 1.7, 1.8, 1.4, 0xffa050, 0.8], [3, 1.7, 1.8, 1.4, 0xffa050, 0.8]],
      signs: [{ text: ['GINGERDREAD BAKERY'], ly: 4.6, w: 6, h: 0.9, opts: { bg: '#3a1a08', fg: '#ffe6c0', border: '#fff' } }],
      extra: (g, d) => { for (const lx of [-4.3, 4.3]) { const p = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 5.5, 10), candyMat()); p.position.set(lx, 2.75, d / 2 + 0.3); g.add(p); } } });
    enter(k, { id: 'bakery', x: 16, z: -6, side: 'e', w: 2, to: 'bakery', toDoor: 'street', label: 'Gingerdread Bakery', sub: 'Track 4: Merry or Else', glowColor: 0xffa040, signText: 'BAKERY' });
    for (const lz of [-9, -3]) for (let i = 0; i < 3; i++) figure(k, 15.2, lz - 0.6 + i * 0.6, { body: 0xa5622a, s: 0.5, eyes: glow(0xff1010, 3), rotY: -Math.PI / 2 });
    k.light(0xffa050, 4, 14, 2.5, -6, { distance: 8 });

    // ---------- Sunset Pines (south-east, across the road) ----------
    building(k, { x: 22, z: 9, side: 's', w: 12, depth: 10, h: 4.5, wallMat: new THREE.MeshStandardMaterial({ map: brickTex('#9a8a6a', '#ddd'), flatShading: true }), roofColor: 0x3a4a3a, roofH: 2.2,
      windows: [[-4, 2.2, 1.6, 1.1, 0x80ff80, 0.6], [4, 2.2, 1.6, 1.1, 0x80ff80, 0.6]],
      signs: [{ text: ['NO RUNNING.', "THEY'RE FASTER THAN YOU."], lx: -3.8, ly: 0.9, w: 2.8, h: 1, opts: { bg: '#f0f0e0', fg: '#222', border: '#4a6a4a', font: '"Trebuchet MS", sans-serif' } }],
      lights: [4.4] });
    enter(k, { id: 'retire', x: 22, z: 9, side: 's', w: 2, to: 'retirement', toDoor: 'street', label: 'Sunset Pines', sub: 'Track 7: Wheels of Yule', glowColor: 0x80ff80, signText: 'SUNSET PINES' });
    k.box(2.2, 0.12, 1.6, mat(0x8a8a8a), 22, 0, 8, { collide: false }); // wheelchair ramp up to the door
    k.decal(skidTex(), 12, 3, 22, 1.5, { rot: 0.1 }); // V8 wheelchair skid marks
    car(k, 12, 2.5, 0x3a3a3a, 0.5); // crashed into the bakery corner
    k.box(1.2, 0.8, 1.6, mat(0xe8eef6), 9.5, 0, 1.4, { rotY: 0.6 }); // flattened snowman

    // ---------- the lane: Mom's house and the frozen neighbour ----------
    building(k, { x: -4, z: 18, side: 'w', w: 9, depth: 9, h: 5, wallMat: new THREE.MeshStandardMaterial({ map: plainTex('#ffffff', 0.12, [3, 2]), color: 0xb8a48a, flatShading: true }), roofColor: 0x4a2020, roofH: 3,
      windows: [[-2.8, 2.4, 1.4, 1.1, 0xffc060, 0.9], [2.8, 2.4, 1.4, 1.1, 0xffc060, 0.9]],
      signs: [{ text: ["MOM'S HOUSE"], ly: 4.1, w: 3.4, h: 0.8, opts: { drip: true } }], lights: [5] });
    enter(k, { id: 'home', x: -4, z: 18, side: 'w', w: 1.6, to: 'home', toDoor: 'front', label: "Mom's house", sub: 'Back to the scene of the crime', glowColor: 0xffc060, sign: false, h: 2.4 });
    k.cyl(0.06, 0.06, 1.1, mat(0x222222), -3.2, 0, 14.6); k.box(0.3, 0.35, 0.5, mat(0x2050a0), -3.2, 1.1, 14.6, { collide: false });
    k.light(0xffc060, 3, -2.8, 2.5, 18, { distance: 7 });

    building(k, { x: 4, z: 18, side: 'e', w: 9, depth: 9, h: 5, wallMat: new THREE.MeshStandardMaterial({ map: plainTex('#ffffff', 0.12, [3, 2]), color: 0xbfe0f0, flatShading: true }), roofColor: 0x8ab0d0, roofH: 3,
      windows: [[-2.8, 2.4, 1.4, 1.1, 0x40c0ff, 0.9], [2.8, 2.4, 1.4, 1.1, 0x40c0ff, 0.9]], lights: [5],
      extra: (g, d) => { for (let i = 0; i < 12; i++) { const c = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.6 + (i % 3) * 0.25, 5), mat(0xdff4ff, { roughness: 0.1 })); c.rotation.x = Math.PI; c.position.set(-4.2 + i * 0.75, 4.6, d / 2 + 0.2); g.add(c); } } });
    enter(k, { id: 'hoarfrost', x: 4, z: 18, side: 'e', w: 1.6, to: 'hoarfrost', toDoor: 'street', label: 'The frozen neighbour', sub: 'Track 8: Hoarfrost', glowColor: 0x40c0ff, sign: false, h: 2.4 });
    snowman(k, 6.5, 11.5, 1.1, { evil: true });
    k.box(1.4, 0.5, 0.6, mat(0xb01818), 9.5, 0, 11.8, { rotY: 0.3 }); // Santa, face down in the snow
    k.sphere(0.25, mat(0xf4efe6), 8.8, 0.3, 11.6);
    k.sign(['HAPPY FUCKING', 'BIRTHDAY'], 6.5, 1.0, 10.2, { w: 1.6, h: 0.7, opts: { bg: '#e8f4ff', fg: '#1a3a6a', border: '#3a6aa0', font: '"Comic Sans MS", sans-serif' }, emissive: 0.2 });
    k.cyl(0.05, 0.05, 1, mat(0x5a3a1a), 6.5, 0, 10.15, { collide: false });
    k.light(0x60c0ff, 4, 3, 3, 18, { distance: 9, flicker: 0.2 });
    for (const z of [12, 20, 25]) { lamppost(k, -3.2, z + 1.5); }

    // ---------- Fat Lasse's Pawn & Glögg (north-west, behind the mall) ----------
    building(k, { x: -26, z: -13, side: 'n', w: 9, depth: 8, h: 4.5, wallMat: new THREE.MeshStandardMaterial({ map: plainTex('#ffffff', 0.12, [3, 2]), color: 0x8a9aa8, flatShading: true }), roofColor: 0x2a2a3a, roofH: 2.6,
      windows: [[-2.8, 1.9, 1.5, 1.1, 0xffc040, 1], [2.8, 1.9, 1.5, 1.1, 0xffc040, 1]],
      signs: [{ text: ["FAT LASSE'S", 'PAWN & GLÖGG'], ly: 3.6, w: 4.6, h: 1.1, opts: { bg: '#1a0303', fg: '#ffd040', border: '#ffd040', glow: '#fa0' }, emissive: 1.1 },
        { text: ['WE BUY JUNK', 'NO QUESTIONS'], lx: -2.8, ly: 0.75, w: 1.5, h: 0.6, opts: { bg: '#ffe9a0', fg: '#a00', border: '#a00' } },
        { text: ['OPEN 25/8'], lx: 2.8, ly: 0.75, w: 1.5, h: 0.45, opts: { bg: '#100', fg: '#ff3060', border: '#ff3060', glow: '#f06' }, emissive: 1.2 }],
      lights: [4.4] });
    enter(k, { id: 'shop', x: -26, z: -13, side: 'n', w: 1.5, to: 'shop', toDoor: 'street', label: "Fat Lasse's Pawn & Glögg", sub: 'Buy, sell, no questions', glowColor: 0xffc040, sign: false, h: 2.3 });
    k.light(0xffc040, 4, -26, 2.6, -11.5, { distance: 8, flicker: 0.1 });
    k.sign(['SHOP', '←'], -15.6, 1.2, -9.2, { w: 1, h: 0.6, rotY: 0, opts: { bg: '#e8dcc0', fg: '#3a1a08', border: '#5a3a1a' }, emissive: 0.2 });
    k.cyl(0.05, 0.05, 1.2, mat(0x4a2a14), -15.6, 0, -9.24, { collide: false });

    // ---------- houses nobody goes into ----------
    const filler = [[-22, 16, 's', 0xa08a7a, 0x3a1a1a], [24, -17, 'n', 0xa8987a, 0x4a3020], [-22, 24.5, 's', 0x9a8a9a, 0x2a2a2a]];
    for (const [x, z, side, c, r] of filler) {
      building(k, { x, z: side === 's' ? z - 4 : z + 4, side, w: 9, depth: 8, h: 4.5, wallMat: new THREE.MeshStandardMaterial({ map: plainTex('#ffffff', 0.12, [3, 2]), color: c, flatShading: true }), roofColor: r, roofH: 2.6,
        windows: [[-2.5, 2.2, 1.3, 1, 0xffb060, 0.7], [2.5, 2.2, 1.3, 1, 0x222222, 0.1]], lights: [4.4], door: true });
    }
    k.sign(['NO VACANCY', '(EVERYONE IS DEAD INSIDE)'], -22, 1.2, 12.4, { w: 2.4, h: 0.8, opts: { bg: '#fff', fg: '#900', border: '#900' }, emissive: 0.2 });

    // ---------- the edge of town: pines and snowbanks ----------
    for (let a = b.minX; a <= b.maxX; a += 3.4) for (const z of [b.minZ - 1.5, b.maxZ + 1.5]) pine(k, a + Math.sin(a) * 0.8, z + Math.cos(a) * 0.8);
    for (let a = b.minZ; a <= b.maxZ; a += 3.4) for (const x of [b.minX - 1.5, b.maxX + 1.5]) pine(k, x + Math.sin(a) * 0.8, a);
    for (const [x, z] of [[30, 6], [31, -6], [-31, 12], [14, 23], [28, 23], [-31, 20]]) pine(k, x, z, true);
    for (const x of [-30, 30]) lamppost(k, x, 5.5);

    k.snow(2600);
    k.ambient(0x6a80c0, 0x1a1a2a, 0.7);
    k.sun(0x8aa0ff, 0.6, [12, 22, 14]);
    return k.finish();
  },
};

const DIRS = { n: [0, 1], s: [0, -1], w: [1, 0], e: [-1, 0] };
let lastBuilding = null;
// a door in the front of the building just built: drawn in front of the facade, fades with it
function enter(k, opts) { const d = k.door({ ...opts, facade: true }); k.linkDoor(lastBuilding, d); return d; }

/*
 * A building whose front faces the walkable area. (x, z) is the middle of the front
 * face, side is the same as a door's side there. Everything is built in a local frame
 * (+z = out of the front, x along the front) and the whole thing fades when it blocks the view.
 */
function building(k, { x, z, side, w, depth, h, wallMat, roofColor = 0x3a2a2a, roofH = 2.5, roofStyle = 'hip', windows = [], signs = [], lights = [], extra = null, door = false }) {
  const [nx, nz] = DIRS[side];
  const rotY = Math.atan2(nx, nz);
  const cx = x - nx * depth / 2, cz = z - nz * depth / 2;
  const g = new THREE.Group(); g.position.set(cx, 0, cz); g.rotation.y = rotY;
  const body = new THREE.Mesh(new THREE.BoxGeometry(w, h, depth), wallMat); body.position.y = h / 2; g.add(body);
  if (roofStyle === 'flat') {
    const r = new THREE.Mesh(new THREE.BoxGeometry(w + 0.4, 0.6, depth + 0.4), mat(roofColor)); r.position.y = h + 0.3; g.add(r);
    const sn = new THREE.Mesh(new THREE.BoxGeometry(w + 0.2, 0.15, depth + 0.2), mat(0xf0f4fa)); sn.position.y = h + 0.65; g.add(sn);
  } else {
    const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1, 1, 4, 1), mat(roofColor));
    r.scale.set(w * 0.74, roofH, depth * 0.74); r.rotation.y = Math.PI / 4; r.position.y = h + roofH / 2; g.add(r);
    const sn = r.clone(); sn.material = mat(0xf0f4fa); sn.scale.set(w * 0.745, roofH * 0.3, depth * 0.745); sn.position.y = h + roofH * 0.85; g.add(sn);
  }
  const front = depth / 2 + 0.03;
  for (const [lx, ly, ww, wh, col, inten] of windows) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), glow(col, inten)); win.position.set(lx, ly, front); g.add(win);
    const sill = new THREE.Mesh(new THREE.BoxGeometry(ww + 0.2, 0.12, 0.2), mat(0xf0f4fa)); sill.position.set(lx, ly - wh / 2 - 0.05, front + 0.05); g.add(sill);
  }
  for (const s of signs) {
    const tex = signTex(s.text, { w: 512, h: Math.round(512 * s.h / s.w), ...s.opts });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(s.w, s.h), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: s.emissive ?? 0.6 }));
    m.position.set(s.lx || 0, s.ly, front + 0.02); g.add(m);
  }
  if (door) { // a closed front door, for houses you can't enter
    const d = new THREE.Mesh(new THREE.BoxGeometry(1.2, 2.2, 0.1), mat(0x3a2414)); d.position.set(0, 1.1, front); g.add(d);
  }
  g.children.forEach((c) => { if (c !== body) c.userData.top = c.position.y > h - 0.01; }); // roof, snow cap
  const before = g.children.length;
  if (extra) extra(g, depth);
  g.children.slice(before).forEach((c) => { if (c.position.y > h * 0.6) c.userData.extra = true; });
  for (const ly of lights) k.lights([[-w / 2, ly, depth / 2 + 0.15], [w / 2, ly, depth / 2 + 0.15]], { spacing: 0.5, parent: g });
  g.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  k.add(g);
  k.occluder(g, { mode: 'cut' });
  const hx = (side === 'n' || side === 's') ? w / 2 : depth / 2, hz = (side === 'n' || side === 's') ? depth / 2 : w / 2;
  k.collider(cx - hx, cx + hx, cz - hz, cz + hz);
  // christmas lights along the front at the given heights
  lastBuilding = g;
  return g;
}

// a paved footpath with snow in the joints, between the given x/z ranges
function path(k, minX, maxX, minZ, maxZ, color = '#6e6a70') {
  const m = k.floor(pavingTex(color), minX, maxX, minZ, maxZ); m.position.y = 0.015;
  return m;
}

function stall(k, x, z, title, color, rotY, sub = null) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
  const counter = new THREE.Mesh(new THREE.BoxGeometry(3, 1.1, 1.2), mat(0x5a3a22)); counter.position.y = 0.55;
  const roofM = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.2, 2), mat(color)); roofM.position.set(0, 2.6, -0.2); roofM.rotation.x = -0.25;
  const snowM = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.1, 2), mat(0xf0f4fa)); snowM.position.set(0, 2.75, -0.2); snowM.rotation.x = -0.25;
  g.add(counter, roofM, snowM);
  for (const px of [-1.5, 1.5]) { const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, 2.6, 0.12), mat(0x3a2414)); p.position.set(px, 1.3, 0.5); g.add(p); }
  const tex = signTex(sub ? [title, ...sub] : title, { w: 512, h: sub ? 200 : 128, drip: true });
  const s = new THREE.Mesh(new THREE.PlaneGeometry(2.8, sub ? 1.1 : 0.7), new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.7 }));
  s.position.set(0, 1.95, 0.62); g.add(s);
  for (let i = 0; i < 4; i++) { const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.07, 0.16, 8), mat(0x7a0820)); cup.position.set(-1 + i * 0.6, 1.18, 0.1); g.add(cup); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  k.add(g);
  k.collider(x - 1.5, x + 1.5, z - 1.5, z + 1.5);
  k.light(0xffa050, 3, x, 2.2, z, { distance: 6, flicker: 0.3 });
  candle(k, x, 1.1, z);
}

function bench(k, x, z, rotY) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
  const seat = new THREE.Mesh(new THREE.BoxGeometry(2, 0.12, 0.6), mat(0x5a3a22)); seat.position.y = 0.5;
  const back = new THREE.Mesh(new THREE.BoxGeometry(2, 0.6, 0.1), mat(0x5a3a22)); back.position.set(0, 0.85, -0.28);
  const sn = new THREE.Mesh(new THREE.BoxGeometry(2, 0.08, 0.55), mat(0xf0f4fa)); sn.position.y = 0.6;
  g.add(seat, back, sn);
  for (const px of [-0.85, 0.85]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.5, 0.5), mat(0x1a1a1a)); l.position.set(px, 0.25, 0); g.add(l); }
  g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  k.add(g);
  const vert = Math.abs(Math.sin(rotY)) > 0.5;
  k.collider(x - (vert ? 0.35 : 1), x + (vert ? 0.35 : 1), z - (vert ? 1 : 0.35), z + (vert ? 1 : 0.35));
}

function signpost(k, x, z, arms) {
  k.cyl(0.08, 0.08, 3.2, mat(0x4a2a14), x, 0, z);
  arms.forEach(([text, rot], i) => {
    const tex = signTex(text, { w: 512, h: 96, bg: '#e8dcc0', fg: '#3a1a08', border: '#5a3a1a' });
    const g = new THREE.Group(); g.position.set(x, 2.9 - i * 0.42, z); g.rotation.y = rot;
    const m = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.34, 0.05), [mat(0xe8dcc0), mat(0xe8dcc0), mat(0xe8dcc0), mat(0xe8dcc0),
      new THREE.MeshStandardMaterial({ map: tex }), new THREE.MeshStandardMaterial({ map: tex })]);
    m.position.x = 0.9; m.castShadow = true; g.add(m);
    k.add(g);
  });
}

function pine(k, x, z, collide = false) {
  const s = 0.9 + ((x * 7 + z * 13) % 5 + 5) % 5 * 0.12;
  k.cyl(0.15 * s, 0.2 * s, 0.8 * s, mat(0x3a2414), x, 0, z, { collide });
  for (let i = 0; i < 3; i++) {
    k.cone((1.5 - i * 0.35) * s, 1.6 * s, mat(0x1a3a24), x, (0.6 + i * 1.0) * s, z, { seg: 7 });
    k.cone((1.3 - i * 0.35) * s, 0.5 * s, mat(0xf0f4fa), x, (1.6 + i * 1.0) * s, z, { seg: 7 });
  }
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

export function cart(k, x, z, rotY = 0, tipped = false) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
  const wire = mat(0xb0b4bc, { metalness: 0.7, roughness: 0.3, wireframe: true });
  const basket = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.55, 1.0, 3, 3, 4), wire); basket.position.y = 0.75;
  const handle = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.06, 0.06), mat(0xc01818)); handle.position.set(0, 1.1, -0.55);
  g.add(basket, handle);
  for (const [wx, wz] of [[-0.3, 0.4], [0.3, 0.4], [-0.3, -0.4], [0.3, -0.4]]) { const w = new THREE.Mesh(new THREE.SphereGeometry(0.07, 6, 4), mat(0x111111)); w.position.set(wx, 0.07, wz); g.add(w); }
  if (tipped) { g.rotation.z = Math.PI / 2; g.position.y = 0.4; }
  g.traverse((o) => { o.castShadow = true; });
  k.add(g); k.collider(x - 0.5, x + 0.5, z - 0.5, z + 0.5);
}

function skidTex() {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const g = c.getContext('2d'); g.strokeStyle = 'rgba(20,20,20,.55)'; g.lineWidth = 10;
  for (const off of [40, 88]) { g.beginPath(); for (let x = 0; x < 512; x += 8) g.lineTo(x, off + Math.sin(x / 40) * 18); g.stroke(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
