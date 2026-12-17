import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat, glow } from './kit.js';

/*
 * Diablo-style dungeon levels drawn as ASCII maps.
 *
 * Every character is one cell (2 m by default). Legend shared by all maps:
 *   ' '  nothing (black void)        '.'  floor
 *   '@'  where you start             'B'  the boss (champion) stands here
 *   'm'  a monster pack              'L'  the zone's weapon lies here
 *   't'  wall torch (no light)       'T'  wall torch with a real light
 *   1-9  a door, set up in the zone's `doors` table (it sits in the wall line)
 * Wall characters come from the zone's `walls` table (e.g. '#' brick, '=' shop shelves).
 * Any other character is floor with a named mark the zone's build() can put props on.
 *
 * Walls are thin (they only fill the middle of their cell and join up with their neighbours),
 * merged into one mesh per wall type, and cut down to a stub on the camera's side of the hero
 * in the vertex shader. So you can always see into the room you are in, Diablo/Sims style.
 */

const FLOORISH = (ch) => ch !== ' ';

export function parseMap(src, { cell = 2, walls = {} } = {}) {
  let rows = src.split('\n');
  while (rows.length && !rows[0].trim()) rows.shift();
  while (rows.length && !rows[rows.length - 1].trim()) rows.pop();
  const indent = Math.min(...rows.filter((r) => r.trim()).map((r) => r.match(/^ */)[0].length));
  rows = rows.map((r) => r.slice(indent).replace(/\s+$/, ''));
  const W = Math.max(...rows.map((r) => r.length)), H = rows.length;
  const get = (i, j) => (j >= 0 && j < H && i >= 0 && i < W ? rows[j][i] || ' ' : ' ');
  const x = (i) => (i - W / 2 + 0.5) * cell, z = (j) => (j - H / 2 + 0.5) * cell;
  const isWall = (ch) => ch in walls;
  const isDoor = (ch) => ch >= '1' && ch <= '9';
  const marks = {};
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const ch = get(i, j);
    if (ch === ' ' || ch === '.' || isWall(ch)) continue;
    (marks[ch] ||= []).push({ i, j, x: x(i), z: z(j) });
  }
  const toCell = (px, pz) => [Math.floor(px / cell + W / 2), Math.floor(pz / cell + H / 2)];
  return {
    rows, W, H, cell, get, x, z, marks, isWall, isDoor, toCell,
    bounds: { minX: -W * cell / 2, maxX: W * cell / 2, minZ: -H * cell / 2, maxZ: H * cell / 2 },
    open: (i, j) => { const ch = get(i, j); return ch !== ' ' && !isWall(ch) && !isDoor(ch); },
    mark: (ch) => (marks[ch] || [])[0],
    // every cell drawn with ch (walls included), and the centre of the lot
    cellsOf(ch) { const o = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (get(i, j) === ch) o.push({ i, j, x: x(i), z: z(j) }); return o; },
    centreOf(ch) { const c = this.cellsOf(ch); return c.length ? { x: c.reduce((a, p) => a + p.x, 0) / c.length, z: c.reduce((a, p) => a + p.z, 0) / c.length } : null; },
  };
}

// Turns a zone def with a `map` into one the rest of the game understands (bounds, loot spot).
export function dungeonZone(def) {
  const L = parseMap(def.map, { cell: def.cell, walls: def.walls });
  const out = { heroLight: 15, ...def, layout: L, bounds: L.bounds };
  const l = L.mark('L');
  if (def.lootId && l) out.loot = [{ id: def.lootId, x: l.x, z: l.z }];
  return out;
}

