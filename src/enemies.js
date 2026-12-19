import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { clone as cloneSkinned } from 'three/addons/utils/SkeletonUtils.js';
import { resolveCollision } from './engine/nav.js';
import heroAnimsUrl from './assets/models/hero-anims.glb?url';
import { ENEMY_TYPES, FAMILIES } from './enemyTypes.js';

// Monsters. The models are free rigged and animated packs (mostly Quaternius, see
// tools/enemies/README.md), baked small by tools/enemies/bake.mjs. Each enemy type in
// enemyTypes.js picks a model, recolours it, hangs props on its bones and sets its stats.

const MODEL_URLS = Object.fromEntries(Object.entries(import.meta.glob('./assets/models/enemies/*.glb', { query: '?url', import: 'default', eager: true }))
  .map(([k, v]) => [k.split('/').pop().replace('.glb', ''), v]));

const loader = new GLTFLoader();
const gltfCache = new Map();
const loadGltf = (url) => { if (!gltfCache.has(url)) gltfCache.set(url, loader.loadAsync(url)); return gltfCache.get(url); };

// Humanoid models (elves, imp, orc) have no clips of their own: they share the heroes' Universal
// Animation Library clips plus a few from UAL2. Bone lengths differ, so only rotations are kept,
// plus the hips' height scaled to the model.
let humanClips = null;
function loadHumanClips() {
  humanClips ||= Promise.all([loadGltf(heroAnimsUrl), loadGltf(MODEL_URLS.anims2)]).then(([a, b]) => [...a.animations, ...b.animations]);
  return humanClips;
}
function retarget(clips, model) {
  const pelvis = model.getObjectByName('pelvis');
  const rest = pelvis ? pelvis.position.length() : 1;
  const has = new Set(); model.traverse((o) => has.add(o.name));
  return clips.map((c) => {
    const tracks = [];
    for (const t of c.tracks) {
      if (!has.has(t.name.slice(0, t.name.lastIndexOf('.')))) continue; // the imp has no pinkies
      if (t.name.endsWith('.quaternion')) tracks.push(t);
      else if (t.name === 'pelvis.position') {
        const tt = t.clone(), v = tt.values, k = rest / (Math.hypot(v[0], v[1], v[2]) || 1);
        for (let i = 0; i < v.length; i++) v[i] *= k;
        tracks.push(tt);
      }
    }
    return new THREE.AnimationClip(c.name, c.duration, tracks);
  });
}

// ---------- materials: recolour by material name, or remap colours in a palette atlas ----------
const hexOf = (s) => (typeof s === 'number' ? s : parseInt(s.replace('#', ''), 16));
function remapTexture(tex, remap) {
  const img = tex.image, w = img.width, h = img.height;
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  const g = cv.getContext('2d'); g.drawImage(img, 0, 0);
  const d = g.getImageData(0, 0, w, h), px = d.data;
  const pairs = Object.entries(remap).map(([a, b]) => [hexOf(a), hexOf(b)]).map(([a, b]) => [[a >> 16, (a >> 8) & 255, a & 255], [b >> 16, (b >> 8) & 255, b & 255]]);
  for (let i = 0; i < px.length; i += 4) {
    for (const [[r, gg, b], to] of pairs) {
      if (Math.abs(px[i] - r) + Math.abs(px[i + 1] - gg) + Math.abs(px[i + 2] - b) < 30) { px[i] = to[0]; px[i + 1] = to[1]; px[i + 2] = to[2]; break; }
    }
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(cv);
  t.flipY = tex.flipY; t.colorSpace = tex.colorSpace; t.wrapS = tex.wrapS; t.wrapT = tex.wrapT; t.magFilter = THREE.NearestFilter;
  return t;
}
function paintModel(root, def) {
  const done = new Map();
  root.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true; o.frustumCulled = false;
    if (def.hide?.some((n) => o.name.includes(n))) { o.visible = false; return; }
    const one = (m) => {
      if (done.has(m)) return done.get(m);
      const c = m.clone();
      const p = def.paint?.[m.name]; if (p != null) c.color.setHex(hexOf(p));
      if (def.tint && !p) c.color.multiply(new THREE.Color(hexOf(def.tint)));
      if (def.remap && c.map) c.map = remapTexture(c.map, def.remap);
      if (def.opacity) { c.transparent = true; c.opacity = def.opacity; c.depthWrite = false; }
      if (def.emissive) { c.emissive = new THREE.Color(hexOf(def.emissive)); c.emissiveIntensity = 0.35; }
      c.flatShading = c.flatShading || false;
      done.set(m, c); return c;
    };
    o.material = Array.isArray(o.material) ? o.material.map(one) : one(o.material);
  });
}

