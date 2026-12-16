import * as THREE from 'three';
import { mat } from './engine/kit.js';

// Placeholder low-poly heroes, modelled after the pixel-art references:
// the band's lead singer (long hair, beard, corpse paint, studded vest, rooster tee)
// and Kandy Pain (blonde, Santa dress with fur trim, thigh-high boots, whip).

const B = (w, h, d, m, x = 0, y = 0, z = 0) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
  mesh.position.set(x, y, z); mesh.castShadow = true; return mesh;
};
const pivot = (x, y, z, ...children) => { const g = new THREE.Group(); g.position.set(x, y, z); children.forEach((c) => g.add(c)); return g; };

function santaHat(r = 0.27) {
  const g = new THREE.Group();
  const brim = new THREE.Mesh(new THREE.TorusGeometry(r, 0.07, 6, 12), mat(0xf4efe6)); brim.rotation.x = Math.PI / 2;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(r, 0.55, 10), mat(0xc0141c)); cone.position.set(0, 0.25, -0.05); cone.rotation.x = -0.5;
  const pom = new THREE.Mesh(new THREE.SphereGeometry(0.08, 8, 6), mat(0xf4efe6)); pom.position.set(0, 0.42, -0.3);
  g.add(brim, cone, pom); g.traverse((o) => { o.castShadow = true; });
  return g;
}

export function makeSinger() {
  const skin = mat(0xe0a882), black = mat(0x1a1a1e), leather = mat(0x24242a, { roughness: 0.5 }), hair = mat(0x6a4422),
    white = mat(0xeeeeee), red = mat(0xc0141c), steel = mat(0xb8bcc4, { metalness: 0.6, roughness: 0.3 });
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  // legs (ripped black jeans + boots)
  const mkLeg = (x) => {
    const leg = pivot(x, 0.85, 0,
      B(0.26, 0.62, 0.28, black, 0, -0.31, 0),
      B(0.2, 0.08, 0.02, skin, 0, -0.38, 0.145), // rip
      B(0.3, 0.24, 0.42, black, 0, -0.73, 0.05));
    return leg;
  };
  const legL = mkLeg(-0.17), legR = mkLeg(0.17);
  body.add(legL, legR);
  // belly + tee + vest
  body.add(B(0.66, 0.62, 0.5, white, 0, 1.16, 0.02));
  body.add(B(0.26, 0.18, 0.02, red, 0, 1.25, 0.28)); // rooster comb-ish logo
  body.add(B(0.12, 0.12, 0.02, mat(0xf0c020), 0.08, 1.15, 0.28));
  body.add(B(0.68, 0.14, 0.52, skin, 0, 0.92, 0.03)); // belly peeking out
  body.add(B(0.7, 0.08, 0.54, black, 0, 0.86, 0)); // belt
  body.add(B(0.12, 0.1, 0.02, white, 0, 0.86, 0.28)); // skull buckle
  body.add(B(0.2, 0.66, 0.54, leather, -0.26, 1.18, 0));
  body.add(B(0.2, 0.66, 0.54, leather, 0.26, 1.18, 0));
  for (let i = 0; i < 6; i++) body.add(B(0.04, 0.04, 0.04, steel, (i % 2 ? 0.3 : -0.3), 1.0 + (i >> 1) * 0.15, 0.28));
  const chain = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.02, 4, 12, Math.PI), steel); chain.position.set(0, 1.42, 0.24); chain.rotation.z = Math.PI; body.add(chain);
  // tail of red cloth from belt
  body.add(B(0.14, 0.4, 0.06, red, -0.36, 0.7, -0.05));
  // arms
  const mkArm = (x) => pivot(x, 1.42, 0,
    B(0.2, 0.5, 0.22, skin, 0, -0.25, 0),
    B(0.24, 0.14, 0.26, leather, 0, -0.5, 0),
    B(0.2, 0.18, 0.2, skin, 0, -0.63, 0));
  const armL = mkArm(-0.46), armR = mkArm(0.46);
  body.add(armL, armR);
  // head
  const head = new THREE.Group(); head.position.set(0, 1.62, 0); body.add(head);
  head.add(B(0.38, 0.4, 0.38, skin, 0, 0.12, 0));
  head.add(B(0.4, 0.06, 0.02, black, 0, 0.18, 0.2)); // corpse paint band
  head.add(B(0.06, 0.18, 0.02, black, -0.1, 0.1, 0.2));
  head.add(B(0.06, 0.18, 0.02, black, 0.1, 0.1, 0.2));
  head.add(B(0.4, 0.24, 0.12, hair, 0, -0.04, 0.17)); // beard
  head.add(B(0.18, 0.14, 0.1, mat(0x8a8a8a), 0, -0.2, 0.18));
  head.add(B(0.5, 0.75, 0.22, hair, 0, -0.08, -0.17)); // long hair back
  head.add(B(0.1, 0.55, 0.3, hair, -0.24, 0, 0));
  head.add(B(0.1, 0.55, 0.3, hair, 0.24, 0, 0));
  const hat = santaHat(0.25); hat.position.set(0, 0.36, 0); head.add(hat);
  return { root, body, legL, legR, armL, armR, head, name: 'The Singer', speed: 4.6, lines: SINGER_LINES };
}

