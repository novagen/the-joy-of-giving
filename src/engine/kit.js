import * as THREE from 'three';
import { signTex, rand, rr } from './textures.js';

// ZoneKit: a little builder each zone uses to place geometry, colliders,
// doors, lights and per-frame updaters. Units are metres, y is up.

const PROXY_MAT = new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }); // hit-test only, never drawn
const matCache = new Map();
export function mat(color, opts = {}) {
  const key = color + JSON.stringify(opts, (k, v) => (v && v.isTexture ? v.uuid : v));
  if (!matCache.has(key)) {
    matCache.set(key, new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, flatShading: true, ...opts }));
  }
  return matCache.get(key);
}
export const glow = (color, intensity = 2) =>
  new THREE.MeshStandardMaterial({ color: 0x000000, emissive: color, emissiveIntensity: intensity, flatShading: true });

// toggling transparency needs a shader recompile in three.js, so only flag it on change
function setTransparent(m, v) { if (m.transparent !== v) { m.transparent = v; m.needsUpdate = true; } }

const DIRS = {
  n: { nx: 0, nz: 1 }, // door on the north (-z) wall, walk north (-z) into it, room interior is +z of it
  s: { nx: 0, nz: -1 },
  w: { nx: 1, nz: 0 },
  e: { nx: -1, nz: 0 },
};

export class ZoneKit {
  constructor(def) {
    this.def = def;
    this.group = new THREE.Group();
    this.colliders = [];
    this.doors = [];
    this.spawns = {};
    this.updaters = [];
    this.bounds = def.bounds; // {minX,maxX,minZ,maxZ}
    this.blinkMats = [];
  }

  add(o) { this.group.add(o); return o; }
  at(o, x, y, z) { o.position.set(x, y, z); return this.add(o); }
  update(fn) { this.updaters.push(fn); }

  collider(minX, maxX, minZ, maxZ) { this.colliders.push({ minX, maxX, minZ, maxZ }); }

