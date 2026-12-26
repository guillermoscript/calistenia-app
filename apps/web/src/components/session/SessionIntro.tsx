import { useCallback, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronDown, Play } from 'lucide-react'
import { useCountdown } from '@calistenia/core/hooks/useCountdown'
import type { CountdownCue, CountdownCueThresholds } from '@calistenia/core/lib/countdown'
import { calculateWorkoutDuration } from '@calistenia/core/lib/duration'
import type { Step } from '@calistenia/core/lib/session-machine'
import type { Workout } from '@calistenia/core/types'
import { Button } from '../ui/button'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '../ui/sheet'
import { HowToButton, Thumb, VideoButton } from './ExerciseMedia'
import { CueChips } from './CueToggles'
import { cn } from '../../lib/utils'
import { introCues } from '../../lib/training-cues'
import { setCuePrefs, useCuePrefs, type IntroCountdown } from '../../lib/cue-prefs'
import { canSpeak, speakCount } from '../../lib/sounds'
import { useResyncOnVisible } from '../../hooks/useResyncOnVisible'

/** Sin aviso de «quedan N s»: solo suenan los tics de los últimos 3 segundos. */
const INTRO_THRESHOLDS: CountdownCueThresholds = { warnAt: 0, tickFrom: 3 }

const COUNTDOWN_OPTIONS: IntroCountdown[] = [0, 5, 10]

interface SessionIntroProps {
  workout: Workout
  steps: Step[]
  /** Se llama una sola vez: al agotarse la cuenta o al saltarla. */
  onStart: () => void
}

/**
 * Pantalla de arranque de la sesión: la rutina entera (cada ejercicio se abre
 * para ver su detalle), los avisos a un toque y una cuenta atrás elegible
 * (sin cuenta / 5 s / 10 s) con tic en los últimos 3 s y un «¡ya!» al empezar.
 *
 * Antes la sesión caía de golpe en la primera serie, sin tiempo para dejar el
 * móvil, colocarse ni saber qué venía después.
 */