// ---------- the template for a type: loaded, recoloured, scaled, props attached ----------
const templates = new Map();
// A type with `models: [a, b, ...]` comes in several bodies (the Blender mobs: a he and a she...).
// The template returned is the first body; tpl.alts holds all of them, and spawning picks one.
export function loadEnemyType(id) {
  const def = ENEMY_TYPES[id], fam = FAMILIES[def.family];
  if (!def.models) return loadTemplate(id, def, fam);
  if (!templates.has(id)) {
    templates.set(id, Promise.all(def.models.map((m, i) => loadTemplate(id + '#' + i, { ...def, model: m }, fam)))
      .then((alts) => ({ ...alts[0], alts })));
  }
  return templates.get(id);
}
const pickBody = (tpl, rand) => (tpl.alts ? tpl.alts[Math.floor(rand() * tpl.alts.length)] : tpl);
// any rigged character (monsters, townsfolk): key caches it, def as in enemyTypes.js, fam = its clip names
export function loadTemplate(key, def, fam) {
  if (templates.has(key)) return templates.get(key);
  const p = Promise.all([loadGltf(MODEL_URLS[def.model]), fam.human ? loadHumanClips() : null]).then(([gltf, hclips]) => {
    const model = cloneSkinned(gltf.scene);
    paintModel(model, def);
    // measure in the bind pose, then scale to the wanted height with the feet on the floor
    model.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(model, true);
    const s = def.h / Math.max(0.01, box.max.y - box.min.y);
    const holder = new THREE.Group(); holder.name = 'enemy:' + key;
    model.scale.multiplyScalar(s); model.position.y = -box.min.y * s;
    holder.add(model); holder.updateMatrixWorld(true);
    def.props?.(holder, propKit(holder, def));
    const clips = fam.human ? retarget(hclips, model) : gltf.animations;
    return { holder, clips, def, fam };
  });
  templates.set(key, p);
  return p;
}