  // Box with its BOTTOM at y.
  box(w, h, d, material, x, y, z, { collide = true, rotY = 0, shadow = true, pad = 0 } = {}) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y + h / 2, z);
    m.rotation.y = rotY;
    m.castShadow = shadow; m.receiveShadow = true;
    this.add(m);
    if (collide && y < 1.6) {
      const c = Math.abs(Math.cos(rotY)), s = Math.abs(Math.sin(rotY));
      const hx = (w * c + d * s) / 2 + pad, hz = (w * s + d * c) / 2 + pad;
      this.collider(x - hx, x + hx, z - hz, z + hz);
    }
    return m;
  }

  cyl(rTop, rBot, h, material, x, y, z, { seg = 10, collide = true, shadow = true } = {}) {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg), material);
    m.position.set(x, y + h / 2, z);
    m.castShadow = shadow; m.receiveShadow = true;
    this.add(m);
    if (collide && y < 1.6) { const r = Math.max(rTop, rBot) * 0.9; this.collider(x - r, x + r, z - r, z + r); }
    return m;
  }

  sphere(r, material, x, y, z, { seg = 10, collide = false, shadow = true } = {}) {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, Math.max(6, seg - 2)), material);
    m.position.set(x, y, z);
    m.castShadow = shadow;
    this.add(m);
    if (collide) this.collider(x - r * 0.9, x + r * 0.9, z - r * 0.9, z + r * 0.9);
    return m;
  }

  cone(r, h, material, x, y, z, { seg = 8, collide = false } = {}) {
    const m = new THREE.Mesh(new THREE.ConeGeometry(r, h, seg), material);
    m.position.set(x, y + h / 2, z);
    m.castShadow = true;
    this.add(m);
    if (collide) this.collider(x - r * 0.7, x + r * 0.7, z - r * 0.7, z + r * 0.7);
    return m;
  }

  // Flat decal on the floor (e.g. carpet, stains)
  decal(tex, w, d, x, z, { y = 0.01, rot = 0, opacity = 1, transparent = true } = {}) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
      new THREE.MeshStandardMaterial({ map: tex, transparent, opacity, roughness: 0.95, depthWrite: !transparent, polygonOffset: true, polygonOffsetFactor: -1 }));
    m.rotation.x = -Math.PI / 2; m.rotation.z = rot;
    m.position.set(x, y, z);
    m.receiveShadow = true;
    return this.add(m);
  }

  floor(tex, minX, maxX, minZ, maxZ, { color = 0xffffff, y = 0 } = {}) {
    const w = maxX - minX, d = maxZ - minZ;
    if (tex && tex.repeat) tex.repeat.set(w / 4, d / 4);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ map: tex, color, roughness: 0.9 }));
    m.rotation.x = -Math.PI / 2;
    m.position.set((minX + maxX) / 2, y, (minZ + maxZ) / 2);
    m.receiveShadow = true;
    return this.add(m);
  }

  // A vertical sign plane. facing: rotation about y. Default faces +z (towards camera side).
  sign(text, x, y, z, { w = 3, h = 0.9, rotY = 0, opts = {}, emissive = 0.6 } = {}) {
    const tex = signTex(text, { w: 512, h: Math.round(512 * h / w), ...opts });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h),
      new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: emissive, transparent: !opts.bg && opts.bg !== undefined, roughness: 0.8 }));
    m.position.set(x, y, z); m.rotation.y = rotY;
    return this.add(m);
  }

  picture(tex, x, y, z, w, h, rotY = 0) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.7 }));
    m.position.set(x, y, z); m.rotation.y = rotY;
    return this.add(m);
  }

  // Point light with optional flicker
  light(color, intensity, x, y, z, { distance = 12, flicker = 0, decay = 1.6 } = {}) {
    const l = new THREE.PointLight(color, intensity, distance, decay);
    l.position.set(x, y, z);
    this.add(l);
    if (flicker) {
      const base = intensity, ph = rand() * 10;
      this.update((dt, t) => { l.intensity = base * (1 - flicker / 2 + flicker * (0.5 + 0.5 * Math.sin(t * 13 + ph) * Math.sin(t * 7.3 + ph * 2))); });
    }
    return l;
  }

  // Sun/moon with shadows sized to the zone
  sun(color, intensity, dir = [8, 14, 6]) {
    const b = this.bounds;
    const cx = (b.minX + b.maxX) / 2, cz = (b.minZ + b.maxZ) / 2;
    const l = new THREE.DirectionalLight(color, intensity);
    l.position.set(cx + dir[0], dir[1], cz + dir[2]);
    l.target.position.set(cx, 0, cz);
    l.castShadow = true;
    const half = Math.max(b.maxX - b.minX, b.maxZ - b.minZ) / 2 + 4;
    Object.assign(l.shadow.camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 80 });
    const res = half > 30 ? 4096 : 2048;
    l.shadow.mapSize.set(res, res);
    l.shadow.bias = -0.0008; l.shadow.normalBias = 0.03;
    this.add(l); this.add(l.target);
    return l;
  }

  ambient(sky, ground, intensity) { this.add(new THREE.HemisphereLight(sky, ground, intensity)); }

  // Christmas light string between points (array of [x,y,z]).
  lights(points, { spacing = 0.45, size = 0.06, colors = [0xff2020, 0x20ff40, 0x3060ff, 0xffc020], parent = null } = {}) {
    if (!this.blinkMats.length) {
      this.blinkMats = colors.map((c) => glow(c, 2.5));
      const mats = this.blinkMats;
      this.update((dt, t) => mats.forEach((m, i) => { m.emissiveIntensity = Math.sin(t * 3 + i * 1.7) > -0.3 ? 2.8 : 0.3; }));
    }
    const geo = new THREE.SphereGeometry(size, 6, 4);
    let k = 0;
    for (let i = 0; i < points.length - 1; i++) {
      const a = new THREE.Vector3(...points[i]), b = new THREE.Vector3(...points[i + 1]);
      const n = Math.max(1, Math.floor(a.distanceTo(b) / spacing));
      for (let j = 0; j < n; j++) {
        const p = a.clone().lerp(b, j / n);
        p.y -= Math.sin((j / n) * Math.PI) * 0.15; // sag
        const m = new THREE.Mesh(geo, this.blinkMats[k++ % this.blinkMats.length]);
        m.position.copy(p); (parent || this.group).add(m);
      }
    }
  }

  /*
   * Doors / passages.
   * side: which wall the door sits in (n = -z wall, s = +z, w = -x, e = +x) or 'floor'.
   * The player walks INTO the door from the room interior. Arriving here, they spawn
   * just inside the room in front of it.
   */
  door({ id, x, z, side = 'n', w = 2, to, toDoor, label, sub = '', style = 'frame', color = 0x220000, glowColor = 0xff3010, h = 2.6, sign = true, signText = null, signOpts = {}, facade = false }) {
    const d = side === 'floor' ? { nx: 0, nz: 1 } : DIRS[side];
    const door = { id, x, z, side, w, to, toDoor, label, sub, fade: 1, fadeMats: [] };
    if (side === 'n' || side === 's') {
      door.rect = d.nz > 0 ? { minX: x - w / 2, maxX: x + w / 2, minZ: z - 1, maxZ: z + 1.1 } : { minX: x - w / 2, maxX: x + w / 2, minZ: z - 1.1, maxZ: z + 1 };
      // block walking through and out of the world
      this.collider(x - w / 2 - 0.2, x + w / 2 + 0.2, z - d.nz * 1.0 - 0.15, z - d.nz * 1.0 + 0.15);
    } else if (side === 'w' || side === 'e') {
      door.rect = d.nx > 0 ? { minX: x - 1, maxX: x + 1.1, minZ: z - w / 2, maxZ: z + w / 2 } : { minX: x - 1.1, maxX: x + 1, minZ: z - w / 2, maxZ: z + w / 2 };
      this.collider(x - d.nx * 1.0 - 0.15, x - d.nx * 1.0 + 0.15, z - w / 2 - 0.2, z + w / 2 + 0.2);
    } else { // floor hatch
      door.rect = { minX: x - w / 2, maxX: x + w / 2, minZ: z - w / 2, maxZ: z + w / 2 };
    }
    door.spawn = side === 'floor' ? { x, z: z + w / 2 + 0.9 } : { x: x + d.nx * 1.7, z: z + d.nz * 1.7 };
    door.target = side === 'floor' ? { x, z } : { x: x + d.nx * 0.8, z: z + d.nz * 0.8 };
    this.doors.push(door);
    this.spawns[id] = door.spawn;

    // visuals
    const rotY = side === 'n' ? 0 : side === 's' ? Math.PI : side === 'w' ? Math.PI / 2 : -Math.PI / 2;
    const g = new THREE.Group();
    g.position.set(x, 0, z); g.rotation.y = rotY;
    if (side === 'floor') {
      const hatch = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, w), mat(0x2a1a10));
      hatch.position.y = 0.03; hatch.receiveShadow = true; g.add(hatch);
      const hole = new THREE.Mesh(new THREE.PlaneGeometry(w * 0.8, w * 0.8), glow(glowColor, 1.2));
      hole.rotation.x = -Math.PI / 2; hole.position.y = 0.065; g.add(hole);
      door.glowMesh = hole;
    } else if (style !== 'none') {
      const frameMat = mat(style === 'frame' ? 0x3a2414 : color);
      const fd = facade ? 0.3 : 0.47; // deeper than the wall so faces never coincide
      const postL = new THREE.Mesh(new THREE.BoxGeometry(0.25, h, fd), frameMat); postL.position.set(-w / 2 - 0.12, h / 2, 0);
      const postR = postL.clone(); postR.position.x = w / 2 + 0.12;
      const lintel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.5, 0.3, fd), frameMat); lintel.position.set(0, h + 0.15, 0);
      [postL, postR, lintel].forEach((m) => { m.castShadow = true; g.add(m); });
      const portal = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.55 }));
      portal.position.set(0, h / 2, facade ? 0.07 : -0.12); g.add(portal);
      const dark = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: 0x050000 }));
      dark.position.set(0, h / 2, facade ? 0.035 : -0.3); g.add(dark);
      door.glowMesh = portal;
    }
    const ph = rand() * 6;
    if (door.glowMesh) this.update((dt, t) => {
      const m = door.glowMesh.material;
      if (side !== 'floor') m.opacity = (0.35 + 0.25 * (0.5 + 0.5 * Math.sin(t * 2.5 + ph))) * door.fade;
      else m.emissiveIntensity = 0.25 + 0.5 * (0.5 + 0.5 * Math.sin(t * 2.5 + ph));
    });
    if (sign && side !== 'floor') {
      const tex = signTex(signText || label.toUpperCase(), { w: 512, h: 128, drip: true, ...signOpts });
      const s = new THREE.Mesh(new THREE.PlaneGeometry(Math.max(w + 0.6, 2.4), Math.max(w + 0.6, 2.4) / 4),
        new THREE.MeshStandardMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.5 }));
      s.position.set(0, h + 0.7, 0.2); g.add(s);
    }
    if (side !== 'floor') { // glowing threshold on the floor, so a door stays findable even when faded
      const th = new THREE.Mesh(new THREE.PlaneGeometry(w, 0.9), new THREE.MeshBasicMaterial({ color: glowColor, transparent: true, opacity: 0.28, depthWrite: false }));
      th.rotation.x = -Math.PI / 2; th.position.set(0, 0.025, 0.55); g.add(th);
    }
    // own materials so the door can fade with its wall or building
    g.traverse((o) => { if (o.isMesh && o !== door.glowMesh) { o.material = o.material.clone(); door.fadeMats.push(o.material); } });
    this.add(g);
    door.group = g;
    return door;
  }

  setDoorFade(door, f) {
    door.fade = f;
    for (const m of door.fadeMats) {
      if (m.userData.baseOpacity === undefined) m.userData.baseOpacity = m.opacity;
      m.opacity = m.userData.baseOpacity * f;
      setTransparent(m, f < 0.99 || m.userData.baseOpacity < 1);
      m.depthWrite = f > 0.5 && m.userData.baseOpacity >= 1;
    }
  }

  // A door in a building's front fades together with the building.
  linkDoor(obj, door) {
    const o = this.occluders?.find((e) => e.obj === obj);
    if (o) o.doors.push(door);
  }

  spawn(id, x, z) { this.spawns[id] = { x, z }; }

  // Big things (buildings) that fade out when they stand between the camera and the hero.
  occluder(obj, { side = null, mode = 'fade' } = {}) {
    if (!this.occluders) {
      this.occluders = [];
      // A building only counts as "in the way" when its real shape (not its bounding
      // box) lies on the line from some part of the hero to the camera. Standing in
      // front of a building never hides it.
      const rc = new THREE.Raycaster(), from = new THREE.Vector3(), dir = new THREE.Vector3();
      const HERO_PTS = [0.25, 0.9, 1.6], SKIN = 0.25;
      const hides = (o, player, camera) => {
        for (const y of HERO_PTS) {
          from.set(player.pos.x, y, player.pos.z);
          const maxD = camera.position.distanceTo(from);
          dir.copy(camera.position).sub(from).normalize();
          rc.ray.origin.copy(from); rc.ray.direction.copy(dir); rc.near = SKIN; rc.far = maxD;
          if (!rc.ray.intersectsBox(o.box)) continue;
          if (rc.intersectObjects(o.proxy, false).length) return true;
        }
        return false;
      };
      this.update((dt, t, player, camera) => {
        if (!camera || !player) return;
        for (const o of this.occluders) {
          const blocking = hides(o, player, camera);
          const wallCut = o.side && this.wallCut ? this.wallCut(o.side) : 0; // 1 = its wall is cut away
          const target = blocking ? 0.15 : 1 - 0.85 * wallCut;
          o.fade += (target - o.fade) * Math.min(1, dt * 8);
          if (o.mode === 'cut') { // buildings: cut down to a stub like the room walls, stay solid
            const sy = 0.12 + 0.88 * (o.fade - 0.15) / 0.85;
            o.obj.scale.y = sy;
            const showTop = sy > 0.5; // roofs, steeples and the like vanish while cut
            if (showTop !== o.showTop) { o.showTop = showTop; o.obj.children.forEach((c) => { if (c.userData.top || c.userData.extra) c.visible = showTop; }); }
            for (const d of o.doors) d.group.scale.y = sy;
            continue;
          }
          const solid = o.fade > 0.5;
          if (solid !== o.solid) { o.solid = solid; for (const m of o.meshes) m.castShadow = solid && m.userData.cast; }
          for (const m of o.mats) { m.opacity = o.fade; setTransparent(m, o.fade < 0.99); m.depthWrite = o.fade > 0.5; }
          for (const b of o.bulbs) b.visible = o.fade > 0.6;
          for (const d of o.doors) this.setDoorFade(d, o.fade);
        }
      });
    }
    const mats = [], bulbs = [], meshes = [];
    if (mode !== 'cut') obj.traverse((m) => {
      if (!m.isMesh) return;
      m.userData.cast = m.castShadow; meshes.push(m);
      if (this.blinkMats.includes(m.material)) { bulbs.push(m); return; }
      m.material = m.material.clone(); mats.push(m.material);
    });
    obj.updateMatrixWorld(true);
    // Frozen full-size copy of the shape, used only for the hiding test, so cutting
    // the building down never changes the answer (no flicker).
    const proxy = [];
    obj.traverse((m) => {
      if (!m.isMesh || !m.geometry) return;
      const p = new THREE.Mesh(m.geometry, PROXY_MAT);
      p.matrixAutoUpdate = false; p.matrixWorld.copy(m.matrixWorld); proxy.push(p);
    });
    this.occluders.push({ obj, side, mode, proxy, box: new THREE.Box3().setFromObject(obj, true), mats, bulbs, meshes, doors: [], fade: 1, solid: true });
    return obj;
  }

  /*
   * Room: four walls on the bounds with gaps for doors. Whichever walls face the
   * camera are cut down so you can see in (Diablo/Sims style). This follows the
   * camera as it rotates.
   */
  room({ wallMat, h = 3.4, low = 0.55, t = 0.35, trim = null } = {}) {
    const b = this.bounds;
    const gaps = { n: [], s: [], w: [], e: [] };
    for (const d of this.doors) if (gaps[d.side]) gaps[d.side].push(d.side === 'n' || d.side === 's' ? [d.x - d.w / 2, d.x + d.w / 2] : [d.z - d.w / 2, d.z + d.w / 2]);
    const run = (a0, a1, list) => { // split [a0,a1] by gaps
      list.sort((p, q) => p[0] - q[0]);
      const segs = []; let cur = a0;
      for (const [g0, g1] of list) { if (g0 > cur) segs.push([cur, g0]); cur = Math.max(cur, g1); }
      if (cur < a1) segs.push([cur, a1]);
      return segs;
    };
    const walls = { n: [], s: [], w: [], e: [] };
    const wall = (side, horiz, fixed, a0, a1) => {
      const len = a1 - a0; if (len < 0.05) return;
      const mid = (a0 + a1) / 2;
      walls[side].push(horiz ? this.box(len, h, t, wallMat, mid, 0, fixed) : this.box(t, h, len, wallMat, fixed, 0, mid));
      if (trim) {
        if (horiz) this.box(len, 0.25, t + 0.06, trim, mid, 0, fixed, { collide: false });
        else this.box(t + 0.06, 0.25, len, trim, fixed, 0, mid, { collide: false });
      }
    };
    run(b.minX, b.maxX, gaps.n).forEach(([a, c]) => wall('n', true, b.minZ, a, c));
    run(b.minX, b.maxX, gaps.s).forEach(([a, c]) => wall('s', true, b.maxZ, a, c));
    run(b.minZ, b.maxZ, gaps.w).forEach(([a, c]) => wall('w', false, b.minX, a, c));
    run(b.minZ, b.maxZ, gaps.e).forEach(([a, c]) => wall('e', false, b.maxX, a, c));
    const wallDoors = this.doors.filter((d) => walls[d.side]);
    const wallSet = new Set(Object.values(walls).flat());
    let mounted = null;
    const OUT = { n: [0, -1], s: [0, 1], w: [-1, 0], e: [1, 0] };
    const cut = { n: 1, s: 1, w: 1, e: 1 };
    const lowS = low / h;
    this.wallCut = (side) => (1 - cut[side]) / (1 - lowS);
    this.update((dt, t2, player, camera) => {
      if (!camera || !player) return;
      const cx = camera.position.x - player.pos.x, cz = camera.position.z - player.pos.z;
      const len = Math.hypot(cx, cz) || 1;
      for (const side in walls) {
        const facing = (OUT[side][0] * cx + OUT[side][1] * cz) / len > 0.2;
        const target = facing ? lowS : 1;
        cut[side] += (target - cut[side]) * Math.min(1, dt * 8);
        for (const m of walls[side]) { m.scale.y = cut[side]; m.position.y = (h * cut[side]) / 2; }
      }
      for (const d of wallDoors) this.setDoorFade(d, 0.15 + 0.85 * (cut[d.side] - lowS) / (1 - lowS));
      // things hung on a wall (signs, pictures, windows, light strings, chains) go with it
      if (!mounted) mounted = this.findWallMounted(b, low, wallSet);
      for (const m of mounted) {
        const f = 1 - 0.9 * this.wallCut(m.side);
        if (m.bulb) m.obj.visible = f > 0.6;
        else { m.obj.material.opacity = m.base * f; setTransparent(m.obj.material, f < 0.99 || m.base < 1); m.obj.material.depthWrite = f > 0.5 && m.base >= 1; }
      }
    });
  }

  findWallMounted(b, low, wallSet) {
    const out = [], skip = new Set((this.occluders || []).map((o) => o.obj));
    for (const d of this.doors) if (d.group) skip.add(d.group);
    const near = 0.75;
    for (const o of this.group.children) {
      if (!o.isMesh || wallSet.has(o) || skip.has(o)) continue;
      const p = o.position;
      if (p.y < low + 0.3) continue;
      let side = null;
      if (Math.abs(p.z - b.minZ) < near) side = 'n'; else if (Math.abs(p.z - b.maxZ) < near) side = 's';
      else if (Math.abs(p.x - b.minX) < near) side = 'w'; else if (Math.abs(p.x - b.maxX) < near) side = 'e';
      if (!side) continue;
      if (this.blinkMats.includes(o.material)) { out.push({ obj: o, side, bulb: true }); continue; }
      o.material = o.material.clone();
      out.push({ obj: o, side, base: o.material.opacity });
    }
    return out;
  }

  // Invisible boundary for outdoor zones
  fence() {
    const b = this.bounds;
    this.collider(b.minX - 1, b.maxX + 1, b.minZ - 1, b.minZ);
    this.collider(b.minX - 1, b.maxX + 1, b.maxZ, b.maxZ + 1);
    this.collider(b.minX - 1, b.minX, b.minZ - 1, b.maxZ + 1);
    this.collider(b.maxX, b.maxX + 1, b.minZ - 1, b.maxZ + 1);
  }

  // Falling snow inside bounds
  snow(count = 1500, color = 0xffffff, speed = 1) {
    const b = this.bounds;
    const geo = new THREE.BufferGeometry();
    const pos = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) { pos[i * 3] = rr(b.minX, b.maxX); pos[i * 3 + 1] = rr(0, 14); pos[i * 3 + 2] = rr(b.minZ, b.maxZ + 6); }
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.09, transparent: true, opacity: 0.85, depthWrite: false }));
    this.add(pts);
    this.update((dt, t) => {
      for (let i = 0; i < count; i++) {
        pos[i * 3 + 1] -= dt * speed * (0.8 + (i % 7) * 0.08);
        pos[i * 3] += Math.sin(t + i) * dt * 0.3;
        if (pos[i * 3 + 1] < 0) pos[i * 3 + 1] = 14;
      }
      geo.attributes.position.needsUpdate = true;
    });
  }

  finish() {
    return {
      def: this.def,
      group: this.group,
      colliders: this.colliders,
      doors: this.doors,
      spawns: this.spawns,
      bounds: this.bounds,
      updaters: this.updaters,
      occluders: this.occluders || [],
      layout: this.layout || null, // dungeon zones: the parsed ASCII map (minimap, spawns)
      packs: this.packs || null, // dungeon zones: where monster packs stand
      bossSpot: this.bossSpot || null,
    };
  }
}

