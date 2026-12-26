import { useCallback, useEffect, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { usePausableCountdown } from '@calistenia/core/hooks/usePausableCountdown'
import { formatCountdown, type CountdownCue } from '@calistenia/core/lib/countdown'
import type { Step } from '@calistenia/core/lib/session-machine'
import { Check } from 'lucide-react'
import { Button } from '../ui/button'
import { cn } from '../../lib/utils'
import * as notif from '../../lib/notifications'
import { restCues } from '../../lib/training-cues'
import { useResyncOnVisible } from '../../hooks/useResyncOnVisible'
import { useCuePrefs } from '../../lib/cue-prefs'
import { Thumb, VideoButton } from './ExerciseMedia'

interface RestScreenProps {
  seconds: number
  exerciseId?: string
  nextStep: Step | null
  onSkip: () => void
  /**
   * Solo el corte MANUAL del descanso (botón o swipe). El descanso que se agota
   * solo llama a `onSkip` pero NO a esto: sin la distinción, `rest_skipped`
   * contaría cada descanso completado como saltado (#636 §3).
   */
  onManualSkip?: (secondsRemaining: number) => void
  savedRest?: number
  onAdjust?: (exerciseId: string, seconds: number) => void
  /** La serie que se acaba de registrar, para confirmar que quedó guardada. */
  savedSet?: { setNumber: number; reps: string } | null
  /** El ejercicio que viene detrás del siguiente paso. */
  laterStep?: Step | null
}

export default function RestScreen({ seconds: defaultSeconds, exerciseId, nextStep, onSkip, onManualSkip, savedRest, onAdjust, savedSet, laterStep }: RestScreenProps) {
  const { t } = useTranslation()
  const { flash } = useCuePrefs()
  const initialSeconds = savedRest || defaultSeconds
  const touchStartX = useRef<number | null>(null)
  const hasNotifiedStart = useRef<boolean>(false)
  const onSkipRef = useRef(onSkip)
  const nextStepRef = useRef(nextStep)
  onSkipRef.current = onSkip
  nextStepRef.current = nextStep

  // Las notificaciones no caben en `restCues` porque dependen del siguiente ejercicio,
  // así que se componen encima: el sonido lo pone la plataforma, el texto esta pantalla.
  const handleCue = useCallback((cue: CountdownCue) => {
    restCues(cue)
    if (cue === 'warning') notif.notifyRestEnding(10)
    if (cue === 'complete') {
      const ns = nextStepRef.current
      if (ns) notif.notifyRestDone(ns.exercise.name, ns.setNumber, ns.totalSets)
    }
  }, [])

  const handleComplete = useCallback(() => { onSkipRef.current() }, [])

  const { secondsLeft: remaining, progress, resync, adjust } =
    usePausableCountdown({
      seconds: initialSeconds,
      onCue: handleCue,
      onComplete: handleComplete,
    })

  useResyncOnVisible(resync)

  // Play rest-start sound + notification on mount
  useEffect(() => {
    if (!hasNotifiedStart.current) {
      hasNotifiedStart.current = true
      restCues('start')
      notif.notifyRestStart(initialSeconds, nextStep?.exercise.name)
    }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- sonido y aviso de inicio de descanso, una vez al montar

  const handleManualSkip = (): void => {
    onManualSkip?.(remaining)
    onSkip()
  }

  const handleTouchStart = (e: React.TouchEvent): void => { touchStartX.current = e.touches[0].clientX }
  const handleTouchEnd   = (e: React.TouchEvent): void => {
    if (touchStartX.current !== null && e.changedTouches[0].clientX - touchStartX.current > 60) handleManualSkip()
    touchStartX.current = null
  }

  const adjustTime = (delta: number) => {
    const newTotal = adjust(delta)
    if (exerciseId && onAdjust) onAdjust(exerciseId, newTotal)
  }

  const size = 250
  const stroke = 10
  const r = (size - stroke) / 2
  const circumference = 2 * Math.PI * r
  // Los 3 últimos segundos son los que suenan: también son los que cambian de cara.
  const isFinal = remaining > 0 && remaining <= 3

  return (
    <div
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      className="relative flex-1 min-h-0 overflow-y-auto flex flex-col items-center px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] select-none motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-300"
    >
      <style>{`
        @keyframes restFlash {
          0%   { opacity: 0.25; }
          100% { opacity: 0; }
        }
      `}</style>

      {flash && isFinal && (
        <div
          key={`flash-${remaining}`}
          aria-hidden
          className="pointer-events-none absolute inset-0 motion-reduce:hidden"
          style={{ background: 'radial-gradient(circle at 50% 40%, hsl(var(--lime)) 0%, transparent 62%)', animation: 'restFlash 0.9s ease-out both' }}
        />
      )}
      <span className="sr-only" aria-live="assertive">{isFinal ? remaining : ''}</span>

      <div className="relative flex-1 flex flex-col items-center justify-center gap-4 py-4">
        {savedSet && (
          <div className="flex items-center gap-1.5 text-[13px] font-semibold text-lime">
            <Check className="size-4" aria-hidden />
            {t('session.restSaved', { set: savedSet.setNumber, reps: savedSet.reps })}
          </div>
        )}
        <div className={cn('text-[13px] tracking-[4px] uppercase font-mono', isFinal ? 'text-lime' : 'text-muted-foreground')}>
          {isFinal ? t('session.introAlmost') : t('session.resting')}
        </div>

        <div className="relative" style={{ width: size, height: size }}>
          {isFinal && <span aria-hidden className="absolute -inset-3 rounded-full border-2 border-lime/40" />}
          <svg width={size} height={size} className="-rotate-90" aria-hidden>
            <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(var(--border))" strokeWidth={stroke} opacity="0.5" />
            <circle
              cx={size / 2} cy={size / 2} r={r} fill="none"
              stroke="hsl(var(--lime))" strokeWidth={stroke} strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={circumference * (1 - progress)}
              style={{ transition: 'stroke-dashoffset 0.9s linear' }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <span className={cn(
              'font-bebas leading-none tabular-nums',
              isFinal ? 'text-lime text-[150px]' : 'text-foreground text-[92px]',
            )}>
              {isFinal ? remaining : formatCountdown(remaining)}
            </span>
          </div>
        </div>

        <div className="flex gap-2.5">
          <Button variant="outline" onClick={() => adjustTime(-15)} className="font-mono text-sm h-12 px-6 rounded-xl">−15 s</Button>
          <Button variant="outline" onClick={() => adjustTime(15)} className="font-mono text-sm h-12 px-6 rounded-xl">+15 s</Button>
        </div>
      </div>

      <div className="relative w-full max-w-md flex flex-col gap-2.5">
        {nextStep && (
          <div className="rounded-2xl border border-border bg-card">
            <div className="flex items-center gap-3 p-2.5">
              <Thumb exercise={nextStep.exercise} className="size-16 shrink-0 rounded-xl" />
              <div className="flex-1 min-w-0">
                <div className="text-[11px] text-muted-foreground">{t('common.next')}</div>
                <div className="text-base font-semibold truncate">{nextStep.exercise.name}</div>
                <div className="text-[13px] text-lime">
                  {t('session.setOf', { set: nextStep.setNumber, total: nextStep.totalSets })} · {nextStep.exercise.reps}
                </div>
              </div>
              <VideoButton exercise={nextStep.exercise} />
            </div>
            {laterStep && (
              <div className="flex justify-between gap-3 px-3.5 py-2.5 border-t border-border text-[13px] text-foreground/80">
                <span className="truncate">{t('session.restLater', { name: laterStep.exercise.name })}</span>
                <span className="font-mono shrink-0">{laterStep.totalSets}×{laterStep.exercise.reps}</span>
              </div>
            )}
          </div>
        )}
        <Button
          variant="outline"
          onClick={handleManualSkip}
          className="h-[60px] rounded-2xl border-lime text-lime hover:text-lime font-bebas text-[26px] tracking-[2px]"
        >
          {t('session.skipRest')}
        </Button>
        <div className="text-center text-[11px] text-muted-foreground font-mono sm:hidden">{t('session.swipeToSkip')}</div>
      </div>
    </div>
  )
}
