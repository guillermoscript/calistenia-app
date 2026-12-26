// Offline renderer: steps the timeline frame by frame in headless Chromium and
// pipes screenshots into ffmpeg → H.264 MP4.
//
//   node render.mjs                      # push-ups, es, 1080x1920, 30 fps → out/pushup-es.mp4
//   node render.mjs --exercise squat     # → out/squat-es.mp4
//   node render.mjs --body sdf           # procedural body instead of MakeHuman → out/pushup-es-sdf.mp4
//   node render.mjs --lang en --fps 60
//   node render.mjs --w 1920 --h 1080    # landscape
import { spawn } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { parseArgs } from 'node:util';
import { startServer } from './server.mjs';

const require = createRequire(new URL('../../apps/web/package.json', import.meta.url));
const { chromium } = require('@playwright/test');

const { values: a } = parseArgs({ options: {
  exercise: { type: 'string', default: 'pushup' }, body: { type: 'string', default: 'mh' }, lang: { type: 'string', default: 'es' }, fps: { type: 'string', default: '30' },
  w: { type: 'string', default: '1080' }, h: { type: 'string', default: '1920' },
  out: { type: 'string' }, from: { type: 'string', default: '0' }, to: { type: 'string' },
} });
const fps = Number(a.fps), W = Number(a.w), H = Number(a.h);
mkdirSync(new URL('./out/', import.meta.url), { recursive: true });
const out = a.out ?? new URL(`./out/${a.exercise}-${a.lang}${a.body === 'sdf' ? '-sdf' : ''}${W > H ? '-landscape' : ''}.mp4`, import.meta.url).pathname;

const { server, base } = await startServer();
const browser = await chromium.launch({ args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', e => console.error('[pageerror]', e.message));
await page.goto(`${base}index.html?mode=${a.exercise}&body=${a.body}&render&lang=${a.lang}&w=${W}&h=${H}`);
await page.waitForFunction(() => window.__ready, null, { timeout: 30000 });

const duration = await page.evaluate(() => window.__duration);
const start = Number(a.from), end = Math.min(Number(a.to ?? duration), duration);
const frames = Math.round((end - start) * fps);

const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps), '-c:v', 'png', '-i', '-',
  '-c:v', 'libx264', '-preset', 'slow', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out],
  { stdio: ['pipe', 'inherit', 'inherit'] });

const t0 = Date.now();
for (let f = 0; f < frames; f++) {
  await page.evaluate(t => window.__renderAt(t), start + f / fps);
  const png = await page.screenshot({ type: 'png' });
  if (!ff.stdin.write(png)) await new Promise(r => ff.stdin.once('drain', r));
  if (f % fps === 0) process.stdout.write(`\r${f}/${frames} frames · ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
ff.stdin.end();
await new Promise(r => ff.on('close', r));
await browser.close(); server.close();
console.log(`\n✓ ${out} (${(end - start).toFixed(1)}s @ ${fps}fps)`);
