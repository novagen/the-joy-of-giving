// Hero forge: turns Quaternius' CC0 Universal Base Characters into our two heroes.
// Runs in the browser (tools/heroes/forge.html, served by `npx vite`), and is baked to
// public/models/*.glb by tools/heroes/bake.cjs. Nothing here ships with the game.
//
// Tricks used, all in the body's bind pose (T-pose, metres, +Y up, facing +Z):
//  - paintUV(): renders the mesh in UV space with a shader that picks a colour from the 3D bind-pose
//    position, so clothes, tattoos and corpse paint are "painted on" by region.
//  - shell(): copies a subset of body triangles, pushed out along the normal. It keeps the body's skin
//    weights, so a vest or boots made this way deform with every animation for free.
//  - rigid props (hat, whip, chains) are parented to bones.
import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const loader = new GLTFLoader();
const VENDOR = import.meta.url.replace(/[^/]*$/, '') + 'vendor/';
const V3 = () => new THREE.Vector3();

export async function loadBase(file) {
  const g = await loader.loadAsync(VENDOR + file + '.gltf');
  g.scene.updateMatrixWorld(true);
  let body; const extras = {};
  g.scene.traverse((o) => {
    if (!o.isSkinnedMesh) return;
    if (o.geometry.attributes.position.count > 5000) body = o; else extras[o.name] = o;
  });
  const bone = (n) => body.skeleton.getBoneByName(n);
  const at = (n) => bone(n).getWorldPosition(V3());
  return { root: g.scene, body, skeleton: body.skeleton, extras, bone, at };
}

// Hair pieces are rigged to the Head bone only; re-seat them on our head and skin them to our skeleton.
export async function addHair(base, file, color, { scale = 1, offset = [0, 0, 0], roughness = 0.8, stretch = 0, flare = 0, wave = 0, from = 0 } = {}) {
  const g = await loader.loadAsync(VENDOR + file + '.gltf');
  g.scene.updateMatrixWorld(true);
  let src; g.scene.traverse((o) => { if (o.isSkinnedMesh) src = o; });
  const hp = src.skeleton.getBoneByName('Head').getWorldPosition(V3());
  const bp = base.at('Head');
  const geo = src.geometry.clone();
  geo.translate(-hp.x, -hp.y, -hp.z);
  geo.scale(...(Array.isArray(scale) ? scale : [scale, scale, scale]));
  // grow it: below `from` (relative to the head bone) hair gets longer, wider and wavier
  const p = geo.attributes.position;
  for (let i = 0; i < p.count; i++) {
    let x = p.getX(i), y = p.getY(i), z = p.getZ(i);
    const d = Math.max(0, from - y);
    if (d > 0) {
      y -= d * stretch; const f = 1 + d * flare;
      x *= f; z = z * (z < 0 ? f : 1 + d * flare * 0.3);
      x += Math.sin(y * 45 + z * 20) * wave * Math.min(1, d * 8); z += Math.cos(y * 40 + x * 25) * wave * Math.min(1, d * 8);
    }
    p.setXYZ(i, x, y, z);
  }
  geo.computeVertexNormals();
  geo.translate(bp.x + offset[0], bp.y + offset[1], bp.z + offset[2]);
  rigidSkin(geo, base.skeleton.bones.indexOf(base.bone('Head')));
  const m = src.material.clone();
  m.color = new THREE.Color(color); m.normalMap = null; m.roughness = roughness; m.metalness = 0; m.side = THREE.DoubleSide;
  const mesh = new THREE.SkinnedMesh(geo, m);
  mesh.name = file;
  base.body.parent.add(mesh);
  mesh.bind(base.skeleton, base.body.bindMatrix);
  return mesh;
}

function rigidSkin(geo, boneIndex) {
  const n = geo.attributes.position.count;
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(new Uint16Array(n * 4).map((_, i) => (i % 4 ? 0 : boneIndex)), 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(new Float32Array(n * 4).map((_, i) => (i % 4 ? 0 : 1)), 4));
}

// Move body vertices in bind pose: fn(p: Vector3, n: Vector3) mutates p.
export function sculpt(mesh, fn) {
  const pos = mesh.geometry.attributes.position, nor = mesh.geometry.attributes.normal;
  const p = V3(), n = V3();
  for (let i = 0; i < pos.count; i++) {
    p.fromBufferAttribute(pos, i); n.fromBufferAttribute(nor, i);
    fn(p, n); pos.setXYZ(i, p.x, p.y, p.z);
  }
  pos.needsUpdate = true;
  mesh.geometry.computeBoundingBox(); mesh.geometry.computeBoundingSphere();
}

