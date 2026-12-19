import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { mat, glow, SEE_THROUGH, heroRays } from './kit.js';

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
 * A zone may also give a `floorMap`: the same drawing with a room letter per cell, so each room
 * (kitchen, pantry, dining room...) gets its own floor and its own kind of wall light.
 *
 * Walls are thin (they only fill the middle of their cell and join up with their neighbours) and
 * merged into one mesh per wall type. They always stand at full height; the wall cells that hide
 * the hero from the camera (and their neighbours) go see-through, Diablo style, and turn solid
 * again once the hero steps out from behind them. Fading is per cell, through a small texture.
 */

const FLOORISH = (ch) => ch !== ' ';

// Wall lights. Each builds into a group whose +z faces out of the wall; returns an optional updater.
const mesh = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); return o; };
const LAMPS = {
  // a burning torch in an iron bracket (dungeons, crypts)
  torch: { build(g, c, ph) {
    g.add(mesh(new THREE.BoxGeometry(0.1, 0.45, 0.25), mat(0x222222, { metalness: 0.6 }), 0, 0, 0.1));
    g.add(mesh(new THREE.CylinderGeometry(0.12, 0.07, 0.18, 6), mat(0x3a2a1a), 0, 0.25, 0.22));
    const fl = mesh(new THREE.ConeGeometry(0.1, 0.32, 6), glow(c, 3), 0, 0.48, 0.22); g.add(fl);
    return (dt, t) => { fl.scale.set(1, 0.8 + 0.3 * Math.abs(Math.sin(t * 9 + ph)), 1); };
  } },
  // a fluorescent tube in a white housing, high on the wall (shops, care homes, stockrooms)
  fluoro: { up: 2.9, lightY: 3, flicker: 0.05, build(g, c, ph) {
    g.add(mesh(new THREE.BoxGeometry(1.5, 0.14, 0.18), mat(0xe8e8e8), 0, 0, 0.09));
    const tube = mesh(new THREE.BoxGeometry(1.36, 0.07, 0.08), glow(c, 2.2), 0, -0.07, 0.12); g.add(tube);
    if (ph % 7 < 1) return (dt, t) => { tube.material.emissiveIntensity = Math.sin(t * 31 + ph) > 0.85 ? 0.2 : 2.2; };
    return null;
  } },
  // a brass wall lamp with a fabric shade (homes)
  sconce: { up: 1.9, lightY: 2.1, flicker: 0.04, build(g, c) {
    g.add(mesh(new THREE.BoxGeometry(0.14, 0.22, 0.04), mat(0xb08a3a, { metalness: 0.6, roughness: 0.4 }), 0, 0, 0.02));
    g.add(mesh(new THREE.BoxGeometry(0.04, 0.04, 0.26), mat(0xb08a3a, { metalness: 0.6, roughness: 0.4 }), 0, 0.02, 0.14));
    g.add(mesh(new THREE.CylinderGeometry(0.13, 0.2, 0.26, 10, 1, true), new THREE.MeshStandardMaterial({ color: 0xf4e6c8, emissive: c, emissiveIntensity: 0.9, side: THREE.DoubleSide }), 0, 0.16, 0.28));
    return null;
  } },
  // an iron candelabra with three candles (church)
  candles: { up: 1.8, lightY: 2.3, flicker: 0.3, build(g, c, ph) {
    g.add(mesh(new THREE.BoxGeometry(0.08, 0.5, 0.06), mat(0x1a1a1a, { metalness: 0.6 }), 0, 0, 0.03));
    g.add(mesh(new THREE.BoxGeometry(0.6, 0.05, 0.05), mat(0x1a1a1a, { metalness: 0.6 }), 0, 0.1, 0.2));
    const fl = [];
    for (const x of [-0.27, 0, 0.27]) {
      g.add(mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.24, 6), mat(0xf0e6c8), x, 0.24, 0.2));
      const f = mesh(new THREE.ConeGeometry(0.035, 0.12, 6), glow(c, 3), x, 0.42, 0.2); g.add(f); fl.push(f);
    }
    return (dt, t) => { fl.forEach((f, n) => f.scale.set(1, 0.7 + 0.4 * Math.abs(Math.sin(t * 8 + ph + n)), 1)); };
  } },
  // a bare bulb in a wire cage (cellars, garages)
  bulb: { up: 2.5, lightY: 2.4, flicker: 0.15, build(g, c) {
    g.add(mesh(new THREE.BoxGeometry(0.12, 0.12, 0.08), mat(0x2a2a2a), 0, 0, 0.04));
    g.add(mesh(new THREE.SphereGeometry(0.1, 8, 6), glow(c, 2.5), 0, -0.08, 0.16));
    g.add(mesh(new THREE.SphereGeometry(0.15, 6, 4), mat(0x333333, { wireframe: true }), 0, -0.08, 0.16));
    return null;
  } },
  // an oven's heating element, glowing on the wall
  coil: { up: 1.2, lightY: 1.4, flicker: 0.25, build(g, c, ph) {
    const bars = [];
    for (let n = 0; n < 3; n++) { const b = mesh(new THREE.BoxGeometry(1.6, 0.06, 0.06), glow(c, 2.5), 0, n * 0.22, 0.08); g.add(b); bars.push(b); }
    return (dt, t) => { const v = 2 + Math.sin(t * 2 + ph) * 0.8; bars.forEach((b) => { b.material.emissiveIntensity = v; }); };
  } },
  // a glowing lump of blue ice stuck to the wall (ice caves, the frozen house)
  ice: { up: 1.6, lightY: 2, flicker: 0.1, build(g, c, ph) {
    const s = mesh(new THREE.OctahedronGeometry(0.28, 0), new THREE.MeshStandardMaterial({ color: 0x9ad8ff, emissive: c, emissiveIntensity: 1.6, roughness: 0.1, flatShading: true }), 0, 0, 0.18);
    s.scale.set(0.7, 1.4, 0.7); s.rotation.y = ph; g.add(s);
    return null;
  } },
};

