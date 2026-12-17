import * as THREE from 'three';
import { ZoneKit, mat, glow, xmasTree, present, candle } from '../../engine/kit.js';
import { woodTex, carpetTex, stainTex, wallpaperTex, momPortraitTex, screenTex } from '../../engine/textures.js';

// HUB: Mom's living room. THE carpet. The scene of the crime.
export const home = {
  id: 'home',
  loot: [{ id: 'bottle', x: -1.8, z: 2.2 }], // a weapon lying around (src/weapons.js)
  name: "Mom's Living Room",
  subtitle: 'The scene of the crime',
  tagline: 'The carpet will never be the same.',
  bg: 0x050203,
  bounds: { minX: -9, maxX: 9, minZ: -7, maxZ: 7 },
  build() {
    const k = new ZoneKit(this);
    const b = this.bounds;
    k.floor(woodTex('#5c3b22'), b.minX, b.maxX, b.minZ, b.maxZ);

    k.door({ id: 'front', x: -4, z: b.minZ, side: 'n', w: 1.8, to: 'street', toDoor: 'home', label: 'Front door', sub: 'Out to the street', glowColor: 0x6090ff, signText: 'OUT' });
    k.door({ id: 'kitchen', x: b.minX, z: -2.5, side: 'w', w: 1.8, to: 'kitchen', toDoor: 'home', label: 'Kitchen', sub: 'Something smells like ham and hate', glowColor: 0xff7a20, signText: 'KITCHEN' });
    k.door({ id: 'hatch', x: 6, z: 3.5, side: 'floor', w: 1.6, to: 'basement', toDoor: 'hatch', label: 'Basement hatch', sub: 'Something is moving under the fucking floor', glowColor: 0x660000 });
    k.spawn('start', 1.5, 3.4);

    k.room({ wallMat: new THREE.MeshStandardMaterial({ map: wallpaperTex(), roughness: 0.9 }), trim: mat(0x3a2414) });

    // THE carpet + THE stain
    k.decal(carpetTex(), 8, 6, 0.5, 0.5, { transparent: false, y: 0.012 });
    k.decal(stainTex('glogg'), 3.2, 3.2, 1.6, 0.6, { y: 0.02 });
    k.decal(stainTex('glogg'), 1.2, 1.2, -1.8, 2.2, { y: 0.021, rot: 1.2 });

    rooster(k, 3.6, -0.6);

    // tree + presents
    xmasTree(k, -6.8, -4.8, 1.05);
    k.light(0xffb070, 3, -6.8, 2.2, -4.2, { distance: 7, flicker: 0.25 });
    [[-5.6, -4.2, 0xb01818], [-6.1, -3.6, 0x1a6a2a], [-7.6, -3.7, 0x2a3ab0], [-5.4, -5.4, 0xd0a020]].forEach(([x, z, c]) => present(k, x, z, 0.5, c));

    // fireplace on the north wall, with stockings and mom watching
    k.box(3.2, 2.2, 0.9, mat(0x6a5a50), 3, 0, b.minZ + 0.4);
    k.box(3.6, 0.2, 1.1, mat(0x3a2414), 3, 2.2, b.minZ + 0.5, { collide: false });
    k.box(1.8, 1.2, 0.2, mat(0x0a0505), 3, 0.15, b.minZ + 0.82, { collide: false, shadow: false });
    const fire = k.box(1.2, 0.6, 0.3, glow(0xff6a10, 3), 3, 0.15, b.minZ + 0.7, { collide: false, shadow: false });
    k.update((dt, t) => { fire.scale.y = 0.8 + 0.3 * Math.abs(Math.sin(t * 9) * Math.sin(t * 5.3)); });
    k.light(0xff7a30, 6, 3, 1.0, b.minZ + 1.6, { distance: 10, flicker: 0.4 });
    for (let i = 0; i < 3; i++) {
      const x = 2 + i;
      k.box(0.35, 0.5, 0.12, mat(0xb01818), x, 1.55, b.minZ + 0.95, { collide: false });
      k.box(0.4, 0.14, 0.14, mat(0xf4efe6), x, 2.0, b.minZ + 0.95, { collide: false });
    }
    k.picture(momPortraitTex(), 3, 2.95, b.minZ + 0.2, 0.9, 1.1);
    candle(k, 1.6, 2.4, b.minZ + 0.6); candle(k, 4.4, 2.4, b.minZ + 0.6);

    // sofa + coffee table with the evidence
    k.box(1.0, 0.5, 3.2, mat(0x5a2a4a), -7.9, 0, 1.6);
    k.box(0.35, 1.0, 3.2, mat(0x5a2a4a), -8.45, 0, 1.6, { collide: false });
    k.box(1.1, 0.7, 0.35, mat(0x4a2240), -7.9, 0, 0.0, { collide: false });
    k.box(1.1, 0.7, 0.35, mat(0x4a2240), -7.9, 0, 3.2, { collide: false });
    k.box(1.2, 0.45, 2, mat(0x3a2414), -5.8, 0, 1.6);
    for (let i = 0; i < 6; i++) { // empty glögg bottles, some knocked over
      const m = k.cyl(0.07, 0.09, 0.4, mat(0x4a0a1a, { roughness: 0.2 }), -5.6 + (i % 2) * 0.3, 0.45, 0.9 + i * 0.25, { collide: false });
      if (i % 3 === 0) { m.rotation.z = Math.PI / 2; m.position.y = 0.55; }
    }
    k.cyl(0.08, 0.08, 0.15, mat(0xeeeeee), -6.1, 0.45, 2.4, { collide: false });
    // more bottles on the floor
    [[-4.6, 3.2], [-3.2, 4.4], [0.5, 5.6], [6.4, -1.8]].forEach(([x, z], i) => { const m = k.cyl(0.07, 0.09, 0.4, mat(0x4a0a1a), x, 0.08, z, { collide: false }); m.rotation.z = Math.PI / 2; m.rotation.y = i; });

    // TV + armchair
    k.box(2.2, 0.6, 0.6, mat(0x2a1a10), -1.5, 0, b.minZ + 0.5);
    const tv = k.box(1.6, 1.0, 0.5, mat(0x111111), -1.5, 0.6, b.minZ + 0.5, { collide: false });
    k.picture(screenTex(['DONALD DUCK', 'IS SCREAMING'], '#103010', '#c0ffc0'), -1.5, 1.1, b.minZ + 0.76, 1.4, 0.85);
    k.light(0x80ffa0, 1.5, -1.5, 1.2, b.minZ + 1.6, { distance: 5, flicker: 0.6 });
    void tv;
    k.box(1.2, 0.5, 1.2, mat(0x6a4a2a), 6.8, 0, -4.8);
    k.box(1.2, 1.0, 0.3, mat(0x6a4a2a), 6.8, 0, -5.4, { collide: false });

    // window with snow outside (west wall)
    const win = new THREE.Mesh(new THREE.PlaneGeometry(2, 1.3), glow(0x2a4a8a, 0.8));
    win.position.set(b.minX + 0.2, 1.9, 3.2); win.rotation.y = Math.PI / 2; k.add(win);
    k.box(0.1, 0.1, 2.2, mat(0x3a2414), b.minX + 0.22, 1.9, 3.2, { collide: false });
    k.box(0.1, 1.4, 0.1, mat(0x3a2414), b.minX + 0.22, 1.25, 3.2, { collide: false });

    // christmas lights along the north and west walls
    k.lights([[b.minX + 0.3, 3.1, b.minZ + 0.3], [b.maxX - 0.3, 3.1, b.minZ + 0.3]]);
    k.lights([[b.minX + 0.3, 3.1, b.minZ + 0.3], [b.minX + 0.3, 3.1, b.maxZ - 0.3]]);

    k.ambient(0x9a7a9a, 0x302020, 0.95);
    const s = k.sun(0x9ab0ff, 0.5, [6, 14, 10]); void s;
    k.light(0xffc890, 4, 0, 3, 2, { distance: 14 });
    return k.finish();
  },
};

