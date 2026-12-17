// Bakes the heroes to src/assets/models/{max,kandy}.glb.
// Usage: node tools/heroes/bake.cjs   (needs Playwright + Chromium; see tools/heroes/README.md)
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

// webp textures (hair/eyes smaller), dedup the shared hair textures, quantize vertex data
async function shrink(buf) {
  const { NodeIO } = await import('@gltf-transform/core');
  const { ALL_EXTENSIONS } = await import('@gltf-transform/extensions');
  const { dedup, prune, quantize, textureCompress } = await import('@gltf-transform/functions');
  const sharp = (await import('sharp')).default;
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS);
  const doc = await io.readBinary(new Uint8Array(buf));
  await doc.transform(
    dedup(), prune({ keepLeaves: true }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 82, resize: [1024, 1024] }),
    textureCompress({ encoder: sharp, targetFormat: 'webp', quality: 80, resize: [512, 512], slots: /^(?!baseColorTexture$)/ }),
    quantize({ quantizePosition: 14, quantizeNormal: 10, quantizeTexcoord: 12, quantizeWeight: 8 }),
  );
  // hair/eye/brow textures don't need 1K
  for (const m of doc.getRoot().listMaterials()) {
    if (!/Hair|Eyes/.test(m.getName())) continue;
    const t = m.getBaseColorTexture(); if (!t) continue;
    t.setImage(await sharp(Buffer.from(t.getImage())).resize(512, 512).webp({ quality: 80 }).toBuffer());
  }
  return Buffer.from(await io.writeBinary(doc));
}

(async () => {
  const { createServer } = await import('vite');
  const root = path.resolve(__dirname, '../..');
  const server = await createServer({ root, server: { port: 5199, strictPort: false }, logLevel: 'error' });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const hero of ['max', 'kandy']) {
      const page = await browser.newPage({ viewport: { width: 600, height: 400 } });
      page.on('pageerror', (e) => console.error(hero, e.message));
      await page.goto(`${url}tools/heroes/forge.html?hero=${hero}&clip=none&views=front`);
      await page.waitForFunction(() => window.RESULT, null, { timeout: 120000 });
      const b64 = await page.evaluate(() => window.exportGLB());
      const out = path.join(root, 'src/assets/models', `${hero}.glb`);
      fs.writeFileSync(out, await shrink(Buffer.from(b64, 'base64')));
      console.log(`${out}: ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
      await page.close();
    }
  } finally { await browser.close(); await server.close(); }
})();