// Trims blank rows and the common indent; a second drawing (floorMap) is cut exactly the same way.
function mapRows(src, other = null) {
  let rows = src.split('\n'), o = other ? other.split('\n') : null;
  while (rows.length && !rows[0].trim()) { rows.shift(); o?.shift(); }
  while (rows.length && !rows[rows.length - 1].trim()) rows.pop();
  const indent = Math.min(...rows.filter((r) => r.trim()).map((r) => r.match(/^ */)[0].length));
  const cut = (r) => (r || '').slice(indent).replace(/\s+$/, '');
  return [rows.map(cut), o ? rows.map((_, j) => cut(o[j])) : null];
}

// floorMap (optional): a second drawing, same size, giving each cell a room letter ('.' = default).
// The zone's build() picks a floor per room letter (`floors` in buildDungeon's opts).
export function parseMap(src, { cell = 2, walls = {}, floorMap = null } = {}) {
  const [rows, froms] = mapRows(src, floorMap);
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
    room: (i, j) => (froms && froms[j] && froms[j][i] && froms[j][i] !== ' ' ? froms[j][i] : '.'),
    // every cell drawn with ch (walls included), and the centre of the lot
    cellsOf(ch) { const o = []; for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (get(i, j) === ch) o.push({ i, j, x: x(i), z: z(j) }); return o; },
    centreOf(ch) { const c = this.cellsOf(ch); return c.length ? { x: c.reduce((a, p) => a + p.x, 0) / c.length, z: c.reduce((a, p) => a + p.z, 0) / c.length } : null; },
  };
}

// Turns a zone def with a `map` into one the rest of the game understands (bounds, loot spot).
export function dungeonZone(def) {
  const L = parseMap(def.map, { cell: def.cell, walls: def.walls, floorMap: def.floorMap });
  const out = { heroLight: 15, ...def, layout: L, bounds: L.bounds };
  const l = L.mark('L');
  if (def.lootId && l) out.loot = [{ id: def.lootId, x: l.x, z: l.z }];
  return out;
}

