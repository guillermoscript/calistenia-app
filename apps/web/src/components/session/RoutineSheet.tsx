import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { Check } from 'lucide-react'
import type { Step } from '@calistenia/core/lib/session-machine'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../ui/sheet'
import { cn } from '../../lib/utils'

interface RoutineSheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  steps: Step[]
  /** Posición (0-based) del ejercicio en curso entre los ejercicios únicos. */
  currentExerciseIndex: number
  /** Paso donde empieza cada ejercicio, para saltar a él. */
  exerciseBoundaries: number[]
  onJump: (stepIdx: number) => void
}

/** La rutina entera durante el entreno: hecho, en curso y lo que falta. */
export default function RoutineSheet({
  open, onOpenChange, steps, currentExerciseIndex, exerciseBoundaries, onJump,
}: RoutineSheetProps) {
  const { t } = useTranslation()
  const rows = useMemo(
    () => exerciseBoundaries.map(b => steps[b]).filter(Boolean),
    [exerciseBoundaries, steps],
  )

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-3xl max-h-[85dvh] overflow-y-auto pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
        <SheetHeader className="text-left">
          <SheetTitle className="font-bebas text-3xl tracking-[1px]">{t('session.routineTitle')}</SheetTitle>
          <SheetDescription className="sr-only">{t('session.routineHint')}</SheetDescription>
        </SheetHeader>
        <ol className="mt-3 flex flex-col gap-1">
          {rows.map((s, i) => {
            const done = i < currentExerciseIndex
            const current = i === currentExerciseIndex
            return (
              <li key={s.exercise.id}>
                <button
                  type="button"
                  onClick={() => { onJump(exerciseBoundaries[i]); onOpenChange(false) }}
                  aria-current={current ? 'step' : undefined}
                  className={cn(
                    'w-full flex items-center gap-3 min-h-[48px] px-3 rounded-xl border text-left transition-colors',
                    current ? 'border-lime/50 bg-lime/[0.06]' : 'border-transparent hover:bg-muted/40',
                  )}
                >
                  <span className={cn(
                    'size-[26px] shrink-0 rounded-full flex items-center justify-center font-mono text-[12px]',
                    current ? 'bg-lime text-lime-foreground' : done ? 'bg-lime/20 text-lime' : 'bg-muted text-muted-foreground',
                  )}>
                    {done ? <Check className="size-3.5" aria-hidden /> : i + 1}
                  </span>
                  <span className={cn('flex-1 min-w-0 truncate text-[15px]', current ? 'font-semibold' : done ? 'text-muted-foreground' : '')}>
                    {s.exercise.name}
                  </span>
                  <span className="font-mono text-[13px] text-muted-foreground shrink-0">
                    {s.totalSets}×{s.exercise.reps}
                  </span>
                </button>
              </li>
            )
          })}
        </ol>
      </SheetContent>
    </Sheet>
  )
}
