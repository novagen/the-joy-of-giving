import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { makeChain } from './weapons.js';
import maxUrl from './assets/models/max.glb?url';
import kandyUrl from './assets/models/kandy.glb?url';
import animsUrl from './assets/models/hero-anims.glb?url';

// Rigged heroes built from Quaternius' CC0 Universal Base Characters and animated with his CC0
// Universal Animation Library (same skeleton). Both are modelled in headless Blender (tools/heroes/blender):
// Max with a Gemini-painted texture, Kandy with generated textures (see the README there).

const HEROES = {
  max: { url: maxUrl, name: 'Max Blasphemy', speed: 4.6, attack: 'Punch_Cross', lines: () => MAX_LINES },
  kandy: { url: kandyUrl, name: 'Kandy Pain', speed: 4.9, attack: 'Sword_Attack', lines: () => KANDY_LINES },
};
export const heroIds = Object.keys(HEROES);
export const normalizeHero = (k) => (k === 'singer' ? 'max' : HEROES[k] ? k : 'max');

const loader = new GLTFLoader();
let assets = null;
export function loadHeroes() {
  if (!assets) {
    assets = Promise.all([loader.loadAsync(animsUrl), ...heroIds.map((k) => loader.loadAsync(HEROES[k].url))])
      .then(([anims, ...models]) => ({ clips: anims.animations, models: Object.fromEntries(heroIds.map((k, i) => [k, models[i]])) }));
  }
  return assets;
}

const ONE_SHOT = new Set(['Sword_Attack', 'Punch_Cross', 'Punch_Jab', 'Hit_Chest', 'Death01', 'Roll', 'Spell_Simple_Shoot']);
const cache = {};

// Returns a hero: { root, name, speed, lines, update(dt, state), play(clip) }. Call after loadHeroes() resolved.
export async function makeHero(kind) {
  kind = normalizeHero(kind);
  if (cache[kind]) return cache[kind];
  const { clips, models } = await loadHeroes();
  const def = HEROES[kind];
  const root = models[kind].scene;
  root.traverse((o) => {
    if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; }
  });
  // A grip at the centre of the right fist, oriented like the body in the bind pose (weapons point
  // along +Z from it). Kandy's whip handle already sits there, so hers is taken from the handle.
  // (runs before any animation, so the bones are still in the bind pose)
  root.updateMatrixWorld(true);
  const hand = root.getObjectByName('hand_r'), whipNode = root.getObjectByName('whip');
  const grip = new THREE.Group(); grip.name = 'grip';
  if (whipNode) { whipNode.matrixWorld.decompose(grip.position, grip.quaternion, grip.scale); grip.scale.setScalar(1); }
  else grip.position.copy(hand.getWorldPosition(new THREE.Vector3())).add(new THREE.Vector3(-0.085, -0.01, 0.03));
  root.add(grip); hand.attach(grip);
  const mixer = new THREE.AnimationMixer(root);
  const actions = {};
  for (const c of clips) {
    const a = mixer.clipAction(c);
    if (ONE_SHOT.has(c.name)) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    actions[c.name] = a;
  }
  let base = null, oneShot = null, idleTime = 0, hold = false;
  const fadeTo = (name, dur = 0.25) => {
    if (base === name) return;
    const next = actions[name]; next.reset().setEffectiveWeight(1).fadeIn(dur).play();
    if (base) actions[base].fadeOut(dur);
    base = name;
  };
  mixer.addEventListener('finished', (e) => {
    if (oneShot && e.action === actions[oneShot] && !hold) { actions[oneShot].fadeOut(0.2); oneShot = null; }
  });
  fadeTo('Idle_Loop', 0);

  const whip = kind === 'kandy' ? makeLashes(root) : null;
  let weapon = { id: null, model: null, update: null };
  // first person: the head and both arms (and whatever the right fist holds) shrink to nothing; the
  // viewmodel draws its own arms in front of the camera instead
  const fpBones = ['Head', 'upperarm_l', 'upperarm_r'].map((n) => root.getObjectByName(n)).filter(Boolean);
  let fpHidden = false;

  const hero = {
    kind, root, head: root.getObjectByName('Head'), name: def.name, speed: def.speed, lines: def.lines(), attackClip: def.attack,
    get busy() { return !!oneShot; },
    // remove from the scene (the whip's lashes live in world space next to the hero)
    detach() { root.removeFromParent(); whip?.holder.removeFromParent(); },
    // plays a one-shot clip, returns how long it lasts in seconds. hold: stay on the last frame (death)
    play(name, speed = 1.25, { hold: h = false } = {}) {
      if (!actions[name]) return 0;
      if (oneShot) actions[oneShot].fadeOut(0.1);
      oneShot = name; hold = h;
      actions[name].reset().setEffectiveTimeScale(speed).setEffectiveWeight(1).fadeIn(0.08).play();
      return actions[name].getClip().duration / speed;
    },
    // drop a held one-shot (getting up after dying)
    stopShot() { if (oneShot) actions[oneShot].fadeOut(0.3); oneShot = null; hold = false; },
    get weapon() { return weapon.id; },
    // put a weapon in the right fist. model = buildWeapon(id), or null for fists / Kandy's own whip
    equip(id, model = null) {
      if (weapon.model) weapon.model.removeFromParent();
      weapon = { id, model, update: model ? makeChain(model) : null };
      if (model) { model.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } }); grip.add(model); }
      if (whip) { const on = id === 'whip'; whipNode.visible = on; whip.holder.visible = on && !fpHidden; if (on) whip.reset(); }
    },
    // first person on/off: hide the head and arms (every frame in update, as an animation may reset them)
    setFirstPerson(on) {
      if (on === fpHidden) return;
      fpHidden = on;
      for (const b of fpBones) b.scale.setScalar(on ? 0.001 : 1);
      if (whip) { whip.holder.visible = weapon.id === 'whip' && !on; if (!on) whip.reset(); }
    },
    // world positions of the grip and the business end, for swing trails and hits
    gripWorld(out) { return grip.getWorldPosition(out); },
    tipWorld(out) {
      if (weapon.model?.userData.tip) return weapon.model.userData.tip.getWorldPosition(out);
      if (weapon.id === 'whip' && whip) return whip.tipWorld(out);
      return grip.getWorldPosition(out);
    },
    // state: { moving, talking }
    update(dt, { moving, talking }) {
      idleTime = moving ? 0 : idleTime + dt;
      if (moving) {
        fadeTo('Jog_Fwd_Loop', 0.18);
        actions.Jog_Fwd_Loop.setEffectiveTimeScale(def.speed / 4.4);
      } else if (idleTime > 25) fadeTo('Dance_Loop', 0.5); // left alone long enough, they start dancing
      else fadeTo(talking ? 'Idle_Talking_Loop' : 'Idle_Loop', 0.3);
      mixer.update(dt);
      if (fpHidden) for (const b of fpBones) b.scale.setScalar(0.001);
      if (whip && whip.holder.visible) whip.update(dt);
      if (weapon.update) weapon.update(dt);
    },
  };
  cache[kind] = hero;
  return hero;
}