// Two materials per wall type, drawing the same mesh: a solid one for the cells at full strength
// and a see-through one for the faded cells (so faded walls never hide what stands behind them).
// uFade holds one value per map cell; every vertex knows its cell (aCell, in world units).
function wallMaterials(spec, grid) {
  const tex = typeof spec.tex === 'function' ? spec.tex() : spec.tex;
  const solid = spec.material || new THREE.MeshStandardMaterial({ color: spec.color ?? 0xffffff, map: tex || null, roughness: spec.rough ?? 0.9, metalness: spec.metal ?? 0, flatShading: true });
  if (solid.map) { solid.map.wrapS = solid.map.wrapT = THREE.RepeatWrapping; solid.map.repeat.set(1, 1); }
  const see = solid.clone();
  see.transparent = true; see.depthWrite = false;
  const capColor = { value: new THREE.Color(spec.cap ?? 0x1a1410) };
  const hook = (seeThrough) => (sh) => {
    sh.uniforms.uFade = grid.uFade; sh.uniforms.uGrid = grid.uGrid; sh.uniforms.uCap = capColor;
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 aCell;\nuniform sampler2D uFade;\nuniform vec4 uGrid;\nvarying float vTop;\nvarying float vFade;')
      .replace('#include <begin_vertex>', `#include <begin_vertex>
        vec2 ij = aCell / uGrid.z + uGrid.xy * 0.5;
        vFade = texture2D(uFade, ij / uGrid.xy).r;
        vTop = step(0.5, normal.y);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 uCap;\nvarying float vTop;\nvarying float vFade;')
      .replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb = mix(diffuseColor.rgb, uCap, vTop);
        ${seeThrough ? 'if (vFade > 0.995) discard;\n        diffuseColor.a *= vFade;' : 'if (vFade <= 0.995) discard;'}`);
  };
  solid.onBeforeCompile = hook(false); solid.customProgramCacheKey = () => 'dungeon-wall-solid';
  see.onBeforeCompile = hook(true); see.customProgramCacheKey = () => 'dungeon-wall-see';
  return [solid, see];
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
 * opts: { floor: texture, floorColor, floors: { roomLetter: { tex, color, tile, rough, metal } },
 *         walls: { ch: { tex|material, h, t (thickness), cap } },
 *         doors: { '1': door() options }, torch: { color, style (see LAMPS), rooms: { roomLetter: style } } }
 * Returns the layout with helpers for the zone's own props.
 */
export function buildDungeon(k, L, opts) {
  const { cell } = L;
  const walls = opts.walls;
  // ---- floor: one quad per non-void cell, merged per room letter (opts.floors, else opts.floor) ----
  const fq = {};
  const floorSpec = (r) => (r !== '.' && opts.floors?.[r]) || { tex: opts.floor, color: opts.floorColor };
  for (let j = 0; j < L.H; j++) for (let i = 0; i < L.W; i++) {
    if (!FLOORISH(L.get(i, j))) continue;
    const r = opts.floors?.[L.room(i, j)] ? L.room(i, j) : '.';
    const tile = floorSpec(r).tile ?? 4;
    const g = new THREE.PlaneGeometry(cell, cell); g.rotateX(-Math.PI / 2); g.translate(L.x(i), 0, L.z(j));
    const uv = g.attributes.uv, p = g.attributes.position;
    for (let v = 0; v < p.count; v++) uv.setXY(v, p.getX(v) / tile, -p.getZ(v) / tile);
    (fq[r] ||= []).push(g);
  }
  for (const [r, geos] of Object.entries(fq)) {
    const spec = floorSpec(r);
    let tex = typeof spec.tex === 'function' ? spec.tex() : spec.tex;
    if (tex) { tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, 1); }
    const floor = new THREE.Mesh(mergeGeometries(geos), new THREE.MeshStandardMaterial({ map: tex || null, color: spec.color ?? 0xffffff, roughness: spec.rough ?? 0.92, metalness: spec.metal ?? 0 }));
    floor.receiveShadow = true; k.add(floor);
    geos.forEach((g) => g.dispose());
  }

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

  // ---- see-through: one fade value per map cell, fed to the wall shader as a texture ----
  const N = L.W * L.H, fadeData = new Uint8Array(N * 4).fill(255);
  const fadeTex = new THREE.DataTexture(fadeData, L.W, L.H, THREE.RGBAFormat);
  fadeTex.magFilter = fadeTex.minFilter = THREE.NearestFilter; fadeTex.needsUpdate = true;
  const grid = { uFade: { value: fadeTex }, uGrid: { value: new THREE.Vector4(L.W, L.H, cell, 0) } };
  const fade = new Float32Array(N).fill(1), target = new Float32Array(N);
  const cellBox = new Map(); // cell index -> the box its wall (or door frame) fills
  const boxOf = (i, j) => { const n = j * L.W + i; if (!cellBox.has(n)) cellBox.set(n, new THREE.Box3()); return cellBox.get(n); };
  const grow = (i, j, x0, x1, z0, z1, h) => boxOf(i, j).union(new THREE.Box3(new THREE.Vector3(x0, 0, z0), new THREE.Vector3(x1, h, z1)));
  for (const d of doorCells) if (d.group) boxOf(d.cell[0], d.cell[1]).setFromObject(d.group, true);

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
      grow(i, j, cx - (jw ? half : t), cx + (je ? half : t), cz - t, cz + t, h);
      k.collider(cx - (jw ? half : t), cx + (je ? half : t), cz - t, cz + t);
    }
    if (zArm) {
      list.push(wallBox(cx - t, cx + t, cz - (jn ? half : t), cz + (js ? half : t), h, cx, cz, tile));
      grow(i, j, cx - t, cx + t, cz - (jn ? half : t), cz + (js ? half : t), h);
      k.collider(cx - t, cx + t, cz - (jn ? half : t), cz + (js ? half : t));
    }
    // a solid block of walls (2x2 or more) is filled in, not drawn as a waffle of thin walls
    for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      if (!(L.isWall(L.get(i + sx, j)) && L.isWall(L.get(i, j + sz)) && L.isWall(L.get(i + sx, j + sz)))) continue;
      const xa = cx + sx * t, xb = cx + sx * half, za = cz + sz * t, zb = cz + sz * half;
      list.push(wallBox(Math.min(xa, xb), Math.max(xa, xb), Math.min(za, zb), Math.max(za, zb), h, cx, cz, tile));
      grow(i, j, Math.min(xa, xb), Math.max(xa, xb), Math.min(za, zb), Math.max(za, zb), h);
    }
  }
  for (const [ch, geos] of Object.entries(byType)) {
    const s = walls[ch];
    const geo = mergeGeometries(geos), [solid, see] = wallMaterials(s, grid);
    const m = new THREE.Mesh(geo, solid);
    m.receiveShadow = true; m.castShadow = false; m.userData.dungeonWall = true;
    const ms = new THREE.Mesh(geo, see); ms.userData.dungeonWall = true;
    k.add(m); k.add(ms);
    geos.forEach((g) => g.dispose());
  }

  // ---- things that hang on walls go see-through with their wall cell ----
  const mounted = [];
  const mount = (obj, x = obj.position.x, z = obj.position.z) => { const [i, j] = L.toCell(x, z); mounted.push({ obj, n: j * L.W + i }); return obj; };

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
    return { x, y: up, z, rotY, cell: [L.x(i + w.di), L.z(j + w.dj)] }; // cell: centre of the wall cell it hangs on
  };

  // ---- wall lights: 't' (no light) / 'T' (real light), styled to fit the place ----
  const tc = opts.torch?.color ?? 0xff8a30, style = opts.torch?.style ?? 'torch';
  for (const ch of ['t', 'T']) for (const m of L.marks[ch] || []) {
    const rs = opts.torch?.rooms?.[L.room(m.i, m.j)];
    const fx = LAMPS[typeof rs === 'string' ? rs : rs?.style ?? style] || LAMPS.torch, c = rs?.color ?? tc;
    const p = onWall(m.i, m.j, fx.up ?? 2.1); if (!p) continue;
    const g = new THREE.Group(); g.position.set(p.x, p.y, p.z); g.rotation.y = p.rotY;
    const anim = fx.build(g, c, m.i * 3.1 + m.j);
    k.add(g);
    if (anim) k.update(anim);
    mount(g, p.cell[0], p.cell[1]);
    if (ch === 'T') k.light(c, opts.torch?.intensity ?? 5, p.x + Math.sin(p.rotY) * 0.6, fx.lightY ?? 2.4, p.z + Math.cos(p.rotY) * 0.6, { distance: opts.torch?.distance ?? 9, flicker: fx.flicker ?? 0.35 });
  }

  // ---- spawn points ----
  const st = L.mark('@');
  if (st) k.spawn('start', st.x, st.z);
  k.layout = L;
  k.packs = (L.marks.m || []).map((m) => ({ x: m.x, z: m.z }));
  const boss = L.mark('B'); if (boss) k.bossSpot = { x: boss.x, z: boss.z };

  // ---- per frame: which wall cells hide the hero; fade them (and the same wall either side) ----
  const cells = [...cellBox].map(([n, box]) => ({ n, i: n % L.W, j: Math.floor(n / L.W), ch: L.get(n % L.W, Math.floor(n / L.W)), box, x: (box.min.x + box.max.x) / 2, z: (box.min.z + box.max.z) / 2 }));
  const hit = new THREE.Vector3();
  let fadesReady = false;
  k.update((dt, t, player, camera) => {
    if (!player || !camera) return;
    if (!fadesReady) { fadesReady = true; for (const m of mounted) m.fade = k.fadeable([m.obj]); }
    target.fill(1);
    const rays = heroRays(player, camera);
    for (const c of cells) {
      if (Math.abs(c.x - player.pos.x) > 18 || Math.abs(c.z - player.pos.z) > 18) continue;
      if (!rays.some((r) => r.ray.intersectBox(c.box, hit) && hit.distanceToSquared(r.ray.origin) < r.far * r.far)) continue;
      for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
        const ii = c.i + di, jj = c.j + dj; // the same kind of wall next to it goes too, so it is not a hole
        if (L.get(ii, jj) === c.ch && cellBox.has(jj * L.W + ii)) target[jj * L.W + ii] = SEE_THROUGH;
      }
    }
    let changed = false;
    const ease = Math.min(1, dt * 8);
    for (const { n } of cells) {
      let f = fade[n];
      if (f === target[n]) continue;
      f += (target[n] - f) * ease;
      if (Math.abs(f - target[n]) < 0.01) f = target[n];
      fade[n] = f; fadeData[n * 4] = Math.round(f * 255); changed = true;
    }
    if (changed) fadeTex.needsUpdate = true;
    for (const d of doorCells) if (d.side !== 'floor') k.setDoorFade(d, fade[d.cell[1] * L.W + d.cell[0]]);
    for (const m of mounted) k.setFade(m.fade, fade[m.n]);
  });

  return { ...L, mount, onWall, wallNear };
}
