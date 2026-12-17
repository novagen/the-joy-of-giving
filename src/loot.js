import * as THREE from 'three';

// A steaming mug of glögg, dropped by monsters. Walk over it to heal (only when hurt).
const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.5, flatShading: true, ...o });
let parts = null;
export function makeGlogg() {
  parts ||= {
    mug: new THREE.CylinderGeometry(0.13, 0.11, 0.26, 10, 1, true), base: new THREE.CircleGeometry(0.11, 10),
    handle: new THREE.TorusGeometry(0.07, 0.022, 6, 10, Math.PI * 1.2), wine: new THREE.CircleGeometry(0.12, 10),
    steam: new THREE.SphereGeometry(0.05, 6, 4),
    red: std(0xb01010, { side: THREE.DoubleSide }), white: std(0xfff4e8), glogg: std(0x5a0008, { emissive: 0x500000, roughness: 0.1 }),
    puff: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, depthWrite: false }),
    glow: new THREE.MeshBasicMaterial({ color: 0xff3020, transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }),
  };
  const P = parts, g = new THREE.Group(); g.name = 'glogg';
  const cup = new THREE.Group(); g.add(cup);
  const m = new THREE.Mesh(P.mug, P.red); m.position.y = 0.13; m.castShadow = true; cup.add(m);
  const b = new THREE.Mesh(P.base, P.white); b.rotation.x = -Math.PI / 2; b.position.y = 0.005; cup.add(b);
  const h = new THREE.Mesh(P.handle, P.white); h.position.set(0.14, 0.14, 0); h.rotation.z = -Math.PI / 2 - 0.3; cup.add(h);
  const w = new THREE.Mesh(P.wine, P.glogg); w.rotation.x = -Math.PI / 2; w.position.y = 0.22; cup.add(w);
  const stripe = new THREE.Mesh(new THREE.CylinderGeometry(0.132, 0.125, 0.05, 10, 1, true), P.white); stripe.position.y = 0.12; cup.add(stripe);
  const puffs = [0, 1, 2].map((i) => { const s = new THREE.Mesh(P.steam, P.puff); cup.add(s); return s; });
  const glow = new THREE.Mesh(new THREE.CircleGeometry(0.45, 16), P.glow); glow.rotation.x = -Math.PI / 2; glow.position.y = 0.02; g.add(glow);
  cup.scale.setScalar(1.4);
  const t0 = Math.random() * 10;
  g.userData.update = (dt, t) => {
    cup.position.y = 0.08 + Math.sin((t + t0) * 3) * 0.04; cup.rotation.y += dt * 1.5;
    puffs.forEach((s, i) => { const k = ((t + t0) * 0.6 + i / 3) % 1; s.position.set(Math.sin(k * 6 + i) * 0.04, 0.25 + k * 0.4, 0); s.scale.setScalar(0.6 + k); s.material.opacity = 0.35; });
    glow.material.opacity = 0.25 + Math.sin(t * 4) * 0.1;
  };
  return g;
}
