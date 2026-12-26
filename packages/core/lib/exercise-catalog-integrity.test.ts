import { describe, it, expect } from 'vitest'
import catalog from '../data/exercise-catalog.json'
import clips3d from '../data/exercise-3d.json'
import { WORKOUTS } from '../data/workouts'
import en from '../locales/en/translation.json'
import es from '../locales/es/translation.json'
import { CATALOG_CATEGORIES } from './exerciseCatalog'
import { resolveExerciseId } from './resolveExerciseId'
import { getAllCatalogEntries, getVariants } from './variants'

/**
 * Invariantes del catálogo empaquetado (issue #714).
 *
 * `validate:catalog` y `test:catalog` no corren en CI; este fichero sí (vitest
 * de core). Cada aserción es un dato que ENGAÑABA al validador de programas o a
 * la progresión automática y que se corrigió en el origen (base.json, seeds o
 * seeds/exercisedb/_overrides.json). Si un `pnpm build:catalog` los revierte,
 * esto lo para antes de mergear.
 */

type Entry = {
  id: string
  category: string
  family?: string
  difficulty: string
  equipment: string[]
  isTimer?: boolean
  timerSeconds?: number
  source: string
  name: { es: string; en: string }
  description?: { es: string; en: string }
}

const all: Entry[] = Object.values(
  (catalog as { categories: Record<string, { exercises: Entry[] }> }).categories,
).flatMap(c => c.exercises)
const byId = new Map(all.map(e => [e.id, e]))
const get = (id: string): Entry => {
  const e = byId.get(id)
  if (!e) throw new Error(`falta ${id} en exercise-catalog.json`)
  return e
}

describe('catálogo de ejercicios · integridad (#714)', () => {
  it('chinup pertenece a la familia pull_up y ningún ejercicio de tirón cae en handstand', () => {
    expect(get('chinup').family).toBe('pull_up')
    const leaked = all.filter(e => e.category === 'pull' && e.family === 'handstand').map(e => e.id)
    expect(leaked).toEqual([])
  })

  it('la cadena del nordic no invierte la dificultad', () => {
    expect(get('nordic_curl').difficulty).toBe('intermediate')
    expect(get('nordic_adv').difficulty).toBe('advanced')
    expect(get('nordic_full').difficulty).toBe('advanced')
    expect(get('nordic_full').name.es).not.toBe(get('nordic_adv').name.es)
    expect(get('nordic_curl').description?.es).toBeTruthy()
  })

  it('el pino libre y los nuevos colgados se miden en segundos', () => {
    for (const id of ['handstand_free', 'false_grip_hang', 'german_hang']) {
      const e = get(id)
      expect(e.isTimer, id).toBe(true)
      expect(e.timerSeconds, id).toBeGreaterThan(0)
    }
    expect(get('false_grip_row').isTimer).toBe(false)
  })

  it('existen los escalones que los roadmaps prometen', () => {
    expect(get('false_grip_hang').category).toBe('pull')
    expect(get('false_grip_row').category).toBe('pull')
    expect(get('german_hang').category).toBe('skill')
  })

  it('el material declarado no miente sobre polea, mancuerna, kettlebell, rueda ni TRX', () => {
    expect(get('goblet_squat').equipment).toEqual(['kettlebell'])
    expect(get('ab_wheel_rollout').equipment).toEqual(['rueda_abdominal'])
    expect(get('facepull').equipment).toEqual(['polea'])
    expect(get('bodyweight_standing_row').equipment).toEqual(['polea'])
    expect(get('bodyweight_standing_one_arm_row').equipment).toEqual(['mancuernas'])
    expect(get('suspended_row').equipment).toEqual(['trx'])
    expect(get('scapular_pull_up').equipment).toEqual(['barra_dominadas'])
    expect(get('jump_rope').equipment).toEqual(['cuerda'])
  })

  it('ninguna entrada sin material cuelga de una barra de dominadas según su propia descripción', () => {
    const liars = all
      .filter(e => e.equipment.length === 1 && e.equipment[0] === 'ninguno')
      .filter(e => /cu[eé]lgate de una barra de dominadas|hang(ing)? from a pull-up bar/i.test(`${e.description?.es ?? ''} ${e.description?.en ?? ''}`))
      .map(e => e.id)
    expect(liars).toEqual([])
  })
})

