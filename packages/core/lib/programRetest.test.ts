import { describe, expect, it } from 'vitest'
import {
  compareRetests,
  improvedCount,
  normalizeRetestResults,
  parseProgramRetest,
  pickRetests,
  retestApplies,
  retestCount,
  retestReadiness,
  type ProgramRetest,
} from './programRetest'

describe('normalizeRetestResults', () => {
  it('se queda con enteros ≥ 0 y descarta lo vacío o raro', () => {
    expect(normalizeRetestResults({ push_ups: '12', pull_ups: '', squats: -3, plank_seconds: '45,7', otra: 9 }))
      .toEqual({ push_ups: 12, plank_seconds: 45 })
  })
  it('un 0 es un resultado (hizo la prueba y no salió ninguna)', () => {
    expect(normalizeRetestResults({ pull_ups: 0 })).toEqual({ pull_ups: 0 })
  })
  it('recorta al tope de cordura', () => {
    expect(normalizeRetestResults({ push_ups: 5000 })).toEqual({ push_ups: 300 })
  })
  it('null o basura = nada', () => {
    expect(normalizeRetestResults(null)).toEqual({})
    expect(retestCount(normalizeRetestResults({ push_ups: 'abc' }))).toBe(0)
  })
})

describe('retestReadiness', () => {
  it('principiante que pasa el listón de intermedio en 3 de 4: level_up', () => {
    expect(retestReadiness({ push_ups: 20, pull_ups: 2, squats: 40, plank_seconds: 70 }, 'beginner')).toBe('level_up')
  })
  it('principiante que solo pasa 2 de 4: stay', () => {
    expect(retestReadiness({ push_ups: 20, pull_ups: 1, squats: 40, plank_seconds: 30 }, 'beginner')).toBe('stay')
  })
  it('con 2 pruebas hechas hacen falta las 2 (ceil 1,5)', () => {
    expect(retestReadiness({ push_ups: 20, squats: 10 }, 'principiante')).toBe('stay')
    expect(retestReadiness({ push_ups: 20, squats: 35 }, 'principiante')).toBe('level_up')
  })
  it('intermedio se mide contra el listón de avanzado', () => {
    expect(retestReadiness({ push_ups: 20, pull_ups: 4, squats: 40, plank_seconds: 70 }, 'intermediate')).toBe('stay')
    expect(retestReadiness({ push_ups: 35, pull_ups: 12, squats: 60, plank_seconds: 90 }, 'intermediate')).toBe('level_up')
  })
  it('sin veredicto: una sola prueba, avanzado o sin dificultad', () => {
    expect(retestReadiness({ push_ups: 50 }, 'beginner')).toBeNull()
    expect(retestReadiness({ push_ups: 50, squats: 80 }, 'advanced')).toBeNull()
    expect(retestReadiness({ push_ups: 50, squats: 80 }, null)).toBeNull()
  })
})

describe('compareRetests', () => {
  it('una fila por prueba hecha ahora, con el anterior si lo hizo', () => {
    const d = compareRetests({ push_ups: 18, squats: 30, plank_seconds: 60 }, { push_ups: 12, pull_ups: 2, plank_seconds: 75 })
    expect(d).toEqual([
      { key: 'push_ups', unit: 'reps', current: 18, previous: 12, diff: 6 },
      { key: 'squats', unit: 'reps', current: 30, previous: null, diff: null },
      { key: 'plank_seconds', unit: 'seconds', current: 60, previous: 75, diff: -15 },
    ])
    expect(improvedCount(d)).toBe(1)
  })
  it('sin anterior, sin diferencias', () => {
    expect(compareRetests({ push_ups: 10 }, null)[0].diff).toBeNull()
  })
})

const r = (id: string, up: string, cycle: number, takenAt: string): ProgramRetest => ({
  id, userProgramId: up, programId: null, programName: '', cycle, results: { push_ups: 10 }, takenAt,
})

describe('pickRetests', () => {
  const list = [r('a', 'up1', 1, '2026-03-01'), r('b', 'up2', 1, '2026-06-01'), r('c', 'up2', 2, '2026-09-01'), r('d', 'up3', 1, '2026-11-01')]
  it('actual = esta inscripción y vuelta; anterior = el más reciente previo', () => {
    const { current, previous } = pickRetests(list, 'up2', 2)
    expect(current?.id).toBe('c')
    expect(previous?.id).toBe('b')
  })
  it('sin test actual, el anterior es el más reciente de todos', () => {
    const { current, previous } = pickRetests(list, 'up9', 1)
    expect(current).toBeNull()
    expect(previous?.id).toBe('d')
  })
  it('el primer test no tiene anterior', () => {
    expect(pickRetests(list, 'up1', 1).previous).toBeNull()
  })
})

describe('parseProgramRetest y retestApplies', () => {
  it('lee la fila y normaliza results y vuelta', () => {
    const x = parseProgramRetest({ id: 'x', user_program: 'up1', program: '', cycle: 0, results: { push_ups: 9, basura: 3 }, created: '2026-01-01' })
    expect(x).toEqual({ id: 'x', userProgramId: 'up1', programId: null, programName: '', cycle: 1, results: { push_ups: 9 }, takenAt: '2026-01-01' })
  })
  it('no se ofrece en yoga ni sin programa', () => {
    expect(retestApplies({ discipline: 'yoga' })).toBe(false)
    expect(retestApplies(null)).toBe(false)
    expect(retestApplies({ discipline: 'calistenia' })).toBe(true)
    expect(retestApplies({})).toBe(true)
  })
})
