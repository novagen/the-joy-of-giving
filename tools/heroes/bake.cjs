// Bakes the code-built heroes to src/assets/models/<hero>.glb.
// Usage: node tools/heroes/bake.cjs [hero...]   (default: kandy; needs Playwright + Chromium, see README.md)
// Max is built in Blender now (tools/heroes/blender); `node tools/heroes/bake.cjs max` still bakes the
// old code-built Max (src/assets/models/max-forge.glb is not used by the game).
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');

(async () => {
  const { createServer } = await import('vite');
  const root = path.resolve(__dirname, '../..');
  const server = await createServer({ root, server: { port: 5199, strictPort: false }, logLevel: 'error' });
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const { shrink } = await import('./shrink.mjs');
  const heroes = process.argv.slice(2).length ? process.argv.slice(2) : ['kandy'];
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  try {
    for (const hero of heroes) {
      const page = await browser.newPage({ viewport: { width: 600, height: 400 } });
      page.on('pageerror', (e) => console.error(hero, e.message));
      await page.goto(`${url}tools/heroes/forge.html?hero=${hero}&clip=none&views=front`);
      await page.waitForFunction(() => window.RESULT, null, { timeout: 120000 });
      const b64 = await page.evaluate(() => window.exportGLB());
      const out = path.join(root, 'src/assets/models', hero === 'max' ? 'max-forge.glb' : `${hero}.glb`);
      fs.writeFileSync(out, await shrink(Buffer.from(b64, 'base64')));
      console.log(`${out}: ${(fs.statSync(out).size / 1024).toFixed(0)} KB`);
      await page.close();
    }
  } finally { await browser.close(); await server.close(); }
})();