// Props are built in world space around the bind-pose model (feet at 0, facing +Z, h metres tall)
// and then re-parented onto a bone, so they move with the animation.
function propKit(holder, def) {
  const H = def.h;
  const findBone = (re) => { let b = null; holder.traverse((o) => { if (!b && o.isBone && re.test(o.name)) b = o; }); return b; };
  const boneWorld = (re) => { const b = findBone(re); return b ? b.getWorldPosition(new THREE.Vector3()) : new THREE.Vector3(0, H * 0.9, 0); };
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.6, flatShading: true, ...o });
  const attach = (obj, re = /head/i) => {
    obj.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.frustumCulled = false; } });
    holder.add(obj); holder.updateMatrixWorld(true);
    const b = findBone(re); (b || holder).attach(obj);
    return obj;
  };
  // the bind-pose box of the vertices that mostly follow a bone (default: the head)
  const boxes = {};
  const boneBox = (re = /^head$/i) => {
    const key = String(re); if (boxes[key]) return boxes[key];
    const box = new THREE.Box3(), v = new THREE.Vector3();
    holder.traverse((o) => {
      if (!o.isSkinnedMesh) return;
      const bi = o.skeleton.bones.findIndex((b) => re.test(b.name)); if (bi < 0) return;
      const si = o.geometry.attributes.skinIndex, sw = o.geometry.attributes.skinWeight;
      for (let i = 0; i < si.count; i++) {
        let w = 0; for (let c = 0; c < 4; c++) if (si.getComponent(i, c) === bi) w += sw.getComponent(i, c);
        if (w > 0.5) { o.getVertexPosition(i, v); box.expandByPoint(o.localToWorld(v)); }
      }
    });
    if (box.isEmpty()) { const p = boneWorld(re); box.setFromCenterAndSize(p, new THREE.Vector3(H * 0.15, H * 0.15, H * 0.15)); }
    return (boxes[key] = box);
  };
  // handy spots on the head: top centre, front centre (face), size
  const head = (re) => {
    const b = boneBox(re), c = b.getCenter(new THREE.Vector3()), size = b.getSize(new THREE.Vector3());
    return { box: b, size, center: c, top: new THREE.Vector3(c.x, b.max.y, c.z), front: new THREE.Vector3(c.x, c.y, b.max.z), chin: new THREE.Vector3(c.x, b.min.y + size.y * 0.25, b.max.z - size.z * 0.15) };
  };
  return {
    H, std, findBone, boneWorld, attach, boneBox, head,
    // Santa hat sitting on top of the head: at = world position of the hat's base centre, r = brim radius
    santaHat(at, r, { color = 0xc0141c, tilt = -0.35, bone = /head/i } = {}) {
      const g = new THREE.Group();
      const cone = new THREE.Mesh(new THREE.ConeGeometry(r * 0.92, r * 2.6, 10), std(color)); cone.position.y = r * 1.3; g.add(cone);
      const brim = new THREE.Mesh(new THREE.TorusGeometry(r * 0.92, r * 0.28, 6, 14), std(0xf6f0e8, { roughness: 1 })); brim.rotation.x = Math.PI / 2; g.add(brim);
      const ball = new THREE.Mesh(new THREE.SphereGeometry(r * 0.32, 8, 6), std(0xf6f0e8, { roughness: 1 })); ball.position.y = r * 2.6; g.add(ball);
      g.position.copy(at); g.rotation.z = tilt; return attach(g, bone);
    },
    // Santa beard hanging off the chin
    beard(at, r, { color = 0xf6f0e8, bone = /head/i } = {}) {
      const g = new THREE.Group();
      const m = std(color, { roughness: 1 });
      const b = new THREE.Mesh(new THREE.ConeGeometry(r, r * 2.2, 8), m); b.rotation.x = Math.PI; b.position.y = -r * 0.9; b.scale.z = 0.6; g.add(b);
      const mo = new THREE.Mesh(new THREE.TorusGeometry(r * 0.55, r * 0.22, 6, 10, Math.PI), m); mo.position.set(0, 0.05 * r, r * 0.4); mo.rotation.z = Math.PI; g.add(mo);
      g.position.copy(at); return attach(g, bone);
    },
    // a red ball gag (or a clown nose, it is the same sphere)
    ball(at, r, color = 0xd0101a, { bone = /head/i, strap = 0, glow = 0 } = {}) {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 10, 8), std(color, { roughness: 0.25, emissive: glow ? color : 0x000000, emissiveIntensity: glow })));
      if (strap) { const s = new THREE.Mesh(new THREE.TorusGeometry(strap, r * 0.18, 5, 18), std(0x141414)); s.rotation.x = Math.PI / 2; s.position.z = -strap * 0.9; g.add(s); }
      g.position.copy(at); return attach(g, bone);
    },
    // spiked leather collar around the neck
    collar(at, r, { bone = /neck/i, spikes = 8 } = {}) {
      const g = new THREE.Group();
      const band = new THREE.Mesh(new THREE.CylinderGeometry(r, r, r * 0.45, 14, 1, true), std(0x141414, { side: THREE.DoubleSide, roughness: 0.35 })); g.add(band);
      for (let i = 0; i < spikes; i++) {
        const a = (i / spikes) * Math.PI * 2, sp = new THREE.Mesh(new THREE.ConeGeometry(r * 0.12, r * 0.4, 5), std(0xc8c8c8, { metalness: 0.8, roughness: 0.3 }));
        sp.position.set(Math.sin(a) * r, 0, Math.cos(a) * r); sp.rotation.set(Math.PI / 2, 0, 0); sp.lookAt(sp.position.clone().multiplyScalar(3)); sp.rotateX(Math.PI / 2); g.add(sp);
      }
      g.position.copy(at); return attach(g, bone);
    },
    // anything else: a mesh at a world position on a bone
    mesh(geo, material, at, bone = /head/i, rot = null) { const m = new THREE.Mesh(geo, material); m.position.copy(at); if (rot) m.rotation.set(...rot); return attach(m, bone); },
  };
}

// ---------- a live enemy ----------
const _v = new THREE.Vector3(), _w = new THREE.Vector3(), FLASH = new THREE.Color(1, 0.15, 0.1);
const hitGeo = new THREE.CylinderGeometry(1, 1, 1, 8); hitGeo.translate(0, 0.5, 0);
const hitMat = new THREE.MeshBasicMaterial({ visible: false });

