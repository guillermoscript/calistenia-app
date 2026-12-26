#!/usr/bin/env node
/**
 * Render Google Play Store screenshots (1080x1920) and Feature Graphic (1024x500)
 * from scripts/google-play-preview-renderer.html using headless Chrome.
 */
import { execFileSync } from 'node:child_process'
import { mkdirSync, existsSync } from 'node:fs'
import { resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const HTML_PATH = resolve(ROOT, 'scripts/google-play-preview-renderer.html')
const OUT_DIR = resolve(ROOT, 'apps/mobile/store-assets/google-play/v3')
const CHROME = '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'

if (!existsSync(CHROME)) {
  console.error(`Chrome not found at ${CHROME}`)
  process.exit(1)
}

mkdirSync(OUT_DIR, { recursive: true })

const JOBS = [
  { id: 'feature-graphic', file: '00-feature-graphic-1024x500.png', w: 1024, h: 500 },
  { id: 'today', file: '01-hoy-1080x1920.png', w: 1080, h: 1920 },
  { id: 'program', file: '02-programa-1080x1920.png', w: 1080, h: 1920 },
  { id: 'progress', file: '03-progreso-1080x1920.png', w: 1080, h: 1920 },
  { id: 'community', file: '04-comunidad-1080x1920.png', w: 1080, h: 1920 },
]

const baseUrl = pathToFileURL(HTML_PATH).href

for (const job of JOBS) {
  const tmpPath = `/tmp/play-render-${job.id}.png`
  const outPath = resolve(OUT_DIR, job.file)
  const url = `${baseUrl}#${job.id}`
  console.log(`Rendering ${job.file} (${job.w}x${job.h})...`)
  execFileSync(
    CHROME,
    [
      '--headless=new',
      '--no-sandbox',
      '--disable-gpu',
      '--hide-scrollbars',
      '--allow-file-access-from-files',
      '--force-device-scale-factor=1',
      '--user-data-dir=/tmp/chrome-play-render',
      `--window-size=${job.w},${job.h + 140}`,
      `--screenshot=${tmpPath}`,
      url,
    ],
    { stdio: 'pipe' },
  )
  execFileSync(
    'ffmpeg',
    ['-y', '-loglevel', 'error', '-i', tmpPath, '-vf', `crop=${job.w}:${job.h}:0:0`, outPath],
    { stdio: 'pipe' },
  )
}

console.log(`\nDone! Rendered ${JOBS.length} assets into ${OUT_DIR}`)