// Copy the body triangles whose centroid passes keep(c, n), pushed out by offset(p, n) metres.
export function shell(base, keep, offset, material, name) {
  const src = base.body.geometry;
  const pos = src.attributes.position, nor = src.attributes.normal, idx = src.index;
  const c = V3(), n = V3(), a = V3(), b = V3(), d = V3();
  const used = new Map(); const tris = [];
  for (let t = 0; t < idx.count; t += 3) {
    const i0 = idx.getX(t), i1 = idx.getX(t + 1), i2 = idx.getX(t + 2);
    a.fromBufferAttribute(pos, i0); b.fromBufferAttribute(pos, i1); d.fromBufferAttribute(pos, i2);
    c.copy(a).add(b).add(d).multiplyScalar(1 / 3);
    n.fromBufferAttribute(nor, i0).add(V3().fromBufferAttribute(nor, i1)).add(V3().fromBufferAttribute(nor, i2)).normalize();
    if (!keep(c, n)) continue;
    for (const i of [i0, i1, i2]) { if (!used.has(i)) used.set(i, used.size); tris.push(used.get(i)); }
  }
  const geo = new THREE.BufferGeometry();
  const order = [...used.keys()];
  for (const key of ['position', 'normal', 'uv', 'skinIndex', 'skinWeight']) {
    const s = src.attributes[key];
    const arr = new s.array.constructor(order.length * s.itemSize);
    order.forEach((oi, ni) => { for (let k = 0; k < s.itemSize; k++) arr[ni * s.itemSize + k] = s.array[oi * s.itemSize + k]; });
    geo.setAttribute(key, new THREE.BufferAttribute(arr, s.itemSize, s.normalized));
  }
  geo.setIndex(tris);
  const p = geo.attributes.position, nn = geo.attributes.normal, q = V3(), m = V3();
  for (let i = 0; i < p.count; i++) {
    q.fromBufferAttribute(p, i); m.fromBufferAttribute(nn, i);
    q.addScaledVector(m, offset(q, m)); p.setXYZ(i, q.x, q.y, q.z);
  }
  const mesh = new THREE.SkinnedMesh(geo, material);
  mesh.name = name;
  base.body.parent.add(mesh);
  mesh.bind(base.skeleton, base.body.bindMatrix);
  return mesh;
}

// A custom skinned mesh: weights(p) returns [[boneName, w], ...] for a bind-pose position.
export function skinned(base, geo, weights, material, name) {
  const p = geo.attributes.position, v = V3();
  const si = new Uint16Array(p.count * 4), sw = new Float32Array(p.count * 4);
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i);
    const w = weights(v).slice(0, 4); const sum = w.reduce((s, x) => s + x[1], 0);
    w.forEach(([bn, x], k) => { si[i * 4 + k] = base.skeleton.bones.indexOf(base.bone(bn)); sw[i * 4 + k] = x / sum; });
  }
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4));
  const mesh = new THREE.SkinnedMesh(geo, material);
  mesh.name = name; mesh.frustumCulled = false;
  base.body.parent.add(mesh);
  mesh.bind(base.skeleton, base.body.bindMatrix);
  return mesh;
}

// Parent a prop built in bind-pose world space to a bone, keeping where it is.
export function attach(base, boneName, obj) { base.bone(boneName).attach(obj); return obj; }

const COMMON_GLSL = /* glsl */`
float hash(vec3 p){ p = fract(p*0.3183099+.1); p*=17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float noise(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
  return mix(mix(mix(hash(i),hash(i+vec3(1,0,0)),f.x),mix(hash(i+vec3(0,1,0)),hash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(hash(i+vec3(0,0,1)),hash(i+vec3(1,0,1)),f.x),mix(hash(i+vec3(0,1,1)),hash(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ return 0.5*noise(p)+0.25*noise(p*2.03)+0.125*noise(p*4.01)+0.0625*noise(p*8.05); }
vec3 hex(float h){ return vec3(floor(h/65536.0), mod(floor(h/256.0),256.0), mod(h,256.0))/255.0; }
float band(float v, float a, float b, float s){ return smoothstep(a-s,a+s,v)*(1.0-smoothstep(b-s,b+s,v)); }
// soft disc mask on the xy plane (front projection)
float disc(vec2 p, vec2 c, vec2 r){ return 1.0-smoothstep(0.8,1.0,length((p-c)/r)); }
// sample a front/back/side-projected decal; returns rgba (a = coverage)
vec4 decal(sampler2D t, vec2 p, vec2 c, vec2 size){ vec2 q=(p-c)/size+0.5; if(q.x<0.0||q.x>1.0||q.y<0.0||q.y>1.0) return vec4(0); return texture2D(t, q); }
// studs: grid of small bright dots in a 2D param space
float studs(vec2 q, float pitch, float r){ vec2 g=fract(q/pitch)-0.5; return 1.0-smoothstep(r*0.7,r,length(g)*pitch); }
`;

