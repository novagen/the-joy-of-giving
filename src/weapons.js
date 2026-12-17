import * as THREE from 'three';
import { canvasTex } from './engine/textures.js';

// Melee weapons. Every model is built in code, in metres, with the grip (the centre of the fist)
// at the origin and the weapon pointing along +Z: that is "forward" for the hero's right fist in
// the bind pose, the same way Kandy's whip handle sits. Flat weapons keep their faces on ±X.
// model.userData.tip is an Object3D at the business end (for swing trails and hit sparks).

export const RARITY = {
  common: { label: 'Common', color: '#e8e0d0', hex: 0xe8e0d0 },
  magic: { label: 'Magic', color: '#7aa0ff', hex: 0x6a90ff },
  rare: { label: 'Rare', color: '#ffe04a', hex: 0xffd030 },
  unique: { label: 'Unique', color: '#ff8a2a', hex: 0xff7a1a },
};

// dmg/reach/arc are for the monsters that do not exist yet. speed scales the swing animation.
// clips: attack animations, played in turn. fx: what flies off on impact.
export const WEAPONS = {
  fists: {
    name: 'Knuckle Sandwich', rarity: 'common', dmg: [2, 4], speed: 1.45, reach: 1.1, arc: 70, clips: ['Punch_Jab', 'Punch_Cross'], fx: 'blood',
    desc: '"Checked it twice, now meet my fist."', hero: 'max',
  },
  whip: {
    name: "Cat-o'-Nine-Tails", rarity: 'rare', dmg: [3, 6], speed: 1.25, reach: 2.0, arc: 80, clips: ['Sword_Attack'], fx: 'glitter',
    desc: 'Only has five tails. Nobody has ever complained.', hero: 'kandy',
  },
  cane: {
    name: 'Candy Cane Shiv', rarity: 'common', dmg: [3, 5], speed: 1.6, reach: 1.4, arc: 60, clips: ['Sword_Attack', 'Punch_Jab'], fx: 'candy',
    desc: 'Sharpened on the curb. Peppermint-fresh stab wounds.',
  },
  bottle: {
    name: 'Broken Glögg Bottle', rarity: 'magic', dmg: [4, 7], speed: 1.4, reach: 1.35, arc: 70, clips: ['Sword_Attack'], fx: 'glogg',
    desc: 'Still half full. The other half is on the carpet.',
  },
  pan: {
    name: "Mom's Cast-Iron Pan", rarity: 'magic', dmg: [7, 11], speed: 1.0, reach: 1.6, arc: 90, clips: ['Sword_Attack'], fx: 'sparks', heavy: true,
    desc: 'Forty years of seasoning. One egg, permanently attached.',
  },
  gingerclub: {
    name: 'The Gingerdread Man', rarity: 'rare', dmg: [6, 10], speed: 1.1, reach: 1.7, arc: 90, clips: ['Sword_Attack'], fx: 'crumbs', heavy: true,
    desc: 'Baked in 1987. Harder than your dad\'s heart.',
  },
  salesign: {
    name: '50% Off Your Face', rarity: 'magic', dmg: [5, 9], speed: 1.15, reach: 1.9, arc: 100, clips: ['Sword_Attack'], fx: 'confetti',
    desc: 'Limited time offer. While teeth last.',
  },
  paddle: {
    name: 'The Naughty Paddle', rarity: 'rare', dmg: [5, 8], speed: 1.35, reach: 1.45, arc: 80, clips: ['Sword_Attack'], fx: 'glitter',
    desc: "Property of Mrs Claus. Leaves the word NAUGHTY on whatever it hits.",
  },
  flail: {
    name: 'Fairy Light Flail', rarity: 'rare', dmg: [6, 12], speed: 1.05, reach: 2.0, arc: 110, clips: ['Sword_Attack'], fx: 'sparks', heavy: true,
    desc: "Found under the floor. One bulb out, so none of them work. Except when they hit you.",
  },
  zimmer: {
    name: "Nana's Zimmer Frame", rarity: 'unique', dmg: [10, 16], speed: 0.8, reach: 1.9, arc: 120, clips: ['Sword_Attack'], fx: 'sparks', heavy: true,
    desc: 'She doesn\'t need it. She never needed it. She just likes the sound it makes.',
  },
  reindeer: {
    name: 'Frozen Reindeer Leg', rarity: 'rare', dmg: [7, 12], speed: 1.0, reach: 1.75, arc: 90, clips: ['Sword_Attack'], fx: 'ice', heavy: true,
    desc: "Comet won't be needing it. \"I put his reindeer through the gate.\"",
  },
  flyingv: {
    name: 'The Blasphemer', rarity: 'unique', dmg: [9, 15], speed: 0.95, reach: 2.0, arc: 110, clips: ['Sword_Attack'], fx: 'hellfire', heavy: true,
    desc: 'Inverted-cross Flying V. Tuned to drop C. Played exclusively on skulls.',
  },
};