describe('copias ocultas', () => {
  const copies = all.filter(e => (e as { duplicate_of?: string }).duplicate_of)

  it('cada copia apunta a una ficha visible y conserva su id', () => {
    expect(copies.length).toBeGreaterThan(0)
    for (const e of copies) {
      const keep = get((e as { duplicate_of?: string }).duplicate_of!)
      expect((keep as { duplicate_of?: string }).duplicate_of, e.id).toBeUndefined()
    }
  })

  it('no se ofrecen ni como variantes ni en buscadores, pero el historial las resuelve', () => {
    const offered = new Set(getAllCatalogEntries().map(e => e.id))
    expect(copies.filter(e => offered.has(e.id))).toEqual([])
    expect(getVariants('dumbbell_arnold_press', 100).some(v => v.id === 'dumbbell_arnold_press_v_2')).toBe(false)
    expect(resolveExerciseId('muscle_up')).toBe('muscle_up')
  })

  it('ocultar una copia no pierde su guía 3D', () => {
    const guides = clips3d.exercises as Record<string, unknown>
    expect(copies.filter(e => guides[e.id] && !guides[(e as { duplicate_of?: string }).duplicate_of!]).map(e => e.id)).toEqual([])
  })

  it('ningún programa por defecto usa una copia', () => {
    const used = new Set(Object.values(WORKOUTS).flatMap(w => w.exercises.map(e => e.id)))
    expect(copies.filter(e => used.has(e.id)).map(e => e.id)).toEqual([])
  })
})

describe('textos de las fichas', () => {
  it('toda categoría tiene etiqueta en los dos idiomas', () => {
    const categories = [...new Set([...CATALOG_CATEGORIES, ...all.map(e => e.category)])]
    const missing = Object.entries({ es, en }).flatMap(([lang, locale]) =>
      ['exerciseLibrary', 'exerciseDetail']
        .flatMap(page => categories.map(c => `${page}.category.${c}`))
        .filter(key => !(locale as Record<string, string>)[key])
        .map(key => `${lang}: ${key}`))
    expect(missing).toEqual([])
  })

  it('las fichas de wger no traen músculos en español en inglés, notas cortadas ni enlaces', () => {
    for (const e of all.filter(x => x.source === 'wger')) {
      const { muscles, note } = e as unknown as Record<'muscles' | 'note', { es: string; en: string }>
      expect(muscles.en, e.id).not.toMatch(/trapecio|dorsal(?!es)|pecho|cuadriceps|gluteos|pantorrillas|movilidad/i)
      expect(note.es + note.en, e.id).toBe('')
      expect(JSON.stringify(e.description), e.id).not.toMatch(/https?:|&nbsp;/)
    }
  })

  it('ninguna ficha visible se queda en una frase suelta', () => {
    const short = all.filter(e => !(e as { duplicate_of?: string }).duplicate_of
      && Math.min(e.description?.es.length ?? 0, e.description?.en.length ?? 0) < 100)
    expect(short.map(e => e.id)).toEqual([])
  })

  it('los curls inversos no se explican con las palmas hacia arriba', () => {
    const wrong = all.filter(e => /revers\w* (grip )?.*curl|curl reverse/i.test(e.name.en) && !/wrist/i.test(e.name.en)
      && /underhand|palms? facing up/i.test(e.description?.en ?? ''))
    expect(wrong.map(e => e.id)).toEqual([])
  })

  it('dos fichas visibles no comparten nombre', () => {
    const visible = all.filter(e => !(e as { duplicate_of?: string }).duplicate_of)
    for (const lang of ['es', 'en'] as const) {
      const names = visible.map(e => e.name[lang].trim().toLowerCase())
      expect(names.filter((n, i) => names.indexOf(n) !== i), lang).toEqual([])
    }
  })
})
