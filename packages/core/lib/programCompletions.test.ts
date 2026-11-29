import { describe, expect, it } from 'vitest'
import {
  buildProgramCompletion,
  nthCompletionDate,
  parseProgramCompletion,
  sortProgramCompletions,
  type ProgramCompletion,
} from './programCompletions'
import { buildAchievementList, PROGRAM_ACHIEVEMENTS } from './achievements'

const base = {
  userId: 'u1',
  enrollmentId: 'up1',
  programId: 'p1',
  programName: 'Fundamentos',
  cycle: 1,
  completedAt: '2026-11-29T10:00:00.000Z',
}

describe('buildProgramCompletion', () => {
  it('con adherencia ≥ 70 % devuelve la fila', () => {
    const row = buildProgramCompletion({
      ...base,
      progress: { programSessionsDone: 34, programSessionsPlanned: 48, totalWeeks: 12 },
    })
    expect(row).toEqual({
      user: 'u1',
      user_program: 'up1',
      program: 'p1',
      program_name: 'Fundamentos',
      cycle: 1,
      adherence_pct: 71,
      sessions_done: 34,
      sessions_planned: 48,
      duration_weeks: 12,
      completed_at: '2026-11-29T10:00:00.000Z',
    })
  })
  it('«finalizado» (< 70 %) no deja fila: el logro no se devalúa', () => {
    expect(buildProgramCompletion({
      ...base,
      progress: { programSessionsDone: 10, programSessionsPlanned: 48, totalWeeks: 12 },
    })).toBeNull()
  })
  it('justo en el umbral cuenta', () => {
    expect(buildProgramCompletion({
      ...base,
      progress: { programSessionsDone: 7, programSessionsPlanned: 10, totalWeeks: 4 },
    })?.adherence_pct).toBe(70)
  })
  it('sin días medibles cuenta como completado y sin porcentaje', () => {
    const row = buildProgramCompletion({
      ...base,
      progress: { programSessionsDone: 0, programSessionsPlanned: 0, totalWeeks: 0 },
    })
    expect(row).not.toBeNull()
    expect(row).not.toHaveProperty('adherence_pct')
  })
  it('la vuelta se normaliza (ausente = 1) y sin programa no manda la relación', () => {
    const row = buildProgramCompletion({
      ...base,
      programId: null,
      cycle: undefined,
      progress: { programSessionsDone: 10, programSessionsPlanned: 10, totalWeeks: 4 },
    })
    expect(row?.cycle).toBe(1)
    expect(row).not.toHaveProperty('program')
  })
})

describe('parseProgramCompletion', () => {
  it('lee la fila de PB', () => {
    expect(parseProgramCompletion({
      id: 'c1', program: 'p1', program_name: 'Fundamentos', cycle: 2, adherence_pct: 88,
      sessions_done: 42, sessions_planned: 48, duration_weeks: 12, completed_at: '2026-11-29 10:00:00.000Z',
    })).toEqual({
      id: 'c1', programId: 'p1', programName: 'Fundamentos', cycle: 2, adherencePct: 88,
      sessionsDone: 42, sessionsPlanned: 48, durationWeeks: 12, completedAt: '2026-11-29 10:00:00.000Z',
    })
  })
  it('campos vacíos de PB (0, "") no inventan porcentaje ni vuelta 0', () => {
    const c = parseProgramCompletion({ id: 'c1', program: '', cycle: 0, adherence_pct: 0, sessions_planned: 0, created: '2026-01-01' })
    expect(c.programId).toBeNull()
    expect(c.cycle).toBe(1)
    expect(c.adherencePct).toBeNull()
    expect(c.completedAt).toBe('2026-01-01')
  })
})

const c = (id: string, completedAt: string, cycle = 1): ProgramCompletion => ({
  id, programId: 'p', programName: id, cycle, adherencePct: 80,
  sessionsDone: 8, sessionsPlanned: 10, durationWeeks: 4, completedAt,
})

describe('orden y fechas', () => {
  it('más recientes primero', () => {
    const list = [c('a', '2026-01-01'), c('b', '2026-03-01'), c('c', '2026-02-01')]
    expect(sortProgramCompletions(list).map(x => x.id)).toEqual(['b', 'c', 'a'])
  })
  it('nthCompletionDate da la fecha del n-ésimo cierre', () => {
    const list = [c('a', '2026-03-01'), c('b', '2026-01-01'), c('c', '2026-02-01')]
    expect(nthCompletionDate(list, 1)).toBe('2026-01-01')
    expect(nthCompletionDate(list, 3)).toBe('2026-03-01')
    expect(nthCompletionDate(list, 5)).toBeNull()
    expect(nthCompletionDate(list, 0)).toBeNull()
  })
})

describe('logros de programas', () => {
  it('hitos 1, 3 y 5', () => {
    expect(PROGRAM_ACHIEVEMENTS.map(d => d.key)).toEqual(['programs_1', 'programs_3', 'programs_5'])
  })
  it('2 programas: programs_1 conseguido, programs_3 en 2/3', () => {
    const items = buildAchievementList({ totalWorkouts: 0, bestWeeklyStreak: 0, programsCompleted: 2 })
    const p1 = items.find(i => i.key === 'programs_1')!
    const p3 = items.find(i => i.key === 'programs_3')!
    expect(p1.unlocked).toBe(true)
    expect(p3.unlocked).toBe(false)
    expect(p3.progress).toBe(2)
    expect(p3.metric).toBe('programs')
  })
  it('sin el dato (clientes viejos) cuenta 0', () => {
    const items = buildAchievementList({ totalWorkouts: 5, bestWeeklyStreak: 0 })
    expect(items.find(i => i.key === 'programs_1')!.unlocked).toBe(false)
  })
})
