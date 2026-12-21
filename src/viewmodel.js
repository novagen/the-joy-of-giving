import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { WEAPONS, buildWeapon, makeChain } from './weapons.js';

// First-person viewmodel: the hero's own forearms and fists, holding whatever is equipped, drawn in
// a second pass over the world (depth cleared, so nothing pokes through walls). It lives in world
// space glued to the camera, on its own layer, so the zone's real lights fall on it.
// Everything is in metres with the camera at the origin looking down -Z.
//
// A hand is posed by where its fist is (p), which way the held weapon points (z, the grip axis, the
// same +Z every weapon model is built along) and which way the knuckles face (y). The back of the
// hand is +X. Forearm and upper arm are stretched from the wrist to a fake elbow and a shoulder.

export const VM_LAYER = 1;

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const basis = new THREE.Matrix4(), bx = V(0, 0, 0), by = V(0, 0, 0), bz = V(0, 0, 0);
function pose(p, z, y) {
  bz.set(...z).normalize(); bx.crossVectors(by.set(...y), bz).normalize(); by.crossVectors(bz, bx);
  return { p: V(...p), q: new THREE.Quaternion().setFromRotationMatrix(basis.makeBasis(bx, by, bz)) };
}
const mirror = (P) => P.map(([f, p, z, y]) => [f, [-p[0], p[1], p[2]], [-z[0], z[1], z[2]], [-y[0], y[1], y[2]]]);
const track = (keys) => keys.map(([f, p, z, y]) => ({ f, ...pose(p, z, y) }));

// ---------- poses ----------
const W_REST = [[0.24, -0.14, -0.5], [-0.28, 0.72, -0.62], [-0.2, 0.55, -0.8]];
const F_REST = [[0.16, -0.09, -0.42], [-0.97, -0.15, -0.2], [0, 0.8, -0.6]]; // knuckles up and forward, thumb in
const ANIMS = {
  // weapon idle (also used while walking)
  rest: track([[0, ...W_REST]]),
  // a diagonal slash from over the right shoulder down to the lower left
  slash: track([[0, ...W_REST], [0.3, [0.36, 0.0, -0.5], [0.55, 0.75, 0.35], [-0.3, 0.5, -0.8]],
    [0.45, [-0.08, -0.18, -0.62], [-0.88, -0.22, -0.42], [-0.25, 0.25, -1]],
    [0.64, [-0.28, -0.34, -0.48], [-0.75, -0.6, 0.2], [-0.4, -0.2, -1]], [1, ...W_REST]]),
  // heavy weapons come down over the head
  chop: track([[0, ...W_REST], [0.32, [0.16, 0.1, -0.46], [0.08, 0.8, 0.55], [0, 0.6, -0.8]],
    [0.47, [0.06, -0.22, -0.66], [-0.05, -0.55, -0.85], [0, -0.85, -0.5]],
    [0.66, [0.08, -0.36, -0.52], [-0.05, -0.85, -0.3], [0, -0.3, -1]], [1, ...W_REST]]),
  // short weapons on a jab: a stab straight ahead
  thrust: track([[0, ...W_REST], [0.26, [0.3, -0.26, -0.32], [-0.08, 0.3, -1], [0, 1, 0.3]],
    [0.42, [0.06, -0.2, -0.86], [-0.08, 0.12, -1], [0, 1, 0.1]], [0.6, [0.08, -0.22, -0.8], [-0.08, 0.12, -1], [0, 1, 0.1]], [1, ...W_REST]]),
  // fists: both up in a guard, jab with the left, cross with the right
  fistR: track([[0, ...F_REST]]),
  crossR: track([[0, ...F_REST], [0.22, [0.24, -0.12, -0.36], [-0.97, -0.15, -0.2], [0, 0.8, -0.6]],
    [0.42, [0.03, -0.11, -0.72], [-0.95, 0.25, 0], [0, 0.15, -1]], [0.56, [0.04, -0.12, -0.68], [-0.95, 0.25, 0], [0, 0.15, -1]], [1, ...F_REST]]),
  // the other fist tucks in a little while one punches
  guardR: track([[0, ...F_REST], [0.42, [0.16, -0.12, -0.38], [-0.97, -0.15, -0.2], [0, 0.8, -0.6]], [1, ...F_REST]]),
  // Kandy's whip: hand back past the ear, then a hard snap forward and down
  whipRest: track([[0, [0.2, -0.11, -0.48], [-0.45, 0.12, -0.88], [-0.1, 0.95, -0.2]]]),
  crack: track([[0, [0.2, -0.11, -0.48], [-0.45, 0.12, -0.88], [-0.1, 0.95, -0.2]], [0.3, [0.36, 0.04, -0.26], [0.15, 0.7, 0.7], [0, 0.7, -0.6]],
    [0.4, [0.12, -0.2, -0.66], [-0.1, 0.25, -1], [0, 1, 0.2]], [0.5, [0.06, -0.26, -0.7], [-0.1, -0.45, -0.9], [0, 0.9, -0.4]],
    [1, [0.2, -0.11, -0.48], [-0.45, 0.12, -0.88], [-0.1, 0.95, -0.2]]]),
};
// left hand tracks, mirrored from the right ones (the jab is the left's cross)
ANIMS.fistL = track(mirror([[0, ...F_REST]]));
ANIMS.jabL = track(mirror([[0, ...F_REST], [0.2, [0.24, -0.12, -0.36], [-0.97, -0.15, -0.2], [0, 0.8, -0.6]],
  [0.4, [0.05, -0.11, -0.72], [-0.95, 0.25, 0], [0, 0.15, -1]], [0.55, [0.06, -0.12, -0.68], [-0.95, 0.25, 0], [0, 0.15, -1]], [1, ...F_REST]]));