// ---------- reusable props ----------

export function xmasTree(kit, x, z, s = 1, { lights = true, star = true, dead = false } = {}) {
  const green = mat(dead ? 0x4a4a2a : 0x1f5a2a);
  kit.cyl(0.15 * s, 0.2 * s, 0.6 * s, mat(0x4a2a14), x, 0, z, { collide: true });
  for (let i = 0; i < 4; i++) {
    const r = (1.3 - i * 0.28) * s, y = (0.4 + i * 0.65) * s;
    const c = kit.cone(r, 1.1 * s, green, x, y, z, { seg: 8 });
    if (dead) c.rotation.z = (i - 1.5) * 0.12;
  }
  kit.collider(x - 0.9 * s, x + 0.9 * s, z - 0.9 * s, z + 0.9 * s);
  if (star) kit.at(new THREE.Mesh(new THREE.OctahedronGeometry(0.22 * s), glow(0xffd040, 2)), x, 3.4 * s, z);
  if (lights) {
    const pts = [];
    for (let a = 0; a < Math.PI * 7; a += 0.5) {
      const y = 0.6 * s + a * 0.12 * s, r = (1.25 - a * 0.045) * s;
      pts.push([x + Math.cos(a) * r, y, z + Math.sin(a) * r]);
    }
    kit.lights(pts, { spacing: 0.35 });
  }
  return { x, z };
}

