// Dev helper: stills of an exercise video at time t from custom cameras.
//   node closeups.mjs pullup out-prefix shots.json
// shots.json: [{ "name": "hands", "t": 5.4, "cam": [x,y,z], "at": [x,y,z] }, ...]
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { startServer } from './server.mjs';
const require = createRequire(new URL('../../apps/web/package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const [exercise, prefix, file, w = '800', h = '800'] = process.argv.slice(2);
const shots = JSON.parse(readFileSync(file, 'utf8'));
const { server, base } = await startServer();
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`${base}index.html?mode=${exercise}&render&w=${w}&h=${h}`);
await page.waitForFunction(() => window.__ready, null, { timeout: 30000 });
await page.addStyleTag({ content: '#overlay { display: none !important; }' });
for (const s of shots) {
  await page.evaluate(s => { window.__renderAt(s.t); window.__look(s.cam, s.at); }, s);
  await page.screenshot({ path: `${prefix}-${s.name}.png` });
}
await browser.close(); server.close();