export default function SessionIntro({ workout, steps, onStart }: SessionIntroProps) {
  const { t, i18n } = useTranslation()
  const prefs = useCuePrefs()
  const [endAt, setEndAt] = useState<number | null>(null)
  const [total, setTotal] = useState<number>(prefs.countdown)
  const [openId, setOpenId] = useState<string | null>(steps[0]?.exercise.id ?? null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const first = steps[0]
  const totalSets = steps.length
  const minutes = useMemo(() => calculateWorkoutDuration(workout.exercises), [workout.exercises])
  // Un ejercicio por línea, no una por serie.
  const exerciseList = useMemo(() => {
    const seen = new Set<string>()
    return steps.filter(s => (seen.has(s.exercise.id) ? false : (seen.add(s.exercise.id), true)))
  }, [steps])

  const handleCue = useCallback((cue: CountdownCue) => introCues(cue), [])
  const handleComplete = useCallback(() => onStart(), [onStart])

  const { secondsLeft, progress, resync } = useCountdown({
    endAt,
    totalSeconds: total,
    thresholds: INTRO_THRESHOLDS,
    onCue: handleCue,
    onComplete: handleComplete,
  })
  useResyncOnVisible(resync)

  // La señal de «tic» no dice qué segundo es, así que la voz mira el reloj.
  useEffect(() => {
    if (!prefs.voice || endAt === null || secondsLeft < 1 || secondsLeft > 3) return
    speakCount(secondsLeft, i18n?.language ?? 'es')
  }, [secondsLeft]) // eslint-disable-line react-hooks/exhaustive-deps -- se dice una vez por segundo, no al cambiar de ajuste

  const begin = () => {
    // Sin cuenta: arranca ya. El «ya» suena igual para que se note el cambio.
    if (prefs.countdown === 0) {
      introCues('complete')
      onStart()
      return
    }
    setTotal(prefs.countdown)
    setEndAt(Date.now() + prefs.countdown * 1000)
  }
  const cancel = () => setEndAt(null)
  const addFive = () => {
    setTotal(s => s + 5)
    setEndAt(e => (e === null ? e : e + 5000))
  }

  if (!first) return null

  if (endAt !== null) {
    return (
      <CountdownView
        remaining={secondsLeft}
        progress={progress}
        first={first}
        flash={prefs.flash}
        onSkip={onStart}
        onMore={addFive}
        onCancel={cancel}
      />
    )
  }

  return (
    <div className="flex-1 min-h-0 flex flex-col motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-300">
      <div className="px-5 sm:px-8 pt-4 pb-3 max-w-2xl mx-auto w-full shrink-0">
        <div className="font-mono text-[11px] tracking-[3px] text-lime uppercase">{t('session.introReady')}</div>
        <h1 className="font-bebas leading-[0.95] tracking-[1px] mt-1.5" style={{ fontSize: 'clamp(40px, 11vw, 60px)' }}>
          {workout.title}
        </h1>
        <div className="text-[14px] text-foreground/80 mt-2">
          {t('session.introSummary', { exercises: exerciseList.length, sets: totalSets })}
          {minutes > 0 && ` · ~${minutes} ${t('common.minutes')}`}
        </div>
      </div>

      <div className="flex-1 min-h-0 overflow-y-auto px-5 sm:px-8 pb-3">
        <div className="max-w-2xl mx-auto w-full flex flex-col gap-2">
          <div className="font-mono text-[11px] tracking-[3px] text-muted-foreground uppercase">
            {t('session.introRoutine')}
          </div>
          {exerciseList.map((s, i) => {
            const open = openId === s.exercise.id
            const isFirst = i === 0
            const detail = [s.exercise.muscles, s.exercise.isTimer ? t('session.introTimed') : null].filter(Boolean).join(' · ')
            return (
              <div
                key={s.exercise.id}
                className={cn(
                  'rounded-2xl border transition-colors',
                  isFirst ? 'border-lime/40 bg-lime/[0.05]' : 'border-border bg-card',
                )}
              >
                <button
                  type="button"
                  aria-expanded={open}
                  onClick={() => setOpenId(open ? null : s.exercise.id)}
                  className="w-full flex items-center gap-3 p-2 pr-3.5 text-left focus-visible:ring-2 focus-visible:ring-lime/40 rounded-2xl"
                >
                  <span className="relative shrink-0">
                    <Thumb exercise={s.exercise} className="size-12 rounded-xl" />
                    <span className={cn(
                      'absolute -left-1 -top-1 size-5 rounded-full flex items-center justify-center font-mono text-[11px]',
                      isFirst ? 'bg-lime text-lime-foreground' : 'bg-muted text-foreground border border-border',
                    )}>
                      {i + 1}
                    </span>
                  </span>
                  <span className="flex-1 min-w-0">
                    <span className="block text-[15px] font-semibold truncate">{s.exercise.name}</span>
                    <span className={cn('block text-[12px] truncate', isFirst ? 'text-lime' : 'text-muted-foreground')}>
                      {isFirst ? [t('session.introStartHere'), detail].filter(Boolean).join(' · ') : detail}
                    </span>
                  </span>
                  <span className="font-mono text-[13px] text-foreground/90 shrink-0">{s.totalSets}×{s.exercise.reps}</span>
                  <ChevronDown className={cn('size-4 text-muted-foreground shrink-0 transition-transform', open && 'rotate-180')} aria-hidden />
                </button>
                {open && (
                  <div className="flex items-center justify-between gap-3 px-2 pb-2.5 pl-[68px]">
                    <div className="text-[12px] leading-snug text-foreground/80">
                      {t('session.introRestLine', { seconds: s.exercise.rest })}
                    </div>
                    <HowToButton exercise={s.exercise} label={t('session.introHowTo')} />
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* Todo lo que se toca antes de empezar, al alcance del pulgar */}
      <div className="shrink-0 border-t border-border bg-background px-5 sm:px-8 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">
        <div className="max-w-2xl mx-auto w-full flex flex-col gap-2.5">
          <div className="flex items-center gap-3">
            <span className="text-[13px] text-foreground/80 shrink-0">{t('session.introCountdownLabel')}</span>
            <div
              role="group"
              aria-label={t('session.introCountdownLabel')}
              className="flex-1 grid grid-cols-3 gap-1 p-1 rounded-xl bg-card border border-border"
            >
              {COUNTDOWN_OPTIONS.map(opt => (
                <button
                  key={opt}
                  type="button"
                  aria-pressed={prefs.countdown === opt}
                  onClick={() => setCuePrefs({ countdown: opt })}
                  className={cn(
                    'h-10 rounded-lg font-mono text-[13px] transition-colors focus-visible:ring-2 focus-visible:ring-lime/40',
                    prefs.countdown === opt ? 'bg-lime text-lime-foreground font-medium' : 'text-foreground/80 hover:bg-muted/50',
                  )}
                >
                  {opt === 0 ? t('session.introNoCountdown') : `${opt} s`}
                </button>
              ))}
            </div>
          </div>

          <CueChips onOpenSettings={() => setSettingsOpen(true)} />

          <Button onClick={begin} variant="limeSolid" className="w-full h-[58px] font-bebas text-[28px] tracking-[2px] gap-2.5 rounded-2xl">
            <Play className="size-5 fill-current" aria-hidden />
            {t('session.introStart')}
            {prefs.countdown > 0 && (
              <span className="font-mono text-[13px] tracking-normal">{t('session.introStartIn', { seconds: prefs.countdown })}</span>
            )}
          </Button>
        </div>
      </div>

      <CueSettingsSheet open={settingsOpen} onOpenChange={setSettingsOpen} />
    </div>
  )
}

// ── Ajustes extra de aviso ───────────────────────────────────────────────────

function CueSettingsSheet({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { t } = useTranslation()
  const prefs = useCuePrefs()

  const testSound = () => {
    introCues('tick')
    window.setTimeout(() => introCues('complete'), 450)
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent side="bottom" className="rounded-t-3xl pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
        <SheetHeader className="text-left">
          <SheetTitle className="font-bebas text-3xl tracking-[1px]">{t('session.cueSettingsTitle')}</SheetTitle>
          <SheetDescription className="sr-only">{t('session.cueSettingsHint')}</SheetDescription>
        </SheetHeader>

        <div className="mt-2">
          <SettingSwitch
            title={t('session.cueFlash')}
            hint={t('session.cueFlashHint')}
            checked={prefs.flash}
            onChange={flash => setCuePrefs({ flash })}
          />
          {canSpeak() && (
            <SettingSwitch
              title={t('session.cueVoice')}
              hint={t('session.cueVoiceHint')}
              checked={prefs.voice}
              onChange={voice => setCuePrefs({ voice })}
            />
          )}
        </div>

        <Button variant="outline" onClick={testSound} className="w-full h-12 font-mono text-[12px] tracking-[2px]">
          {t('session.cueTestSound')}
        </Button>
        <div className="text-center text-[12px] text-muted-foreground">{t('session.cueSaved')}</div>
      </SheetContent>
    </Sheet>
  )
}

function SettingSwitch({ title, hint, checked, onChange }: {
  title: string
  hint: string
  checked: boolean
  onChange: (value: boolean) => void
}) {
  return (
    <div className="flex items-center gap-4 py-3 border-t border-border">
      <div className="flex-1 min-w-0">
        <div className="text-[15px] font-medium">{title}</div>
        <div className="text-[12px] text-muted-foreground mt-0.5 leading-snug">{hint}</div>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={title}
        onClick={() => onChange(!checked)}
        className={cn('relative h-8 w-[52px] shrink-0 rounded-full transition-colors', checked ? 'bg-lime' : 'bg-muted')}
      >
        <span className={cn('absolute top-1 size-6 rounded-full transition-all', checked ? 'left-6 bg-lime-foreground' : 'left-1 bg-foreground/80')} />
      </button>
    </div>
  )
}

// ── Cuenta atrás ─────────────────────────────────────────────────────────────

function CountdownView({
  remaining,
  progress,
  first,
  flash,
  onSkip,
  onMore,
  onCancel,
}: {
  remaining: number
  progress: number
  first: Step
  flash: boolean
  onSkip: () => void
  onMore: () => void
  onCancel: () => void
}) {
  const { t } = useTranslation()
  // Los 3 últimos segundos son los que suenan: también son los que cambian de cara.
  const isFinal = remaining > 0 && remaining <= 3

  const size = 250
  const stroke = 10
  const r = (size - stroke) / 2
  const circumference = 2 * Math.PI * r

  return (
    <div
      className="relative flex-1 flex flex-col items-center px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))] select-none overflow-y-auto motion-safe:animate-in motion-safe:fade-in-0 motion-safe:duration-200"
      role="timer"
      aria-label={t('session.introGetReady')}
    >
      <style>{`
        @keyframes introNumPop {
          0%   { transform: scale(0.55); opacity: 0; }
          60%  { transform: scale(1.08); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes introRipple {
          0%   { transform: scale(1); opacity: 0.45; }
          100% { transform: scale(1.35); opacity: 0; }
        }
        @keyframes introFlash {
          0%   { opacity: 0.28; }
          100% { opacity: 0; }
        }
      `}</style>

      {/* Destello: late con cada tic de los últimos 3 s, para quien no oye el audio */}
      {flash && isFinal && (
        <div
          key={`flash-${remaining}`}
          aria-hidden
          className="pointer-events-none absolute inset-0 motion-reduce:hidden"
          style={{
            background: 'radial-gradient(circle at 50% 42%, hsl(var(--lime)) 0%, transparent 62%)',
            animation: 'introFlash 0.9s ease-out both',
          }}
        />
      )}

      {/* Solo se anuncia 3, 2, 1: leer los diez segundos sería ruido para un lector de pantalla */}
      <span className="sr-only" aria-live="assertive">{isFinal ? remaining : ''}</span>

      <div className="relative flex-1 flex flex-col items-center justify-center gap-6 py-4">
      <div className={cn('font-mono text-[13px] tracking-[4px] uppercase', isFinal ? 'text-lime' : 'text-foreground/80')}>
        {isFinal ? t('session.introAlmost') : t('session.introGetReady')}
      </div>

      <div className="relative" style={{ width: size, height: size }}>
        {isFinal && (
          <span
            key={`ripple-${remaining}`}
            aria-hidden
            className="absolute -inset-3.5 rounded-full border-2 border-lime motion-reduce:hidden"
            style={{ animation: 'introRipple 0.9s ease-out both' }}
          />
        )}
        <svg width={size} height={size} className="-rotate-90" aria-hidden>
          <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="hsl(var(--border))" strokeWidth={stroke} opacity="0.5" />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke="hsl(var(--lime))"
            strokeWidth={stroke}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - progress)}
            style={{ transition: 'stroke-dashoffset 0.9s linear' }}
          />
        </svg>
        <div className="absolute inset-0 flex items-center justify-center">
          <span
            key={remaining}
            className={cn(
              'font-bebas leading-none tabular-nums motion-safe:animate-[introNumPop_0.35s_cubic-bezier(0.22,1,0.36,1)_both]',
              isFinal ? 'text-lime text-[140px]' : 'text-foreground text-[120px]',
            )}
          >
            {remaining}
          </span>
        </div>
      </div>

      {/* Una marca por tic: se ve cuántos quedan sin oírlos */}
      <div aria-hidden className="flex gap-2.5 h-2">
        {isFinal && [3, 2, 1].map(n => (
          <span key={n} className={cn('w-7 h-2 rounded-full', n >= remaining ? 'bg-lime' : 'bg-muted')} />
        ))}
      </div>
      <div className="text-sm text-foreground/80 text-center">
        {isFinal ? t('session.introInPosition') : t('session.introPhoneTip')}
      </div>
      </div>

      <div className="relative w-full max-w-md flex flex-col gap-3">
        <div className="flex items-center gap-3 p-2.5 rounded-2xl border border-border bg-card">
          <Thumb exercise={first.exercise} className="size-16 shrink-0 rounded-xl" />
          <div className="flex-1 min-w-0">
            <div className="text-[11px] text-muted-foreground">{t('session.introFirstUp')}</div>
            <div className="text-base font-semibold truncate">{first.exercise.name}</div>
            <div className="font-mono text-[13px] text-lime">{first.totalSets}×{first.exercise.reps}</div>
          </div>
          <VideoButton exercise={first.exercise} />
        </div>
        <div className="flex gap-2.5">
          <Button variant="outline" onClick={onMore} className="h-[60px] px-6 rounded-2xl font-mono text-sm">+5 s</Button>
          <Button variant="limeSolid" onClick={onSkip} className="flex-1 h-[60px] rounded-2xl font-bebas text-[26px] tracking-[2px]">
            {t('session.introSkip')}
          </Button>
        </div>
        <Button variant="ghost" onClick={onCancel} className="h-11 text-muted-foreground">{t('common.cancel')}</Button>
      </div>
    </div>
  )
}