// ---------- small geometry helpers ----------
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, flatShading: true, ...o });
const mesh = (geo, m, g) => { const x = new THREE.Mesh(geo, m); x.castShadow = true; g?.add(x); return x; };
// cylinder (or cone, r1 = 0) along +Z from z0 to z1
function rod(r0, r1, z0, z1, m, g, seg = 8) {
  const geo = new THREE.CylinderGeometry(r1, r0, z1 - z0, seg); geo.rotateX(Math.PI / 2); geo.translate(0, 0, (z0 + z1) / 2);
  return mesh(geo, m, g);
}
function ball(r, m, g, x = 0, y = 0, z = 0, seg = 8) { const b = mesh(new THREE.SphereGeometry(r, seg, Math.max(4, seg - 2)), m, g); b.position.set(x, y, z); return b; }
function tip(g, z, x = 0, y = 0) { const t = new THREE.Object3D(); t.position.set(x, y, z); t.name = 'tip'; g.add(t); g.userData.tip = t; return t; }
// a 2D shape drawn with length along shape-x and width along shape-y becomes a slab along +Z with faces on ±X
function slab(shape, depth, m, g, bevel = 0.006) {
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 1, curveSegments: 10 });
  geo.translate(0, 0, -depth / 2); geo.rotateY(-Math.PI / 2);
  return mesh(geo, m, g);
}

const texCache = {};
const once = (k, f) => texCache[k] || (texCache[k] = f());
const stripeTex = () => once('stripe', () => canvasTex(64, 256, (g, w, h) => {
  g.fillStyle = '#fff4ee'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#d0101a';
  for (let y = -h; y < h * 2; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y + 40); g.lineTo(w, y + 64); g.lineTo(0, y + 24); g.fill(); }
}, { repeat: [1, 3] }));
const labelTex = (text, bg, fg, { w = 256, h = 128, font = 'Impact, "Arial Black", sans-serif', rot = 0, border = null } = {}) => once('lbl' + text + bg + rot, () => {
  const t = canvasTex(w, h, (g) => {
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    if (border) { g.strokeStyle = border; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12); }
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    const lines = text.split('\n'); let fs = h / (lines.length * 1.15);
    g.font = `900 ${fs}px ${font}`;
    const mw = Math.max(...lines.map((l) => g.measureText(l).width)); if (mw > w * 0.88) { fs *= (w * 0.88) / mw; g.font = `900 ${fs}px ${font}`; }
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * fs * 1.08));
  });
  if (rot) { t.center.set(0.5, 0.5); t.rotation = rot; }
  return t;
});