// Paint a texture for `mesh` in its UV space. glsl must define: vec3 paint(vec3 p, vec3 n, vec3 base)
// (all colours are raw sRGB 0..1). Returns a canvas.
export function paintUV(renderer, mesh, glsl, { size = 1024, base = null, decals = {} } = {}) {
  if (base) { base = base.clone(); base.colorSpace = THREE.NoColorSpace; base.needsUpdate = true; }
  const uniforms = { uBase: { value: base || new THREE.DataTexture(new Uint8Array([200, 160, 130, 255]), 1, 1) } };
  for (const [k, v] of Object.entries(decals)) uniforms[k] = { value: v };
  const decl = Object.keys(decals).map((k) => `uniform sampler2D ${k};`).join('\n');
  const mat = new THREE.ShaderMaterial({
    uniforms, side: THREE.DoubleSide, depthTest: false, depthWrite: false,
    vertexShader: /* glsl */`varying vec3 vP; varying vec3 vN; varying vec2 vUv;
      void main(){ vP=position; vN=normal; vUv=uv; gl_Position=vec4(uv*2.0-1.0, 0.0, 1.0); }`,
    fragmentShader: /* glsl */`uniform sampler2D uBase; ${decl}
      varying vec3 vP; varying vec3 vN; varying vec2 vUv;
      ${COMMON_GLSL}
      ${glsl}
      void main(){ vec3 b = texture2D(uBase, vUv).rgb; gl_FragColor = vec4(paint(vP, normalize(vN), b), 1.0); }`,
  });
  const rt = new THREE.WebGLRenderTarget(size, size, { samples: 0 });
  const scene = new THREE.Scene();
  const m = new THREE.Mesh(mesh.geometry, mat); m.frustumCulled = false; scene.add(m);
  const cam = new THREE.Camera();
  const prevClear = renderer.getClearAlpha();
  renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear(); renderer.render(scene, cam);
  const px = new Uint8Array(size * size * 4);
  renderer.readRenderTargetPixels(rt, 0, 0, size, size, px);
  renderer.setRenderTarget(null); renderer.setClearAlpha(prevClear);
  rt.dispose(); mat.dispose();
  dilate(px, size, 6);
  const cv = document.createElement('canvas'); cv.width = cv.height = size;
  const ctx = cv.getContext('2d'); const img = ctx.createImageData(size, size);
  img.data.set(px); for (let i = 3; i < img.data.length; i += 4) img.data[i] = 255;
  ctx.putImageData(img, 0, 0);
  return cv;
}

// grow painted islands into the empty gutter so seams don't bleed black
function dilate(px, size, passes) {
  for (let pass = 0; pass < passes; pass++) {
    const src = px.slice();
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4; if (src[i + 3]) continue;
      let r = 0, g = 0, b = 0, c = 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const xx = x + dx, yy = y + dy; if (xx < 0 || yy < 0 || xx >= size || yy >= size) continue;
        const j = (yy * size + xx) * 4; if (!src[j + 3]) continue;
        r += src[j]; g += src[j + 1]; b += src[j + 2]; c++;
      }
      if (c) { px[i] = r / c; px[i + 1] = g / c; px[i + 2] = b / c; px[i + 3] = 255; }
    }
  }
}

export function canvasTex(cv) {
  const t = new THREE.CanvasTexture(cv);
  t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.userData.mimeType = 'image/jpeg';
  return t;
}

// Draw a decal on a 2D canvas: draw(ctx, w, h). Transparent background.
export function decalTex(w, h, draw) {
  const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
  draw(cv.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(cv); t.flipY = true; return t;
}

export const santaHat = (r = 0.12) => {
  const g = new THREE.Group();
  const red = new THREE.MeshStandardMaterial({ color: 0xb8121b, roughness: 0.9 });
  const fur = new THREE.MeshStandardMaterial({ color: 0xf4efe6, roughness: 1 });
  const brim = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.3, 8, 20), fur); brim.rotation.x = Math.PI / 2;
  // floppy cone: bend a cone by offsetting its upper vertices backwards
  const coneGeo = new THREE.ConeGeometry(r * 0.98, r * 2.6, 14, 8, true);
  const p = coneGeo.attributes.position;
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) + r * 1.3, t = y / (r * 2.6); p.setZ(i, p.getZ(i) - t * t * r * 1.6); p.setY(i, y - t * t * r * 0.5); }
  coneGeo.computeVertexNormals();
  const cone = new THREE.Mesh(coneGeo, red);
  const pom = new THREE.Mesh(new THREE.IcosahedronGeometry(r * 0.32, 1), fur); pom.position.set(0, r * 2.1, -r * 1.65);
  g.add(brim, cone, pom);
  return g;
};
