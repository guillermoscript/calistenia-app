/**
 * Re-test opcional al cerrar un programa (#947, épica #932). CÓDIGO PURO.
 *
 * La pantalla de cierre (#941) compara la semana 1 con la última con lo que
 * salga de `sets_log`, que son entrenos normales: con cansancio, con
 * variaciones distintas. El re-test es una medición limpia de cuatro pruebas
 * básicas que:
 * - se compara con el test anterior del usuario (el del programa previo, o el
 *   de la vuelta anterior del mismo programa);
 * - afina el siguiente programa: si no llega al listón del nivel siguiente, se
 *   recomienda antes uno de su mismo nivel (`recommendNextPrograms`).
 *
 * Es opcional: cada prueba se puede dejar en blanco (no tiene barra, le duele
 * algo) y el test entero se puede saltar.
 */

/** Las cuatro pruebas, en el orden en que se piden. */
export const RETEST_KEYS = ['push_ups', 'pull_ups', 'squats', 'plank_seconds'] as const
export type RetestKey = typeof RETEST_KEYS[number]

/** Unidad de cada prueba: repeticiones seguidas o segundos aguantando. */
export const RETEST_UNIT: Record<RetestKey, 'reps' | 'seconds'> = {
  push_ups: 'reps',
  pull_ups: 'reps',
  squats: 'reps',
  plank_seconds: 'seconds',
}

/** Tope de cordura por prueba: evita guardar un 5000 por un dedo de más. */
export const RETEST_MAX: Record<RetestKey, number> = {
  push_ups: 300,
  pull_ups: 100,
  squats: 500,
  plank_seconds: 1800,
}

/** Solo las pruebas hechas: una clave ausente = no la hizo (no es un 0). */
export type RetestResults = Partial<Record<RetestKey, number>>

/**
 * Listón para pasar AL nivel indicado. Orientativo (calistenia general, no por
 * edad ni sexo): está para ordenar la recomendación, no para juzgar a nadie.
 */
export const LEVEL_UP_THRESHOLDS: Record<'intermediate' | 'advanced', Record<RetestKey, number>> = {
  intermediate: { push_ups: 15, pull_ups: 3, squats: 30, plank_seconds: 60 },
  advanced: { push_ups: 30, pull_ups: 10, squats: 50, plank_seconds: 120 },
}

/** Hacen falta al menos estas pruebas hechas para dar un veredicto. */
export const MIN_TESTS_FOR_VERDICT = 2

export type RetestReadiness = 'level_up' | 'stay'

/**
 * Limpia lo que llega del formulario: enteros ≥ 0 dentro del tope; lo vacío,
 * negativo o no numérico se descarta (= prueba no hecha).
 */
export function normalizeRetestResults(raw: Partial<Record<string, unknown>> | null | undefined): RetestResults {
  const out: RetestResults = {}
  if (!raw || typeof raw !== 'object') return out
  for (const key of RETEST_KEYS) {
    const v = raw[key]
    if (v === null || v === undefined || v === '') continue
    const n = typeof v === 'number' ? v : Number(String(v).replace(',', '.'))
    if (!Number.isFinite(n) || n < 0) continue
    out[key] = Math.min(RETEST_MAX[key], Math.floor(n))
  }
  return out
}

export function retestCount(results: RetestResults): number {
  return RETEST_KEYS.filter(k => typeof results[k] === 'number').length
}

const RANK: Record<string, number> = {
  beginner: 0, principiante: 0,
  intermediate: 1, intermedio: 1,
  advanced: 2, avanzado: 2,
}

/**
 * ¿Está para el siguiente nivel? Compara con el listón del nivel SIGUIENTE al
 * del programa terminado: `level_up` si cumple al menos 3 de cada 4 pruebas
 * hechas (redondeando arriba), `stay` si no. `null` sin veredicto: menos de
 * `MIN_TESTS_FOR_VERDICT` pruebas, programa sin dificultad o ya avanzado.
 */