export function present(kit, x, z, s = 0.5, color = 0xb01818, ribbon = 0xffd040) {
  kit.box(s, s * 0.8, s, mat(color), x, 0, z, { collide: false });
  kit.box(s * 1.02, s * 0.82, s * 0.15, mat(ribbon), x, 0, z, { collide: false, shadow: false });
  kit.box(s * 0.15, s * 0.82, s * 1.02, mat(ribbon), x, 0, z, { collide: false, shadow: false });
}

export function candle(kit, x, y, z, light = false) {
  kit.cyl(0.05, 0.05, 0.3, mat(0xf0e6c8), x, y, z, { collide: false, shadow: false });
  const f = kit.sphere(0.045, glow(0xffa030, 3), x, y + 0.35, z, { shadow: false });
  f.scale.y = 1.6;
  if (light) kit.light(0xff9a40, 1.2, x, y + 0.6, z, { distance: 5, flicker: 0.5 });
}

export function snowman(kit, x, z, s = 1, { hat = true, evil = false } = {}) {
  const w = mat(0xf2f6fa);
  kit.sphere(0.6 * s, w, x, 0.55 * s, z, { collide: true });
  kit.sphere(0.45 * s, w, x, 1.4 * s, z);
  kit.sphere(0.32 * s, w, x, 2.05 * s, z);
  kit.cone(0.06 * s, 0.4 * s, mat(0xff7a10), x, 2.05 * s, z + 0.3 * s).rotation.x = Math.PI / 2;
  const eye = evil ? glow(0xff1010, 3) : mat(0x111111);
  kit.sphere(0.05 * s, eye, x - 0.12 * s, 2.15 * s, z + 0.28 * s);
  kit.sphere(0.05 * s, eye, x + 0.12 * s, 2.15 * s, z + 0.28 * s);
  if (hat) {
    kit.cyl(0.4 * s, 0.4 * s, 0.04 * s, mat(0x111111), x, 2.3 * s, z, { collide: false });
    kit.cyl(0.25 * s, 0.25 * s, 0.5 * s, mat(0x111111), x, 2.32 * s, z, { collide: false });
  }
}