ANIMS.guardL = track(mirror([[0, ...F_REST], [0.42, [0.16, -0.12, -0.38], [-0.97, -0.15, -0.2], [0, 0.8, -0.6]], [1, ...F_REST]]));

const ease = (t) => t * t * (3 - 2 * t);
function sample(tr, f, out) {
  if (tr.length === 1 || f <= 0) { out.p.copy(tr[0].p); out.q.copy(tr[0].q); return out; }
  let i = 1; while (i < tr.length - 1 && tr[i].f < f) i++;
  const a = tr[i - 1], b = tr[i], t = ease(Math.min(1, Math.max(0, (f - a.f) / (b.f - a.f))));
  out.p.lerpVectors(a.p, b.p, t); out.q.slerpQuaternions(a.q, b.q, t);
  return out;
}

// ---------- looks ----------
// Max: bare tattooed arms and studded wristbands. Kandy: black latex opera gloves with white fur tops.
function looks(kind) {
  if (kind === 'kandy') {
    const glove = new THREE.MeshStandardMaterial({ color: 0x1c1a22, roughness: 0.22, metalness: 0.3 });
    return { hand: glove, fore: glove, upper: glove, shoulder: new THREE.MeshStandardMaterial({ color: 0xe9b58e, roughness: 0.6 }),
      cuff: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 }), fat: 0.92 };
  }
  const skin = new THREE.MeshStandardMaterial({ color: 0xc08560, roughness: 0.62 });
  return { hand: skin, fore: skin, upper: skin, shoulder: skin, band: true, fat: 1.12 };
}

const capsule = (r, len) => new THREE.CapsuleGeometry(r, len, 3, 8);
const UP = V(0, 1, 0);
// a capsule from a to b
function bone(g, m, a, b, r) {
  const d = V(0, 0, 0).subVectors(b, a), mesh = new THREE.Mesh(capsule(r, d.length()), m);
  mesh.position.copy(a).addScaledVector(d, 0.5); mesh.quaternion.setFromUnitVectors(UP, d.normalize()); g.add(mesh); return mesh;
}

