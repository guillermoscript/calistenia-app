/**
 * Cronómetro de una serie por tiempo: el anillo con ±5 s va en el cuerpo de la
 * pantalla y los botones en el pie fijo, así que el estado vive en un hook que
 * comparten los dos.
 *
 * Tiene 3 s para colocarse antes de arrancar y avisa en los últimos segundos
 * con las mismas señales que el `Timer` genérico.
 */
import { useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Check } from 'lucide-react'
import { usePausableCountdown } from '@calistenia/core/hooks/usePausableCountdown'
import { TIMER_CUE_THRESHOLDS, formatCountdown } from '@calistenia/core/lib/countdown'
import { timerCues } from '../../lib/training-cues'
import { useResyncOnVisible } from '../../hooks/useResyncOnVisible'
import { notifyTimerDone } from '../../lib/notifications'
import { Button } from '../ui/button'
import { cn } from '../../lib/utils'

type Phase = 'ready' | 'pre' | 'running' | 'paused' | 'done'

export function useSetTimer(initialSeconds: number, label: string) {
  const [phase, setPhase] = useState<Phase>('ready')
  const [pre, setPre] = useState(3)
  const [runId, setRunId] = useState(0)

  const handleComplete = useCallback(() => {
    setPhase('done')
    notifyTimerDone(label)
  }, [label])

  const { secondsLeft, totalSeconds, progress, resync, adjust } = usePausableCountdown({
    seconds: initialSeconds,
    paused: phase !== 'running',
    thresholds: TIMER_CUE_THRESHOLDS,
    minTotalSeconds: 5,
    resetKey: runId,
    onCue: timerCues,
    onComplete: handleComplete,
  })
  useResyncOnVisible(resync)

  useEffect(() => {
    if (phase !== 'pre') return
    setPre(3)
    timerCues('precount')
    let left = 3
    const id = setInterval(() => {
      left -= 1
      if (left <= 0) {
        clearInterval(id)
        setPhase('running')
        return
      }
      setPre(left)
      timerCues('precount')
    }, 1000)
    return () => clearInterval(id)
  }, [phase])

  return {
    phase,
    pre,
    secondsLeft,
    totalSeconds,
    progress,
    adjust,
    start: () => setPhase('pre'),
    pause: () => setPhase('paused'),
    resume: () => setPhase('running'),
    reset: () => { setRunId(n => n + 1); setPhase('ready') },
  }
}

export type SetTimerState = ReturnType<typeof useSetTimer>

const SIZE = 200
const STROKE = 10
const R = (SIZE - STROKE) / 2
const CIRC = 2 * Math.PI * R

export function SetTimerRing({ timer }: { timer: SetTimerState }) {
  const { t } = useTranslation()
  const { phase, pre, secondsLeft, progress, adjust } = timer
  const isFinal = phase === 'pre' || (phase === 'running' && secondsLeft > 0 && secondsLeft <= 3)
  const canAdjust = phase === 'ready' || phase === 'paused'
  const label = {
    ready: t('session.timerReady'),
    pre: t('timer.getReady'),
    running: t('session.timerHold'),
    paused: t('session.timerPaused'),
    done: t('timer.completed'),
  }[phase]

  const step = (delta: number, key: string) => (
    <div className="w-14 shrink-0">
      {canAdjust && (
        <Button
          variant="outline"
          aria-label={t(key)}
          onClick={() => adjust(delta)}
          className="w-14 h-12 rounded-xl font-mono text-[13px] px-0"
        >
          {delta > 0 ? '+' : '−'}5 s
        </Button>
      )}
    </div>
  )

  return (
    <div className="flex flex-col items-center gap-2.5" role="timer" aria-label={label}>
      <div className={cn('font-mono text-xs tracking-[4px] uppercase', phase === 'done' ? 'text-lime' : 'text-foreground/80')}>
        {label}
      </div>
      <div className="flex items-center gap-3">
        {step(-5, 'session.timerLess')}
        <div className="relative" style={{ width: SIZE, height: SIZE }}>
          {isFinal && <span aria-hidden className="absolute -inset-2 rounded-full border-2 border-lime/40" />}
          <svg width={SIZE} height={SIZE} className="-rotate-90" aria-hidden>
            <circle cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none" stroke="hsl(var(--border))" strokeWidth={STROKE} opacity="0.5" />
            <circle
              cx={SIZE / 2} cy={SIZE / 2} r={R} fill="none"
              stroke="hsl(var(--lime))" strokeWidth={STROKE} strokeLinecap="round"
              strokeDasharray={CIRC}
              strokeDashoffset={phase === 'pre' ? 0 : CIRC * (1 - progress)}
              style={{ transition: 'stroke-dashoffset 0.9s linear' }}
            />
          </svg>
          <div className={cn(
            'absolute inset-0 flex items-center justify-center font-bebas leading-none tabular-nums',
            isFinal || phase === 'done' ? 'text-lime' : 'text-foreground',
            phase === 'pre' ? 'text-[130px]' : 'text-[76px]',
          )}>
            {phase === 'done' ? <Check className="size-20" aria-hidden /> : phase === 'pre' ? pre : formatCountdown(secondsLeft)}
          </div>
        </div>
        {step(5, 'session.timerMore')}
      </div>
      <div className="text-xs text-muted-foreground text-center">{t('session.timerHint')}</div>
    </div>
  )
}

/** Botones del pie. `onLog` recibe los segundos que se aguantaron. */
export function SetTimerFooter({ timer, onLog }: { timer: SetTimerState; onLog: (seconds: number) => void }) {
  const { t } = useTranslation()
  const { phase, totalSeconds, start, pause, resume, reset } = timer
  const main = {
    ready: { label: t('session.timerStart', { seconds: totalSeconds }), action: start },
    pre: { label: t('common.cancel'), action: reset },
    running: { label: t('timer.pause'), action: pause },
    paused: { label: t('timer.resume'), action: resume },
    done: { label: t('session.timerLog', { seconds: totalSeconds }), action: () => onLog(totalSeconds) },
  }[phase]

  return (
    <div className="flex flex-col gap-1">
      <div className="flex gap-2.5">
        {(phase === 'running' || phase === 'paused' || phase === 'done') && (
          <Button variant="outline" onClick={reset} className="h-[60px] px-5 rounded-2xl font-mono text-xs tracking-[2px]">
            {t('timer.reset')}
          </Button>
        )}
        <Button variant="limeSolid" onClick={main.action} className="flex-1 h-[60px] rounded-2xl font-mono text-sm tracking-[1px]">
          {main.label}
        </Button>
      </div>
      {/* Quien cuenta por su cuenta no debe pasar por el cronómetro */}
      {phase === 'ready' && (
        <Button variant="ghost" onClick={() => onLog(totalSeconds)} className="h-11 text-muted-foreground text-[13px]">
          {t('session.timerSkip')}
        </Button>
      )}
    </div>
  )
}
