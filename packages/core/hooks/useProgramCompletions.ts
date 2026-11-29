import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { pb } from '../lib/pocketbase'
import { qk } from '../lib/query-keys'
import {
  parseProgramCompletion,
  sortProgramCompletions,
  type ProgramCompletion,
} from '../lib/programCompletions'

/**
 * Programas completados del usuario (#948), más recientes primero. Colección
 * base con regla `user = auth.id`. La invalida `useProgramProgress` al cerrar
 * un programa como completado.
 */
export function useProgramCompletions(userId: string | null) {
  const { data, isPending, error, refetch } = useQuery<ProgramCompletion[]>({
    queryKey: qk.programCompletions(userId),
    enabled: !!userId,
    staleTime: 60_000,
    queryFn: async () => {
      const rows = await pb.collection('program_completions').getFullList({
        filter: pb.filter('user = {:uid}', { uid: userId! }),
        sort: '-completed_at',
        $autoCancel: false,
      }).catch((err: any) => {
        // Servidor sin la migración de #948 todavía: sin vitrina, sin romper nada.
        if (err?.status === 404) return []
        throw err
      })
      return rows.map(parseProgramCompletion)
    },
  })

  const completions = useMemo(() => sortProgramCompletions(data ?? []), [data])

  return {
    completions,
    count: completions.length,
    loading: !!userId && isPending,
    error: error ? (error as Error) : null,
    refresh: refetch,
  }
}
