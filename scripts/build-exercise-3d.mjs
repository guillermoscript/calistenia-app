#!/usr/bin/env node
/**
 * Construye la capa de animaciones 3D a partir de un clon de
 * https://github.com/cihataykas/talktofit-3d-exercises (MIT).
 *
 *   node scripts/build-exercise-3d.mjs <clon> [--bodies male,female] [--refresh]
 *
 * Los clips que ya están en la web se quedan como están y solo se añaden los nuevos: el
 * original retoca casi todos en cada versión y serían 100 MB más en el repo por cambios
 * que no se ven. `--refresh` los vuelve a copiar todos.
 *
 * Los clips propios (levers, planches, pinos, estiramientos…) se generan antes en el clon:
 * ver seeds/exercise-3d/motions/README.md.
 *
 * Entrada:  seeds/exercise-3d/review.txt  (qué clip le toca a cada ejercicio, revisado a mano)
 *           seeds/exercise-3d/labels.es.json  (errores comunes traducidos)
 * Salida:   packages/core/data/exercise-3d.json  (índice que lee la app)
 *           apps/web/public/exercise-3d/  (solo los ficheros que usan los clips elegidos)
 *
 * Falla si un id no existe, está repetido o le falta traducción: un ejercicio
 * con la animación de otro es peor que uno sin animación.
 */
import { copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'fs'
import { dirname, join, resolve } from 'path'

const ROOT = resolve(import.meta.dirname, '..')
const args = process.argv.slice(2)
const flag = args.indexOf('--bodies')
const bodies = flag < 0 ? ['male'] : args.splice(flag, 2)[1].split(',')
const fresh = args.indexOf('--refresh')
const refresh = fresh >= 0 && !!args.splice(fresh, 1)
const source = args[0]
if (!source || !existsSync(join(source, 'data/catalog.json'))) {
  console.error('Uso: node scripts/build-exercise-3d.mjs <clon de talktofit-3d-exercises> [--bodies male,female] [--refresh]')
  process.exit(1)
}
const DATA = join(source, 'data')
const OUT = join(ROOT, 'apps/web/public/exercise-3d')
const json = path => JSON.parse(readFileSync(path, 'utf8'))

const upstream = new Map(json(join(DATA, 'catalog.json')).map(c => [c.id, c]))
const catalog = new Map(
  Object.values(json(join(ROOT, 'packages/core/data/exercise-catalog.json')).categories)
    .flatMap(c => c.exercises).map(e => [e.id, e]),
)
const labels = json(join(ROOT, 'seeds/exercise-3d/labels.es.json'))

const INDEX = join(ROOT, 'packages/core/data/exercise-3d.json')
const before = !refresh && existsSync(INDEX) ? json(INDEX).clips : {}
/** Un clip ya publicado manda sobre el del clon: sus errores y sus ficheros van juntos. */
const kept = id => before[id] && bodies.every(b => existsSync(join(OUT, `clips/${id}-${b}.bin`)))

const errors = []
const exercises = {}
const used = new Set()
readFileSync(join(ROOT, 'seeds/exercise-3d/review.txt'), 'utf8').split('\n').forEach((line, i) => {
  if (!line.trim() || line.startsWith('#')) return
  const [clip, rest = ''] = line.split(/:(.*)/)
  if (!upstream.has(clip) && !kept(clip)) errors.push(`línea ${i + 1}: el clip «${clip}» no existe`)
  if (used.has(clip)) errors.push(`línea ${i + 1}: el clip «${clip}» está repetido`)
  used.add(clip)
  rest.split('|').forEach((side, close) => {
    for (const id of side.trim().split(/\s+/).filter(Boolean)) {
      if (!catalog.has(id)) errors.push(`línea ${i + 1}: el ejercicio «${id}» no existe`)
      if (exercises[id]) errors.push(`línea ${i + 1}: «${id}» ya tiene ${exercises[id][0]}`)
      exercises[id] = close ? [clip, 1] : [clip]
    }
  })
})

const clips = {}
for (const id of [...used].filter(c => kept(c) || upstream.has(c)).sort()) {
  if (kept(id)) {
    clips[id] = before[id]
    continue
  }
  const { muscles, mistakes } = upstream.get(id)
  clips[id] = {
    muscles: muscles.map(m => [m.name, m.share]),
    mistakes: mistakes.map(m => {
      if (!labels[m.label]) errors.push(`falta traducir «${m.label}»`)
      return { id: m.id, region: m.region, label: { es: labels[m.label], en: m.label } }
    }),
  }
}
if (errors.length) {
  console.error([...new Set(errors)].join('\n'))
  process.exit(1)
}

// Los ids viejos de wger no dicen lo que son: solo valen si el nombre también casa.
const nameOnly = Object.keys(exercises).filter(id => catalog.get(id).source === 'wger').sort()
const sorted = Object.fromEntries(Object.entries(exercises).sort(([a], [b]) => (a < b ? -1 : 1)))
writeFileSync(
  INDEX,
  JSON.stringify({ exercises: sorted, nameOnly, clips }) + '\n',
)

// ── Ficheros ────────────────────────────────────────────────────────────────
const place = file => (!refresh && existsSync(join(OUT, file)) ? join(OUT, file) : join(DATA, file))
const files = new Set(bodies.map(b => `skins/${b}.jpg`))
for (const id of Object.keys(clips)) {
  for (const body of bodies) {
    const file = `clips/${id}-${body}.bin`
    files.add(file)
    const bytes = readFileSync(place(file))
    const header = JSON.parse(bytes.subarray(8, bytes.readUInt32LE(4)).toString())
    files.add(`rigs/${header.rig}.json`).add(`rigs/${header.rig}.bin`)
    const gear = [header.prop, header.stationary, ...(header.pieces ?? []).map(p => p[0]), ...(header.rigid ?? [])]
    for (const name of gear.filter(Boolean)) files.add(`equipment/${name}.json`).add(`equipment/${name}.bin`)
  }
}
// Solo se tocan las carpetas que genera este script; posters/ y las licencias se quedan.
let bytes = 0
let added = 0
for (const file of files) {
  const from = place(file)
  if (from !== join(OUT, file)) {
    mkdirSync(dirname(join(OUT, file)), { recursive: true })
    copyFileSync(from, join(OUT, file))
    added++
  }
  bytes += statSync(join(OUT, file)).size
}
for (const dir of ['clips', 'rigs', 'skins', 'equipment']) {
  for (const name of readdirSync(join(OUT, dir))) if (!files.has(`${dir}/${name}`)) rmSync(join(OUT, dir, name))
}
writeFileSync(
  join(OUT, 'LICENSE.txt'),
  `Exercises, bodies and player: https://github.com/cihataykas/talktofit-3d-exercises\n` +
  `Clips listed in seeds/exercise-3d/motions are ours, made with its motion engine.\n\n${readFileSync(join(source, 'LICENSE'), 'utf8')}\n` +
  `----\n\nGym machines (equipment/gym-*): https://github.com/devteamdrew/gym3d\n\n${readFileSync(join(DATA, 'equipment/gym3d-LICENSE.txt'), 'utf8')}`,
)

const posters = existsSync(join(OUT, 'posters')) ? new Set(readdirSync(join(OUT, 'posters'))) : new Set()
const missing = Object.keys(clips).filter(id => !posters.has(`${id}.webp`))
const close = Object.values(exercises).filter(e => e[1]).length
console.log(`${Object.keys(exercises).length}/${catalog.size} ejercicios con 3D (${close} «similares»), ${Object.keys(clips).length} clips, ${files.size} ficheros (${added} nuevos), ${(bytes / 1e6).toFixed(0)} MB`)
if (missing.length) console.log(`Faltan ${missing.length} pósters: node scripts/render-exercise-3d-posters.mjs`)