// The giant rooster from the album cover. Currently just standing here, being sick.
function rooster(k, x, z) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -2.2;
  const black = mat(0x15151a), red = mat(0xc0141c), yellow = mat(0xd8a020), green = mat(0x1a3a2a, { metalness: 0.3 }), gold = mat(0xd9a441, { metalness: 0.6, roughness: 0.3 });
  const M = (geo, m, px, py, pz, sx = 1, sy = 1, sz = 1) => { const o = new THREE.Mesh(geo, m); o.position.set(px, py, pz); o.scale.set(sx, sy, sz); o.castShadow = true; g.add(o); return o; };
  M(new THREE.SphereGeometry(0.9, 10, 8), black, 0, 1.6, 0, 1, 0.85, 1.25);
  M(new THREE.SphereGeometry(0.42, 8, 6), black, 0, 2.5, 0.85);
  M(new THREE.CylinderGeometry(0.28, 0.4, 0.8, 8), black, 0, 2.15, 0.7).rotation.x = 0.5;
  M(new THREE.ConeGeometry(0.14, 0.4, 6), yellow, 0, 2.45, 1.32).rotation.x = Math.PI / 2;
  for (let i = 0; i < 4; i++) M(new THREE.BoxGeometry(0.08, 0.28 - Math.abs(i - 1.5) * 0.05, 0.16), red, 0, 2.95, 0.6 + i * 0.14);
  M(new THREE.SphereGeometry(0.1, 6, 4), red, 0, 2.2, 1.2, 1, 1.6, 1);
  const eye = glow(0xff2000, 3);
  M(new THREE.SphereGeometry(0.06, 6, 4), eye, 0.3, 2.6, 1.05); M(new THREE.SphereGeometry(0.06, 6, 4), eye, -0.3, 2.6, 1.05);
  for (let i = 0; i < 6; i++) { const f = M(new THREE.ConeGeometry(0.18, 1.6, 5), i % 2 ? green : black, (i - 2.5) * 0.12, 2.2, -1.1); f.rotation.x = -0.9 - i * 0.1; }
  for (const sx of [-0.35, 0.35]) {
    M(new THREE.CylinderGeometry(0.07, 0.07, 0.9, 6), yellow, sx, 0.45, 0);
    M(new THREE.BoxGeometry(0.15, 0.06, 0.6), yellow, sx, 0.03, 0.15);
  }
  // harness with bells, and Kandy's saddle
  M(new THREE.TorusGeometry(0.95, 0.06, 4, 16), mat(0x3a1a0a), 0, 1.6, 0.2).rotation.y = Math.PI / 2;
  for (let i = 0; i < 6; i++) M(new THREE.SphereGeometry(0.07, 6, 4), gold, Math.cos(i) * 0.9, 1.3 + Math.sin(i) * 0.4, 0.2);
  M(new THREE.BoxGeometry(0.7, 0.15, 0.8), mat(0x5a0a0a), 0, 2.35, -0.1);
  // the stream of glögg
  const stream = M(new THREE.CylinderGeometry(0.05, 0.16, 2.4, 6), new THREE.MeshStandardMaterial({ color: 0x7a0820, emissive: 0x300008, transparent: true, opacity: 0.85 }), 0, 1.3, 1.75);
  stream.rotation.x = 0.55;
  k.add(g);
  k.collider(x - 1.2, x + 1.2, z - 1.2, z + 1.2);
  const head = g.children[1];
  k.update((dt, t) => { g.position.y = Math.abs(Math.sin(t * 1.2)) * 0.05; stream.scale.x = stream.scale.z = 0.8 + 0.4 * Math.abs(Math.sin(t * 6)); head.rotation.x = Math.sin(t * 1.2) * 0.1; });
}