// A fist curled round the grip axis (Z) at the origin. Index finger on +Z, back of the hand on +X,
// knuckles up (+Y), wrist at the bottom.
export function makeFist(m) {
  const g = new THREE.Group();
  const palm = new THREE.Mesh(new RoundedBoxGeometry(0.034, 0.12, 0.086, 2, 0.012), m); palm.position.set(0.03, -0.032, 0); g.add(palm);
  [[0.031, 0.0105, 1], [0.01, 0.011, 1.04], [-0.011, 0.0105, 0.98], [-0.03, 0.0095, 0.86]].forEach(([z, r, s]) => {
    const k = V(0.03, 0.03, z), a = V(-0.02 * s, 0.034, z), b = V(-0.034 * s, -0.004, z), c = V(-0.012, -0.028 * s, z);
    bone(g, m, k, a, r); bone(g, m, a, b, r * 0.97); bone(g, m, b, c, r * 0.92);
  });
  const t0 = V(0.022, -0.068, 0.036), t1 = V(-0.008, -0.038, 0.05), t2 = V(-0.038, -0.016, 0.04), t3 = V(-0.05, -0.004, 0.014);
  bone(g, m, t0, t1, 0.015); bone(g, m, t1, t2, 0.0125); bone(g, m, t2, t3, 0.011);
  return g;
}
const WRIST = V(0.03, -0.088, 0);

// a limb segment, origin at one end, +Y along it, unit length (scaled to fit every frame)
function limb(m, r0, r1) {
  const geo = new THREE.CylinderGeometry(r1, r0, 1, 12, 1, true); geo.translate(0, 0.5, 0);
  return new THREE.Mesh(geo, m);
}

function makeArm(look, side) {
  const g = new THREE.Group(), f = look.fat;
  const fist = makeFist(look.hand);
  if (side < 0) fist.scale.x = -1; // left hand: back of the hand faces the other way
  const hand = new THREE.Group(); hand.add(fist);
  const grip = new THREE.Group(); hand.add(grip);
  const fore = limb(look.fore, 0.031 * f, 0.043 * f), upper = limb(look.upper, 0.046 * f, 0.058 * f);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.045 * f, 12, 8), look.upper); // the elbow
  g.add(hand, fore, upper, knob);
  const extras = [];
  if (look.band) { // studded wristband
    const band = new THREE.Group();
    const leather = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.5 });
    const stud = new THREE.MeshStandardMaterial({ color: 0xdedede, roughness: 0.25, metalness: 0.9 });
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.039 * f, 0.036 * f, 0.065, 14, 1, true), leather); cyl.position.y = 0.04; band.add(cyl);
    const sg = new THREE.ConeGeometry(0.005, 0.009, 6);
    for (let row = 0; row < 2; row++) for (let i = 0; i < 12; i++) {
      const a = (i + row * 0.5) / 12 * Math.PI * 2, s = new THREE.Mesh(sg, stud), r = 0.038 * f;
      s.position.set(Math.cos(a) * r, 0.022 + row * 0.034, Math.sin(a) * r); s.quaternion.setFromUnitVectors(UP, V(Math.cos(a), 0, Math.sin(a))); band.add(s);
    }
    g.add(band); extras.push(['wrist', band]);
  }
  if (look.cuff) { // fur at the top of the glove, just above the elbow
    const cuff = new THREE.Mesh(new THREE.CylinderGeometry(0.066, 0.062, 0.07, 12, 1), look.cuff); cuff.geometry.translate(0, 0.07, 0);
    const bare = limb(look.shoulder, 0.05, 0.056);
    g.add(cuff, bare); extras.push(['cuff', cuff], ['bare', bare]);
  }
  const shoulder = V(0.22 * side, -0.4, 0.22);
  const w = V(0, 0, 0), e = V(0, 0, 0), d = V(0, 0, 0), s2 = V(0, 0, 0);
  // stretch fore/upper arm through the wrist (from the posed hand), a fake elbow and the shoulder
  const fit = () => {
    w.set(WRIST.x * side, WRIST.y, WRIST.z).applyQuaternion(hand.quaternion).add(hand.position); // hand is a child of g (left fist is mirrored)
    e.lerpVectors(w, shoulder, 0.5); e.x += 0.1 * side; e.y -= 0.16; e.z += 0.04;
    const put = (m, a, b) => { d.subVectors(b, a); m.position.copy(a); m.scale.set(1, d.length(), 1); m.quaternion.setFromUnitVectors(UP, d.normalize()); };
    put(fore, w, e); knob.position.copy(e); put(upper, e, shoulder);
    for (const [k, x] of extras) {
      if (k === 'wrist') { x.position.copy(w); x.quaternion.copy(fore.quaternion); }
      if (k === 'cuff') { s2.lerpVectors(e, shoulder, 0.22); x.position.copy(s2); x.quaternion.copy(upper.quaternion); }
      if (k === 'bare') { s2.lerpVectors(e, shoulder, 0.3); put(x, s2, shoulder); }
    }
  };
  return { g, hand, grip, fit, cur: { p: V(0, 0, 0), q: new THREE.Quaternion() } };
}