// ---------- the models ----------
const BUILD = {
  cane(g) {
    const tape = std(0x8a8a86, { roughness: 0.9 });
    const candy = std(0xffffff, { map: stripeTex(), roughness: 0.35, flatShading: false });
    rod(0.022, 0.022, -0.1, 0.56, candy, g, 10);
    rod(0.027, 0.027, -0.07, 0.075, tape, g);
    const hook = mesh(new THREE.TorusGeometry(0.065, 0.022, 8, 14, Math.PI), candy, g); // the crook, as a pommel
    hook.rotation.set(0, Math.PI / 2, 0); hook.position.set(0, 0.065, -0.1);
    rod(0.022, 0.001, 0.56, 0.7, std(0xfff4ee, { roughness: 0.25 }), g); // filed to a point
    tip(g, 0.7);
  },
  bottle(g) {
    const glass = std(0x1d5a25, { roughness: 0.12, metalness: 0.2, transparent: true, opacity: 0.82, flatShading: false });
    rod(0.019, 0.019, -0.09, 0.09, glass, g, 10);
    rod(0.019, 0.05, 0.09, 0.17, glass, g, 10);
    rod(0.05, 0.05, 0.17, 0.36, glass, g, 10);
    rod(0.0505, 0.0505, 0.2, 0.3, std(0xffffff, { map: labelTex('GLÖGG\n40%', '#7a0010', '#ffd890', { rot: Math.PI / 2 }), flatShading: false }), g, 14);
    rod(0.024, 0.022, -0.1, -0.08, std(0xa01010, { roughness: 0.4 }), g); // wax seal
    for (let i = 0; i < 7; i++) { // jagged broken end
      const a = (i / 7) * Math.PI * 2, h = 0.04 + ((i * 37) % 5) * 0.014;
      const s = mesh(new THREE.ConeGeometry(0.018, h, 3), glass, g); s.rotation.x = Math.PI / 2; s.position.set(Math.cos(a) * 0.042, Math.sin(a) * 0.042, 0.36 + h / 2);
    }
    const glogg = std(0x5a0008, { roughness: 0.1, emissive: 0x200000 });
    rod(0.045, 0.045, 0.2, 0.355, glogg, g, 10); // the glögg inside
    for (let i = 0; i < 3; i++) ball(0.012 - i * 0.002, glogg, g, 0.01 * i, -0.045 - i * 0.025, 0.33 - i * 0.01, 6);
    tip(g, 0.42);
  },
  pan(g) {
    const iron = std(0x232325, { metalness: 0.6, roughness: 0.45 });
    rod(0.018, 0.022, -0.11, 0.24, iron, g, 6);
    ball(0.024, iron, g, 0, 0, -0.11, 6); // handle end with a hanging hole... ish
    const pan = mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.05, 18), iron, g); pan.rotation.z = Math.PI / 2; pan.position.set(0, 0, 0.4);
    const rim = mesh(new THREE.TorusGeometry(0.168, 0.012, 6, 18), iron, g); rim.rotation.y = Math.PI / 2; rim.position.set(0.026, 0, 0.4);
    // the egg. It has been there since 1993.
    const white = mesh(new THREE.CylinderGeometry(0.08, 0.085, 0.01, 12), std(0xf4f0e2, { roughness: 0.5 }), g); white.rotation.z = Math.PI / 2; white.position.set(-0.028, 0.02, 0.38); white.scale.set(1, 1, 1.25);
    ball(0.032, std(0xffb410, { roughness: 0.3, emissive: 0x301800 }), g, -0.034, 0.025, 0.36).scale.set(0.5, 1, 1);
    tip(g, 0.56);
  },
  gingerclub(g) {
    const cookie = std(0xa5622a, { roughness: 0.9 });
    const icing = std(0xfff6ec, { roughness: 0.4, emissive: 0x111111 });
    const cap = (r, len, x, z, rot) => { const c = mesh(new THREE.CapsuleGeometry(r, len, 4, 8), cookie, g); c.scale.set(0.42, 1, 1); c.position.set(0, x, z); c.rotation.x = rot; return c; };
    // held by the left foot; he points along +Z with his head at the far end
    cap(0.045, 0.16, 0.0, 0.08, Math.PI / 2 + 0.25); // left leg (the grip)
    cap(0.045, 0.16, -0.09, 0.08, Math.PI / 2 - 0.25); // right leg
    const body = mesh(new THREE.CapsuleGeometry(0.09, 0.14, 4, 10), cookie, g); body.scale.set(0.42, 1, 1); body.rotation.x = Math.PI / 2; body.position.set(0, -0.045, 0.27);
    cap(0.04, 0.2, -0.045, 0.33, 0); // arms, spread
    ball(0.11, cookie, g, 0, -0.045, 0.48, 12).scale.set(0.42, 1, 1);
    // face and buttons on both sides
    const evil = std(0xff1010, { emissive: 0xff0000, emissiveIntensity: 1.5 });
    for (const s of [1, -1]) {
      ball(0.016, evil, g, s * 0.045, -0.08, 0.5); ball(0.016, evil, g, s * 0.045, -0.01, 0.5);
      const smile = mesh(new THREE.TorusGeometry(0.04, 0.007, 4, 10, Math.PI), icing, g); smile.rotation.set(0, s * Math.PI / 2, 0); smile.position.set(s * 0.045, -0.045, 0.45);
      for (let i = 0; i < 3; i++) ball(0.013, icing, g, s * 0.037, -0.045, 0.22 + i * 0.05);
      for (const z of [0.0, 0.08]) { const sq = mesh(new THREE.TorusGeometry(0.03, 0.006, 4, 8, Math.PI), icing, g); sq.rotation.set(Math.PI / 2, s * Math.PI / 2, 0); sq.position.set(s * 0.02, -0.09, z + 0.06); }
    }
    // a bite out of his head
    ball(0.045, std(0x6a3510, { roughness: 1 }), g, 0, 0.04, 0.56).scale.set(0.5, 1, 1);
    tip(g, 0.6, 0, -0.045);
  },
  salesign(g) {
    const wood = std(0x8a6a40, { roughness: 0.9 });
    rod(0.02, 0.02, -0.15, 0.62, wood, g, 6);
    const face = std(0xffffff, { map: labelTex('50% OFF\nYOUR FACE', '#fff04a', '#d00010', { w: 256, h: 192, rot: Math.PI / 2, border: '#d00010' }) });
    const edge = std(0xd8c840);
    const board = mesh(new THREE.BoxGeometry(0.02, 0.46, 0.34), [face, face, edge, edge, edge, edge], g); board.position.z = 0.75;
    // tape and a staple-gunned price tag
    const tag = mesh(new THREE.BoxGeometry(0.024, 0.08, 0.05), std(0xffffff), g); tag.position.set(0, 0.19, 0.6); tag.rotation.x = 0.4;
    tip(g, 0.92);
  },
  paddle(g) {
    const leather = std(0x16080c, { roughness: 0.35, metalness: 0.1 });
    rod(0.021, 0.024, -0.1, 0.13, std(0xd01870, { roughness: 0.5 }), g, 8);
    const loop = mesh(new THREE.TorusGeometry(0.04, 0.006, 4, 12), leather, g); loop.rotation.y = Math.PI / 2; loop.position.z = -0.14;
    const face = std(0xffffff, { map: labelTex('NAUGHTY', '#16080c', '#ff3aa0', { rot: Math.PI / 2 }), roughness: 0.35 });
    const blade = mesh(new THREE.BoxGeometry(0.028, 0.17, 0.36), [face, face, leather, leather, leather, leather], g); blade.position.z = 0.31;
    const stud = std(0xd8d8e0, { metalness: 0.9, roughness: 0.2 });
    for (const s of [1, -1]) for (let i = 0; i < 4; i++) for (const y of [-0.062, 0.062]) {
      const c = mesh(new THREE.ConeGeometry(0.009, 0.02, 5), stud, g); c.rotation.z = -s * Math.PI / 2; c.position.set(s * 0.022, y, 0.17 + i * 0.09);
    }
    tip(g, 0.49);
  },
  flail(g) {
    const tinsel = std(0x1a6a2a, { roughness: 0.3, metalness: 0.5 });
    rod(0.02, 0.024, -0.1, 0.2, tinsel, g, 8);
    ball(0.03, std(0xd9a441, { metalness: 0.8, roughness: 0.3 }), g, 0, 0, -0.11);
    // the chain: a string of fairy lights, simulated once it's in a fist (see makeChain)
    const cord = std(0x0c2a10, { roughness: 0.6 });
    const bulbCols = [0xff2020, 0x20ff40, 0x3060ff, 0xffd020, 0xff40ff];
    const links = [];
    const N = 12, STEP = 0.04;
    for (let i = 0; i < N; i++) {
      const bulb = i % 2 === 1;
      const m = bulb ? new THREE.Mesh(new THREE.SphereGeometry(0.017, 6, 4), new THREE.MeshStandardMaterial({ color: 0x000000, emissive: bulbCols[(i >> 1) % 5], emissiveIntensity: 2.2 }))
        : new THREE.Mesh(new THREE.SphereGeometry(0.009, 5, 3), cord);
      if (bulb) m.scale.set(0.8, 0.8, 1.3);
      m.position.set(0, 0, 0.2 + (i + 1) * STEP); g.add(m); links.push(m);
    }
    // the bauble with spikes
    const head = new THREE.Group(); head.position.set(0, 0, 0.2 + (N + 1) * STEP + 0.05); g.add(head);
    ball(0.075, std(0xb00010, { metalness: 0.7, roughness: 0.2, flatShading: false }), head, 0, 0, 0, 14);
    const spike = std(0xe0e0e8, { metalness: 0.9, roughness: 0.25 });
    const dirs = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0.7, 0.7, 0], [-0.7, 0.7, 0], [0.7, -0.7, 0], [-0.7, -0.7, 0], [0, 0.7, 0.7], [0, -0.7, 0.7], [0.7, 0, 0.7], [-0.7, 0, 0.7]];
    for (const d of dirs) {
      const v = new THREE.Vector3(...d).normalize();
      const c = mesh(new THREE.ConeGeometry(0.018, 0.07, 5), spike, head); c.position.copy(v).multiplyScalar(0.085); c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v);
    }
    const capM = mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.03, 8), std(0xd9a441, { metalness: 0.8 }), head); capM.rotation.x = Math.PI / 2; capM.position.z = -0.075;
    links.push(head);
    g.userData.chain = { links, step: STEP, start: 0.2 };
    tip(head, 0); g.userData.tip = head.children.find((c) => c.name === 'tip');
  },
  zimmer(g) {
    const alu = std(0xc8ccd2, { metalness: 0.8, roughness: 0.3, flatShading: false });
    const grip = std(0x303030, { roughness: 0.8 });
    const ball2 = std(0xc8e830, { roughness: 0.9 });
    // held by the right-hand rail; the frame hangs out to the side (-X) and down (-Y)
    const W = 0.5, D = 0.44, H = 0.78;
    for (const x of [0, -W]) {
      rod(0.016, 0.016, -0.08, D - 0.08, alu, g, 8).position.x = x;
      if (x === 0) rod(0.022, 0.022, -0.07, 0.09, grip, g, 8);
      for (const z of [-0.08, D - 0.08]) {
        const leg = mesh(new THREE.CylinderGeometry(0.014, 0.014, H, 8), alu, g); leg.position.set(x, -H / 2, z);
        ball(0.033, ball2, g, x, -H, z, 8); // tennis balls
      }
    }
    for (const y of [0, -0.4]) { const bar = mesh(new THREE.CylinderGeometry(0.014, 0.014, W, 8), alu, g); bar.rotation.z = Math.PI / 2; bar.position.set(-W / 2, y, D - 0.08); }
    tip(g, D - 0.08, -W / 2, -H);
  },
  reindeer(g) {
    const fur = std(0x6a4224, { roughness: 1 });
    const frost = std(0xd8f0ff, { roughness: 0.15, transparent: true, opacity: 0.45, emissive: 0x203040 });
    rod(0.055, 0.04, -0.09, 0.3, fur, g, 8);
    ball(0.042, fur, g, 0, 0, 0.3, 8);
    rod(0.03, 0.022, 0.3, 0.62, fur, g, 8);
    rod(0.025, 0.04, 0.62, 0.72, std(0x141010, { roughness: 0.5 }), g, 6); // hoof
    const split = mesh(new THREE.BoxGeometry(0.006, 0.09, 0.05), std(0x050505), g); split.position.z = 0.7;
    rod(0.06, 0.045, -0.06, 0.66, frost, g, 7); // ice crust
    // stump: frozen meat and a bone
    const meat = mesh(new THREE.CircleGeometry(0.056, 10), std(0xa01020, { roughness: 0.3, emissive: 0x200000 }), g); meat.rotation.y = Math.PI; meat.position.z = -0.091;
    rod(0.014, 0.016, -0.13, -0.08, std(0xf0ead8), g, 6);
    ball(0.018, std(0xf0ead8), g, 0, 0, -0.13, 6);
    for (let i = 0; i < 5; i++) { // icicles
      const c = mesh(new THREE.ConeGeometry(0.01, 0.05 + (i % 3) * 0.02, 4), frost, g); c.rotation.x = Math.PI; c.position.set(((i * 13) % 5 - 2) * 0.01, -0.05, 0.05 + i * 0.11);
    }
    tip(g, 0.73);
  },
  flyingv(g) {
    const black = std(0x0c0c10, { roughness: 0.15, metalness: 0.3 });
    const white = std(0xf4f0e8, { roughness: 0.3 });
    const chrome = std(0xdadce6, { metalness: 0.9, roughness: 0.15 });
    // headstock behind the fist, neck forward, the V at the far end
    const head = new THREE.Shape(); head.moveTo(-0.2, -0.02); head.lineTo(-0.06, -0.025); head.lineTo(-0.06, 0.025); head.lineTo(-0.2, 0.04); head.lineTo(-0.23, 0.0); head.closePath();
    slab(head, 0.02, black, g, 0.003);
    const neck = mesh(new THREE.BoxGeometry(0.02, 0.05, 0.5), std(0x2a1408, { roughness: 0.6 }), g); neck.position.z = 0.19;
    const v = new THREE.Shape();
    v.moveTo(0.4, -0.035); v.lineTo(0.84, -0.25); v.lineTo(0.92, -0.18); v.lineTo(0.6, 0.0); v.lineTo(0.92, 0.18); v.lineTo(0.84, 0.25); v.lineTo(0.4, 0.035); v.closePath();
    slab(v, 0.045, black, g, 0.008);
    for (const s of [1, -1]) { // inverted cross inlay, both sides
      const a = mesh(new THREE.BoxGeometry(0.004, 0.018, 0.2), white, g); a.position.set(s * 0.03, 0, 0.5);
      const b = mesh(new THREE.BoxGeometry(0.004, 0.11, 0.018), white, g); b.position.set(s * 0.03, 0, 0.55);
      const p = mesh(new THREE.BoxGeometry(0.006, 0.06, 0.025), chrome, g); p.position.set(s * 0.028, 0, 0.42); // pickup
    }
    for (let i = 0; i < 6; i++) { const t = mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.02, 5), chrome, g); t.rotation.z = Math.PI / 2; t.position.set(0.016, -0.015 + (i % 3) * 0.015, -0.18 + Math.floor(i / 3) * 0.08); }
    for (let i = 0; i < 6; i++) { const s = mesh(new THREE.BoxGeometry(0.002, 0.002, 0.82), chrome, g); s.castShadow = false; s.position.set(0.012, -0.018 + i * 0.0072, 0.24); }
    tip(g, 0.9);
  },
  // Kandy's whip is part of her model; this one is only for the inventory icon
  whip(g) {
    rod(0.016, 0.019, -0.12, 0.12, std(0x4a2412), g);
    ball(0.024, std(0xd9a441, { metalness: 0.7, roughness: 0.3 }), g, 0, 0, -0.12);
    const lash = std(0x5a2a14);
    for (let i = 0; i < 5; i++) {
      const pts = []; for (let k = 0; k <= 8; k++) pts.push(new THREE.Vector3((i - 2) * 0.012 * k, -0.02 * k * k * 0.3 - 0.0, 0.12 + k * 0.07));
      mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 16, 0.007, 4), lash, g);
    }
    tip(g, 0.6);
  },
};

