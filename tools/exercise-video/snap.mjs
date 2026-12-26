// Dev helper: node snap.mjs out.png "mode=model&pose=standing" [w] [h]
import { createRequire } from 'node:module';
import { startServer } from './server.mjs';
const require = createRequire(new URL('../../apps/web/package.json', import.meta.url));
const { chromium } = require('@playwright/test');
const [out, query, w = '1080', h = '1920'] = process.argv.slice(2);
const { server, base } = await startServer();
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: +w, height: +h } });
page.on('console', m => console.log('[page]', m.text()));
page.on('pageerror', e => console.log('[pageerror]', e.message));
await page.goto(`${base}index.html?render&${query}`);
await page.waitForFunction(() => window.__ready, null, { timeout: 20000 });
await page.waitForTimeout(400);
await page.screenshot({ path: out });
await browser.close(); server.close();
