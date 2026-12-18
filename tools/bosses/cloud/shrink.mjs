// glTF size reduction for the boss models (a copy of tools/heroes/shrink.mjs): webp texture, dedup, quantized vertices.
import { NodeIO } from '@gltf-transform/core';
import { ALL_EXTENSIONS } from '@gltf-transform/extensions';
import { dedup, prune, quantize, textureCompress } from '@gltf-transform/functions';
import sharp from 'sharp';
import fs from 'fs';

// size: max edge of the base colour textures. smallMaterials: materials whose textures can be 512.
export async function shrink(buf, { size = 1024, smallMaterials = /Hair|Eyes/ } = {}) {
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.readBinary(new Uint8Array(buf));
  await doc.transform(
    dedup(), prune({ keepLeaves: true }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 82, resize: [size, size] }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 80, resize: [512, 512], slots: /^(?!baseColorTexture$)/ }),
    quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12, quantizeWeight: 8 }),
  );
  for (const m of doc.getRoot().listMaterials()) {
    if (!smallMaterials || !smallMaterials.test(m.getName())) continue;
    const t = m.getBaseColorTexture(); if (!t) continue;
    t.setImage(await sharp(Buffer.from(t.getImage())).resize(512, 512).webp({ quality: 80 }).toBuffer());
  }
  return Buffer.from(await io.writeBinary(doc));
}

// node tools/bosses/cloud/shrink.mjs <in.glb> <out.glb> [size]
if (import.meta.url === `file://${process.argv[1]}`) {
  const [, , input, output, size] = process.argv;
  fs.writeFileSync(output, await shrink(fs.readFileSync(input), { size: Number(size) || 1024, smallMaterials: null }));
  console.log(`${output}: ${(fs.statSync(output).size / 1024).toFixed(0)} KB`);
}
