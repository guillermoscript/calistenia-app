import { memo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { TrendingUp, X } from 'lucide-react'
import type { Exercise, ExerciseLog } from '@calistenia/core/types'
import {
  useProgressionSuggestion,
  useAcceptProgression,
} from '@calistenia/core/hooks/useAutoProgression'
import { useWorkoutState } from '../../contexts/WorkoutContext'
import { useAuthState } from '../../contexts/AuthContext'
import { cn } from '../../lib/utils'

interface ProgressionChipProps {
  exercise: Exercise
  /** Sesiones pasadas de ESTE ejercicio, más reciente primero. */
  logs: ExerciseLog[]
}

/**
 * «Sugerido: 3×11» / «Prueba: Flexión estándar», con un toque para aceptar (#617).
 *
 * No se pinta nada salvo que la inscripción tenga el opt-in encendido Y la lib
 * tenga algo seguro que proponer, que es la excepción y no la regla. El
 * componente decide eso él solo en vez de recibirlo por props porque
 * `ExerciseScreen` está memoizado y una prop más recalculada en cada render le
 * rompería el `memo` (el mismo motivo por el que `SessionView` memoiza `logs`).
 */
const ProgressionChip = memo(function ProgressionChip({ exercise, logs }: ProgressionChipProps) {
  const { t } = useTranslation()
  const { activeProgram, activeEnrollment } = useWorkoutState()
  const { userId } = useAuthState()
  const accept = useAcceptProgression()
  const [state, setState] = useState<'idle' | 'saving' | 'done' | 'failed'>('idle')
  const [dismissed, setDismissed] = useState(false)

  const suggestion = useProgressionSuggestion(exercise, logs, {
    enabled: !!activeEnrollment?.auto_progress,
  })

  if (dismissed || !suggestion || !activeProgram || !userId) return null

  const label = suggestion.kind === 'variant'
    ? t('progression.tryVariant', { name: suggestion.exerciseName })
    : suggestion.unit === 'seconds'
      ? t('session.sugUpSeconds', { seconds: suggestion.to })
      : t('session.sugUpReps', { sets: suggestion.sets, reps: suggestion.to })

  const onAccept = async (): Promise<void> => {
    if (state !== 'idle') return
    setState('saving')
    const ok = await accept({
      suggestion,
      exercise,
      programId: activeProgram.id,
      programOwnerId: activeProgram.created_by ?? null,
      userId,
    })
    setState(ok ? 'done' : 'failed')
  }

  return (
    <div className="flex items-center gap-2 pl-3.5 pr-1.5 py-2 rounded-2xl bg-lime/10 border border-lime/30">
      <TrendingUp className="w-4 h-4 shrink-0 text-lime" aria-hidden />
      <div className="flex-1 min-w-0">
        <div className="text-[15px] font-semibold">{label}</div>
        <div className="text-xs text-muted-foreground">{t('session.sugWhy')}</div>
      </div>
      <button
        type="button"
        onClick={onAccept}
        disabled={state !== 'idle'}
        className={cn(
          'text-sm font-semibold h-11 px-3.5 rounded-lg shrink-0',
          // `text-lime-foreground` y no blanco: sobre `--lime` en claro el
          // blanco da 2,33:1 y suspende contraste (#548).
          state === 'idle' && 'bg-lime text-lime-foreground active:scale-95',
          state !== 'idle' && 'opacity-70',
        )}
      >
        {state === 'done'
          ? t('progression.accepted')
          : state === 'failed'
            ? t('progression.failed')
            : t('progression.accept')}
      </button>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label={t('session.sugDismiss')}
        className="size-11 shrink-0 flex items-center justify-center rounded-lg text-muted-foreground"
      >
        <X className="size-4" aria-hidden />
      </button>
    </div>
  )
})

export default ProgressionChip
