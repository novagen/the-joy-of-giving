import * as THREE from 'three';
import { Vector3 as V } from 'three';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { loadTemplate } from './enemies.js';
import { resolveCollision } from './engine/nav.js';

// Townsfolk. They wander the town, mutter at you, talk when clicked and complain when hit (nobody
// dies: they are not worth the XP). Models: the four survivors from Quaternius' Zombie Apocalypse
// Kit (CC0), baked by tools/enemies/bake.mjs as folk_*.glb, recoloured and dressed here.
// A zone lists its people in its def: npcs: [{ type, x, z, rotY?, stay? }], and where they like to
// walk: npcSpots: [[x, z], ...] (they pick one at random, walk there, hang about, pick another).

export const FOLK = { anims: { idle: 'Idle', walk: 'Walk', run: 'Run', hit: 'HitReact', attack: ['Punch'], death: 'Idle' }, gestures: ['Wave', 'Yes', 'No'] };

// atlas colours of the survivors' shared palette (sampled from the models)
const A = { skin: '#c09264', skinDark: '#7c4e26', hair: '#2a2929', jeans: '#225385', brown: '#4c3a21', tan: '#af6c1c', olive: '#4e694b',
  teal: '#466469', khaki: '#a58a3b', rust: '#923c12', mustard: '#9e731d', coat: '#5f4009', grey: '#504c43', dark: '#333333', light: '#b2b2b2' };
const GUN = ['Guitar']; // the guitar hangs on their back unless you are the busker

