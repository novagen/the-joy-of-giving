import * as THREE from 'three';
import { ZoneKit, mat, glow, xmasTree, snowman, lamppost, car, figure, present } from '../../engine/kit.js';
import { snowTex, asphaltTex, brickTex, gingerTex, plainTex, stoneTex } from '../../engine/textures.js';

// HUB: the home-town street. Every door on it leads to a track.
const FRONT = -10; // z of the building fronts

export const street = {
  id: 'street',
  name: 'Elm Street, Home Town',
  subtitle: 'Population: dwindling',
  card: { top: 'Home Town' },
  tagline: 'Snow is falling. Blood is boiling.',
  bg: 0x0a0e1c,
  fog: [0x0a0e1c, 32, 75],
  heroLight: 5,
  bounds: { minX: -48, maxX: 48, minZ: FRONT, maxZ: 10 },
  build() {
    const k = new ZoneKit(this);
    const b = this.bounds;
    k.floor(snowTex(), b.minX - 10, b.maxX + 10, b.minZ - 12, b.maxZ + 12);
    const road = k.floor(asphaltTex(), b.minX - 10, b.maxX + 10, -1, 5); road.position.y = 0.01;
    road.material.map.repeat.set(14, 1);
    k.fence();
    k.spawn('start', -39, -6);

    // ----- north side: the buildings with doors -----
    house(k, -39, { color: 0xb8a48a, roof: 0x4a2020, label: "Mom's house", door: { to: 'home', toDoor: 'front', sub: 'Back to the scene of the crime' } });
    k.sign(["MOM'S HOUSE"], -39, 4.0, FRONT + 0.05, { w: 3.4, h: 0.8, opts: { drip: true } });
    k.cyl(0.06, 0.06, 1.1, mat(0x222222), -35.5, 0, FRONT + 2.2); k.box(0.5, 0.35, 0.3, mat(0x2050a0), -35.5, 1.1, FRONT + 2.2, { collide: false });

    // Hoarfrost: the frozen neighbour
    house(k, -25.5, { color: 0xbfe0f0, roof: 0x8ab0d0, label: 'The frozen neighbour', door: { to: 'hoarfrost', toDoor: 'street', sub: 'Track 8: Hoarfrost' }, glowColor: 0x40c0ff });
    for (let i = 0; i < 14; i++) k.cone(0.08, 0.6 + (i % 3) * 0.25, mat(0xdff4ff, { roughness: 0.1 }), -30 + i * 0.7, 4.6, FRONT + 0.2).rotation.x = Math.PI;
    snowman(k, -22.5, FRONT + 4, 1.1, { evil: true });
    k.box(1.4, 0.5, 0.6, mat(0xb01818), -28, 0, FRONT + 4.5, { rotY: 0.3 }); // Santa, face down in the snow
    k.sphere(0.25, mat(0xf4efe6), -28.8, 0.3, FRONT + 4.3);
    k.sign(['HAPPY FUCKING', 'BIRTHDAY'], -25.5, 1.0, FRONT + 6, { w: 1.6, h: 0.7, opts: { bg: '#e8f4ff', fg: '#1a3a6a', border: '#3a6aa0', font: '"Comic Sans MS", sans-serif' }, emissive: 0.2 });
    k.cyl(0.05, 0.05, 1, mat(0x5a3a1a), -25.5, 0, FRONT + 6.05, { collide: false });
    k.light(0x60c0ff, 4, -25.5, 3, FRONT + 3, { distance: 10, flicker: 0.2 });

    // Bakery: Merry or Else
    const ginger = new THREE.MeshStandardMaterial({ map: gingerTex(), roughness: 0.9, flatShading: true });
    k.box(9, 5.5, 8, ginger, -13, 0, FRONT - 4);
    k.box(9.6, 0.5, 8.6, mat(0xfff6ec), -13, 5.5, FRONT - 4, { collide: false });
    for (const x of [-17.2, -8.8]) candyPole(k, x, FRONT + 0.4, 5.5);
    k.door({ id: 'bakery', x: -13, z: FRONT, side: 'n', w: 2, to: 'bakery', toDoor: 'street', label: 'Gingerdread Bakery', sub: 'Track 4: Merry or Else', glowColor: 0xffa040, signText: 'BAKERY', h: 2.6 });
    k.sign(['GINGERDREAD BAKERY'], -13, 4.6, FRONT + 0.05, { w: 6, h: 0.9, opts: { bg: '#3a1a08', fg: '#ffe6c0', border: '#fff' } });
    for (const x of [-16, -10]) { // shop windows with gingerbread men staring out
      k.at(new THREE.Mesh(new THREE.PlaneGeometry(2, 1.5), glow(0xffa050, 0.8)), x, 1.6, FRONT + 0.03);
      for (let i = 0; i < 3; i++) figure(k, x - 0.6 + i * 0.6, FRONT - 0.4, { body: 0xa5622a, s: 0.55, eyes: glow(0xff1010, 3) });
    }

    // MEGAMALL: The Joy of Giving
    const mallMat = plainTex('#7a7a86', 0.1, [6, 2]);
    k.box(18, 7, 10, new THREE.MeshStandardMaterial({ map: mallMat, flatShading: true }), 4, 0, FRONT - 5);
    k.box(18.4, 0.6, 10.4, mat(0x4a4a56), 4, 7, FRONT - 5, { collide: false });
    k.door({ id: 'mall', x: 4, z: FRONT, side: 'n', w: 3.2, to: 'mall', toDoor: 'street', label: 'MEGAMALL', sub: 'Track 2: The Joy of Giving', glowColor: 0xfff0c0, style: 'frame', signText: 'ENTRANCE', h: 3 });
    k.sign(['MEGAMALL'], 4, 6.0, FRONT + 0.05, { w: 9, h: 1.6, opts: { bg: '#200', fg: '#ff3030', border: '#ff3030', glow: '#f00' }, emissive: 1.2 });
    k.sign(['THE JOY OF GIVING', '70% OFF YOUR DIGNITY'], -1.5, 2.2, FRONT + 0.05, { w: 4.2, h: 1.5, opts: { bg: '#ffe9a0', fg: '#a00', border: '#a00', drip: true } });
    k.sign(['NO REFUNDS', 'NO MERCY'], 9.5, 2.2, FRONT + 0.05, { w: 3.6, h: 1.4, opts: { bg: '#ffe9a0', fg: '#a00', border: '#a00' } });
    k.lights([[-4.8, 6.9, FRONT + 0.1], [12.8, 6.9, FRONT + 0.1]], { spacing: 0.5, size: 0.09 });
    k.light(0xfff0d0, 8, 4, 3.5, FRONT + 2.5, { distance: 12 });
    for (let i = 0; i < 4; i++) cart(k, -2 + i * 2.6 + (i % 2), FRONT + 4.5 + (i % 2) * 1.5, i * 0.9, i === 2);

    // St. Headbang's church: Sleigh Bells of Slaughter
    const stone = new THREE.MeshStandardMaterial({ map: stoneTex('#5a5258'), flatShading: true });
    stone.map.repeat.set(2, 2);
    k.box(10, 6, 9, stone, 22, 0, FRONT - 4.5);
    k.box(3, 12, 3, stone, 22, 0, FRONT - 6.5, { collide: false });
    k.cone(2.2, 4, mat(0x2a2a30), 22, 12, FRONT - 6.5, { seg: 4 }).rotation.y = Math.PI / 4;
    roof(k, 22, FRONT - 4.5, 10.4, 9.4, 3, 0x2a2a30, 6);
    for (const x of [18.5, 25.5]) k.at(new THREE.Mesh(new THREE.PlaneGeometry(1.2, 2.6), glow(0xff2020, 1.6)), x, 3, FRONT + 0.03);
    k.door({ id: 'church', x: 22, z: FRONT, side: 'n', w: 2.2, to: 'church', toDoor: 'street', label: "St. Headbang's", sub: 'Track 9: Sleigh Bells of Slaughter', glowColor: 0xff2020, signText: "ST. HEADBANG'S", h: 3 });
    k.sign(['MIDNIGHT MASS(ACRE)', 'TONIGHT 23:00'], 22, 0.8, FRONT + 3, { w: 2.6, h: 1, opts: { bg: '#111', fg: '#fff', border: '#600' } });
    k.box(2.6, 0.1, 0.1, mat(0x222222), 22, 1.25, FRONT + 2.96, { collide: false });
    k.cyl(0.05, 0.05, 1.3, mat(0x222222), 21, 0, FRONT + 3, { collide: false });
    k.cyl(0.05, 0.05, 1.3, mat(0x222222), 23, 0, FRONT + 3, { collide: false });
    k.light(0xff3030, 5, 22, 3, FRONT + 2, { distance: 9, flicker: 0.3 });

    // Sunset Pines retirement home: Wheels of Yule
    k.box(10, 4.5, 8, new THREE.MeshStandardMaterial({ map: brickTex('#9a8a6a', '#ddd'), flatShading: true }), 36, 0, FRONT - 4);
    roof(k, 36, FRONT - 4, 10.4, 8.4, 2.2, 0x3a4a3a, 4.5);
    k.door({ id: 'retire', x: 36, z: FRONT, side: 'n', w: 2, to: 'retirement', toDoor: 'street', label: 'Sunset Pines', sub: 'Track 7: Wheels of Yule', glowColor: 0x80ff80, signText: 'SUNSET PINES' });
    k.sign(['NO RUNNING.', "THEY'RE FASTER THAN YOU."], 31.8, 1.6, FRONT + 0.05, { w: 2.8, h: 1, opts: { bg: '#f0f0e0', fg: '#222', border: '#4a6a4a', font: '"Trebuchet MS", sans-serif' } });
    k.box(3, 0.3, 2.2, mat(0x8a8a8a), 39.5, 0, FRONT + 1.1); // wheelchair ramp
    k.lights([[31, 4.4, FRONT + 0.1], [41, 4.4, FRONT + 0.1]], { spacing: 1.2 });
    // skid marks of a V8 wheelchair
    k.decal(skidTex(), 10, 3, 30, 1.5, { rot: 0.1 });

    // North Pole Annex: Mrs Claus
    k.box(4, 6, 7, new THREE.MeshStandardMaterial({ map: brickTex('#2a1214', '#3a2a2a'), flatShading: true }), 45.5, 0, FRONT - 3.5);
    k.door({ id: 'annex', x: 45.5, z: FRONT, side: 'n', w: 1.5, to: 'dungeon', toDoor: 'street', label: 'A little red door', sub: 'Track 5: Mrs Claus - Queen of the Night', color: 0x7a0010, style: 'solid', glowColor: 0xff0030, signText: 'STAFF ONLY', h: 2.3 });
    k.sign(['NORTH POLE ANNEX', 'Safe word: "Rudolph"'], 45.5, 4.5, FRONT + 0.05, { w: 3.6, h: 1, opts: { bg: '#000', fg: '#ff2050', border: '#ff2050', glow: '#f03', font: '"Brush Script MT", cursive' }, emissive: 1.3 });
    k.light(0xff0030, 6, 45.5, 2.6, FRONT + 1.5, { distance: 7, flicker: 0.15 });

    // ----- south side + street dressing -----
    for (let x = -44; x <= 44; x += 11) lamppost(k, x, 6.2);
    car(k, -30, 6.8, 0x6a1a1a); car(k, 14, 6.8, 0x1a3a5a, Math.PI); car(k, 28, 1.5, 0x3a3a3a, 0.35); // one crashed in the road
    k.box(1.2, 0.8, 1.6, mat(0x8a8a8a), 31, 0, 0.4, { rotY: 0.6 }); // snowman that got run over
    for (let x = -47; x < 48; x += 3.2) k.box(3, 0.6 + Math.sin(x) * 0.2, 1.4, mat(0xe8eef6), x, 0, 9.4, { collide: false });
    xmasTree(k, -4, 7.5, 1.3);
    [[-3, 6.4], [-5, 6.6]].forEach(([x, z]) => present(k, x, z, 0.6, 0x204080));
    k.sign(['MERRY CHRISTMAS', 'MOTHERFUCKERS'], -19.5, 3.1, 7.8, { w: 4, h: 1.4, opts: { drip: true }, emissive: 0.9 });
    k.cyl(0.08, 0.08, 2.4, mat(0x222222), -21.2, 0, 7.8); k.cyl(0.08, 0.08, 2.4, mat(0x222222), -17.8, 0, 7.8);
    snowman(k, 42, 7.2, 0.9);
    // carolers frozen mid-song (decor)
    for (let i = 0; i < 3; i++) figure(k, -6 - i * 0.9, 2.4 + (i % 2) * 0.4, { body: [0x2a4a8a, 0x6a2a6a, 0x2a6a3a][i], head: 0xf0c0a0, s: 0.95, hat: 0xc0141c, rotY: 0.4 });

    k.snow(2600);
    k.ambient(0x6a80c0, 0x1a1a2a, 0.7);
    k.sun(0x8aa0ff, 0.6, [12, 22, 14]);
    return k.finish();
  },
};