export function makeKandy() {
  const skin = mat(0xf0c0a0), black = mat(0x17171a, { roughness: 0.4 }), hair = mat(0xf2cf63), red = mat(0xc4101a),
    fur = mat(0xf6efe4), gold = mat(0xd9a441, { metalness: 0.6, roughness: 0.3 }), whipMat = mat(0x5a2a14);
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  const mkLeg = (x) => pivot(x, 0.86, 0,
    B(0.18, 0.3, 0.2, skin, 0, -0.15, 0),
    B(0.22, 0.56, 0.24, black, 0, -0.56, 0), // thigh-high boot
    B(0.2, 0.06, 0.32, black, 0, -0.84, 0.05),
    B(0.24, 0.05, 0.26, gold, 0, -0.32, 0));
  const legL = mkLeg(-0.12), legR = mkLeg(0.12);
  body.add(legL, legR);
  // skirt (open cone) with fur hem
  const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.48, 0.5, 10, 1, true), red); skirt.position.y = 0.92; skirt.castShadow = true;
  skirt.material = mat(0xc4101a, { side: THREE.DoubleSide });
  const hem = new THREE.Mesh(new THREE.TorusGeometry(0.47, 0.05, 5, 14), fur); hem.rotation.x = Math.PI / 2; hem.position.y = 0.68;
  body.add(skirt, hem);
  body.add(B(0.44, 0.42, 0.28, red, 0, 1.3, 0)); // bodice
  body.add(B(0.46, 0.12, 0.3, black, 0, 1.13, 0)); // corset belt
  body.add(B(0.1, 0.08, 0.02, gold, 0, 1.13, 0.16));
  body.add(B(0.48, 0.07, 0.32, fur, 0, 1.52, 0)); // fur neckline
  body.add(B(0.4, 0.14, 0.28, skin, 0, 1.6, 0));
  const mkArm = (x) => pivot(x, 1.55, 0,
    B(0.13, 0.32, 0.14, skin, 0, -0.16, 0),
    B(0.18, 0.07, 0.18, fur, 0, -0.33, 0),
    B(0.14, 0.3, 0.15, black, 0, -0.5, 0)); // gloves
  const armL = mkArm(-0.3), armR = mkArm(0.3);
  body.add(armL, armR);
  // whip: segmented, hangs from right hand
  const whip = new THREE.Group(); whip.position.set(0, -0.65, 0.05); armR.add(whip);
  whip.add(B(0.05, 0.25, 0.05, whipMat, 0, -0.05, 0));
  const tails = [];
  for (let i = 0; i < 5; i++) { const t = B(0.025, 0.55, 0.025, whipMat, (i - 2) * 0.03, -0.45, 0.02 * (i - 2)); t.rotation.z = (i - 2) * 0.08; whip.add(t); tails.push(t); }
  const head = new THREE.Group(); head.position.set(0, 1.78, 0); body.add(head);
  head.add(B(0.3, 0.34, 0.3, skin, 0, 0.06, 0));
  head.add(B(0.07, 0.04, 0.02, mat(0x2a60a0), -0.07, 0.1, 0.16));
  head.add(B(0.07, 0.04, 0.02, mat(0x2a60a0), 0.07, 0.1, 0.16));
  head.add(B(0.1, 0.04, 0.02, mat(0xa01028), 0, -0.04, 0.16)); // lips
  head.add(B(0.42, 0.7, 0.2, hair, 0, -0.12, -0.14)); // big hair
  head.add(B(0.1, 0.62, 0.3, hair, -0.2, -0.1, 0.02));
  head.add(B(0.1, 0.62, 0.3, hair, 0.2, -0.1, 0.02));
  head.add(B(0.36, 0.1, 0.34, hair, 0, 0.24, 0));
  const hat = santaHat(0.22); hat.position.set(0, 0.3, 0); head.add(hat);
  return { root, body, legL, legR, armL, armR, head, whip, name: 'Kandy Pain', speed: 4.9, lines: KANDY_LINES };
}

export function animateHero(h, t, moving, dt) {
  h.phase = (h.phase || 0) + (moving ? dt * 11 : 0);
  const s = moving ? Math.sin(h.phase) : 0;
  const k = 1 - Math.exp(-dt * 12);
  const lerp = (o, v) => o + (v - o) * k;
  h.legL.rotation.x = lerp(h.legL.rotation.x, s * 0.7);
  h.legR.rotation.x = lerp(h.legR.rotation.x, -s * 0.7);
  h.armL.rotation.x = lerp(h.armL.rotation.x, -s * 0.6);
  h.armR.rotation.x = lerp(h.armR.rotation.x, s * 0.6 + (h.whip ? 0 : 0));
  h.body.position.y = moving ? Math.abs(Math.cos(h.phase)) * 0.07 : Math.sin(t * 2) * 0.01;
  h.head.rotation.y = moving ? 0 : Math.sin(t * 0.7) * 0.25; // idle head-turn of shame
  if (h.whip) h.whip.rotation.x = moving ? Math.sin(h.phase * 0.5) * 0.4 + 0.3 : Math.sin(t * 1.5) * 0.08;
}

const SINGER_LINES = {
  enter: ['Smells like regret in here.', "Where's the glögg?", 'Merry fucking Christmas.', 'Ho... ho... HOLY FUCK.'],
  idle: ['I should not have had the ninth glögg.', "Mom's gonna kill me.", "This vest doesn't close. It never did.", 'Fa la la la fuck.'],
};
const KANDY_LINES = {
  enter: ['Who wants a present?', 'Kneel.', 'Someone in here has been naughty.', 'Ho. Ho. Ho. Fuck.'],
  idle: ['These boots were made for kicking elves.', "I didn't come here to stand around.", 'I check your browser history.', 'Somebody hold my whip.'],
};