// Every type: model, h (metres, head included: the survivors are chibi-proportioned, so they need about the
// hero's height to read as grown-ups next to him and the 2.3-2.6 m doors), walk speed, remap/tint/props
// like enemyTypes.js, chat (muttered when you walk past), talk (said when clicked, in order), hit (when you
// hit them). shop: true opens the shop when you talk to them.
export const NPC_TYPES = {
  lasse: {
    name: 'Fat Lasse', title: 'Pawnbroker, fence, glögg dealer', model: 'folk_shaun', h: 2.05, walk: 0.8, girth: 1.3, shop: true, hide: GUN,
    remap: { [A.rust]: '#7a1010' },
    props: (g, k) => {
      const h = k.head();
      k.santaHat(h.top.clone().add(new V(0, -h.size.y * 0.14, 0)), h.size.x * 0.36, { color: 0x8a1010, tilt: 0.4 });
      cigarette(k, h);
      // a filthy apron over the belly
      const z = frontAt(g, k.H * 0.36), w = Math.min(widthAt(g, k.H * 0.3), 0.42);
      k.mesh(new THREE.PlaneGeometry(w * 0.85, k.H * 0.26), k.std(0xd8d0b8, { side: THREE.DoubleSide }), new V(0, k.H * 0.36, z + 0.015), /abdomen/i);
      k.mesh(new THREE.CircleGeometry(k.H * 0.035, 10), k.std(0x6a1018), new V(0.04, k.H * 0.4, z + 0.02), /abdomen/i); // glögg stain
    },
    chat: ['Buying junk. Selling worse junk.', 'Psst. You. Yes, you with the face.', 'Glögg. Ham. Weapons. No questions.'],
    talk: ["Welcome to Fat Lasse's. You break it, you bought it. You touch it, you bought it. You LOOK at it...",
      "We buy anything. Toenails, teeth, used tissues. I don't judge. I resell.",
      'Prices are fair. Fair for me.'],
    hit: ['OI! That is an assault surcharge.', 'Prices just went up, you prick.', 'Hit me again. I dare you. Ten percent per punch.', 'I have a baseball bat AND a lawyer.'],
  },
  rolf: {
    name: 'Drunk Uncle Rolf', title: 'Has been at the glögg stall since November', model: 'folk_matt', h: 2.0, walk: 0.7, hide: GUN, sway: 1,
    remap: { [A.skinDark]: '#d0907a', [A.tan]: '#7a1818' },
    props: (g, k) => {
      const h = k.head();
      k.santaHat(h.top.clone().add(new V(h.size.x * 0.15, -h.size.y * 0.1, 0)), h.size.x * 0.34, { tilt: -0.8 });
      k.ball(h.front.clone().add(new V(0, -h.size.y * 0.05, 0)), h.size.x * 0.12, 0xff2010, { glow: 0.8 }); // the nose
    },
    chat: ['Who moved the fucking ground?', "I'm not drunk, I'm festive.", 'Have you seen my car? Or my wife? Either.', '*hic* ...Hallelujah.', 'Merry Chrishmash, ya filthy animal.'],
    talk: ["Your mom's carpet? Hahaha. I puked on that carpet in '97. It's tradition.",
      'Listen. Listen to me. Never trust a man who sells lutfisk. It died twice for a reason.',
      'I used to be a reindeer. Then I took an elf to the knee. ...Or the groin. Something.',
      '*falls asleep standing up*'],
    hit: ['Ow! I felt that. Tomorrow, probably.', 'Hit me again, I can\'t feel my face anyway.', 'Thanks, I needed that. Where am I?'],
  },
  karen: {
    name: 'Karen From Number 9', title: 'Wants to speak to Santa\'s manager', model: 'folk_lis', h: 1.95, walk: 1.0, hide: GUN,
    remap: { [A.jeans]: '#c8a0b8', [A.rust]: '#e0d0e8' },
    props: (g, k) => {
      const h = k.head();
      // big sunglasses, even at night
      const z = frontAt(g, h.center.y - h.size.y * 0.12);
      for (const s of [-1, 1]) k.mesh(new THREE.CircleGeometry(h.size.x * 0.1, 12), k.std(0x080808, { roughness: 0.1, metalness: 0.5 }), new V(h.center.x + s * h.size.x * 0.17, h.center.y - h.size.y * 0.12, z + 0.012));
      k.mesh(new THREE.BoxGeometry(h.size.x * 0.16, 0.012, 0.01), k.std(0x080808), new V(h.center.x, h.center.y - h.size.y * 0.1, z + 0.012));
    },
    chat: ['I would like to speak to Santa\'s MANAGER.', 'Is that blood? On a WEEKDAY?', 'This town has really gone downhill.', 'I\'m calling the council. Again.'],
    talk: ['Excuse me. EXCUSE me. Your little friend with the whip is making noise. At 3 AM. On CHRISTMAS.',
      'The carolers stopped blinking on Tuesday and NOBODY has filed a complaint. Except me. Eleven times.',
      'Do you know who I am? I run the neighbourhood Facebook group. I can END you.'],
    hit: ['Did you just ASSAULT me?! I\'m filming this!', 'MY LAWYER WILL HEAR ABOUT THIS.', 'One star. ONE STAR.'],
  },
  busker: {
    name: 'Sad Busker', title: 'Knows four chords. Hates all of them', model: 'folk_sam', h: 2.0, walk: 0.9, stay: true, hide: GUN,
    remap: { [A.brown]: '#2a2a2a' },
    props: (g, k) => {
      // an acoustic guitar slung across the belly, older than he is
      const y = k.H * 0.38, z = frontAt(g, y), gt = new THREE.Group(), wood = k.std(0x8a4a1a), dark = k.std(0x2a1408);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.17, 0.08, 14), wood); body.rotation.x = Math.PI / 2; gt.add(body);
      const hole = new THREE.Mesh(new THREE.CircleGeometry(0.045, 10), dark); hole.position.z = 0.041; gt.add(hole);
      const neck = new THREE.Mesh(new THREE.BoxGeometry(0.045, 0.42, 0.03), dark); neck.position.set(0, 0.32, 0.01); gt.add(neck);
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.012, 4, 20, Math.PI), k.std(0x1a1a1a)); strap.position.set(0, 0.12, -0.12); gt.add(strap);
      gt.scale.setScalar(1.45); gt.position.set(-0.04, y, z + 0.07); gt.rotation.z = -1.05; k.attach(gt, /torso/i);
    },
    chat: ['♪ Last Christmas, I gave you my... herpes... ♪', '♪ I\'m dreaming of a white... lie ♪', 'Requests cost a glögg.', '♪ Jingle bells, my life smells ♪'],
    talk: ['I was in a band once. Gingerdread? Never heard of them? Yeah. Nobody has.',
      'I only know "Wonderwall". In four keys. All of them wrong.',
      'Tips go in the hat. The hat is on my head. Good luck.'],
    hit: ['Not the guitar! NOT THE GUITAR!', 'Every critic\'s a fucking comedian.', 'That\'s fair. I\'d hit me too.'],
  },
  pastor: {
    name: 'Pastor Ingvar', title: "St. Headbang's. Midnight mass(acre)", model: 'folk_shaun', h: 2.1, walk: 0.85, hide: GUN,
    remap: { [A.coat]: '#141414', [A.khaki]: '#1c1c1c', [A.rust]: '#202020', [A.mustard]: '#2a2a2a', [A.olive]: '#181818', [A.teal]: '#222222' },
    props: (g, k) => {
      const n = k.boneBox(/^neck$/i); const c = n.getCenter(new V());
      k.mesh(new THREE.BoxGeometry(n.getSize(new V()).x * 0.35, n.getSize(new V()).y * 0.35, 0.02), k.std(0xffffff), new V(c.x, c.y, n.max.z + 0.01), /neck/i); // dog collar
      const h = k.head();
      const cross = new THREE.Group(); const m = k.std(0xd9a441, { metalness: 0.8, roughness: 0.3 });
      const a = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.12, 0.015), m), b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.022, 0.015), m); b.position.y = -0.03; cross.add(a, b);
      cross.position.set(c.x, n.min.y - k.H * 0.08, n.max.z + 0.04); k.attach(cross, /torso|chest/i); void h; // upside down, obviously
    },
    chat: ['The Lord is my shepherd. The shepherd is drunk.', 'Midnight mass at 23:00. Bring a bucket.', 'Hail Sant... HAPPY holidays.', 'Confession is open. I need the material.'],
    talk: ['Something is moving in the crypt. I told the bishop. The bishop told me to stop drinking the communion wine. I did not.',
      'Bless you, child. That will be forty kronor.',
      'The choir went down to the crypt to practise. That was in October.'],
    hit: ['Forgive him Father, for he is a CUNT.', 'Violence! In front of the tree!', 'Smite! SMITE! ...why doesn\'t smite work?'],
  },
  nisse: {
    name: 'Nisse the Flasher', title: 'Dressed for the weather. Underneath, not so much', model: 'folk_matt', h: 2.0, walk: 1.0, hide: GUN,
    remap: { [A.skinDark]: '#8a6a3a', [A.tan]: '#9a7a4a', [A.brown]: '#6a5030', [A.olive]: '#7a6038' },
    props: (g, k) => { const h = k.head(); k.mesh(new THREE.CylinderGeometry(h.size.x * 0.55, h.size.x * 0.6, h.size.y * 0.25, 12), k.std(0x3a2a1a), h.top.clone().add(new V(0, -h.size.y * 0.05, 0))); },
    chat: ['Psst. Wanna see my chestnuts roasting?', 'Brr. Cold out. You\'d hardly notice. Anything.', 'Merry Christmas! *flaps coat*', 'I\'ve got a present for you. It\'s small.'],
    talk: ['*opens coat* ...TA-DAAA! ...Why are you not screaming? Everyone screams.',
      'It\'s minus twenty. Of course it looks like that. Shrinkage is a seasonal condition.',
      'Mrs Claus offered me a job. In the dungeon. Unpaid. I said yes.'],
    hit: ['Ow! Not the jingle bells!', 'Is that a yes? Is that a kinky yes?', 'Harder. No, wait. Ow.'],
  },
  elf: {
    name: 'Mall Elf on a Smoke Break', title: 'Union rules: fifteen minutes', model: 'folk_lis', h: 1.9, walk: 0.9, hide: GUN,
    remap: { [A.jeans]: '#1a6a2a', [A.rust]: '#c01818', [A.brown]: '#145a20' },
    props: (g, k) => {
      const h = k.head();
      k.santaHat(h.top.clone().add(new V(0, -h.size.y * 0.15, 0)), h.size.x * 0.34, { color: 0x1a7a2a, tilt: 0.5 });
      for (const s of [-1, 1]) k.mesh(new THREE.ConeGeometry(h.size.x * 0.08, h.size.x * 0.45, 6), k.std(0xd09a70), new V(h.center.x + s * h.size.x * 0.55, h.center.y + h.size.y * 0.1, h.center.z), /head/i, [0, 0, -s * 1.1]); // pointy ears
      cigarette(k, h);
    },
    chat: ['Twelve hours on Santa\'s lap duty. TWELVE.', 'Do NOT ask me where the bathroom is.', 'I\'m not on shift. I\'m not a fucking elf right now.', 'Mall Santa bites. Literally.'],
    talk: ['Mall Santa went back to his grotto after his break and came out... different. Hungry. Don\'t go in there.',
      'Kids sit on my lap and ask for things. I ask for death. Neither of us gets what we want.',
      'Wanna know a secret? The North Pole Annex is NOT a toy workshop. Safe word is "Rudolph".'],
    hit: ['I\'m filing a grievance with the elf union!', 'This is NOT in my job description!', 'Ow! I bruise like a banana!'],
  },
};
for (const [id, d] of Object.entries(NPC_TYPES)) d.id = id;