export function lamppost(kit, x, z, color = 0xffb060) {
  kit.cyl(0.08, 0.12, 4, mat(0x1a1a1a), x, 0, z);
  kit.box(0.5, 0.35, 0.5, glow(color, 1.5), x, 4, z, { collide: false, shadow: false });
  kit.light(color, 6, x, 3.8, z, { distance: 11 });
}

export function car(kit, x, z, color = 0x6a1a1a, rotY = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY;
  const body = new THREE.Mesh(new THREE.BoxGeometry(4, 0.8, 1.8), mat(color)); body.position.y = 0.6;
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.7, 1.6), mat(color)); top.position.set(-0.2, 1.35, 0);
  const snowTop = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.15, 1.65), mat(0xf0f4f8)); snowTop.position.set(-0.2, 1.75, 0);
  const win = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.45, 1.5), mat(0x223040, { roughness: 0.2 })); win.position.set(-0.2, 1.38, 0);
  g.add(body, top, snowTop, win);
  for (const [wx, wz] of [[-1.3, 0.85], [1.3, 0.85], [-1.3, -0.85], [1.3, -0.85]]) {
    const wh = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.25, 10), mat(0x111111));
    wh.rotation.x = Math.PI / 2; wh.position.set(wx, 0.35, wz); g.add(wh);
  }
  g.traverse((o) => { o.castShadow = true; o.receiveShadow = true; });
  kit.add(g);
  const c = Math.abs(Math.cos(rotY)), s = Math.abs(Math.sin(rotY));
  const hx = (4 * c + 1.8 * s) / 2, hz = (4 * s + 1.8 * c) / 2;
  kit.collider(x - hx, x + hx, z - hz, z + hz);
}

// A block-headed person-ish figure used for statues, gingerbread men, toy soldiers etc. Pure decoration.
export function figure(kit, x, z, { body = 0x8a5a2a, head = null, s = 1, rotY = 0, hat = null, eyes = 0x111111 } = {}) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = rotY; g.scale.setScalar(s);
  const bm = mat(body), hm = mat(head ?? body);
  const legs = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.7, 0.25), bm); legs.position.y = 0.35;
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.7, 0.3), bm); torso.position.y = 1.05;
  const arms = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.2, 0.22), bm); arms.position.y = 1.25;
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), hm); hd.position.y = 1.65;
  const e1 = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 4), typeof eyes === 'number' ? mat(eyes) : eyes); e1.position.set(-0.1, 1.7, 0.24);
  const e2 = e1.clone(); e2.position.x = 0.1;
  g.add(legs, torso, arms, hd, e1, e2);
  if (hat) { const h = new THREE.Mesh(new THREE.ConeGeometry(0.25, 0.5, 8), mat(hat)); h.position.y = 2.0; g.add(h); }
  g.traverse((o) => { o.castShadow = true; });
  kit.add(g);
  kit.collider(x - 0.35 * s, x + 0.35 * s, z - 0.3 * s, z + 0.3 * s);
  return g;
}
