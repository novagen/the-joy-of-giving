// Grid navigation (A*) + circle-vs-box collision for click-to-move and WASD.

export const PLAYER_R = 0.38;

export function resolveCollision(pos, colliders, r = PLAYER_R) {
  for (let iter = 0; iter < 2; iter++) {
    for (const c of colliders) {
      const cx = Math.max(c.minX, Math.min(pos.x, c.maxX));
      const cz = Math.max(c.minZ, Math.min(pos.z, c.maxZ));
      const dx = pos.x - cx, dz = pos.z - cz;
      const d2 = dx * dx + dz * dz;
      if (d2 < r * r) {
        if (d2 > 1e-8) {
          const d = Math.sqrt(d2), push = r - d;
          pos.x += (dx / d) * push; pos.z += (dz / d) * push;
        } else { // centre inside box: push out along smallest axis
          const l = pos.x - c.minX, rr = c.maxX - pos.x, t = pos.z - c.minZ, b = c.maxZ - pos.z;
          const m = Math.min(l, rr, t, b);
          if (m === l) pos.x = c.minX - r; else if (m === rr) pos.x = c.maxX + r; else if (m === t) pos.z = c.minZ - r; else pos.z = c.maxZ + r;
        }
      }
    }
  }
}

export class NavGrid {
  constructor(bounds, colliders, cell = 0.4) {
    this.cell = cell;
    this.minX = bounds.minX - 1; this.minZ = bounds.minZ - 1;
    this.w = Math.ceil((bounds.maxX - bounds.minX + 2) / cell);
    this.h = Math.ceil((bounds.maxZ - bounds.minZ + 2) / cell);
    this.block = new Uint8Array(this.w * this.h);
    const r = PLAYER_R + 0.05;
    for (const c of colliders) {
      const x0 = Math.max(0, Math.floor((c.minX - r - this.minX) / cell));
      const x1 = Math.min(this.w - 1, Math.floor((c.maxX + r - this.minX) / cell));
      const z0 = Math.max(0, Math.floor((c.minZ - r - this.minZ) / cell));
      const z1 = Math.min(this.h - 1, Math.floor((c.maxZ + r - this.minZ) / cell));
      for (let z = z0; z <= z1; z++) for (let x = x0; x <= x1; x++) {
        const px = this.minX + (x + 0.5) * cell, pz = this.minZ + (z + 0.5) * cell;
        const qx = Math.max(c.minX, Math.min(px, c.maxX)), qz = Math.max(c.minZ, Math.min(pz, c.maxZ));
        if ((px - qx) ** 2 + (pz - qz) ** 2 < r * r) this.block[z * this.w + x] = 1;
      }
    }
  }
  toCell(x, z) { return [Math.floor((x - this.minX) / this.cell), Math.floor((z - this.minZ) / this.cell)]; }
  center(cx, cz) { return { x: this.minX + (cx + 0.5) * this.cell, z: this.minZ + (cz + 0.5) * this.cell }; }
  free(cx, cz) { return cx >= 0 && cz >= 0 && cx < this.w && cz < this.h && !this.block[cz * this.w + cx]; }

  nearestFree(cx, cz) {
    if (this.free(cx, cz)) return [cx, cz];
    for (let r = 1; r < 12; r++) for (let dz = -r; dz <= r; dz++) for (let dx = -r; dx <= r; dx++) {
      if (Math.abs(dx) !== r && Math.abs(dz) !== r) continue;
      if (this.free(cx + dx, cz + dz)) return [cx + dx, cz + dz];
    }
    return null;
  }

  lineFree(ax, az, bx, bz) {
    const d = Math.hypot(bx - ax, bz - az), n = Math.ceil(d / (this.cell * 0.5));
    for (let i = 1; i <= n; i++) {
      const [cx, cz] = this.toCell(ax + ((bx - ax) * i) / n, az + ((bz - az) * i) / n);
      if (!this.free(cx, cz)) return false;
    }
    return true;
  }

  // Returns array of {x,z} waypoints (excluding start) or null
  find(from, to) {
    const s = this.nearestFree(...this.toCell(from.x, from.z));
    const g = this.nearestFree(...this.toCell(to.x, to.z));
    if (!s || !g) return null;
    const goalExact = this.free(...this.toCell(to.x, to.z));
    const W = this.w, idx = (x, z) => z * W + x;
    const open = new MinHeap();
    const gScore = new Float32Array(W * this.h).fill(Infinity);
    const came = new Int32Array(W * this.h).fill(-1);
    const closed = new Uint8Array(W * this.h);
    const hfn = (x, z) => { const dx = Math.abs(x - g[0]), dz = Math.abs(z - g[1]); return Math.max(dx, dz) + 0.414 * Math.min(dx, dz); };
    gScore[idx(...s)] = 0; open.push(hfn(...s), idx(...s));
    let found = false, steps = 0;
    while (open.size && steps++ < 60000) {
      const cur = open.pop();
      if (closed[cur]) continue; closed[cur] = 1;
      const cx = cur % W, cz = (cur / W) | 0;
      if (cx === g[0] && cz === g[1]) { found = true; break; }
      for (let dz = -1; dz <= 1; dz++) for (let dx = -1; dx <= 1; dx++) {
        if (!dx && !dz) continue;
        const nx = cx + dx, nz = cz + dz;
        if (!this.free(nx, nz)) continue;
        if (dx && dz && (!this.free(cx + dx, cz) || !this.free(cx, cz + dz))) continue;
        const ni = idx(nx, nz), ng = gScore[cur] + (dx && dz ? 1.414 : 1);
        if (ng < gScore[ni]) { gScore[ni] = ng; came[ni] = cur; open.push(ng + hfn(nx, nz), ni); }
      }
    }
    if (!found) return null;
    const cells = [];
    for (let c = idx(...g); c !== -1; c = came[c]) cells.push(this.center(c % W, (c / W) | 0));
    cells.reverse();
    if (goalExact) cells[cells.length - 1] = { x: to.x, z: to.z };
    // string pulling
    const out = []; let anchor = { x: from.x, z: from.z }, i = 0;
    while (i < cells.length) {
      let j = cells.length - 1;
      while (j > i && !this.lineFree(anchor.x, anchor.z, cells[j].x, cells[j].z)) j--;
      out.push(cells[j]); anchor = cells[j]; i = j + 1;
    }
    return out;
  }
}

class MinHeap {
  constructor() { this.k = []; this.v = []; }
  get size() { return this.k.length; }
  push(k, v) {
    const K = this.k, V = this.v; let i = K.length; K.push(k); V.push(v);
    while (i > 0) { const p = (i - 1) >> 1; if (K[p] <= k) break; K[i] = K[p]; V[i] = V[p]; i = p; }
    K[i] = k; V[i] = v;
  }
  pop() {
    const K = this.k, V = this.v, top = V[0], lk = K.pop(), lv = V.pop();
    if (K.length) {
      let i = 0; const n = K.length;
      while (true) {
        let c = 2 * i + 1; if (c >= n) break;
        if (c + 1 < n && K[c + 1] < K[c]) c++;
        if (K[c] >= lk) break;
        K[i] = K[c]; V[i] = V[c]; i = c;
      }
      K[i] = lk; V[i] = lv;
    }
    return top;
  }
}