// the front (max z) and width of the body at height y, in the bind pose
function bodyBand(g, y, f) {
  let r = -Infinity; const v = new THREE.Vector3();
  g.traverse((o) => { if (!o.isSkinnedMesh) return; for (let i = 0; i < o.geometry.attributes.position.count; i++) { o.getVertexPosition(i, v); o.localToWorld(v); if (Math.abs(v.y - y) < 0.06) r = Math.max(r, f(v)); } });
  return r;
}
const frontAt = (g, y) => bodyBand(g, y, (v) => v.z);
const widthAt = (g, y) => 2 * bodyBand(g, y, (v) => Math.abs(v.x));
function cigarette(k, h) {
  const g = new THREE.Group();
  const c = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.08, 6), k.std(0xf0f0f0)); c.rotation.x = Math.PI / 2; c.position.z = 0.04; g.add(c);
  const ember = new THREE.Mesh(new THREE.SphereGeometry(0.011, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff5010 })); ember.position.z = 0.08; g.add(ember);
  g.position.copy(h.chin).add(new V(h.size.x * 0.15, 0, 0)); g.rotation.y = 0.3; g.rotation.x = 0.2;
  k.attach(g, /head/i);
}

export function loadNpcType(id) { return loadTemplate('npc:' + id, NPC_TYPES[id], FOLK); }

