// The two heroes, built from Quaternius' Superhero base bodies (CC0). See forge.js for the tools.
// Bind pose: T-pose, metres, +Y up, facing +Z. The character's right side is -X.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { loadBase, addHair, sculpt, shell, skinned, attach, paintUV, canvasTex, decalTex, santaHat } from './forge.js';

const std = (o) => new THREE.MeshStandardMaterial({ roughness: 0.8, metalness: 0, ...o });
const g = (x, s) => Math.exp(-(x / s) * (x / s));
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

// widest extent of the body around the vertical axis at height y, per angle bin (for fitting skirts)
function ringFit(body, y, cz, bins = 48, tol = 0.02) {
  const p = body.geometry.attributes.position, r = new Array(bins).fill(0.05);
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getY(i) - y) > tol) continue;
    const x = p.getX(i), z = p.getZ(i) - cz; if (Math.abs(x) > 0.4) continue;
    const a = Math.atan2(x, z), b = Math.floor(((a + Math.PI) / (2 * Math.PI)) * bins) % bins;
    r[b] = Math.max(r[b], Math.hypot(x, z));
  }
  // smooth + fill
  return r.map((_, i) => Math.max(r[i], (r[(i + 1) % bins] + r[(i + bins - 1) % bins]) / 2));
}
function frontZ(body, y, x = 0, tol = 0.02) {
  const p = body.geometry.attributes.position; let z = -1;
  for (let i = 0; i < p.count; i++) if (Math.abs(p.getY(i) - y) < tol && Math.abs(p.getX(i) - x) < tol) z = Math.max(z, p.getZ(i));
  return z;
}

