import { useCallback, useMemo, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { pb } from '../lib/pocketbase'
import { storage } from '../platform'
import { qk } from '../lib/query-keys'
import { CANONICAL_ANALYTICS_EVENTS, trackCanonicalEvent } from '../lib/analytics'
import { normalizeCycle } from '../lib/programCycle'
import {
  compareRetests,
  improvedCount,
  normalizeRetestResults,
  parseProgramRetest,
  pickRetests,
  retestCount,
  retestReadiness,
  retestSkipKey,
  type ProgramRetest,
  type RetestDelta,
  type RetestReadiness,
  type RetestResults,
} from '../lib/programRetest'

export interface UseProgramRetestArgs {
  userId: string | null
  enrollmentId: string | null | undefined
  cycle: number | null | undefined
  programId?: string | null
  programName?: string | null
  /** Dificultad del programa terminado: fija el listón del nivel siguiente. */
  difficulty?: string | null
}

function readSkipped(enrollmentId: string | null | undefined, cycle: number): boolean {
  if (!enrollmentId) return false
  try {
    return storage.getItem(retestSkipKey(enrollmentId, cycle)) === 'true'
  } catch {
    return false
  }
}

/**
 * Re-test de la pantalla de cierre (#947): el de esta inscripción y vuelta, el
 * anterior para comparar, el veredicto de nivel y las acciones (empezar,
 * guardar, saltar). Saltar es una marca LOCAL por dispositivo, como la de la
 * pantalla de cierre: no penaliza nada y en otro dispositivo se vuelve a
 * ofrecer.
 */
export function useProgramRetest({ userId, enrollmentId, cycle, programId, programName, difficulty }: UseProgramRetestArgs) {
  const qc = useQueryClient()
  const c = normalizeCycle(cycle ?? undefined)
  const [skipped, setSkipped] = useState(() => readSkipped(enrollmentId, c))
  const [saving, setSaving] = useState(false)

  const { data, isPending, error } = useQuery<ProgramRetest[]>({
    queryKey: qk.programRetests(userId),
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const rows = await pb.collection('program_retests').getFullList({
        filter: pb.filter('user = {:uid}', { uid: userId! }),
        sort: '-taken_at',
        $autoCancel: false,
      }).catch((err: any) => {
        // Servidor sin la migración de #947: sin test, sin romper la pantalla.
        if (err?.status === 404) return []
        throw err
      })
      return rows.map(parseProgramRetest)
    },
  })

  const { current, previous } = useMemo(() => pickRetests(data ?? [], enrollmentId, c), [data, enrollmentId, c])
  const deltas: RetestDelta[] = useMemo(
    () => (current ? compareRetests(current.results, previous?.results) : []),
    [current, previous],
  )
  const readiness: RetestReadiness | null = useMemo(
    () => (current ? retestReadiness(current.results, difficulty) : null),
    [current, difficulty],
  )

  const baseProps = { surface: 'program_recap', source: 'program_complete', program_id: programId ?? undefined, cycle: c }

  const start = useCallback(() => {
    trackCanonicalEvent(CANONICAL_ANALYTICS_EVENTS.programRetestStarted, baseProps)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [programId, c])

  const skip = useCallback(() => {
    if (enrollmentId) {
      try { storage.setItem(retestSkipKey(enrollmentId, c), 'true') } catch { /* sin storage */ }
    }
    setSkipped(true)
    trackCanonicalEvent(CANONICAL_ANALYTICS_EVENTS.programRetestSkipped, { ...baseProps, result: 'skipped' })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enrollmentId, programId, c])

  /** Guarda el test. `false` si no hay nada que guardar o falló la escritura. */
  const save = useCallback(async (raw: Partial<Record<string, unknown>>): Promise<boolean> => {
    if (!userId || !enrollmentId) return false
    const results: RetestResults = normalizeRetestResults(raw)
    if (retestCount(results) === 0) return false
    setSaving(true)
    try {
      await pb.collection('program_retests').create({
        user: userId,
        user_program: enrollmentId,
        ...(programId ? { program: programId } : {}),
        program_name: (programName ?? '').slice(0, 200),
        cycle: c,
        results,
        taken_at: new Date().toISOString(),
      }, { $autoCancel: false })
      const d = compareRetests(results, previous?.results)
      trackCanonicalEvent(CANONICAL_ANALYTICS_EVENTS.programRetestCompleted, {
        ...baseProps,
        result: retestReadiness(results, difficulty) ?? 'no_verdict',
        tests_done: retestCount(results),
        has_previous: !!previous,
        improved: improvedCount(d),
      })
      await qc.invalidateQueries({ queryKey: qk.programRetests(userId) })
      return true
    } catch (e) {
      console.error('useProgramRetest: no se pudo guardar el re-test', e)
      return false
    } finally {
      setSaving(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId, enrollmentId, programId, programName, c, previous, difficulty, qc])

  return {
    current,
    previous,
    deltas,
    readiness,
    skipped,
    saving,
    loading: !!userId && isPending,
    error: error ? (error as Error) : null,
    start,
    skip,
    save,
  }
}