// Walls are cut down when they stand between the camera and the space around the hero: in a cone
// opening from the hero towards the camera. Walls off to the side stay up, so the level keeps its
// shape on screen instead of every wall on the camera's half of the map being flattened.
const CUT = { uPlayer: { value: new THREE.Vector2() }, uCamDir: { value: new THREE.Vector2(1, 0) } };
const GLSL_CUT = `
  float cutAmount(vec2 cell, vec2 player, vec2 camDir) {
    vec2 d = cell - player;
    float f = dot(d, camDir), l = abs(dot(d, vec2(-camDir.y, camDir.x)));
    float r = 4.0 + 0.45 * max(f, 0.0);
    return smoothstep(-0.7, 0.6, f) * (1.0 - smoothstep(r, r + 2.5, l)) * (1.0 - smoothstep(11.0, 14.0, f));
  }`;
const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
export function cutAt(x, z) {
  const p = CUT.uPlayer.value, d = CUT.uCamDir.value;
  const dx = x - p.x, dz = z - p.y, f = dx * d.x + dz * d.y, l = Math.abs(-dx * d.y + dz * d.x), r = 4 + 0.45 * Math.max(f, 0);
  return smooth(-0.7, 0.6, f) * (1 - smooth(r, r + 2.5, l)) * (1 - smooth(11, 14, f));
}

function wallMaterial(spec, low) {
  const tex = typeof spec.tex === 'function' ? spec.tex() : spec.tex;
  const m = spec.material || new THREE.MeshStandardMaterial({ color: spec.color ?? 0xffffff, map: tex || null, roughness: spec.rough ?? 0.9, metalness: spec.metal ?? 0, flatShading: true });
  if (m.map) { m.map.wrapS = m.map.wrapT = THREE.RepeatWrapping; m.map.repeat.set(1, 1); }
  const uLow = { value: low };
  const capColor = { value: new THREE.Color(spec.cap ?? 0x1a1410) };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uPlayer = CUT.uPlayer; sh.uniforms.uCamDir = CUT.uCamDir; sh.uniforms.uLow = uLow; sh.uniforms.uCap = capColor;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aCell;\nuniform vec2 uPlayer;\nuniform vec2 uCamDir;\nuniform float uLow;\nvarying float vTop;' + GLSL_CUT)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        float cutK = cutAmount(aCell, uPlayer, uCamDir);
        transformed.y *= mix(1.0, uLow, cutK);
        vTop = step(0.5, normal.y);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uCap;\nvarying float vTop;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n diffuseColor.rgb = mix(diffuseColor.rgb, uCap, vTop);');
  };
  m.customProgramCacheKey = () => 'dungeon-wall';
  return m;
}

// A box from (x0,z0)-(x1,z1), 0..h tall, with world-space UVs (1 texture tile = `tile` metres)
// and every vertex tagged with the cell it belongs to.
function wallBox(x0, x1, z0, z1, h, cx, cz, tile) {
  const g = new THREE.BoxGeometry(x1 - x0, h, z1 - z0);
  g.translate((x0 + x1) / 2, h / 2, (z0 + z1) / 2);
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) {
    const px = p.getX(i), py = p.getY(i), pz = p.getZ(i), nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i));
    if (ny > 0.5) uv.setXY(i, px / tile, pz / tile);
    else if (nx > 0.5) uv.setXY(i, pz / tile, py / tile);
    else uv.setXY(i, px / tile, py / tile);
  }
  const c = new Float32Array(p.count * 2);
  for (let i = 0; i < p.count; i++) { c[i * 2] = cx; c[i * 2 + 1] = cz; }
  g.setAttribute('aCell', new THREE.BufferAttribute(c, 2));
  return g;
}

/*
 * Builds floor, walls, doors, torches and spawn points for a dungeon zone into the ZoneKit.
 * opts: { floor: texture, floorColor, walls: { ch: { tex|material, h, t (thickness), low, cap } },
 *         doors: { '1': door() options }, torch: { color } }
 * Returns the layout with helpers for the zone's own props.
 */