// Kandy's cat-o'-nine-tails: five verlet ropes hanging off the handle tip.
function makeLashes(root) {
  const tip = root.getObjectByName('whip_tip');
  if (!tip) return null;
  const N = 5, SEG = 9, LEN = 0.075; // metres in model space, the hero is scaled up in the world
  const mat = new THREE.MeshStandardMaterial({ color: 0x5a2a14, roughness: 0.6 });
  const segGeo = new THREE.CylinderGeometry(0.008, 0.008, 1, 5); segGeo.translate(0, 0.5, 0); segGeo.rotateX(Math.PI / 2);
  const knotGeo = new THREE.SphereGeometry(0.014, 6, 4);
  const holder = new THREE.Group(); holder.name = 'lashes';
  const ropes = [];
  const tipW = new THREE.Vector3(), up = new THREE.Vector3(0, 1, 0);
  for (let r = 0; r < N; r++) {
    const pts = [], prev = [], segs = [];
    for (let i = 0; i <= SEG; i++) { pts.push(new THREE.Vector3()); prev.push(new THREE.Vector3()); }
    for (let i = 0; i < SEG; i++) { const m = new THREE.Mesh(segGeo, mat); m.castShadow = true; holder.add(m); segs.push(m); }
    const knot = new THREE.Mesh(knotGeo, mat); holder.add(knot);
    ropes.push({ pts, prev, segs, knot, spread: (r - (N - 1) / 2) * 0.012, init: false });
  }
  const g = new THREE.Vector3(0, -9.8, 0), tmp = new THREE.Vector3(), d = new THREE.Vector3();
  const update = (dt) => {
    // ropes live in world space; attach the holder to the scene the hero is in
    if (root.parent && holder.parent !== root.parent) root.parent.add(holder);
    const s = root.scale.x;
    tip.getWorldPosition(tipW);
    const step = Math.min(dt, 1 / 30);
    for (const rope of ropes) {
      const { pts, prev } = rope;
      const off = tmp.set(rope.spread * s, 0, 0).applyQuaternion(root.quaternion);
      if (!rope.init) { pts.forEach((p, i) => { p.copy(tipW).add(off).addScaledVector(up, -i * LEN * s); prev[i].copy(p); }); rope.init = true; }
      pts[0].copy(tipW).add(off);
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i], v = d.subVectors(p, prev[i]).multiplyScalar(0.96);
        prev[i].copy(p); p.add(v).addScaledVector(g, step * step * s);
        if (p.y < 0.02) p.y = 0.02;
      }
      for (let k = 0; k < 4; k++) for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i]; d.subVectors(b, a); const l = d.length() || 1e-6;
        const corr = (l - LEN * s) / l;
        if (i === 1) b.addScaledVector(d, -corr); else { a.addScaledVector(d, corr * 0.5); b.addScaledVector(d, -corr * 0.5); }
      }
      for (let i = 0; i < SEG; i++) {
        const m = rope.segs[i], a = pts[i], b = pts[i + 1];
        m.position.copy(a); m.lookAt(b); m.scale.set(s, s, a.distanceTo(b));
      }
      rope.knot.position.copy(pts[SEG]); rope.knot.scale.setScalar(s);
    }
  };
  const reset = () => ropes.forEach((r) => { r.init = false; });
  const tipWorld = (out) => out.copy(ropes[2].pts[SEG]);
  return { update, holder, reset, tipWorld };
}

const MAX_LINES = {
  enter: ['Smells like regret in here.', "Where's the glögg?", 'Merry fucking Christmas.', 'Ho... ho... HOLY FUCK.', 'Max Blasphemy has entered the building. Lock up your mulled wine.'],
  idle: ['I should not have had the ninth glögg.', "Mom's gonna kill me.", "This vest doesn't close. It never did.", 'Fa la la la fuck.', 'The corpse paint is permanent now. I tried.'],
};
const KANDY_LINES = {
  enter: ['Who wants a present?', 'Kneel.', 'Someone in here has been naughty.', 'Ho. Ho. Ho. Fuck.'],
  idle: ['These boots were made for kicking elves.', "I didn't come here to stand around.", 'I check your browser history.', 'Somebody hold my whip.'],
};
