/**
 * La migración 1793000000_hide_duplicate_exercises contra un PocketBase real y efímero.
 * Una base vacía no trae las filas del catálogo, así que el test siembra las que necesita, quita la
 * marca de aplicada y la vuelve a pasar. Corre con: pnpm test:catalog-migration
 */
import { spawnSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PB_BINARY = process.env.PB_BINARY || resolve(ROOT, 'pocketbase')
const HAS_PB = existsSync(PB_BINARY)
const FILE = '1793000000_hide_duplicate_exercises.js'

function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 })
  if (r.error) throw r.error
  if (r.status !== 0) throw new Error(`${cmd} ${args[0]} falló:\n${r.stdout}\n${r.stderr}`)
  return r.stdout
}

describe.skipIf(!HAS_PB)(`migración ${FILE}`, () => {
  let dir
  const migrate = (...args) => run(PB_BINARY, ['migrate', ...args, '--dir', dir, '--migrationsDir', resolve(ROOT, 'pb_migrations')])
  const sql = q => { const out = run('sqlite3', ['-batch', '-json', join(dir, 'data.db'), q]).trim(); return out ? JSON.parse(out) : [] }
  const reapply = () => { sql(`DELETE FROM _migrations WHERE file = '${FILE}'`); return migrate('up') }
  const seed = (slug, { description = { es: '', en: '' }, youtube = '', status = 'official' } = {}) =>
    sql(`INSERT INTO exercises_catalog (id, slug, name, description, youtube, status) VALUES (substr(lower(hex(randomblob(8))),1,15), '${slug}', '{"es":"x","en":"x"}', '${JSON.stringify(description)}', '${youtube}', '${status}')`)
  const row = slug => sql(`SELECT * FROM exercises_catalog WHERE slug = '${slug}'`)[0]
  let out

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'catalog-dup-'))
    migrate('up')
    seed('dumbbell_arnold_press')
    seed('dumbbell_arnold_press_v_2')
    seed('mountain-climbers-cardio')
    seed('mountain-climbers')
    seed('muscle-up') // en PB no está su ficha principal
    seed('sit-up')
    seed('sit_up_v_2', { status: 'private' })
    seed('janda_sit_up', { description: { es: 'Editado a mano', en: '' } })
    seed('dumbbell_lateral_raise')
    seed('dumbbell_raise')
    seed('shoulder_shrug')
    sql(`UPDATE exercises_catalog SET muscles = '{"es":"Pecho","en":"Pecho"}', category = 'full' WHERE slug = 'shoulder_shrug'`)
    seed('facepull')
    sql(`UPDATE exercises_catalog SET muscles = '{"es":"Mi espalda","en":"My back"}', category = 'mia' WHERE slug = 'facepull'`)
    out = reapply()
  }, 120_000)
  afterAll(() => { if (dir) rmSync(dir, { recursive: true, force: true }) })

  it('oculta la copia y deja su ficha principal, también por slug del seed', () => {
    expect(row('dumbbell_arnold_press_v_2').status).toBe('hidden')
    expect(row('dumbbell_arnold_press').status).toBe('official')
    expect(row('mountain-climbers').status).toBe('hidden')
    expect(row('mountain-climbers-cardio').status).toBe('official')
  })

  it('no oculta una copia que es la única fila de ese ejercicio', () => {
    expect(row('muscle-up').status).toBe('official')
    expect(out).toContain('muscle_up: se queda visible')
  })

  it('no toca los ejercicios privados', () => {
    expect(row('sit_up_v_2').status).toBe('private')
  })

  it('rellena el texto vacío y respeta el editado a mano', () => {
    const d = JSON.parse(row('janda_sit_up').description)
    expect(d.es).toBe('Editado a mano')
    expect(d.en).toMatch(/heel/i)
  })

  it('oculta también las copias con otro nombre', () => {
    expect(row('dumbbell_raise').status).toBe('hidden')
    expect(row('dumbbell_lateral_raise').status).toBe('official')
  })

  it('corrige músculos y categoría, y respeta los editados a mano', () => {
    expect(JSON.parse(row('shoulder_shrug').muscles)).toEqual({ es: 'Tríceps', en: 'Triceps' })
    expect(row('shoulder_shrug').category).toBe('push')
    expect(JSON.parse(row('facepull').muscles)).toEqual({ es: 'Mi espalda', en: 'My back' })
    expect(row('facepull').category).toBe('mia')
  })

  it('listar no enseña las ocultas; abrir por id, sí', () => {
    const { listRule, viewRule } = sql("SELECT listRule, viewRule FROM _collections WHERE name = 'exercises_catalog'")[0]
    expect(listRule).not.toContain('hidden')
    expect(viewRule).toContain('hidden')
  })

  it('repetirla no cambia nada', () => {
    const before = sql('SELECT slug, status, description, muscles, note, category, youtube FROM exercises_catalog ORDER BY slug')
    expect(reapply()).toContain('ocultas: 0 · textos corregidos: 0')
    expect(sql('SELECT slug, status, description, muscles, note, category, youtube FROM exercises_catalog ORDER BY slug')).toEqual(before)
  }, 60_000)

  it('se puede deshacer: vuelven a ser oficiales', () => {
    spawnSync(PB_BINARY, ['migrate', 'down', '1', '--dir', dir, '--migrationsDir', resolve(ROOT, 'pb_migrations')], { input: 'y\n', encoding: 'utf8' })
    expect(row('dumbbell_arnold_press_v_2').status).toBe('official')
  }, 60_000)
})
