import * as THREE from 'three';
import { ZoneKit, mat, glow, xmasTree, present, candle } from '../../engine/kit.js';
import { woodTex, wallpaperTex, tileTex, signTex } from '../../engine/textures.js';

// HUB: Fat Lasse's pawn shop, in the old house in the north-west corner of town. Talk to Lasse
// (behind the counter) to buy and sell: src/main.js does the shop screen, src/npcs.js does Lasse.
export const shop = {
  id: 'shop',
  name: "Fat Lasse's Pawn & Glögg",
  subtitle: 'We buy your crap. We sell you worse crap.',
  bg: 0x060302,
  bounds: { minX: -6, maxX: 6, minZ: -4.5, maxZ: 4.5 },
  npcs: [{ type: 'lasse', x: -1, z: -2.75, rotY: 0, stay: true, talkAt: { x: -1, z: -0.55 } }],
  build() {
    const k = new ZoneKit(this);
    const b = this.bounds;
    const floor = k.floor(tileTex('#3a2a22', '#2a1c16', 10), b.minX, b.maxX, b.minZ, b.maxZ); void floor;
    k.door({ id: 'street', x: 2.5, z: b.maxZ, side: 's', w: 1.6, to: 'street', toDoor: 'shop', label: 'Out to the street', sub: 'Home Town', glowColor: 0x6090ff, signText: 'OUT', h: 2.4 });
    k.spawn('start', 2.5, 2.6);
    k.room({ wallMat: new THREE.MeshStandardMaterial({ map: wallpaperTex('#4a2a1a', '#3a1e12', '#8a6a2a'), roughness: 0.9 }), trim: mat(0x2a1a0e) });

    // the counter, with Lasse behind it (spawned by main.js from npcs above)
    const wood = new THREE.MeshStandardMaterial({ map: woodTex('#4a2a16'), flatShading: true });
    k.box(5, 1.05, 0.9, wood, -1, 0, -1.6);
    k.box(5.2, 0.08, 1.05, mat(0x2a1408), -1, 1.05, -1.6, { collide: false });
    k.box(0.9, 1.05, 2.0, wood, -3.95, 0, -2.55); // the counter's short arm, so nobody gets round the back
    k.box(0.5, 0.35, 0.4, mat(0x3a3a40, { metalness: 0.6 }), 0.6, 1.13, -1.6, { collide: false }); // cash register
    k.box(0.4, 0.12, 0.3, mat(0x2a2a30), 0.6, 1.48, -1.68, { collide: false }).rotation.x = -0.4;
    k.picture(signTex(['187 kr'], { w: 256, h: 96, bg: '#020', fg: '#3f3', border: '#060' }), 0.6, 1.52, -1.52, 0.34, 0.12);
    k.box(0.3, 0.25, 0.3, mat(0xc0a020, { metalness: 0.7, roughness: 0.3 }), -2.6, 1.13, -1.6, { collide: false }); // brass bell
    for (let i = 0; i < 5; i++) k.cyl(0.03, 0.03, 0.01 + i * 0.012, mat(0xe0b030, { metalness: 0.8 }), -0.2 + i * 0.07, 1.09, -1.5 + (i % 2) * 0.06, { collide: false }); // coins
    k.sign(["YOU BREAK IT, YOU BOUGHT IT.", 'I BREAK YOU.'], -1, 0.45, -1.13, { w: 2.6, h: 0.6, opts: { bg: '#e8dcc0', fg: '#600', border: '#600' }, emissive: 0.15 });

    // shelves on the back wall: glögg, jars, hams, a lot of shit nobody needs
    for (const sy of [1.2, 1.9, 2.6]) k.box(5.4, 0.08, 0.5, wood, -1, sy, b.minZ + 0.45, { collide: false });
    k.box(5.4, 2.8, 0.1, mat(0x2a1a0e), -1, 0, b.minZ + 0.22, { collide: false });
    for (let i = 0; i < 12; i++) { // bottles
      const m = k.cyl(0.07, 0.08, 0.36, mat(i % 3 ? 0x5a0a18 : 0x1a4a1a, { roughness: 0.15 }), -3.4 + i * 0.42, 1.24, b.minZ + 0.45, { collide: false }); void m;
    }
    for (let i = 0; i < 7; i++) { // jars of pickled herring, bulging
      k.cyl(0.12, 0.12, 0.3, new THREE.MeshStandardMaterial({ color: 0xd0e8c0, transparent: true, opacity: 0.6, roughness: 0.1 }), -3.3 + i * 0.75, 1.94, b.minZ + 0.45, { collide: false });
      k.cyl(0.125, 0.125, 0.05, mat(0xc0a020, { metalness: 0.6 }), -3.3 + i * 0.75, 2.24, b.minZ + 0.45, { collide: false });
    }
    [[-3.2, 0xb01818], [-2.4, 0x1a6a2a], [-1.5, 0x2040a0], [-0.4, 0xd0a020], [0.6, 0x802080], [1.4, 0xb01818]].forEach(([x, c]) => present(k, x, b.minZ + 0.75, 0.32, c)); // "presents", stacked behind the counter
    for (const x of [-3.2, -2.1, 0.2]) { // hams hanging from the ceiling
      const h = k.sphere(0.22, mat(0xc0603a, { roughness: 0.5 }), x, 2.6, -3.3); h.scale.set(1, 1.35, 1);
      k.cyl(0.01, 0.01, 0.55, mat(0x888888), x, 2.85, -3.3, { collide: false });
    }

    // west wall: pawned weapons nobody came back for
    k.sign(['PAWNED WEAPONS', 'NO REFUNDS · NO QUESTIONS'], b.minX + 0.2, 2.5, 0.5, { w: 2.6, h: 0.7, rotY: Math.PI / 2, opts: { bg: '#1a0303', fg: '#ffd9a0', border: '#a01010' }, emissive: 0.5 });
    k.box(0.1, 1.3, 3.2, wood, b.minX + 0.22, 0.9, 0.5, { collide: false });
    for (let i = 0; i < 5; i++) { // silhouettes of axes, bats and a guitar
      const y = 1.1 + (i % 2) * 0.2, z = -0.7 + i * 0.6;
      k.box(0.06, 0.9, 0.08, mat(0x5a3a1a), b.minX + 0.32, y, z, { collide: false }).rotation.x = 0.2 * (i - 2);
      k.box(0.06, 0.25, 0.3, mat(0xb0b4bc, { metalness: 0.8, roughness: 0.3 }), b.minX + 0.32, y + 0.7, z, { collide: false });
    }

    // east corner: the junk pile, tagged
    for (let i = 0; i < 9; i++) {
      const s = 0.4 + (i % 3) * 0.2;
      k.box(s, s, s, mat([0x4a3a2a, 0x3a2a1a, 0x5a4a3a][i % 3]), 4.4 + (i % 3) * 0.55 - 0.5, i > 5 ? 0.6 : 0, -3.2 + Math.floor(i / 3) * 0.6 - (i > 5 ? 0.6 : 0), { rotY: i * 0.4, collide: i <= 5 });
    }
    santaSuit(k, 5.1, -0.8, -0.6); // a mall Santa costume on a stand
    k.sign(['SANTA SUIT', 'WORN ONCE', '(BY 40 MEN)'], 4.6, 1.2, -0.3, { w: 0.9, h: 0.55, rotY: -0.5, opts: { bg: '#fff8e0', fg: '#600', border: '#600' }, emissive: 0.1 });
    // glögg barrel with a tap
    k.cyl(0.45, 0.5, 1.1, mat(0x5a3a1a), 4.6, 0, 2.6);
    k.cyl(0.47, 0.47, 0.06, mat(0x333333, { metalness: 0.6 }), 4.6, 0.3, 2.6, { collide: false });
    k.cyl(0.47, 0.47, 0.06, mat(0x333333, { metalness: 0.6 }), 4.6, 0.8, 2.6, { collide: false });
    k.sign(['SELF SERVICE', '(PAY OR DIE)'], 4.6, 1.35, 2.15, { w: 0.9, h: 0.4, opts: { bg: '#1a0303', fg: '#ffd9a0' }, emissive: 0.4 });

    // posters
    k.sign(['WE BUY:', 'TEETH · HAIR · ELF EARS', 'YOUR DIGNITY (CASH)'], 3, 2.2, b.minZ + 0.2, { w: 2.6, h: 1.1, opts: { bg: '#ffe9a0', fg: '#a00', border: '#a00', drip: true }, emissive: 0.25 });
    k.sign(['NO SHOPLIFTING.', 'THE LAST GUY IS', 'IN THE HAM.'], b.maxX - 0.2, 2.1, -2, { w: 2, h: 1, rotY: -Math.PI / 2, opts: { bg: '#fff', fg: '#222', border: '#888', font: '"Trebuchet MS", sans-serif' }, emissive: 0.2 });
    const neon = k.sign(['OPEN 25/8'], -1, 3.05, b.minZ + 0.3, { w: 2.2, h: 0.5, opts: { bg: '#100', fg: '#ff3060', border: '#ff3060', glow: '#f06' }, emissive: 1.4 });
    k.update((dt, t) => { neon.material.emissiveIntensity = Math.sin(t * 13) > -0.85 ? 1.4 : 0.2; });

    xmasTree(k, b.minX + 0.9, b.maxZ - 0.9, 0.7, { dead: true });
    candle(k, -3.2, 1.09, -1.55);
    k.lights([[b.minX + 0.3, 3.1, b.minZ + 0.3], [b.maxX - 0.3, 3.1, b.minZ + 0.3]]);
    k.lights([[b.minX + 0.3, 3.1, b.minZ + 0.3], [b.minX + 0.3, 3.1, b.maxZ - 0.3]]);

    k.ambient(0x9a7a6a, 0x302018, 0.9);
    k.sun(0xffd0a0, 0.4, [6, 14, 10]);
    k.light(0xffc070, 5, -1, 2.8, -1, { distance: 10, flicker: 0.15 });
    k.light(0xff3060, 2, -1, 2.8, -3.6, { distance: 5 });
    k.light(0xffa060, 2.5, 3.5, 2.6, 1.5, { distance: 8 });
    void glow;
    return k.finish();
  },
};