// ---------------------------------------------------------------- decals (drawn, not imported)
function roosterHead(ctx, w, h, { comb = '#d0141c', face = '#f2f2ee', beak = '#f0b020', line = '#111' } = {}) {
  ctx.save(); ctx.scale(w / 100, h / 100);
  ctx.lineWidth = 2.2; ctx.strokeStyle = line; ctx.lineJoin = 'round';
  // neck feathers (spiky)
  ctx.fillStyle = face; ctx.beginPath(); ctx.moveTo(30, 40);
  for (let i = 0; i <= 8; i++) { const a = Math.PI * (0.55 + i * 0.07); ctx.lineTo(48 + Math.cos(a) * 46, 52 + Math.sin(a) * 46); ctx.lineTo(48 + Math.cos(a + 0.035) * 30, 52 + Math.sin(a + 0.035) * 30); }
  ctx.lineTo(70, 78); ctx.lineTo(64, 40); ctx.closePath(); ctx.fill(); ctx.stroke();
  // head
  ctx.beginPath(); ctx.ellipse(55, 38, 17, 15, -0.3, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // comb
  ctx.fillStyle = comb; ctx.beginPath(); ctx.moveTo(40, 30);
  [[38, 12], [47, 22], [50, 5], [57, 20], [64, 6], [66, 22], [76, 14], [70, 30]].forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.closePath(); ctx.fill(); ctx.stroke();
  // beak + wattle
  ctx.fillStyle = beak; ctx.beginPath(); ctx.moveTo(70, 34); ctx.lineTo(90, 42); ctx.lineTo(70, 46); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = comb; ctx.beginPath(); ctx.ellipse(66, 55, 6, 10, 0.2, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  // angry eye
  ctx.fillStyle = '#111'; ctx.beginPath(); ctx.arc(60, 35, 3.2, 0, Math.PI * 2); ctx.fill();
  ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(53, 27); ctx.lineTo(66, 31); ctx.stroke();
  ctx.restore();
}
function roosterTattoo(ctx, w, h) {
  ctx.save(); ctx.scale(w / 100, h / 100); ctx.fillStyle = '#1c2230';
  ctx.beginPath(); // body + tail silhouette
  ctx.ellipse(48, 58, 24, 17, -0.2, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(68, 34, 9, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(62, 46); ctx.lineTo(74, 40); ctx.lineTo(68, 60); ctx.fill();
  ctx.beginPath(); ctx.moveTo(76, 32); ctx.lineTo(86, 36); ctx.lineTo(76, 39); ctx.fill(); // beak
  for (const [x, y] of [[62, 22], [68, 19], [74, 22]]) { ctx.beginPath(); ctx.arc(x, y + 4, 4, 0, Math.PI * 2); ctx.fill(); }
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.ellipse(24 - i * 2, 40 + i * 6, 5, 18, -0.9 + i * 0.25, 0, Math.PI * 2); ctx.fill(); } // tail
  ctx.lineWidth = 3; ctx.strokeStyle = '#1c2230';
  ctx.beginPath(); ctx.moveTo(46, 72); ctx.lineTo(44, 90); ctx.moveTo(54, 72); ctx.lineTo(58, 90); ctx.stroke();
  ctx.restore();
}
function backPatch(ctx, w, h) {
  ctx.fillStyle = '#e8e0cc'; ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w * 0.48, h * 0.46, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#141414'; ctx.beginPath(); ctx.ellipse(w / 2, h / 2, w * 0.45, h * 0.42, 0, 0, Math.PI * 2); ctx.fill();
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = `900 ${h * 0.15}px Georgia, serif`; ctx.lineWidth = h * 0.02;
  ctx.save(); ctx.translate(w / 2, h * 0.42); ctx.scale(1, 1.35);
  ctx.strokeStyle = '#f0e6d0'; ctx.strokeText('GINGERDREAD', 0, 0); ctx.fillStyle = '#b8121b'; ctx.fillText('GINGERDREAD', 0, 0);
  ctx.restore();
  // blood drips
  ctx.fillStyle = '#b8121b';
  for (let i = 0; i < 14; i++) { const x = w * 0.14 + i * w * 0.053, l = h * (0.04 + ((i * 37) % 11) / 60); ctx.fillRect(x, h * 0.5, w * 0.012, l); ctx.beginPath(); ctx.arc(x + w * 0.006, h * 0.5 + l, w * 0.01, 0, Math.PI * 2); ctx.fill(); }
  ctx.font = `700 ${h * 0.058}px Georgia, serif`; ctx.fillStyle = '#e8e0cc';
  ctx.fillText("VOMITING GLÖGG ON MOM'S CARPET", w / 2, h * 0.74);
}
function snowflake(ctx, w, h) {
  ctx.save(); ctx.translate(w / 2, h / 2); ctx.strokeStyle = '#1c2230'; ctx.lineWidth = w * 0.06; ctx.lineCap = 'round';
  for (let i = 0; i < 6; i++) {
    ctx.rotate(Math.PI / 3); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -h * 0.42);
    ctx.moveTo(0, -h * 0.26); ctx.lineTo(w * 0.1, -h * 0.34); ctx.moveTo(0, -h * 0.26); ctx.lineTo(-w * 0.1, -h * 0.34); ctx.stroke();
  }
  ctx.restore();
}

// ---------------------------------------------------------------- Max Blasphemy
export async function buildMax(renderer) {
  const base = await loadBase('Superhero_Male_FullBody');
  const { body } = base;
  // glögg belly and love handles
  sculpt(body, (p) => {
    if (Math.abs(p.x) > 0.3 || p.y < 0.8 || p.y > 1.45) return;
    const front = smooth(-0.08, 0.06, p.z);
    p.z += 0.12 * g(p.y - 1.1, 0.15) * g(p.x, 0.18) * front;
    p.x *= 1 + 0.16 * g(p.y - 1.07, 0.14);
    p.z -= 0.01 * g(p.y - 1.07, 0.13) * (1 - front);
  });
  const bellyZ = frontZ(body, 1.0);

  const tee = decalTex(256, 256, (c, w, h) => roosterHead(c, w, h));
  const tat = decalTex(256, 256, roosterTattoo);
  const flake = decalTex(128, 128, snowflake);
  const bodyTex = paintUV(renderer, body, /* glsl */`
    vec3 paint(vec3 p, vec3 n, vec3 skin){
      float ax = abs(p.x);
      vec3 c = skin;
      bool arm = ax > 0.19 && p.y > 1.3;
      if (arm) {
        // tattoos, studded wristbands
        vec4 t = decal(uTat, vec2(ax, p.y + 0.02*sign(p.z)), vec2(0.31, 1.47), vec2(0.15, 0.15));
        if (p.x < 0.0 && n.z > -0.2) c = mix(c, t.rgb*0.9 + skin*0.1, t.a*0.85);
        vec4 f = decal(uFlake, vec2(ax, p.y), vec2(0.52, 1.46), vec2(0.08, 0.08));
        if (p.x < 0.0 && n.y > -0.1) c = mix(c, f.rgb, f.a*0.85);
        if (ax > 0.6 && ax < 0.69) {
          c = vec3(0.07)*(0.85+0.3*fbm(p*60.0));
          float s = studs(vec2(ax, atan(p.y-1.455, p.z+0.065)*0.04), 0.022, 0.006);
          c = mix(c, vec3(0.78,0.8,0.82), s);
        }
        return c;
      }
      if (p.y < 0.30) { // boots
        c = hex(1776415.0) * (0.85 + 0.3*fbm(p*40.0));
        c = mix(c, hex(2894896.0), band(p.y,0.17,0.20,0.004) + band(p.y,0.24,0.27,0.004));
        float lace = step(0.04, p.z) * step(abs(ax-0.114), 0.025) * step(0.5, fract(p.y*55.0)) * step(0.08, p.y);
        c = mix(c, vec3(0.35), lace*0.6);
        if (p.y < 0.035) c = hex(855309.0);
        return c;
      }
      if (p.y < 0.985) { // ripped black jeans
        c = hex(2302760.0) * (0.75 + 0.45*fbm(vec3(p.x*25.0, p.y*160.0, p.z*25.0)));
        float zone = max(disc(vec2(p.x,p.y), vec2(0.12,0.56), vec2(0.075,0.06)), disc(vec2(p.x,p.y), vec2(-0.13,0.76), vec2(0.06,0.06)));
        zone = max(zone, disc(vec2(p.x,p.y), vec2(-0.11,0.45), vec2(0.05,0.035)));
        zone *= step(0.15, n.z);
        float r = fbm(p*22.0) + zone*0.55;
        if (r > 0.85) c = skin*0.9;
        else if (r > 0.78) c = mix(vec3(0.85,0.84,0.8), c, step(0.5, fract(p.y*170.0)));
        return c;
      }
      if (p.y < 1.04) { // belt
        c = vec3(0.06)*(0.8+0.3*fbm(p*80.0));
        float s = studs(vec2(atan(p.x, p.z)*0.16, p.y-1.012), 0.036, 0.007);
        return mix(c, vec3(0.8,0.82,0.85), s);
      }
      // black tee riding up over the belly, rooster on the chest
      bool belly = p.z > 0.0 && p.y < 1.14 + 0.03*abs(p.x)/0.2;
      if (p.y < 1.49 && !belly) {
        c = hex(1250071.0) * (0.85 + 0.25*fbm(p*50.0));
        if (n.z > 0.2) { vec4 d = decal(uTee, vec2(p.x, p.y), vec2(0.0, 1.29), vec2(0.27, 0.27)); c = mix(c, d.rgb, d.a); }
        if (p.y > 1.45 && p.z > -0.02 && ax < 0.07) c = skin; // collar
        return c;
      }
      // corpse paint
      if (p.y > 1.58 && p.z > 0.0) {
        float face = smoothstep(0.0, 0.05, p.z) * smoothstep(1.58, 1.62, p.y);
        c = mix(c, vec3(0.88,0.86,0.82) * (0.92+0.1*fbm(p*90.0)), face*0.9);
        float e = 0.0;
        for (int i = 0; i < 2; i++) {
          float sx = i == 0 ? -0.033 : 0.033;
          e = max(e, disc(vec2(p.x,p.y), vec2(sx,1.701), vec2(0.03,0.025)));
          // spikes running down the cheeks and up the brow
          float dy = 1.70 - p.y; float wd = 0.012*(1.0 - dy/0.07);
          if (dy > 0.0 && dy < 0.07 && abs(p.x - sx*1.15) < wd) e = 1.0;
          float uy = p.y - 1.70; float wu = 0.01*(1.0 - uy/0.06);
          if (uy > 0.0 && uy < 0.06 && abs(p.x - sx*1.5) < wu) e = 1.0;
        }
        c = mix(c, vec3(0.03), e*face);
      }
      return c;
    }`, { base: body.material.map, decals: { uTee: tee, uTat: tat, uFlake: flake } });
  body.material = std({ map: canvasTex(bodyTex), roughness: 0.75 });

  // studded leather vest
  const opening = (y) => 0.055 + Math.max(0, 1.42 - y) * 0.22;
  const vestKeep = (c) => c.y > 1.03 && c.y < 1.5 && Math.abs(c.x) < 0.25 &&
    !(c.y > 1.33 && Math.abs(c.x) > 0.15) && !(c.z > 0 && Math.abs(c.x) < opening(c.y));
  const vest = shell(base, vestKeep, (p) => 0.018 + 0.006 * g(p.y - 1.45, 0.05), std({ roughness: 0.45 }), 'vest');
  vest.material.side = THREE.DoubleSide;
  vest.material.map = canvasTex(paintUV(renderer, vest, /* glsl */`
    vec3 paint(vec3 p, vec3 n, vec3 b){
      vec3 c = hex(1381654.0) * (0.75 + 0.45*fbm(p*35.0));
      float open = 0.055 + max(0.0, 1.42 - p.y)*0.22;
      float edge = abs(p.x) - open;
      bool front = p.z > 0.0;
      // stud rows along the front edges, the hem and the shoulders
      float s = 0.0;
      if (front && edge < 0.045) s = studs(vec2(edge, p.y), 0.022, 0.0065);
      if (p.y < 1.075) s = max(s, studs(vec2(atan(p.x,p.z)*0.17, p.y), 0.022, 0.0065));
      if (p.y > 1.43) s = max(s, studs(vec2(p.x, p.z), 0.024, 0.0065));
      c = mix(c, vec3(0.86,0.87,0.9), s);
      if (front && edge < 0.008) c *= 0.5; // stitched edge
      if (!front) { vec4 d = decal(uPatch, vec2(-p.x, p.y), vec2(0.0, 1.27), vec2(0.36, 0.27)); c = mix(c, d.rgb, d.a); }
      return c;
    }`, { decals: { uPatch: decalTex(512, 384, backPatch) } }));

  // baggier jeans and chunky boots (shells keep the rips open)
  const rip = (c) => (Math.hypot((c.x - 0.12) / 0.075, (c.y - 0.56) / 0.06) < 0.9 || Math.hypot((c.x + 0.13) / 0.06, (c.y - 0.76) / 0.06) < 0.9 || Math.hypot((c.x + 0.11) / 0.05, (c.y - 0.45) / 0.035) < 0.9) && c.z > 0;
  shell(base, (c) => c.y > 0.27 && c.y < 1.0 && !(c.y > 1.3) && !rip(c), (p) => 0.01 + 0.012 * (1 - smooth(0.35, 0.8, p.y)), std({ map: body.material.map, roughness: 0.9 }), 'jeans');
  shell(base, (c) => c.y < 0.3, (p) => 0.016 + 0.014 * (1 - smooth(0.03, 0.12, p.y)), std({ map: body.material.map, roughness: 0.5 }), 'boots');

  addBoots(base, std({ color: 0x18181b, roughness: 0.45 }), { w: 0.135, h: 0.15, toeH: 0.095, len: 0.22, toeLen: 0.14, sole: std({ color: 0x0b0b0b, roughness: 0.9 }) });

  // hair, beard, hat
  await addHair(base, 'Hair_Long', 0x5a3a1e, { scale: [1.12, 1.04, 1.08], offset: [0, 0.008, 0.004], from: 0.07, stretch: 2.6, flare: 1.6, wave: 0.012 });
  await addHair(base, 'Hair_Beard', 0x4a3220, { scale: [1.15, 1.25, 1.2], offset: [0, -0.01, 0.006] });
  if (base.extras.Eyebrows) base.extras.Eyebrows.material.color = new THREE.Color(0x3a2616);
  const head = base.at('Head');
  const hat = santaHat(0.118); hat.position.set(0, head.y + 0.175, head.z - 0.012); hat.rotation.x = -0.25; hat.scale.set(1.08, 1, 1.05);
  attach(base, 'Head', hat);

  // skull belt buckle, wallet chain, skull necklace, red rag
  const bone = std({ color: 0xe8e2d0, roughness: 0.6 }), steel = std({ color: 0xb8bcc4, metalness: 0.8, roughness: 0.3 });
  const skull = makeSkull(bone, 0.045); skull.position.set(0, 1.012, bellyZ + 0.018); attach(base, 'pelvis', skull);
  const chainGeo = new THREE.TorusGeometry(0.11, 0.008, 5, 24, Math.PI);
  const wchain = new THREE.Mesh(chainGeo, steel); wchain.rotation.set(0.3, 0.9, Math.PI); wchain.position.set(0.12, 0.99, 0.08); attach(base, 'pelvis', wchain);
  const neck = new THREE.Mesh(new THREE.TorusGeometry(0.095, 0.006, 5, 24, Math.PI), steel);
  const nz = frontZ(body, 1.4, 0, 0.03);
  neck.rotation.set(-0.35, 0, Math.PI); neck.position.set(0, 1.49, nz - 0.02); attach(base, 'spine_03', neck);
  const pend = makeSkull(bone, 0.04); pend.position.set(0, 1.385, nz + 0.03); attach(base, 'spine_03', pend);
  const rag = new THREE.Mesh(ragGeo(), std({ color: 0xb8121b, side: THREE.DoubleSide, roughness: 0.9 }));
  rag.position.set(-0.25, 0.98, -0.03); rag.rotation.y = -Math.PI / 2 + 0.3; attach(base, 'pelvis', rag);

  base.root.name = 'MaxBlasphemy';
  return base;
}

// Rigid boots: a shaft+heel block on the foot bone and a toe cap on the ball bone, so toes bend.
function addBoots(base, m, { w = 0.13, h = 0.14, toeH = 0.085, len = 0.2, toeLen = 0.13, heel = 0, sole = null } = {}) {
  for (const s of ['l', 'r']) {
    const f = base.at('foot_' + s), b = base.at('ball_' + s);
    const back = new THREE.Mesh(new RoundedBoxGeometry(w, h, len, 2, 0.035), m);
    back.position.set(f.x, h / 2 + heel, (f.z + b.z) / 2 - 0.035); attach(base, 'foot_' + s, back);
    const toe = new THREE.Mesh(new RoundedBoxGeometry(w * 0.95, toeH, toeLen, 2, Math.min(0.04, toeH / 2.2)), m);
    toe.position.set(b.x, toeH / 2, b.z + toeLen / 2 - 0.05); attach(base, 'ball_' + s, toe);
    if (sole) {
      const sl = new THREE.Mesh(new RoundedBoxGeometry(w * 1.06, 0.035, len + toeLen - 0.03, 1, 0.012), sole);
      sl.position.set(f.x, 0.0175, (f.z + b.z) / 2 + 0.02); attach(base, 'foot_' + s, sl);
    }
  }
}

function makeSkull(m, s) {
  const g2 = new THREE.Group();
  const cr = new THREE.Mesh(new THREE.SphereGeometry(s * 0.5, 10, 8), m); cr.scale.set(1, 0.95, 0.8);
  const jaw = new THREE.Mesh(new THREE.BoxGeometry(s * 0.6, s * 0.3, s * 0.5), m); jaw.position.y = -s * 0.42;
  const eyeM = new THREE.MeshBasicMaterial({ color: 0x111111 });
  for (const x of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(s * 0.14, 6, 5), eyeM); e.position.set(x * s * 0.2, -s * 0.05, s * 0.36); g2.add(e); }
  g2.add(cr, jaw); return g2;
}
function ragGeo() {
  const geo = new THREE.PlaneGeometry(0.16, 0.42, 4, 8); const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i), x = p.getX(i);
    p.setZ(i, Math.sin(y * 18 + x * 10) * 0.02);
    if (y < -0.12) p.setY(i, y - Math.abs(Math.sin(x * 60)) * 0.06); // ragged bottom
  }
  geo.translate(0, -0.2, 0); geo.computeVertexNormals(); return geo;
}

