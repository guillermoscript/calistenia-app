// Dev helper: grab stills of an exercise video at given times in one page load.
//   node frames.mjs squat out-prefix 2 5.4 11 [--lang en]
import { createRequire } from 'node:module';
import { startServer } from './server.mjs';
const require = createRequire(new URL('../../apps/web/package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const args = process.argv.slice(2);
const li = args.indexOf('--lang');
const lang = li >= 0 ? args.splice(li, 2)[1] : 'es';
const [exercise, prefix, ...times] = args;
const { server, base } = await startServer();
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`${base}index.html?mode=${exercise}&render&lang=${lang}`);
await page.waitForFunction(() => window.__ready, null, { timeout: 30000 });
for (const t of times) {
  await page.evaluate(t => window.__renderAt(t), Number(t));
  await page.screenshot({ path: `${prefix}-${t}.png` });
}
await browser.close(); server.close();