// ---------- a live townsperson ----------
const _v = new THREE.Vector3(), FLASH = new THREE.Color(1, 0.3, 0.2);
const hitGeo = new THREE.CylinderGeometry(1, 1, 1, 8); hitGeo.translate(0, 0.5, 0);
const hitMat = new THREE.MeshBasicMaterial({ visible: false });

export class Npc {
  constructor(tpl, { x, z, rotY = 0, stay = false }) {
    const def = tpl.def;
    this.def = def; this.id = def.id; this.name = def.name; this.isNpc = true;
    this.root = cloneSkinned(tpl.holder);
    this.model = this.root.children[0];
    if (def.girth) { this.model.scale.x *= def.girth; this.model.scale.z *= def.girth; }
    this.mats = [];
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.emissive) { m.userData.e0 = m.emissive.clone(); this.mats.push(m); } });
    });
    this.radius = 0.38 * (def.girth || 1);
    this.hitbox = new THREE.Mesh(hitGeo, hitMat); this.hitbox.scale.set(this.radius * 1.4, def.h, this.radius * 1.4);
    this.hitbox.userData.npc = this; this.root.add(this.hitbox);
    this.pos = this.root.position; this.pos.set(x, 0, z);
    this.home = new THREE.Vector3(x, 0, z); this.homeRot = rotY;
    this.rot = rotY; this.root.rotation.y = rotY;
    this.stay = stay || def.stay;
    this.path = []; this.wait = 1 + Math.random() * 4; this.talkT = 0; this.fleeT = 0; this.flash = 0; this.stun = 0;
    this.chatCool = 4 + Math.random() * 8; this.talkIdx = 0; this.hitIdx = 0; this.sway = Math.random() * 10;
    this.knock = new THREE.Vector3();
    this.mixer = new THREE.AnimationMixer(this.model);
    this.actions = {};
    for (const c of tpl.clips) this.actions[c.name] = this.mixer.clipAction(c);
    for (const k of [...FOLK.gestures, 'HitReact', 'Punch', 'Duck']) { const a = this.actions[k]; if (a) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; } }
    this.base = null; this.oneShot = null;
    this.mixer.addEventListener('finished', (e) => { if (this.oneShot && e.action === this.actions[this.oneShot]) { e.action.fadeOut(0.25); this.oneShot = null; } });
    this.loop('Idle', 0);
    this.mixer.update(Math.random() * 2);
  }
  loop(name, fade = 0.25, speed = 1) {
    const a = this.actions[name]; if (!a) return;
    a.setEffectiveTimeScale(speed);
    if (this.base === name) return;
    a.reset().setEffectiveWeight(1).fadeIn(fade).play();
    if (this.base) this.actions[this.base]?.fadeOut(fade);
    this.base = name;
  }
  once(name, speed = 1) {
    const a = this.actions[name]; if (!a) return 0;
    if (this.oneShot && this.oneShot !== name) this.actions[this.oneShot]?.fadeOut(0.1);
    this.oneShot = name;
    a.reset().setEffectiveTimeScale(speed).setEffectiveWeight(1).fadeIn(0.15).play();
    return a.getClip().duration / speed;
  }
  get alive() { return true; }

  // clicked: stop, turn to the hero, gesture, and say the next line
  talk() {
    this.talkT = 4.5; this.path = []; this.fleeT = 0;
    this.once(this.def.shop ? 'Wave' : FOLK.gestures[this.talkIdx % FOLK.gestures.length]);
    const lines = this.def.talk; return lines[this.talkIdx++ % lines.length];
  }
  // hit by the hero's swing (zone.hittables)
  onHit(dmg, dir, w, ctx) {
    this.flash = 0.2; this.stun = 0.5;
    this.knock.copy(dir).multiplyScalar(w?.heavy ? 3.5 : 2);
    this.once('HitReact', 1.3);
    if (!this.stay) { this.fleeT = 3; this.path = []; }
    ctx.onNpcHit?.(this, this.def.hit[this.hitIdx++ % this.def.hit.length]);
  }

  update(dt, ctx) {
    const { player, nav, colliders } = ctx;
    const def = this.def;
    if (this.flash > 0) {
      this.flash -= dt; const k = Math.max(0, this.flash / 0.2);
      for (const m of this.mats) { m.emissive.copy(m.userData.e0).lerp(FLASH, k); m.emissiveIntensity = 1 + k; }
    }
    if (this.knock.lengthSq() > 1e-4) { this.pos.addScaledVector(this.knock, dt); this.knock.multiplyScalar(Math.exp(-dt * 8)); }
    const dx = player.pos.x - this.pos.x, dz = player.pos.z - this.pos.z, dist = Math.hypot(dx, dz);
    let move = 0, faceTo = null, run = false;
    this.stun -= dt; this.chatCool -= dt;
    if (this.stun > 0) { /* reeling */ } else if (this.talkT > 0) {
      this.talkT -= dt; faceTo = player.pos;
      if (this.talkT <= 0 && this.stay) this.path = [{ x: this.home.x, z: this.home.z }];
    } else if (this.fleeT > 0) {
      this.fleeT -= dt; run = true;
      if (!this.path.length || this.repath-- <= 0) { // somewhere away from the hero
        this.repath = 30;
        const a = Math.atan2(-dx, -dz) + (Math.random() - 0.5) * 1.2, r = 4 + Math.random() * 3;
        const to = nav.nearestFree(...nav.toCell(this.pos.x + Math.sin(a) * r, this.pos.z + Math.cos(a) * r));
        this.path = to ? nav.find(this.pos, nav.center(to[0], to[1])) || [] : [];
      }
      move = (def.walk || 1) * 3;
    } else if (this.stay) {
      // shopkeeper / busker: back to their spot, then face the room
      const hd = Math.hypot(this.home.x - this.pos.x, this.home.z - this.pos.z);
      if (hd > 0.2) { if (!this.path.length) this.path = nav.find(this.pos, this.home) || [{ x: this.home.x, z: this.home.z }]; move = def.walk || 1; }
      else if (dist < 4.5) faceTo = player.pos;
      else { let d = this.homeRot - this.rot; d = Math.atan2(Math.sin(d), Math.cos(d)); this.rot += d * Math.min(1, dt * 3); }
    } else {
      // wander between the zone's favourite spots, hanging about at each
      if (this.path.length) move = def.walk || 1;
      else if ((this.wait -= dt) <= 0) {
        const spots = ctx.spots || [];
        const sp = spots.length ? spots[Math.floor(Math.random() * spots.length)] : [this.home.x + (Math.random() - 0.5) * 6, this.home.z + (Math.random() - 0.5) * 6];
        const c = nav.nearestFree(...nav.toCell(sp[0] + (Math.random() - 0.5) * 2, sp[1] + (Math.random() - 0.5) * 2));
        if (c) this.path = nav.find(this.pos, nav.center(c[0], c[1])) || [];
        this.wait = 3 + Math.random() * 6;
      } else if (dist < 3.5) faceTo = player.pos; // stand and stare
    }
    // mutter at the hero walking past
    if (dist < 4 && this.chatCool <= 0 && this.talkT <= 0 && this.fleeT <= 0 && ctx.canChat?.()) {
      this.chatCool = 14 + Math.random() * 10;
      if (!this.path.length && !this.oneShot && Math.random() < 0.5) this.once('Wave');
      ctx.onNpcChat?.(this, def.chat[Math.floor(Math.random() * def.chat.length)]);
    }
    if (move > 0 && this.path.length) {
      const wp = this.path[0];
      _v.set(wp.x - this.pos.x, 0, wp.z - this.pos.z);
      const d = _v.length();
      if (d < 0.15) this.path.shift();
      else { _v.divideScalar(d); this.pos.addScaledVector(_v, Math.min(d, move * dt)); faceTo = { x: wp.x, z: wp.z }; }
    } else move = 0;
    // keep off each other and the hero
    for (const o of ctx.others) {
      if (o === this) continue;
      const ox = this.pos.x - o.pos.x, oz = this.pos.z - o.pos.z, rr = this.radius + o.radius, d2 = ox * ox + oz * oz;
      if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), p = (rr - d) * 0.5; this.pos.x += (ox / d) * p; this.pos.z += (oz / d) * p; }
    }
    const rr = this.radius + 0.38;
    if (dist < rr && dist > 1e-4) { this.pos.x -= (dx / dist) * (rr - dist); this.pos.z -= (dz / dist) * (rr - dist); }
    resolveCollision(this.pos, colliders, this.radius);
    if (faceTo) {
      const want = Math.atan2(faceTo.x - this.pos.x, faceTo.z - this.pos.z);
      let diff = want - this.rot; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.rot += diff * Math.min(1, dt * 7);
    }
    this.root.rotation.y = this.rot;
    // Rolf can't walk straight
    if (def.sway) { this.sway += dt; this.root.rotation.z = Math.sin(this.sway * 1.7) * 0.07 * def.sway; this.root.rotation.x = Math.sin(this.sway * 1.1) * 0.04 * def.sway; }
    if (this.stun <= 0) {
      if (move > 0) this.loop(run ? 'Run' : 'Walk', 0.25, run ? 1 : Math.max(0.6, move / 1.1));
      else this.loop('Idle', 0.3);
    }
    this.mixer.update(dt);
  }
}

// Builds the zone's townsfolk (once the models are loaded). Returns Npc[].
export async function spawnZoneNpcs(zone) {
  const list = zone.def.npcs || [];
  const tpls = Object.fromEntries(await Promise.all([...new Set(list.map((n) => n.type))].map(async (id) => [id, await loadNpcType(id)])));
  return list.map((n) => new Npc(tpls[n.type], n));
}