export function buildDungeon(k, L, opts) {
  const { cell } = L;
  const walls = opts.walls;
  // ---- floor: one quad per non-void cell, merged ----
  const fq = [];
  for (let j = 0; j < L.H; j++) for (let i = 0; i < L.W; i++) {
    if (!FLOORISH(L.get(i, j))) continue;
    const g = new THREE.PlaneGeometry(cell, cell); g.rotateX(-Math.PI / 2); g.translate(L.x(i), 0, L.z(j));
    const uv = g.attributes.uv, p = g.attributes.position;
    for (let v = 0; v < p.count; v++) uv.setXY(v, p.getX(v) / 4, -p.getZ(v) / 4);
    fq.push(g);
  }
  if (typeof opts.floor === 'function') opts.floor = opts.floor();
  if (opts.floor) { opts.floor.wrapS = opts.floor.wrapT = THREE.RepeatWrapping; opts.floor.repeat.set(1, 1); }
  const floor = new THREE.Mesh(mergeGeometries(fq), new THREE.MeshStandardMaterial({ map: opts.floor || null, color: opts.floorColor ?? 0xffffff, roughness: 0.92 }));
  floor.receiveShadow = true; k.add(floor);
  fq.forEach((g) => g.dispose());

  // ---- doors (before walls so the kit knows about them) ----
  const doorCells = [];
  for (const [ch, spec] of Object.entries(opts.doors || {})) {
    for (const m of L.marks[ch] || []) {
      const { i, j } = m;
      let side = spec.side;
      if (!side) side = L.open(i, j + 1) ? 'n' : L.open(i, j - 1) ? 's' : L.open(i + 1, j) ? 'w' : 'e';
      const d = k.door({ w: 1.6, ...spec, side, x: m.x, z: m.z });
      d.cell = [i, j];
      doorCells.push(d);
    }
  }
  k.dungeonDoors = doorCells;

  // ---- walls: thin, joined to neighbouring walls and doors, merged per type ----
  const joins = (i, j) => L.isWall(L.get(i, j)) || L.isDoor(L.get(i, j));
  const byType = {};
  for (let j = 0; j < L.H; j++) for (let i = 0; i < L.W; i++) {
    const ch = L.get(i, j);
    if (!L.isWall(ch)) continue;
    const s = walls[ch], h = s.h ?? 3.4, t = (s.t ?? 0.8) / 2, half = cell / 2;
    const cx = L.x(i), cz = L.z(j);
    const jw = joins(i - 1, j), je = joins(i + 1, j), jn = joins(i, j - 1), js = joins(i, j + 1);
    const list = (byType[ch] ||= []);
    const tile = s.tile ?? 3;
    const xArm = jw || je || !(jn || js), zArm = jn || js;
    if (xArm) {
      list.push(wallBox(cx - (jw ? half : t), cx + (je ? half : t), cz - t, cz + t, h, cx, cz, tile));
      k.collider(cx - (jw ? half : t), cx + (je ? half : t), cz - t, cz + t);
    }
    if (zArm) {
      list.push(wallBox(cx - t, cx + t, cz - (jn ? half : t), cz + (js ? half : t), h, cx, cz, tile));
      k.collider(cx - t, cx + t, cz - (jn ? half : t), cz + (js ? half : t));
    }
    // a solid block of walls (2x2 or more) is filled in, not drawn as a waffle of thin walls
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      if (!(L.isWall(L.get(i + sx, j)) && L.isWall(L.get(i, j + sz)) && L.isWall(L.get(i + sx, j + sz)))) continue;
      const xa = cx + sx * t, xb = cx + sx * half, za = cz + sz * t, zb = cz + sz * half;
      list.push(wallBox(Math.min(xa, xb), Math.max(xa, xb), Math.min(za, zb), Math.max(za, zb), h, cx, cz, tile));
    }
  }
  for (const [ch, geos] of Object.entries(byType)) {
    const s = walls[ch], h = s.h ?? 3.4;
    const m = new THREE.Mesh(mergeGeometries(geos), wallMaterial(s, (s.low ?? 0.5) / h));
    m.receiveShadow = true; m.castShadow = false; m.userData.dungeonWall = true;
    k.add(m);
    geos.forEach((g) => g.dispose());
  }

  // ---- things that hang on walls hide when their wall is cut ----
  const mounted = [];
  const mount = (obj, x = obj.position.x, z = obj.position.z) => { mounted.push({ obj, x, z }); return obj; };

  // Which wall of floor cell (i,j) to hang something on: prefer the back walls (north, west).
  const wallNear = (i, j) => {
    for (const [di, dj, side] of [[0, -1, 'n'], [-1, 0, 'w'], [1, 0, 'e'], [0, 1, 's']]) if (L.isWall(L.get(i + di, j + dj))) return { di, dj, side, ch: L.get(i + di, j + dj) };
    return null;
  };
  // A point on the face of that wall, `up` metres high, facing into the cell.
  const onWall = (i, j, up = 2) => {
    const w = wallNear(i, j); if (!w) return null;
    const t = (walls[w.ch].t ?? 0.8) / 2;
    const x = L.x(i + w.di) - w.di * (t + 0.06), z = L.z(j + w.dj) - w.dj * (t + 0.06);
    const rotY = w.side === 'n' ? 0 : w.side === 's' ? Math.PI : w.side === 'w' ? Math.PI / 2 : -Math.PI / 2;
    return { x, y: up, z, rotY, cut: [L.x(i + w.di), L.z(j + w.dj)] };
  };

  // ---- torches ----
  const tc = opts.torch?.color ?? 0xff8a30;
  for (const ch of ['t', 'T']) for (const m of L.marks[ch] || []) {
    const p = onWall(m.i, m.j, 2.1); if (!p) continue;
    const g = new THREE.Group(); g.position.set(p.x, p.y, p.z); g.rotation.y = p.rotY;
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.45, 0.25), mat(0x222222, { metalness: 0.6 })); br.position.z = 0.1;
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.07, 0.18, 6), mat(0x3a2a1a)); cup.position.set(0, 0.25, 0.22);
    const fl = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.32, 6), glow(tc, 3)); fl.position.set(0, 0.48, 0.22);
    g.add(br, cup, fl); k.add(g);
    const ph = m.i * 3.1 + m.j;
    k.update((dt, t) => { fl.scale.set(1, 0.8 + 0.3 * Math.abs(Math.sin(t * 9 + ph)), 1); });
    mount(g, p.cut[0], p.cut[1]);
    if (ch === 'T') k.light(tc, opts.torch?.intensity ?? 5, p.x + Math.sin(p.rotY) * 0.6, 2.4, p.z + Math.cos(p.rotY) * 0.6, { distance: opts.torch?.distance ?? 9, flicker: 0.35 });
  }

  // ---- spawn points ----
  const st = L.mark('@');
  if (st) k.spawn('start', st.x, st.z);
  k.layout = L;
  k.packs = (L.marks.m || []).map((m) => ({ x: m.x, z: m.z }));
  const boss = L.mark('B'); if (boss) k.bossSpot = { x: boss.x, z: boss.z };

  // ---- per frame: feed the wall shader, fade doors and wall-mounted things on cut walls ----
  k.update((dt, t, player, camera) => {
    if (!player || !camera) return;
    CUT.uPlayer.value.set(player.pos.x, player.pos.z);
    const dx = camera.position.x - player.pos.x, dz = camera.position.z - player.pos.z, len = Math.hypot(dx, dz) || 1;
    CUT.uCamDir.value.set(dx / len, dz / len);
    for (const d of doorCells) if (d.side !== 'floor') k.setDoorFade(d, 1 - 0.85 * cutAt(d.x, d.z));
    for (const m of mounted) m.obj.visible = cutAt(m.x, m.z) < 0.5;
  });

  return { ...L, mount, onWall, wallNear, cutAt };
}

// Put something tall (shelf unit, statue, oven) where it may hide the hero: fades like town buildings.
export { CUT };