function roof(k, x, z, w, d, h, color, y) {
  const r = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 1, 1, 4, 1), mat(color));
  r.scale.set(w * 0.72, h, d * 0.72); r.rotation.y = Math.PI / 4; r.position.set(x, y + h / 2, z); r.castShadow = true;
  k.add(r);
  const snowcap = r.clone(); snowcap.material = mat(0xf0f4fa); snowcap.scale.set(w * 0.73, h * 0.3, d * 0.73); snowcap.position.y = y + h * 0.85; k.add(snowcap);
}

function house(k, x, { color, roof: roofColor, label, door, glowColor = 0xffc060 }) {
  const m = new THREE.MeshStandardMaterial({ map: plainTex('#ffffff', 0.12, [3, 2]), color, flatShading: true });
  k.box(10, 5, 8, m, x, 0, FRONT - 4);
  roof(k, x, FRONT - 4, 10.6, 8.6, 3, roofColor, 5);
  for (const wx of [x - 3, x + 3]) {
    k.at(new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.2), glow(glowColor, 0.9)), wx, 2.4, FRONT + 0.03);
    k.box(1.8, 0.12, 0.2, mat(0xf0f4fa), wx, 1.75, FRONT + 0.1, { collide: false });
  }
  k.door({ id: door.toDoor === 'front' ? 'home' : 'hoarfrost', x, z: FRONT, side: 'n', w: 1.6, to: door.to, toDoor: door.toDoor, label, sub: door.sub, glowColor, sign: false, h: 2.4 });
  k.lights([[x - 5, 5, FRONT + 0.2], [x + 5, 5, FRONT + 0.2]], { spacing: 0.5 });
  k.light(glowColor, 3, x, 2.5, FRONT + 1.5, { distance: 7 });
}

function candyPole(k, x, z, h) {
  const tex = document.createElement('canvas'); tex.width = 64; tex.height = 256;
  const g = tex.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#d01010';
  for (let y = -64; y < 256; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y + 32); g.lineTo(64, y + 56); g.lineTo(0, y + 24); g.fill(); }
  const t = new THREE.CanvasTexture(tex); t.colorSpace = THREE.SRGBColorSpace;
  k.cyl(0.25, 0.25, h, new THREE.MeshStandardMaterial({ map: t, roughness: 0.4 }), x, 0, z);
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