export class Enemy {
  constructor(tpl, x, z, { champion = false, name = null } = {}) {
    const { def, fam } = tpl;
    this.def = def; this.fam = fam; this.id = def.id; this.champion = champion;
    this.name = name || def.name;
    this.root = cloneSkinned(tpl.holder);
    this.model = this.root.children[0];
    // own materials, so a hit can flash just this one
    this.mats = [];
    this.root.traverse((o) => {
      if (!o.isMesh) return;
      o.material = Array.isArray(o.material) ? o.material.map((m) => m.clone()) : o.material.clone();
      (Array.isArray(o.material) ? o.material : [o.material]).forEach((m) => { if (m.emissive) { m.userData.e0 = m.emissive.clone(); m.userData.ei0 = m.emissiveIntensity; this.mats.push(m); } });
    });
    this.radius = def.radius ?? def.h * 0.22;
    this.hitbox = new THREE.Mesh(hitGeo, hitMat); this.hitbox.scale.set(this.radius * 1.4, def.h * (fam.fly ? 1.3 : 1), this.radius * 1.4);
    this.hitbox.userData.enemy = this; this.root.add(this.hitbox);
    this.pos = this.root.position; this.pos.set(x, 0, z);
    this.home = new THREE.Vector3(x, 0, z);
    this.rot = Math.random() * Math.PI * 2; this.root.rotation.y = this.rot;
    this.maxHp = def.hp; this.hp = def.hp;
    this.state = 'idle'; this.aggro = false; this.cool = 0.5 + Math.random(); this.flash = 0; this.stun = 0;
    this.path = []; this.repath = 0; this.wander = 2 + Math.random() * 4; this.wanderTo = null; this.deadT = 0; this.gone = false;
    this.knock = new THREE.Vector3(); this.bob = Math.random() * 10;
    // animation
    this.mixer = new THREE.AnimationMixer(this.model);
    this.actions = {};
    for (const c of tpl.clips) this.actions[c.name] = this.mixer.clipAction(c);
    this.anim = { ...fam.anims, ...def.anims };
    for (const k of [...this.anim.attack, this.anim.hit, this.anim.death]) {
      const a = this.actions[k]; if (a) { a.setLoop(THREE.LoopOnce, 1); a.clampWhenFinished = true; }
    }
    this.base = null; this.oneShot = null;
    this.mixer.addEventListener('finished', (e) => {
      if (this.oneShot && e.action === this.actions[this.oneShot] && this.state !== 'dead') { e.action.fadeOut(0.15); this.oneShot = null; }
    });
    this.loop(this.anim.idle, 0);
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
    if (this.oneShot && this.oneShot !== name) this.actions[this.oneShot]?.fadeOut(0.08);
    this.oneShot = name;
    a.reset().setEffectiveTimeScale(speed).setEffectiveWeight(1).fadeIn(0.08).play();
    return a.getClip().duration / speed;
  }
  get alive() { return this.state !== 'dead'; }

  // called by the hero's swing (zone.hittables)
  onHit(dmg, dir, w, ctx) {
    if (!this.alive) return;
    this.hp -= dmg; this.aggro = true; this.flash = 0.18;
    this.knock.copy(dir).multiplyScalar((w?.heavy ? 4.5 : 2.5) / Math.max(1, this.def.h * 0.6));
    ctx.onDamage?.(this, dmg, dir, w);
    if (this.hp <= 0) { this.die(ctx); return; }
    // big hits interrupt, small ones only flinch when idle
    if (this.state !== 'attack' || w?.heavy || dmg > this.maxHp * 0.3) {
      this.state = 'hit'; this.stun = Math.min(0.6, this.once(this.anim.hit, 1.4) || 0.35); this.attackT = null;
    }
  }
  die(ctx) {
    this.state = 'dead'; this.hp = 0; this.deadT = 0;
    this.loop(this.anim.idle, 0.1); this.actions[this.base]?.fadeOut(0.1);
    this.once(this.anim.death, 1);
    this.hitbox.visible = false; this.hitbox.removeFromParent();
    ctx.onDeath?.(this);
  }