export function buildWeapon(id) {
  const g = new THREE.Group(); g.name = 'weapon:' + id;
  BUILD[id]?.(g);
  return g;
}

// ---------- the fairy light flail: a little verlet chain once it's in a fist ----------
export function makeChain(model) {
  const c = model.userData.chain;
  if (!c) return null;
  const pts = c.links.map(() => new THREE.Vector3()), prev = c.links.map(() => new THREE.Vector3());
  const anchor = new THREE.Vector3(), inv = new THREE.Matrix4(), tmp = new THREE.Vector3(), d = new THREE.Vector3();
  let init = false;
  const g = new THREE.Vector3(0, -9.8, 0);
  return (dt) => {
    model.updateWorldMatrix(true, false);
    const s = new THREE.Vector3().setFromMatrixScale(model.matrixWorld).x;
    anchor.set(0, 0, c.start).applyMatrix4(model.matrixWorld);
    const len = c.step * s;
    if (!init) { c.links.forEach((l, i) => { pts[i].copy(l.position).applyMatrix4(model.matrixWorld); prev[i].copy(pts[i]); }); init = true; }
    const step = Math.min(dt, 1 / 30);
    for (let i = 0; i < pts.length; i++) {
      const p = pts[i], v = d.subVectors(p, prev[i]).multiplyScalar(0.97);
      prev[i].copy(p); p.add(v).addScaledVector(g, step * step);
      if (p.y < 0.05) p.y = 0.05;
    }
    for (let k = 0; k < 5; k++) {
      for (let i = 0; i < pts.length; i++) {
        const a = i === 0 ? anchor : pts[i - 1], b = pts[i];
        const want = i === pts.length - 1 ? len * 2.2 : len;
        d.subVectors(b, a); const l = d.length() || 1e-6; const corr = (l - want) / l;
        if (i === 0) b.addScaledVector(d, -corr); else { a.addScaledVector(d, corr * 0.5); b.addScaledVector(d, -corr * 0.5); }
      }
    }
    inv.copy(model.matrixWorld).invert();
    c.links.forEach((l, i) => {
      l.position.copy(pts[i]).applyMatrix4(inv);
      // links are spheres, except the bauble: point it along the chain
      const prevP = i === 0 ? tmp.set(0, 0, c.start) : c.links[i - 1].position;
      if (i === c.links.length - 1) { d.subVectors(l.position, prevP).normalize(); l.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), d); }
    });
  };
}

