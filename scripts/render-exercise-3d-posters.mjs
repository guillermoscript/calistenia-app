#!/usr/bin/env node
/**
 * Dibuja la imagen fija de cada clip 3D para las listas: apps/web/public/exercise-3d/posters/<clip>.webp
 *
 *   node scripts/render-exercise-3d-posters.mjs [clip…]   (sin clips: todos)
 *
 * Usa el mismo visor que la app en el Chrome instalado, así que póster y animación siempre coinciden.
 */
import { createRequire } from 'module'
import { mkdirSync, readFileSync, writeFileSync } from 'fs'
import { join, resolve } from 'path'
import { pathToFileURL } from 'url'

const ROOT = resolve(import.meta.dirname, '..')
const WEB = join(ROOT, 'apps/web')
const require = createRequire(join(WEB, 'package.json'))
const load = async name => import(pathToFileURL(require.resolve(name)).href)
const { createServer } = await import(pathToFileURL(join(WEB, 'node_modules/vite/dist/node/index.js')).href)
const { chromium } = await load('@playwright/test').then(m => m.default ?? m)

const { clips } = JSON.parse(readFileSync(join(ROOT, 'packages/core/data/exercise-3d.json'), 'utf8'))
const ids = process.argv.length > 2 ? process.argv.slice(2) : Object.keys(clips)
const out = join(WEB, 'public/exercise-3d/posters')
mkdirSync(out, { recursive: true })

const server = await createServer({
  configFile: false, root: WEB, logLevel: 'error', optimizeDeps: { noDiscovery: true, include: ['three', 'three/addons/controls/OrbitControls.js'] },
  server: { port: 0, watch: null, hmr: false },
})
await server.listen()
const origin = `http://localhost:${server.httpServer.address().port}`
const browser = await chromium.launch({ channel: 'chrome' })
const failed = []
let bytes = 0
const queue = [...ids]
await Promise.all([0, 1, 2].map(async () => {
  const page = await browser.newPage({ deviceScaleFactor: 1 })
  await page.goto(`${origin}/exercise-3d/LICENSE.txt`)
  await page.evaluate(async () => {
    const { ExercisePlayer } = await import('/src/lib/exercise3d/player.ts')
    const canvas = document.createElement('canvas')
    canvas.style.cssText = 'width:400px;height:300px;display:block'
    document.body.replaceChildren(canvas)
    window.player = new ExercisePlayer(canvas, { data: '/exercise-3d', interactive: false })
    await new Promise(done => setTimeout(done, 100))
  })
  for (let id; (id = queue.shift());) {
    try {
      const url = await page.evaluate(async ([clip, shares]) => {
        await window.player.load(clip, 'male', shares)
        return window.player.snapshot()
      }, [id, clips[id].muscles.map(m => m[1])])
      const image = Buffer.from(url.split(',')[1], 'base64')
      bytes += image.length
      writeFileSync(join(out, `${id}.webp`), image)
    } catch (error) {
      failed.push(`${id}: ${error.message.split('\n')[0]}`)
    }
  }
}))
await browser.close()
await server.close()
console.log(`${ids.length - failed.length} pósters, ${(bytes / 1e6).toFixed(1)} MB`)
if (failed.length) { console.error(failed.join('\n')); process.exit(1) }