  update(dt, ctx) {
    const { player, nav, colliders } = ctx;
    const def = this.def, fam = this.fam;
    if (this.flash > 0) {
      this.flash -= dt; const k = Math.max(0, this.flash / 0.18);
      for (const m of this.mats) { m.emissive.copy(m.userData.e0).lerp(FLASH, k); m.emissiveIntensity = m.userData.ei0 + k * 1.5; }
    }
    if (this.state === 'dead') {
      this.deadT += dt;
      this.mixer.update(dt);
      if (fam.fly) this.pos.y = Math.max(0, this.pos.y - dt * 2.5);
      if (this.deadT > 7) this.pos.y -= dt * 0.5; // sink into the floor
      if (this.deadT > 10) { this.gone = true; this.root.removeFromParent(); }
      return;
    }
    // knockback
    if (this.knock.lengthSq() > 1e-4) { this.pos.addScaledVector(this.knock, dt); this.knock.multiplyScalar(Math.exp(-dt * 8)); }
    const dx = player.pos.x - this.pos.x, dz = player.pos.z - this.pos.z;
    const dist = Math.hypot(dx, dz);
    const reach = def.reach + this.radius;
    // notice the hero when close and not behind a wall; the rest of the pack comes along
    if (!this.aggro && player.alive && dist < (def.aggro ?? 7) && (dist < 2 || nav.lineFree(this.pos.x, this.pos.z, player.pos.x, player.pos.z))) {
      this.aggro = true; ctx.onAggro?.(this);
      if (this.pack != null) for (const o of ctx.enemies) if (o.pack === this.pack && o.alive && !o.aggro) o.aggro = true;
    }
    if (this.aggro && (!player.alive || dist > 18)) { this.aggro = false; this.path = []; }
    let move = 0, faceTo = null;
    this.cool -= dt;
    if (this.state === 'hit') {
      this.stun -= dt; if (this.stun <= 0) this.state = this.aggro ? 'chase' : 'idle';
    } else if (this.state === 'attack') {
      this.attackT += dt; faceTo = player.pos;
      const f = this.attackT / this.attackDur;
      if (!this.struck && f >= (def.hitAt ?? fam.hitAt ?? 0.45)) {
        this.struck = true;
        _v.set(Math.sin(this.rot), 0, Math.cos(this.rot));
        if (player.alive && dist < reach + 0.5 && (dist < 0.6 || _v.dot(_w.set(dx, 0, dz).normalize()) > 0.35)) {
          const dmg = def.dmg[0] + Math.floor(Math.random() * (def.dmg[1] - def.dmg[0] + 1));
          ctx.hitPlayer(dmg, this);
        }
      }
      if (f >= 1) { this.state = 'chase'; this.cool = def.rate ?? 1.4; }
    } else if (this.aggro) {
      this.state = 'chase';
      if (dist <= reach) {
        faceTo = player.pos;
        const ang = Math.atan2(dx, dz), diff = Math.abs(Math.atan2(Math.sin(ang - this.rot), Math.cos(ang - this.rot)));
        if (this.cool <= 0 && diff < 0.6) {
          const clip = this.anim.attack[Math.floor(Math.random() * this.anim.attack.length)];
          this.attackDur = Math.max(0.35, this.once(clip, def.atkSpeed ?? 1.15) || 0.8);
          this.attackT = 0; this.struck = false; this.state = 'attack';
        }
      } else {
        // straight at the hero when nothing is in the way, otherwise follow a path
        this.repath -= dt;
        if (nav.lineFree(this.pos.x, this.pos.z, player.pos.x, player.pos.z)) { this.path = [{ x: player.pos.x, z: player.pos.z }]; }
        else if (this.repath <= 0 || !this.path.length) { this.path = nav.find(this.pos, player.pos) || []; this.repath = 0.6 + Math.random() * 0.3; }
        move = def.run;
      }
    } else {
      // idle: shuffle around home now and then
      this.wander -= dt;
      if (this.wander <= 0) {
        this.wander = 3 + Math.random() * 5;
        const a = Math.random() * Math.PI * 2, r = 1 + Math.random() * 2.5;
        const tx = this.home.x + Math.sin(a) * r, tz = this.home.z + Math.cos(a) * r;
        if (nav.lineFree(this.pos.x, this.pos.z, tx, tz)) this.path = [{ x: tx, z: tz }];
      }
      if (this.path.length) move = def.walk;
    }
    if (move > 0 && this.path.length) {
      const wp = this.path[0];
      _v.set(wp.x - this.pos.x, 0, wp.z - this.pos.z);
      const d = _v.length();
      if (d < 0.15) this.path.shift();
      else { _v.divideScalar(d); this.pos.addScaledVector(_v, Math.min(d, move * dt)); faceTo = _w.set(wp.x, 0, wp.z); }
    } else move = 0;
    // keep out of walls and off each other and the hero
    for (const o of ctx.enemies) {
      if (o === this || !o.alive) continue;
      const ox = this.pos.x - o.pos.x, oz = this.pos.z - o.pos.z, rr = this.radius + o.radius, d2 = ox * ox + oz * oz;
      if (d2 < rr * rr && d2 > 1e-6) { const d = Math.sqrt(d2), p = (rr - d) * 0.5; this.pos.x += (ox / d) * p; this.pos.z += (oz / d) * p; }
    }
    if (player.alive) {
      const rr = this.radius + 0.38;
      if (dist < rr && dist > 1e-4) { this.pos.x -= (dx / dist) * (rr - dist); this.pos.z -= (dz / dist) * (rr - dist); }
    }
    resolveCollision(this.pos, colliders, Math.min(this.radius, 0.5));
    if (faceTo) {
      const want = Math.atan2(faceTo.x - this.pos.x, faceTo.z - this.pos.z);
      let diff = want - this.rot; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      this.rot += diff * Math.min(1, dt * (def.turn ?? 8));
    }
    this.root.rotation.y = this.rot;
    if (fam.fly) { this.bob += dt; this.pos.y = (def.hover ?? 0.5) + Math.sin(this.bob * 2.2) * 0.15; }
    // animation
    if (this.state !== 'attack' && this.state !== 'hit') {
      if (move >= def.run - 0.01 && this.state === 'chase') this.loop(this.anim.run, 0.2, def.runAnim ?? 1);
      else if (move > 0) this.loop(this.anim.walk, 0.25, def.walkAnim ?? 1);
      else this.loop(this.anim.idle, 0.3);
    }
    this.mixer.update(dt);
  }
}

