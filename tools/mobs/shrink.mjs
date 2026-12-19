// Mobs come in packs, so they get a lighter version of the boss shrink: the mesh is simplified
// (meshoptimizer, UV seams and skin weights kept) before tools/bosses/cloud/shrink.mjs.
//   node tools/mobs/shrink.mjs <in.glb> <out.glb> [texture size=512] [ratio=0.35]
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { simplify, weld } from '@gltf-transform/functions';
import { MeshoptSimplifier } from 'meshoptimizer';
import fs from 'fs';
import { shrink } from '../bosses/cloud/shrink.mjs';

const [, , input, output, size = '512', ratio = '0.35'] = process.argv;
const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
const doc = await io.readBinary(new Uint8Array(fs.readFileSync(input)));
await MeshoptSimplifier.ready;
await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: Number(ratio), error: Number(process.env.SIMPLIFY_ERROR || 0.006), lockBorder: false }));
const mid = Buffer.from(await io.writeBinary(doc));
fs.writeFileSync(output, await shrink(mid, { size: Number(size), smallMaterials: null }));
console.log(`${output}: ${(fs.statSync(output).size / 1024).toFixed(0)} KB`);