export function retestReadiness(
  results: RetestResults,
  completedDifficulty: string | null | undefined,
): RetestReadiness | null {
  const rank = completedDifficulty ? RANK[String(completedDifficulty).toLowerCase()] : undefined
  if (rank === undefined || rank >= 2) return null
  const target = LEVEL_UP_THRESHOLDS[rank === 0 ? 'intermediate' : 'advanced']
  const done = RETEST_KEYS.filter(k => typeof results[k] === 'number')
  if (done.length < MIN_TESTS_FOR_VERDICT) return null
  const met = done.filter(k => (results[k] as number) >= target[k]).length
  return met >= Math.ceil(done.length * 0.75) ? 'level_up' : 'stay'
}

export interface RetestDelta {
  key: RetestKey
  unit: 'reps' | 'seconds'
  current: number
  /** `null` si en el test anterior no hizo esa prueba (o no hay anterior). */
  previous: number | null
  /** `current - previous`, o `null` sin anterior. */
  diff: number | null
}

/** Una fila por prueba hecha AHORA, con el valor del test anterior si lo hay. */
export function compareRetests(current: RetestResults, previous: RetestResults | null | undefined): RetestDelta[] {
  return RETEST_KEYS
    .filter(k => typeof current[k] === 'number')
    .map(key => {
      const cur = current[key] as number
      const prev = previous && typeof previous[key] === 'number' ? (previous[key] as number) : null
      return { key, unit: RETEST_UNIT[key], current: cur, previous: prev, diff: prev === null ? null : cur - prev }
    })
}

/** Pruebas que mejoraron respecto al anterior (para el evento). */
export function improvedCount(deltas: readonly RetestDelta[]): number {
  return deltas.filter(d => d.diff !== null && d.diff > 0).length
}

/** Fila leída de `program_retests`. */
export interface ProgramRetest {
  id: string
  userProgramId: string
  programId: string | null
  programName: string
  cycle: number
  results: RetestResults
  takenAt: string
}

export function parseProgramRetest(row: any): ProgramRetest {
  const cycle = Number(row?.cycle)
  return {
    id: String(row?.id ?? ''),
    userProgramId: String(row?.user_program ?? ''),
    programId: row?.program ? String(row.program) : null,
    programName: String(row?.program_name || ''),
    cycle: Number.isFinite(cycle) && cycle >= 1 ? Math.floor(cycle) : 1,
    results: normalizeRetestResults(row?.results),
    takenAt: String(row?.taken_at || row?.created || ''),
  }
}

/**
 * El test de ESTA inscripción y vuelta, y el anterior con el que compararlo:
 * el más reciente de otra inscripción o vuelta hecho antes que él (o, si aún
 * no hay test actual, el más reciente de todos).
 */
export function pickRetests(
  list: readonly ProgramRetest[],
  enrollmentId: string | null | undefined,
  cycle: number,
): { current: ProgramRetest | null; previous: ProgramRetest | null } {
  const isCurrent = (r: ProgramRetest) => !!enrollmentId && r.userProgramId === enrollmentId && r.cycle === cycle
  const current = list.find(isCurrent) ?? null
  const others = list
    .filter(r => !isCurrent(r))
    .filter(r => !current || r.takenAt <= current.takenAt)
    .sort((a, b) => (a.takenAt === b.takenAt ? 0 : a.takenAt > b.takenAt ? -1 : 1))
  return { current, previous: others[0] ?? null }
}

/** ¿Tiene sentido ofrecer el test en este programa? Fuera los de yoga. */
export function retestApplies(program: { discipline?: string | null } | null | undefined): boolean {
  return !!program && program.discipline !== 'yoga'
}

/** Marca local de «saltado» por inscripción y vuelta (como la de la pantalla de cierre). */
export function retestSkipKey(enrollmentId: string, cycle: number): string {
  return `calistenia_program_retest_skipped_${enrollmentId}_${cycle}`
}
