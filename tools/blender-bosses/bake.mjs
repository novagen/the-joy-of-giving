// Shrinks the Blender-made boss GLBs (tools/blender-bosses/*.py write <name>_raw.glb) into game-ready files in
// src/assets/models/enemies, the same way tools/enemies/bake.mjs treats the vendor models:
// only rotation keys plus the hips' translation, ~20 keys/s, quantized vertices.
// Usage: node tools/blender-bosses/bake.mjs <dir with *_raw.glb> [names]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, quantize, resample, weld } from '@gltf-transform/functions';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const here = path.dirname(fileURLToPath(import.meta.url));
const out = path.resolve(here, '../../src/assets/models/enemies');
const [dir, ...only] = process.argv.slice(2);
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('_raw.glb')).sort()) {
  const name = f.replace('_raw.glb', '');
  if (only.length && !only.includes(name)) continue;
  const doc = await io.read(path.join(dir, f));
  const root = doc.getRoot();
  const hips = new Set(root.listSkins().map((sk) => sk.listJoints()[0]).filter(Boolean));
  for (const a of root.listAnimations()) for (const ch of a.listChannels()) {
    const n = ch.getTargetNode(), p = ch.getTargetPath();
    if (p === 'scale' || (p === 'translation' && !hips.has(n) && !/pelvis|hips|root|body|torso/i.test(n?.getName() || ''))) { ch.getSampler()?.dispose(); ch.dispose(); }
  }
  for (const a of root.listAnimations()) for (const ch of a.listChannels()) {
    const sm = ch.getSampler(), inp = sm.getInput(), outp = sm.getOutput();
    const n = inp.getCount(); if (n < 4) continue;
    const t = inp.getArray(), v = outp.getArray(), w = outp.getElementSize();
    const keep = []; let last = -1;
    for (let i = 0; i < n; i++) if (i === 0 || i === n - 1 || t[i] - last >= 0.05) { keep.push(i); last = t[i]; }
    if (keep.length === n) continue;
    const nt = new Float32Array(keep.length), nv = new Float32Array(keep.length * w);
    keep.forEach((k, j) => { nt[j] = t[k]; for (let c = 0; c < w; c++) nv[j * w + c] = v[k * w + c]; });
    sm.setInput(doc.createAccessor().setType('SCALAR').setArray(nt).setBuffer(inp.getBuffer()));
    sm.setOutput(doc.createAccessor().setType(outp.getType()).setArray(nv).setBuffer(outp.getBuffer()));
  }
  for (const a of root.listAnimations()) { const used = new Set(a.listChannels().map((c) => c.getSampler())); for (const sm of a.listSamplers()) if (!used.has(sm)) sm.dispose(); }
  root.listAccessors().filter((x) => x.listParents().every((p) => p === root)).forEach((x) => x.dispose());
  await doc.transform(
    resample(), weld(), dedup(), prune({ keepLeaves: true }),
    quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12, quantizeWeight: 8 }),
  );
  const dst = path.join(out, name + '.glb');
  fs.writeFileSync(dst, await io.writeBinary(doc));
  console.log(`${name.padEnd(18)} ${(fs.statSync(dst).size / 1024).toFixed(0).padStart(5)} KB  ${root.listAnimations().map((a) => a.getName()).join(' ')}`);
}