// ---------- placing a zone's monsters ----------
// def.monsters = [[typeId, count], ...] (+ { champion: typeId, name }) . Spots are free nav cells that
// the start can reach, away from every doorway and arrival point, spread out a bit.
function rng(seed) { let s = seed >>> 0 || 1; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); }
export function pickSpots(zone, nav, n, seed) {
  const rand = rng(seed);
  const start = zone.spawns.start || Object.values(zone.spawns)[0];
  // flood fill from the start: only reachable cells
  const W = nav.w, H = nav.h, seen = new Uint8Array(W * H), q = [];
  const s0 = nav.nearestFree(...nav.toCell(start.x, start.z));
  if (!s0) return [];
  q.push(s0[1] * W + s0[0]); seen[q[0]] = 1;
  const cells = [];
  while (q.length) {
    const c = q.pop(), cx = c % W, cz = (c / W) | 0; cells.push(c);
    for (const [ax, az] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = cx + ax, nz = cz + az, ni = nz * W + nx;
      if (nav.free(nx, nz) && !seen[ni]) { seen[ni] = 1; q.push(ni); }
    }
  }
  const avoid = [...Object.values(zone.spawns), ...zone.doors.map((d) => d.target || d.spawn).filter(Boolean)];
  let clear = 6; // metres from doorways; relaxed in small rooms until everyone fits
  const ok = (p, sp) => avoid.every((a) => Math.hypot(a.x - p.x, a.z - p.z) > clear) && sp.every((o) => Math.hypot(o.x - p.x, o.z - p.z) > 1.6)
    // not hugging a wall: neighbours free too
    && [[1, 0], [-1, 0], [0, 1], [0, -1]].every(([ax, az]) => nav.free(...nav.toCell(p.x + ax * 0.6, p.z + az * 0.6)));
  const spots = [];
  for (let tries = 0; spots.length < n && tries < 6000; tries++) {
    if (tries && tries % 1500 === 0) clear = Math.max(3, clear - 1);
    const c = cells[Math.floor(rand() * cells.length)], p = nav.center(c % W, (c / W) | 0);
    if (ok(p, spots)) spots.push(p);
  }
  return spots;
}

export function zoneEnemyTypes(def) {
  const ids = new Set((def.monsters || []).map(([id]) => id));
  if (def.champion) ids.add(def.champion.type);
  return [...ids];
}