// a used mall Santa suit on a headless stand: trousers, jacket with a belt, beard and hat on a pole
function santaSuit(k, x, z, rotY) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
  const red = mat(0xb01818), white = mat(0xf4efe6, { roughness: 1 }), black = mat(0x141414);
  const add = (geo, m, px, py, pz) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.castShadow = true; g.add(o); return o; };
  add(new THREE.CylinderGeometry(0.25, 0.3, 0.05, 12), mat(0x3a2a1a), 0, 0.025, 0); // base
  add(new THREE.CylinderGeometry(0.025, 0.025, 1.9, 6), mat(0x888888, { metalness: 0.6 }), 0, 0.95, 0);
  for (const s of [-1, 1]) add(new THREE.BoxGeometry(0.2, 0.7, 0.24), red, s * 0.13, 0.55, 0); // trouser legs
  add(new THREE.BoxGeometry(0.62, 0.7, 0.4), red, 0, 1.25, 0); // jacket
  add(new THREE.BoxGeometry(0.64, 0.1, 0.42), black, 0, 1.0, 0); // belt
  add(new THREE.BoxGeometry(0.12, 0.08, 0.02), mat(0xd9a441, { metalness: 0.8 }), 0, 1.0, 0.215); // buckle
  add(new THREE.BoxGeometry(0.64, 0.08, 0.42), white, 0, 0.92, 0); // trim
  add(new THREE.BoxGeometry(0.08, 0.7, 0.02), white, 0, 1.25, 0.205);
  for (const s of [-1, 1]) { const a = add(new THREE.BoxGeometry(0.16, 0.55, 0.18), red, s * 0.38, 1.25, 0); a.rotation.z = s * 0.15; } // sleeves
  const beard = add(new THREE.ConeGeometry(0.17, 0.4, 8), white, 0, 1.6, 0.05); beard.rotation.x = Math.PI;
  add(new THREE.ConeGeometry(0.16, 0.42, 10), red, 0, 1.98, 0).rotation.z = -0.3; // hat, no head
  add(new THREE.TorusGeometry(0.15, 0.05, 6, 12), white, 0, 1.8, 0).rotation.x = Math.PI / 2;
  k.add(g); k.collider(x - 0.4, x + 0.4, z - 0.4, z + 0.4);
}