// ---------------------------------------------------------------- Kandy Pain
export async function buildKandy(renderer) {
  const base = await loadBase('Superhero_Female_FullBody');
  const { body } = base;
  sculpt(body, (p) => { // a little more cleavage, she insisted
    if (Math.abs(p.x) > 0.2 || p.z < 0) return;
    p.z += 0.02 * g(p.y - 1.3, 0.06) * g(Math.abs(p.x) - 0.075, 0.06);
  });
  const bodyTex = paintUV(renderer, body, /* glsl */`
    vec3 red(vec3 p){ return hex(12586522.0) * (0.8 + 0.35*fbm(p*45.0)); }
    vec3 fur(vec3 p){ return vec3(0.96,0.94,0.9) * (0.75 + 0.3*fbm(p*140.0)); }
    vec3 paint(vec3 p, vec3 n, vec3 skin){
      float ax = abs(p.x);
      vec3 c = skin;
      bool arm = ax > 0.17 && p.y > 1.3;
      if (arm) {
        if (ax > 0.41) c = vec3(0.07)*(0.85+0.3*fbm(p*50.0)); // long gloves
        if (ax > 0.39 && ax < 0.43) c = fur(p);
        return c;
      }
      if (p.y < 0.72) { // thigh-high boots
        c = hex(1316888.0) * (0.8 + 0.25*fbm(p*30.0));
        c += vec3(0.12) * pow(max(0.0, n.z*0.6 + n.x*sign(p.x)*0.5), 6.0);
        float strap = band(p.y,0.27,0.30,0.003) + band(p.y,0.38,0.41,0.003) + band(p.y,0.49,0.52,0.003);
        c = mix(c, vec3(0.18), strap);
        float bk = strap * step(0.85, n.x*sign(p.x));
        c = mix(c, vec3(0.75), bk);
        if (p.y < 0.03) c = vec3(0.03);
        return c;
      }
      if (p.y > 0.77 && p.y < 0.805 && p.x < 0.0) { // garter strap with buckle
        c = vec3(0.06); if (n.x < -0.6) c = hex(14263617.0);
        return c;
      }
      float top = 1.385 + 0.02*smoothstep(0.015, 0.07, ax) - 0.03*smoothstep(0.1, 0.17, ax) - (p.z < 0.0 ? 0.03 : 0.0);
      if (p.y > 0.83 && p.y < top) {
        c = red(p);
        if (p.y > 1.035 && p.y < 1.075) { // belt + gold buckle
          c = vec3(0.06);
          if (p.z > 0.0 && ax < 0.04) c = ax > 0.028 || abs(p.y-1.055) > 0.012 ? hex(14263617.0) : vec3(0.06);
        }
        if (p.z > 0.0 && ax < 0.006 && p.y > 1.09 && p.y < 1.3) c = hex(14263617.0); // gold lacing
        if (p.y > top - 0.035) c = fur(p);
        return c;
      }
      // face: smoky eyes, red lips
      if (p.y > 1.56 && p.z > 0.04) {
        float lips = disc(vec2(p.x*0.6, p.y), vec2(0.0, 1.592), vec2(0.016, 0.0085));
        c = mix(c, hex(10686500.0), lips*0.9);
        for (int i = 0; i < 2; i++) {
          float sx = i == 0 ? -0.032 : 0.032;
          float sh = disc(vec2(p.x,p.y), vec2(sx*1.08,1.665), vec2(0.025,0.014));
          c = mix(c, hex(3811888.0), sh*0.7);
        }
      }
      return c;
    }`, { base: body.material.map });
  body.material = std({ map: canvasTex(bodyTex), roughness: 0.6 });

  // glossy boots + corset as shells, so they read in silhouette and shine
  const latex = std({ roughness: 0.28, metalness: 0.1 });
  const boots = shell(base, (c) => c.y < 0.715 && !(c.y > 1.3), (p) => 0.008 + 0.004 * smooth(0.6, 0.71, p.y) + 0.008 * (1 - smooth(0.04, 0.12, p.y)), latex, 'boots');
  boots.material.map = body.material.map;
  const corsetTop = (x, z) => 1.385 + 0.02 * smooth(0.015, 0.07, Math.abs(x)) - 0.03 * smooth(0.1, 0.17, Math.abs(x)) - (z < 0 ? 0.03 : 0);
  const corset = shell(base, (c) => c.y > 1.0 && Math.abs(c.x) < 0.2 && c.y < corsetTop(c.x, c.z) - 0.03, () => 0.007, std({ roughness: 0.55, map: body.material.map }), 'corset');
  const furM = std({ color: 0xf6f1e8, roughness: 1 });
  shell(base, (c) => Math.abs(c.x) < 0.2 && c.y > corsetTop(c.x, c.z) - 0.04 && c.y < corsetTop(c.x, c.z) + 0.004 && c.y > 1.2, () => 0.022, furM, 'fur_top');
  shell(base, (c) => Math.abs(c.x) > 0.39 && Math.abs(c.x) < 0.43 && c.y > 1.3, () => 0.018, furM, 'fur_cuffs');
  shell(base, (c) => Math.abs(c.x) > 0.42 && c.y > 1.3, () => 0.004, std({ roughness: 0.3, map: body.material.map }), 'gloves');

  // skinned skirt with a slit up the right leg, fur hem
  const cz = -0.03;
  const yTop = 1.02, yBot = 0.6, rows = 10, cols = 40;
  const fitTop = ringFit(body, yTop, cz), fitHip = ringFit(body, 0.9, cz);
  const slitA = -0.62, slitB = -0.12; // angle range left open (front right)
  const verts = [], uvs = [], idx = [];
  const angAt = (i) => { const span = 2 * Math.PI - (slitB - slitA); return slitB + (i / cols) * span; };
  const radAt = (a, t) => {
    const b = Math.floor(((a + Math.PI) / (2 * Math.PI)) * 48) % 48;
    const r0 = Math.max(fitTop[b], 0.12) + 0.012, r1 = Math.max(fitHip[b] + 0.05, r0);
    return t < 0.3 ? r0 + (r1 - r0) * (t / 0.3) : r1 + (t - 0.3) * 0.13;
  };
  for (let j = 0; j <= rows; j++) {
    const t = j / rows, y = yTop + (yBot - yTop) * t - (t * t * 0.03);
    for (let i = 0; i <= cols; i++) {
      const a = angAt(i), r = radAt(a, t);
      // the slit edges curl back a little and the hem rises towards the slit
      const edge = Math.min(i, cols - i) / cols; const rise = (1 - smooth(0, 0.18, edge)) * t * 0.18;
      verts.push(Math.sin(a) * r, y + rise, cz + Math.cos(a) * r);
      uvs.push(i / cols, t);
    }
  }
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = j * (cols + 1) + i, b = a + cols + 1;
    idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  const skirtGeo = new THREE.BufferGeometry();
  skirtGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  skirtGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  skirtGeo.setIndex(idx); skirtGeo.computeVertexNormals();
  const legW = (p) => {
    const t = smooth(yTop, yBot, p.y) * 0.75; const wl = smooth(-0.08, 0.08, p.x);
    return [['pelvis', 1 - t + 1e-4], ['thigh_l', t * wl + 1e-4], ['thigh_r', t * (1 - wl) + 1e-4]];
  };
  const skirtTex = document.createElement('canvas'); skirtTex.width = 256; skirtTex.height = 256;
  { const c = skirtTex.getContext('2d'); c.fillStyle = '#b8101a'; c.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 40; i++) { c.strokeStyle = `rgba(60,0,0,${0.15 + Math.random() * 0.2})`; c.lineWidth = 2 + Math.random() * 5; const x = Math.random() * 256; c.beginPath(); c.moveTo(x, 0); c.quadraticCurveTo(x + 10, 128, x + (Math.random() - 0.5) * 30, 256); c.stroke(); } }
  skinned(base, skirtGeo, legW, std({ map: canvasTex(skirtTex), side: THREE.DoubleSide, roughness: 0.7 }), 'skirt');
  // fur along hem and slit edges: a tube through the outline
  const pts = [];
  for (let j = 0; j <= rows; j++) { const k = (rows - j) * (cols + 1) + 0; pts.push(new THREE.Vector3(verts[k * 3], verts[k * 3 + 1], verts[k * 3 + 2])); }
  for (let i = 0; i <= cols; i++) { const k = rows * (cols + 1) + i; pts.push(new THREE.Vector3(verts[k * 3], verts[k * 3 + 1], verts[k * 3 + 2])); }
  for (let j = rows; j >= 0; j--) { const k = j * (cols + 1) + cols; pts.push(new THREE.Vector3(verts[k * 3], verts[k * 3 + 1], verts[k * 3 + 2])); }
  const hem = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.03, 7, false);
  skinned(base, hem, legW, furM, 'skirt_fur');

  // hair + hat
  await addHair(base, 'Hair_Long', 0xf0c860, { scale: [1.14, 1.1, 1.1], offset: [0, -0.005, 0], from: 0.08, stretch: 2.8, flare: 2.0, wave: 0.016 });
  if (base.extras.Eyebrows) base.extras.Eyebrows.material.color = new THREE.Color(0x8a6630);
  const head = base.at('Head');
  const hat = santaHat(0.112); hat.position.set(0.01, head.y + 0.19, head.z - 0.015); hat.rotation.set(-0.2, 0, -0.18);
  attach(base, 'Head', hat);
  addBoots(base, std({ color: 0x141418, roughness: 0.28, metalness: 0.1 }), { w: 0.1, h: 0.12, toeH: 0.07, len: 0.19, toeLen: 0.14, heel: 0.0 });
  // stiletto heels
  for (const s of ['l', 'r']) {
    const f = base.at('foot_' + s);
    const heel = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.022, 0.085, 6), latex); heel.position.set(f.x, 0.042, f.z - 0.045);
    attach(base, 'foot_' + s, heel);
  }
  // whip handle in the right fist; the lashes are simulated at runtime from `whip_tip`
  const hand = base.at('hand_r');
  const handle = new THREE.Group(); handle.name = 'whip';
  const hm = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.019, 0.24, 8), std({ color: 0x4a2412, roughness: 0.5 }));
  hm.rotation.x = Math.PI / 2; handle.add(hm);
  const knob = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 6), std({ color: 0xd9a441, metalness: 0.7, roughness: 0.3 })); knob.position.z = -0.12; handle.add(knob);
  const tip = new THREE.Object3D(); tip.name = 'whip_tip'; tip.position.z = 0.12; handle.add(tip);
  handle.position.set(hand.x - 0.085, hand.y - 0.01, hand.z + 0.03);
  attach(base, 'hand_r', handle);

  base.root.name = 'KandyPain';
  return base;
}
