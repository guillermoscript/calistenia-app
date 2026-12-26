// Dev helper: render several views of the base model in one page load.
//   node views.mjs out-prefix views.json [w] [h] [extra query, e.g. body=sdf]
// views.json: [{ "name": "front", "pose": "standing", "cam": [x,y,z], "target": [x,y,z], "hl": ["quads"] }, ...]
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { startServer } from './server.mjs';
const require = createRequire(new URL('../../apps/web/package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const [prefix, file, w = '800', h = '1000', extra = ''] = process.argv.slice(2);
const views = JSON.parse(readFileSync(file, 'utf8'));
const { server, base } = await startServer();
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
page.on('console', m => console.log('[page]', m.text()));
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`${base}index.html?render&mode=model&still&${extra}`);
await page.waitForFunction(() => window.__ready, null, { timeout: 30000 });
for (const v of views) {
  await page.evaluate(v => window.__view(v), { hl: [], ...v });
  await page.waitForTimeout(150);
  await page.screenshot({ path: `${prefix}-${v.name}.png` });
}
await browser.close(); server.close();