// ---------- Kandy's whip: a handle and five verlet lashes in world space ----------
function makeWhip() {
  const g = new THREE.Group();
  const leather = new THREE.MeshStandardMaterial({ color: 0x1a0d08, roughness: 0.55 });
  const red = new THREE.MeshStandardMaterial({ color: 0xa01020, roughness: 0.35 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xd0a040, roughness: 0.3, metalness: 0.9 });
  const rod = (r0, r1, z0, z1, m) => { const geo = new THREE.CylinderGeometry(r1, r0, z1 - z0, 10); geo.rotateX(Math.PI / 2); geo.translate(0, 0, (z0 + z1) / 2); g.add(new THREE.Mesh(geo, m)); };
  rod(0.017, 0.017, -0.09, 0.17, leather);
  for (let z = -0.07; z < 0.16; z += 0.035) rod(0.019, 0.019, z, z + 0.012, red); // criss-cross wrap, roughly
  rod(0.021, 0.021, 0.17, 0.2, gold);
  const pommel = new THREE.Mesh(new THREE.SphereGeometry(0.02, 10, 8), red); pommel.position.z = -0.095; g.add(pommel);
  const tip = new THREE.Object3D(); tip.position.z = 0.2; g.add(tip); g.userData.tip = tip;
  const lashMat = new THREE.MeshStandardMaterial({ color: 0x5a2a14, roughness: 0.6 });
  const N = 5, SEG = 9, LEN = 0.085;
  const segGeo = new THREE.CylinderGeometry(0.0035, 0.0035, 1, 5); segGeo.translate(0, 0.5, 0); segGeo.rotateX(Math.PI / 2);
  const knotGeo = new THREE.SphereGeometry(0.011, 6, 4);
  const holder = new THREE.Group();
  const ropes = [];
  for (let r = 0; r < N; r++) {
    const pts = [], prev = [], segs = [];
    for (let i = 0; i <= SEG; i++) { pts.push(V(0, 0, 0)); prev.push(V(0, 0, 0)); }
    for (let i = 0; i < SEG; i++) { const m = new THREE.Mesh(segGeo, lashMat); holder.add(m); segs.push(m); }
    const knot = new THREE.Mesh(knotGeo, lashMat); holder.add(knot);
    ropes.push({ pts, prev, segs, knot, ang: (r / N) * Math.PI * 2, len: LEN * [0.9, 1.05, 1, 0.84, 1.1][r] }); // uneven tails, so they never line up like bars
  }
  const grav = V(0, -9.8, 0), tw = V(0, 0, 0), off = V(0, 0, 0), d = V(0, 0, 0), q = new THREE.Quaternion();
  let init = false;
  const update = (dt) => {
    g.updateWorldMatrix(true, false);
    tip.getWorldPosition(tw); g.getWorldQuaternion(q);
    const step = Math.min(dt, 1 / 30);
    for (const rope of ropes) {
      const { pts, prev } = rope;
      off.set(Math.cos(rope.ang) * 0.009, Math.sin(rope.ang) * 0.009, 0).applyQuaternion(q);
      if (!init) pts.forEach((p, i) => { p.copy(tw).add(off).y -= i * rope.len; prev[i].copy(p); });
      pts[0].copy(tw).add(off);
      for (let i = 1; i < pts.length; i++) {
        const p = pts[i], v = d.subVectors(p, prev[i]).multiplyScalar(0.965);
        prev[i].copy(p); p.add(v).addScaledVector(grav, step * step);
        if (p.y < 0.03) p.y = 0.03;
      }
      for (let k = 0; k < 5; k++) for (let i = 1; i < pts.length; i++) {
        const a = pts[i - 1], b = pts[i]; d.subVectors(b, a); const l = d.length() || 1e-6, corr = (l - rope.len) / l;
        if (i === 1) b.addScaledVector(d, -corr); else { a.addScaledVector(d, corr * 0.5); b.addScaledVector(d, -corr * 0.5); }
      }
      for (let i = 0; i < SEG; i++) { const m = rope.segs[i], a = pts[i], b = pts[i + 1]; m.position.copy(a); m.lookAt(b); m.scale.set(1, 1, a.distanceTo(b)); }
      rope.knot.position.copy(pts[SEG]);
    }
    init = true;
  };
  return { model: g, holder, update, reset: () => { init = false; }, tipWorld: (out) => out.copy(ropes[2].pts[SEG]) };
}