// Dungeon zones: monsters stand in packs at the map's pack spots (a mix of types in each),
// the champion at the boss spot. Members stand around their pack's spot, never through a wall.
function placePacks(zone, nav, list, rand) {
  const out = [], taken = [];
  const champ = list.filter((e) => e.champion), mobs = list.filter((e) => !e.champion);
  for (let i = mobs.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [mobs[i], mobs[j]] = [mobs[j], mobs[i]]; }
  const packs = zone.packs.map((p, i) => ({ ...p, id: i, members: [] }));
  mobs.forEach((e, i) => packs[i % packs.length].members.push(e));
  const spotNear = (cx, cz, minD) => {
    for (let r = 0; r < 4; r += 0.35) for (let a = 0, n = r ? 7 : 1; a < n; a++) {
      const ang = rand() * Math.PI * 2, x = cx + Math.cos(ang) * r, z = cz + Math.sin(ang) * r;
      const c = nav.toCell(x, z);
      if (!nav.free(...c) || !nav.lineFree(cx, cz, x, z)) continue;
      if (taken.some((t) => Math.hypot(t.x - x, t.z - z) < minD)) continue;
      return { x, z };
    }
    return null;
  };
  for (const p of packs) for (const e of p.members) {
    const s = spotNear(p.x, p.z, 1.15); if (!s) continue;
    taken.push(s); out.push({ e, x: s.x, z: s.z, pack: p.id });
  }
  for (const e of champ) {
    const b = zone.bossSpot || packs[packs.length - 1];
    const s = spotNear(b.x, b.z, 1.6) || b; taken.push(s); out.push({ e, x: s.x, z: s.z, pack: 'boss' });
  }
  return out;
}

// No two of a kind look quite alike: a little bigger or smaller, a slightly different skin.
function vary(en, rand) {
  if (en.champion) return en;
  const s = 0.84 + rand() * 0.32;
  en.size = s;
  en.root.scale.multiplyScalar(s); en.radius *= s;
  en.maxHp = en.hp = Math.max(1, Math.round(en.def.hp * (0.6 + 0.4 * s * s)));
  if (s > 1.1) en.name = pickName(['Hulking', 'Big Fat', 'Swollen', 'Chonky'], rand) + ' ' + en.name;
  else if (s < 0.9) en.name = pickName(['Runty', 'Little', 'Scrawny', 'Half-Size'], rand) + ' ' + en.name;
  const dh = (rand() - 0.5) * 0.1, ds = (rand() - 0.5) * 0.25, dl = (rand() - 0.5) * 0.16;
  const done = new Set();
  en.root.traverse((o) => {
    if (!o.isMesh || o === en.hitbox) return;
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
      if (done.has(m) || !m.color) continue; done.add(m);
      m.color.offsetHSL(dh, ds, dl * (m.map ? 0.6 : 1));
    }
  });
  return en;
}
const pickName = (a, rand) => a[Math.floor(rand() * a.length)];

// Builds the enemies for a zone (once the models are loaded). Returns Enemy[].
export async function spawnZoneEnemies(zone, nav, seed = 1) {
  const def = zone.def;
  const list = [];
  for (const [id, n] of def.monsters || []) for (let i = 0; i < n; i++) list.push({ id });
  if (def.champion) list.push({ id: def.champion.type, champion: true, name: def.champion.name });
  if (!list.length) return [];
  const tpls = Object.fromEntries(await Promise.all(zoneEnemyTypes(def).map(async (id) => [id, await loadEnemyType(id)])));
  const rand = rng(seed * 31 + 7);
  if (zone.packs?.length) {
    return placePacks(zone, nav, list, rand).map(({ e, x, z, pack }) => {
      const en = vary(new Enemy(pickBody(tpls[e.id], rand), x, z, e), rand); en.pack = pack; return en;
    });
  }
  const spots = pickSpots(zone, nav, list.length, seed);
  // the champion goes to the spot furthest from the start
  const st = zone.spawns.start || Object.values(zone.spawns)[0];
  spots.sort((a, b) => Math.hypot(a.x - st.x, a.z - st.z) - Math.hypot(b.x - st.x, b.z - st.z));
  return list.sort((a, b) => (a.champion ? 1 : 0) - (b.champion ? 1 : 0)).slice(0, spots.length).map((e, i) => {
    const sp = e.champion ? spots[spots.length - 1] : spots[i];
    return vary(new Enemy(pickBody(tpls[e.id], rand), sp.x, sp.z, e), rand);
  });
}

export { ENEMY_TYPES };
