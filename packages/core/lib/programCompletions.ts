/**
 * Programas completados (#948, épica #932). CÓDIGO PURO.
 *
 * Cada vez que un programa se cierra como `completed` (adherencia ≥ 70 %,
 * #938) se guarda una fila en `program_completions`: una por inscripción y
 * vuelta (#939). «Finalizado» por debajo del umbral NO deja fila: el logro no
 * se devalúa. Si se extiende (#938) y después se completa, la fila se crea en
 * ese segundo cierre.
 *
 * De esas filas salen la vitrina del perfil y de la pantalla de logros, y los
 * logros acumulados (1, 3 y 5 programas, `lib/achievements.ts`).
 */

import { programOutcome } from './programOutcome'
import { programAdherencePct, type ProgramProgress } from './programProgress'
import { normalizeCycle } from './programCycle'

/** Lo que se escribe en `program_completions`. */
export interface ProgramCompletionInput {
  user: string
  user_program: string
  program?: string
  program_name: string
  cycle: number
  adherence_pct?: number
  sessions_done: number
  sessions_planned: number
  duration_weeks: number
  completed_at: string
}

/** Fila leída (lo que usan las pantallas). */
export interface ProgramCompletion {
  id: string
  programId: string | null
  programName: string
  /** 1 = primera vuelta (`normalizeCycle`). */
  cycle: number
  adherencePct: number | null
  sessionsDone: number
  sessionsPlanned: number
  durationWeeks: number
  completedAt: string
}

/**
 * Fila a guardar al cerrar el programa, o `null` si no cuenta como completado.
 * Se fotografía ANTES del update de la inscripción, igual que el evento
 * `program_completed`.
 */
export function buildProgramCompletion(args: {
  userId: string
  enrollmentId: string
  programId?: string | null
  programName?: string | null
  cycle?: number | null
  progress: Pick<ProgramProgress, 'programSessionsDone' | 'programSessionsPlanned' | 'totalWeeks'>
  completedAt: string
}): ProgramCompletionInput | null {
  const { progress } = args
  if (programOutcome(progress) !== 'completed') return null
  const pct = programAdherencePct(progress)
  return {
    user: args.userId,
    user_program: args.enrollmentId,
    ...(args.programId ? { program: args.programId } : {}),
    program_name: (args.programName ?? '').slice(0, 200),
    cycle: normalizeCycle(args.cycle),
    ...(pct === null ? {} : { adherence_pct: Math.max(0, Math.min(100, Math.round(pct))) }),
    sessions_done: Math.max(0, Math.floor(progress.programSessionsDone || 0)),
    sessions_planned: Math.max(0, Math.floor(progress.programSessionsPlanned || 0)),
    duration_weeks: Math.max(0, Math.floor(progress.totalWeeks || 0)),
    completed_at: args.completedAt,
  }
}

function num(v: unknown): number {
  const n = Number(v)
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
}

/** Fila de PocketBase → `ProgramCompletion`. Tolera campos vacíos. */
export function parseProgramCompletion(row: any): ProgramCompletion {
  const pct = row?.adherence_pct
  return {
    id: String(row?.id ?? ''),
    programId: row?.program ? String(row.program) : null,
    programName: String(row?.program_name || ''),
    cycle: normalizeCycle(row?.cycle),
    // Un `number` vacío de PB llega como 0: sin días medibles no hay porcentaje.
    adherencePct: num(row?.sessions_planned) > 0 && Number.isFinite(Number(pct)) ? Math.round(Number(pct)) : null,
    sessionsDone: num(row?.sessions_done),
    sessionsPlanned: num(row?.sessions_planned),
    durationWeeks: num(row?.duration_weeks),
    completedAt: String(row?.completed_at || row?.created || ''),
  }
}

/** Más recientes primero; a igualdad de fecha, la vuelta más alta. */
export function sortProgramCompletions(list: readonly ProgramCompletion[]): ProgramCompletion[] {
  return [...list].sort((a, b) => {
    if (a.completedAt !== b.completedAt) return a.completedAt > b.completedAt ? -1 : 1
    return b.cycle - a.cycle
  })
}

/**
 * Fecha en la que se alcanzó el `n`-ésimo programa completado (1-based), o
 * `null` si aún no se alcanzó. Es la fecha de desbloqueo de los logros
 * acumulados.
 */
export function nthCompletionDate(list: readonly ProgramCompletion[], n: number): string | null {
  if (n < 1 || list.length < n) return null
  const asc = [...list].map(c => c.completedAt).filter(Boolean).sort()
  return asc[n - 1] ?? null
}