const onLayer = (o) => o.traverse((x) => { x.layers.set(VM_LAYER); if (x.isMesh) { x.castShadow = false; x.receiveShadow = false; x.frustumCulled = false; } });

export class Viewmodel {
  constructor(scene) {
    this.scene = scene;
    this.root = new THREE.Group(); this.root.name = 'viewmodel'; this.root.visible = false;
    scene.add(this.root);
    this.kind = null; this.weaponId = null; this.want = null;
    this.raise = 0; this.bob = 0; this.t = 0; this.swayX = 0; this.swayY = 0;
    this.lastYaw = null; this.lastPitch = 0;
    this.arms = {}; this.held = null; this.whip = null; this.chain = null;
    this.tmp = { p: V(0, 0, 0), q: new THREE.Quaternion() };
  }
  get visible() { return this.root.visible; }
  // what to hold: the hero kind and the equipped weapon id. Swapping lowers the old one out of view first.
  set(kind, weaponId) { this.want = [kind, weaponId]; }
  build(kind, weaponId) {
    this.root.clear(); this.whip?.holder.removeFromParent();
    this.held = null; this.whip = null; this.chain = null;
    const look = looks(kind);
    this.arms = { r: makeArm(look, 1) };
    if (weaponId === 'fists') this.arms.l = makeArm(look, -1);
    for (const a of Object.values(this.arms)) this.root.add(a.g);
    if (weaponId === 'whip') {
      this.whip = makeWhip(); this.arms.r.grip.add(this.whip.model); this.scene.add(this.whip.holder); onLayer(this.whip.holder);
    } else if (weaponId !== 'fists' && WEAPONS[weaponId]) {
      this.held = buildWeapon(weaponId); this.arms.r.grip.add(this.held);
      this.chain = makeChain(this.held);
    }
    onLayer(this.root);
    this.kind = kind; this.weaponId = weaponId;
  }
  hide() {
    this.root.visible = false; this.raise = 0; this.lastYaw = null;
    if (this.whip) this.whip.holder.visible = false;
  }
  gripWorld(out) { return this.arms.r ? this.arms.r.grip.getWorldPosition(out) : out; }
  tipWorld(out) {
    if (this.whip) return this.whip.tipWorld(out);
    const tip = this.held?.userData.tip;
    if (tip) return tip.getWorldPosition(out);
    return this.gripWorld(out);
  }
  // camera: the rendered camera (after it moved this frame). swing: { f: 0..1, clip } or null.
  // moving / speed: walking bob. yaw / pitch: the look direction, for sway.
  update(dt, { camera, swing, moving, speed = 4.6, yaw, pitch }) {
    this.t += dt;
    if (this.want && (this.want[0] !== this.kind || this.want[1] !== this.weaponId)) {
      // put the old weapon away before the new one comes up
      if (!this.root.visible || this.kind === null || this.raise <= 0) { this.build(...this.want); this.raise = 0; this.whip?.reset(); }
      else { this.raise = Math.max(0, this.raise - dt / 0.14); swing = null; }
    } else this.raise = Math.min(1, this.raise + dt / 0.3);
    if (!this.root.visible) { this.root.visible = true; this.whip?.reset(); }
    if (this.whip) this.whip.holder.visible = true;

    this.root.position.copy(camera.position); this.root.quaternion.copy(camera.quaternion);
    // sway: lag a little behind the look, bob while walking, breathe while standing
    if (this.lastYaw !== null) {
      let dy = yaw - this.lastYaw; dy = Math.atan2(Math.sin(dy), Math.cos(dy));
      const k = Math.min(1, dt * 10);
      this.swayX += (THREE.MathUtils.clamp(dy / Math.max(dt, 1e-3) * 0.012, -0.06, 0.06) - this.swayX) * k;
      this.swayY += (THREE.MathUtils.clamp((pitch - this.lastPitch) / Math.max(dt, 1e-3) * 0.012, -0.05, 0.05) - this.swayY) * k;
    }
    this.lastYaw = yaw; this.lastPitch = pitch;
    if (moving) this.bob += dt * speed * 1.75; else this.bob += (Math.round(this.bob / Math.PI) * Math.PI - this.bob) * Math.min(1, dt * 6);
    const walk = moving ? 1 : 0;
    const bobX = Math.sin(this.bob) * 0.014 * walk, bobY = -Math.abs(Math.cos(this.bob)) * 0.016 * walk + Math.sin(this.t * 1.7) * 0.004;
    const drop = (1 - ease(this.raise));

    const w = this.weaponId, f = swing ? Math.min(1, swing.f) : 0;
    let rTrack, lTrack = null;
    if (w === 'fists') {
      const jab = swing && swing.clip === 'Punch_Jab', cross = swing && !jab;
      rTrack = cross ? ANIMS.crossR : jab ? ANIMS.guardR : ANIMS.fistR;
      lTrack = jab ? ANIMS.jabL : cross ? ANIMS.guardL : ANIMS.fistL;
    } else if (w === 'whip') rTrack = swing ? ANIMS.crack : ANIMS.whipRest;
    else if (!swing) rTrack = ANIMS.rest;
    else if (swing.clip === 'Punch_Jab') rTrack = ANIMS.thrust;
    else rTrack = WEAPONS[w]?.heavy ? ANIMS.chop : ANIMS.slash;

    const place = (arm, tr, side) => {
      const s = sample(tr, f, this.tmp);
      arm.hand.position.copy(s.p); arm.hand.quaternion.copy(s.q);
      const calm = swing ? 0.4 : 1; // swings are not knocked about by the bob
      arm.hand.position.x += (bobX * side - this.swayX) * calm; arm.hand.position.y += (bobY - this.swayY) * calm - drop * 0.42;
      if (drop > 0) arm.hand.rotateX(-drop * 0.9);
      arm.fit();
    };
    place(this.arms.r, rTrack, 1);
    if (this.arms.l && lTrack) place(this.arms.l, lTrack, -1);
    this.root.updateMatrixWorld(true);
    this.chain?.(dt);
    this.whip?.update(dt);
  }
}