// ---------- swing trail ----------
export class Trail {
  constructor(color = 0xffffff, n = 14) {
    this.n = n; this.pts = [];
    this.geo = new THREE.BufferGeometry();
    this.pos = new Float32Array(n * 2 * 3); this.alpha = new Float32Array(n * 2);
    this.geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    this.geo.setAttribute('alpha', new THREE.BufferAttribute(this.alpha, 1));
    const idx = []; for (let i = 0; i < n - 1; i++) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    this.geo.setIndex(idx);
    this.mat = new THREE.ShaderMaterial({
      uniforms: { color: { value: new THREE.Color(color) } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute float alpha; varying float vA; void main(){ vA = alpha; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 color; varying float vA; void main(){ gl_FragColor = vec4(color * vA, vA); }',
    });
    this.mesh = new THREE.Mesh(this.geo, this.mat); this.mesh.frustumCulled = false; this.mesh.renderOrder = 5;
    this.on = false;
  }
  push(base, tipP) { this.pts.unshift([base.clone(), tipP.clone()]); if (this.pts.length > this.n) this.pts.pop(); }
  update(dt) {
    if (!this.on && this.pts.length) this.pts.pop();
    const k = this.pts.length;
    for (let i = 0; i < this.n; i++) {
      const p = this.pts[Math.min(i, k - 1)];
      const a = i < k ? (1 - i / this.n) * 0.75 : 0;
      for (let j = 0; j < 2; j++) {
        const v = p ? p[j] : null, o = (i * 2 + j) * 3;
        if (v) { this.pos[o] = v.x; this.pos[o + 1] = v.y; this.pos[o + 2] = v.z; }
        this.alpha[i * 2 + j] = j ? a : a * 0.15;
      }
    }
    this.geo.attributes.position.needsUpdate = true; this.geo.attributes.alpha.needsUpdate = true;
    this.mesh.visible = k > 1;
  }
}

// ---------- impact particles ----------
const FX = {
  blood: [0xa00010, 0x700008, 0xd01020],
  glogg: [0x6a0010, 0x9a1020, 0xffb060],
  candy: [0xff1020, 0xffffff, 0xff1020],
  sparks: [0xffd060, 0xffa020, 0xffffff],
  crumbs: [0xa5622a, 0x7a4418, 0xfff6ec],
  confetti: [0xff2050, 0x30e060, 0x3070ff, 0xffe030],
  glitter: [0xff40c0, 0xffd0f0, 0xd0a0ff],
  ice: [0xd8f4ff, 0xa0d8ff, 0xffffff],
  hellfire: [0xff3000, 0xff8000, 0xffe040],
};
export class Sparks {
  constructor() {
    this.group = new THREE.Group(); this.list = [];
    this.geo = new THREE.TetrahedronGeometry(0.05);
    this.mats = {};
  }
  burst(at, kind = 'blood', n = 18, dir = null) {
    const cols = FX[kind] || FX.blood;
    for (let i = 0; i < n; i++) {
      const c = cols[i % cols.length];
      const m = this.mats[c] || (this.mats[c] = new THREE.MeshBasicMaterial({ color: c, transparent: true }));
      const p = new THREE.Mesh(this.geo, m.clone());
      p.position.copy(at);
      const v = new THREE.Vector3(Math.random() - 0.5, Math.random() * 0.9 + 0.2, Math.random() - 0.5).normalize().multiplyScalar(2 + Math.random() * 3.5);
      if (dir) v.addScaledVector(dir, 2.5);
      p.userData = { v, life: 0.5 + Math.random() * 0.5, spin: new THREE.Vector3(Math.random() * 9, Math.random() * 9, 0) };
      p.scale.setScalar(0.6 + Math.random() * 0.9);
      this.group.add(p); this.list.push(p);
    }
  }
  update(dt) {
    for (let i = this.list.length - 1; i >= 0; i--) {
      const p = this.list[i], u = p.userData;
      u.life -= dt;
      if (u.life <= 0) { p.removeFromParent(); p.material.dispose(); this.list.splice(i, 1); continue; }
      u.v.y -= 9 * dt; p.position.addScaledVector(u.v, dt);
      if (p.position.y < 0.03) { p.position.y = 0.03; u.v.multiplyScalar(0.4); u.v.y = Math.abs(u.v.y) * 0.3; }
      p.rotation.x += u.spin.x * dt; p.rotation.y += u.spin.y * dt;
      p.material.opacity = Math.min(1, u.life * 3);
    }
  }
}

// ---------- pickups lying around the world ----------
// A floating, slowly spinning weapon above a glowing ring, with a beam of light in its rarity colour.
export function makePickup(id) {
  const w = WEAPONS[id], col = RARITY[w.rarity].hex;
  const g = new THREE.Group(); g.name = 'pickup:' + id;
  const spin = new THREE.Group(); g.add(spin);
  const model = buildWeapon(id);
  // lay it flat-ish, faces up, centred on its length
  const box = new THREE.Box3().setFromObject(model); const c = box.getCenter(new THREE.Vector3());
  model.position.set(-c.x, -c.y, -c.z);
  const tilt = new THREE.Group(); tilt.rotation.set(0, 0, Math.PI / 2); tilt.rotation.x = -0.35; tilt.add(model);
  tilt.scale.setScalar(1.6); spin.add(tilt);
  spin.position.y = 0.75;
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.35, 0.5, 24), new THREE.MeshBasicMaterial({ color: col, transparent: true, opacity: 0.6, depthWrite: false }));
  ring.rotation.x = -Math.PI / 2; ring.position.y = 0.03; g.add(ring);
  const beamGeo = new THREE.CylinderGeometry(0.28, 0.42, 4, 16, 1, true); beamGeo.translate(0, 2, 0);
  const beam = new THREE.Mesh(beamGeo, new THREE.ShaderMaterial({
    uniforms: { color: { value: new THREE.Color(col) }, t: { value: 0 } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
    vertexShader: 'varying float vY; void main(){ vY = position.y / 4.0; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 color; uniform float t; varying float vY; void main(){ float a = (1.0 - vY) * (0.4 + 0.12 * sin(t * 3.0 + vY * 9.0)); gl_FragColor = vec4(color * a, a); }',
  }));
  g.add(beam);
  const light = new THREE.PointLight(col, 3, 4, 1.5); light.position.y = 0.9; g.add(light);
  const ph = Math.random() * 6;
  g.userData = {
    id, model,
    update(dt, t) {
      spin.rotation.y += dt * 1.1;
      spin.position.y = 0.75 + Math.sin(t * 2 + ph) * 0.08;
      beam.material.uniforms.t.value = t;
      ring.material.opacity = 0.45 + 0.2 * Math.sin(t * 3 + ph);
    },
  };
  model.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return g;
}

// ---------- inventory icons, rendered from the same models ----------
const icons = {};
export function weaponIcon(renderer, id) {
  if (icons[id]) return icons[id];
  const S = 128;
  const c = document.createElement('canvas'); c.width = c.height = S;
  const g2 = c.getContext('2d');
  if (id === 'fists') {
    g2.font = `${S * 0.72}px serif`; g2.textAlign = 'center'; g2.textBaseline = 'middle'; g2.fillText('👊', S / 2, S * 0.55);
    return (icons[id] = c.toDataURL());
  }
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xfff0e0, 0x504040, 3));
  const key = new THREE.DirectionalLight(0xffffff, 3); key.position.set(3, 4, 2); scene.add(key);
  const rim = new THREE.DirectionalLight(0xffc0a0, 3); rim.position.set(-2, -1, 4); scene.add(rim);
  const model = buildWeapon(id);
  // long axis diagonal: grip bottom-left, business end top-right
  const pivot = new THREE.Group(); pivot.add(model); scene.add(pivot);
  pivot.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 0.7071, -0.7071));
  pivot.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(pivot); const ctr = box.getCenter(new THREE.Vector3()); const size = box.getSize(new THREE.Vector3());
  const r = Math.max(size.y, size.z) / 2 * 1.12;
  const cam = new THREE.OrthographicCamera(-r, r, r, -r, 0.01, 20);
  cam.position.set(ctr.x + 3, ctr.y, ctr.z); cam.lookAt(ctr);
  const rt = new THREE.WebGLRenderTarget(S, S, { samples: 4 });
  const old = renderer.getRenderTarget(), oldTM = renderer.toneMapping;
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
  const px = new Uint8Array(S * S * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, S, S, px);
  renderer.setRenderTarget(old); renderer.toneMapping = oldTM; renderer.setClearColor(0x000000, 1);
  rt.dispose();
  const img = g2.createImageData(S, S);
  for (let y = 0; y < S; y++) img.data.set(px.subarray((S - 1 - y) * S * 4, (S - y) * S * 4), y * S * 4); // flip
  // pale outline so dark iron and black lacquer still read on the dark slot
  const tmpC = document.createElement('canvas'); tmpC.width = tmpC.height = S; tmpC.getContext('2d').putImageData(img, 0, 0);
  g2.filter = 'drop-shadow(0 0 2px rgba(255,225,190,.95)) drop-shadow(0 0 5px rgba(255,120,60,.5))';
  g2.drawImage(tmpC, 0, 0);
  return (icons[id] = c.toDataURL());
}

// What the heroes say when they pick something up or equip it
export const PICKUP_LINES = {
  max: {
    any: ['Ooh. Violence.', 'This will do nicely.', "It's beginning to look a lot like assault."],
    bottle: ['Half full. I am an optimist.', 'Waste not, want not. *slurp*'],
    pan: ["Mom's gonna want this back. She can come and get it."],
    flyingv: ['MY BABY. Who put you in a church?!'],
    zimmer: ["Sorry Nana. You'll walk it off."],
    reindeer: ['Which one is this? Blitzen? Cupid? Dinner?'],
    gingerclub: ['Run, run, as fast as you can. Too late.'],
  },
  kandy: {
    any: ['Mine now.', "Oh, someone's getting a spanking.", 'Pretty. Pointy. Perfect.'],
    paddle: ['Finally, my old paddle. Mrs Claus, you thief.'],
    salesign: ['Everything must go. Starting with your teeth.'],
    cane: ['Minty fresh. Lick it first, then stab.'],
  },
};
