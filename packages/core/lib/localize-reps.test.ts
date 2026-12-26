import { describe, expect, it } from 'vitest'
import catalog from '../data/exercise-catalog.json'
import { localizeReps } from './localize-reps'

describe('localizeReps (#847)', () => {
  it('traduce las cadenas de los programas oficiales', () => {
    const cases: Array<[string, string]> = [
      ['10 por lado', '10 per side'],
      ['10-12 c/pierna', '10-12 per leg'],
      ['8 c/lado', '8 per side'],
      ['20-30 seg c/lado', '20-30 s per side'],
      ['20-30s por lado', '20-30s per side'],
      ['30 s (15 s por brazo)', '30 s (15 s per arm)'],
      ['40 s (20 s por dirección)', '40 s (20 s per direction)'],
      ['45 s de intentos', '45 s of attempts'],
      ['5 (8 s de bajada)', '5 (8 s lowering)'],
      ['5 negativas (5s cada una)', '5 negatives (5s each)'],
      ['10 s libres', '10 s free'],
      ['3 (descenso 4 s)', '3 (4 s lowering)'],
      ['30 s cada posición', '30 s per position'],
      ['10 repeticiones', '10 reps'],
      ['16 (8 por lado)', '16 (8 per side)'],
      ['8-12', '8-12'],
      ['45 s', '45 s'],
    ]
    for (const [es, en] of cases) expect(localizeReps(es, 'en')).toBe(en)
  })

  it('traduce todas las del catálogo empaquetado', () => {
    const cases: Array<[string, string]> = [
      ['8/lado', '8 per side'],
      ['10m ida/vuelta', '10m there and back'],
      ['máx (obj 8-12)', 'max (target 8-12)'],
      ['obj 60s libre', 'target 60s free'],
      ['3-5 (o negativas)', '3-5 (or negatives)'],
      ['5 (5s bajada)', '5 (5s lowering)'],
      ['10 (3s arriba)', '10 (3s at the top)'],
      ['8 (con 2-5kg)', '8 (with 2-5kg)'],
      ['5 seguidos', '5 in a row'],
      ['según skill', 'depends on the skill'],
      ['máx en todo', 'max on everything'],
    ]
    for (const [es, en] of cases) expect(localizeReps(es, 'en')).toBe(en)

    const reps = Object.values(catalog.categories as Record<string, { exercises: Array<{ reps: string }> }>)
      .flatMap(c => c.exercises.map(e => localizeReps(String(e.reps), 'en')))
    const english = /^(?:per|side|direction|there|and|back|max|target|on|everything|free|or|negatives|lowering|at|the|top|with|in|a|row|depends|skill|slow|total|min|reps|kg|m|s)$/
    expect([...new Set(reps)].filter(r => (r.match(/[\p{L}]+/gu) ?? []).some(w => !english.test(w)))).toEqual([])
  })

  it('en español o sin idioma devuelve el texto intacto', () => {
    expect(localizeReps('10 por lado', 'es')).toBe('10 por lado')
    expect(localizeReps('10 por lado', 'es-ES')).toBe('10 por lado')
    expect(localizeReps('10 por lado', undefined)).toBe('10 por lado')
  })

  it('tolera vacío y null', () => {
    expect(localizeReps(null, 'en')).toBe('')
    expect(localizeReps('', 'en')).toBe('')
  })
})
