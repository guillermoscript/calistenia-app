import { memo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import type { ExerciseLog, SetData } from '@calistenia/core/types'
import type { Step } from '@calistenia/core/lib/session-machine'
import { formatTempo, quickReps } from '@calistenia/core/lib/exercise-format'
import ProgressionChip from './ProgressionChip'
import { HelpCard } from './ExerciseMedia'
import { SetTimerFooter, SetTimerRing, useSetTimer } from './SetTimer'
import { Input } from '../ui/input'
import { cn } from '../../lib/utils'

interface ExerciseScreenProps {
  step: Step
  onLogged: (data: { reps: string; note: string; weight?: number; rpe?: number }) => void
  logs?: ExerciseLog[]
}

const WEIGHT_STEP = 2.5
const RPE_OPTIONS = [6, 7, 8, 9, 10]

const ExerciseScreen = memo(function ExerciseScreen({ step, onLogged, logs = [] }: ExerciseScreenProps) {
  const { t } = useTranslation()
  const { exercise, setNumber, totalSets } = step
  const recentLogs = logs.slice(0, 2)

  const lastSets: SetData[] = logs[0]?.sets ?? []
  const lastReps = lastSets.reduce((max, s) => {
    const n = parseInt(s.reps)
    return !isNaN(n) && n > max ? n : max
  }, 0)
  const lastWeight = lastSets.reduce((max, s) => Math.max(max, s.weight || 0), 0)

  const defaultReps = String(quickReps(exercise.reps))
  const [reps, setReps] = useState(defaultReps)
  // El historial puede llegar después del primer render: hasta que la persona
  // toque el lastre, se sigue el de la última vez.
  const [editedWeight, setWeight] = useState<number | null>(null)
  const weight = editedWeight ?? lastWeight
  const [rpe, setRpe] = useState<number | null>(null)
  const [note, setNote] = useState('')
  const [noteOpen, setNoteOpen] = useState(false)
  const [flash, setFlash] = useState(false)
  const timer = useSetTimer(exercise.timerSeconds || 60, exercise.name)

  const doLog = (value: string): void => {
    setFlash(true)
    setTimeout(() => setFlash(false), 350)
    onLogged({
      reps: value,
      note: note.trim(),
      weight: !exercise.isTimer && weight > 0 ? weight : undefined,
      rpe: rpe ?? undefined,
    })
  }

  const numericReps = parseInt(reps)
  const changeReps = (delta: number) =>
    setReps(String(Math.max(1, (isNaN(numericReps) ? 0 : numericReps) + delta)))
  const delta = lastReps > 0 && !isNaN(numericReps) ? numericReps - lastReps : 0

  const summary = [
    `${reps} ${t('common.reps')}`,
    weight > 0 ? `+ ${weight} kg` : null,
    setNumber < totalSets && !exercise.supersetGroup && exercise.rest
      ? `· ${t('session.thenRest', { seconds: exercise.rest })}`
      : null,
  ].filter(Boolean).join(' ')

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      <div className={cn(
        'flex-1 min-h-0 overflow-y-auto px-5 sm:px-8 pt-4 pb-4 max-w-2xl mx-auto w-full flex flex-col gap-3 [&>*]:shrink-0',
        'motion-safe:animate-in motion-safe:fade-in-0 motion-safe:slide-in-from-bottom-2',
        flash && 'bg-lime/10',
      )}>
        <div>
          <h1 className="font-bebas leading-[0.95] tracking-[1px]" style={{ fontSize: 'clamp(40px, 11vw, 60px)' }}>
            {exercise.name}
          </h1>
          <div className="mt-1.5 text-[13px] text-foreground/80">
            {[t('session.goalLine', { goal: `${totalSets}×${exercise.reps}` }), exercise.muscles].filter(Boolean).join(' · ')}
          </div>
          {exercise.supersetGroup && (
            <div className="inline-flex px-2.5 py-1 mt-2 rounded-md bg-pink-500/10 border border-pink-500/30">
              <span className="text-[10px] font-mono tracking-wide text-pink-500">SUPERSET</span>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5">
          {Array.from({ length: totalSets }).map((_, i) => (
            <div key={i} className={cn(
              'flex-1 h-2 rounded-full',
              i < setNumber - 1 ? 'bg-lime' : i === setNumber - 1 ? 'bg-lime/50' : 'bg-muted',
            )} />
          ))}
          <span className="ml-1.5 shrink-0 text-[13px] font-semibold">
            {t('session.setOf', { set: setNumber, total: totalSets })}
          </span>
        </div>

        <HelpCard exercise={exercise} />

        {/* Progresión automática (#617): el propio chip decide si se pinta. */}
        <ProgressionChip exercise={exercise} logs={logs} />

        {exercise.note && (
          <div className="text-[13px] text-muted-foreground bg-muted/30 rounded-md px-3.5 py-2.5 italic leading-relaxed">
            {exercise.note}
          </div>
        )}
        {formatTempo(exercise.tempo) && (
          <div className="text-[12px] text-cyan-400 bg-cyan-400/5 rounded-md px-3 py-2 font-mono tracking-wide">
            Tempo: {formatTempo(exercise.tempo)}
          </div>
        )}

        {exercise.isTimer ? (
          <SetTimerRing timer={timer} />
        ) : (
          <div className="rounded-2xl border border-border bg-card divide-y divide-border">
            <div className="flex items-center gap-2 px-3 py-2.5">
              <div className="flex-1 min-w-0">
                <div className="text-[15px] font-semibold">{t('session.logRowReps')}</div>
                {lastReps > 0 && (
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {t('session.logRowLast', { value: lastReps })}
                    {delta !== 0 && (
                      <span className="ml-1.5 px-1.5 rounded bg-lime/15 text-lime font-semibold">
                        {delta > 0 ? `+${delta}` : delta}
                      </span>
                    )}
                  </div>
                )}
              </div>
              <StepButton label={t('session.logRowLessReps')} onClick={() => changeReps(-1)}>−</StepButton>
              <div className="w-16 flex flex-col items-center">
                <input
                  value={reps}
                  onChange={e => setReps(e.target.value)}
                  inputMode="numeric"
                  maxLength={20}
                  aria-label={t('exercise.repsAriaLabel')}
                  className="w-full bg-transparent text-center font-bebas text-[42px] leading-none rounded focus-visible:ring-2 focus-visible:ring-lime/40"
                />
                <span className="text-[11px] text-muted-foreground">{t('common.reps')}</span>
              </div>
              <StepButton label={t('session.logRowMoreReps')} onClick={() => changeReps(1)}>+</StepButton>
            </div>

            <div className="flex items-center gap-2 px-3 py-2.5">
              <div className="flex-1 min-w-0">
                <div className="text-[15px] font-semibold">{t('session.logRowWeight')}</div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  {logs[0] ? t('session.logRowLast', { value: `${lastWeight} kg` }) : t('session.logRowWeightHint')}
                </div>
              </div>
              <StepButton label={t('session.logRowLessWeight')} onClick={() => setWeight(Math.max(0, weight - WEIGHT_STEP))}>−</StepButton>
              <div className="w-16 flex flex-col items-center">
                <span className="font-bebas text-[42px] leading-none">{weight}</span>
                <span className="text-[11px] text-muted-foreground">kg</span>
              </div>
              <StepButton label={t('session.logRowMoreWeight')} onClick={() => setWeight(Math.min(999, weight + WEIGHT_STEP))}>+</StepButton>
            </div>

            <div className="px-3 py-2.5">
              <div className="flex items-baseline justify-between mb-2">
                <span className="text-[15px] font-semibold">{t('session.logRowEffort')}</span>
                <span className="text-xs text-muted-foreground">{t('session.logRowOptional')}</span>
              </div>
              <div role="group" aria-label={t('exercise.rpeAriaLabel')} className="grid grid-cols-5 gap-1.5">
                {RPE_OPTIONS.map(n => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={rpe === n}
                    onClick={() => setRpe(rpe === n ? null : n)}
                    className={cn(
                      'h-11 rounded-lg border font-mono text-sm',
                      rpe === n ? 'border-lime bg-lime/10 text-lime' : 'border-border text-foreground/80',
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
              <div className="flex justify-between mt-1 text-[11px] text-muted-foreground">
                <span>{t('session.logRowEasy')}</span>
                <span>{t('session.logRowLimit')}</span>
              </div>
            </div>
          </div>
        )}

        {noteOpen ? (
          <Input
            autoFocus
            value={note}
            onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNote(e.target.value)}
            placeholder={t('session.optionalNote')}
            aria-label={t('session.optionalNote')}
            maxLength={200}
          />
        ) : (
          <button type="button" onClick={() => setNoteOpen(true)} className="self-start min-h-[44px] text-[13px] text-muted-foreground">
            {t('session.logAddNote')}
          </button>
        )}

        {recentLogs.length > 0 && (
          <div>
            <div className="text-[10px] text-muted-foreground tracking-[2px] mb-1.5 uppercase font-mono">{t('exercise.recentHistory')}</div>
            {recentLogs.map((log, i) => (
              <div key={i} className="text-[12px] text-muted-foreground mb-0.5">
                <span className="font-mono mr-2">{log.date}</span>
                {log.sets?.map((s: SetData, j: number) => (
                  <span key={j} className="mr-1.5">
                    {j + 1}: <span className="text-foreground/80">{s.reps}</span>
                    {s.weight && <span className="ml-0.5">+{s.weight}kg</span>}
                    {s.rpe && <span className="ml-0.5">RPE {s.rpe}</span>}
                    {s.note && <span className="ml-0.5">({s.note})</span>}
                  </span>
                ))}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pie fijo: registrar siempre al alcance del pulgar */}
      <div className="shrink-0 border-t border-border bg-background px-5 sm:px-8 pt-2.5 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
        <div className="max-w-2xl mx-auto w-full">
          {exercise.isTimer ? (
            <SetTimerFooter
              timer={timer}
              // Sin tocar los ±5 s se registra el objetivo tal como viene escrito.
              onLog={seconds => doLog(seconds === exercise.timerSeconds ? defaultReps : `${seconds}s`)}
            />
          ) : (
            <button
              type="button"
              onClick={() => doLog(reps.trim())}
              disabled={!reps.trim()}
              aria-label={t('session.logSetAriaLabel', { reps })}
              className="w-full h-[60px] rounded-2xl bg-lime text-lime-foreground flex flex-col items-center justify-center gap-0.5 transition-transform active:scale-[0.98] disabled:opacity-50 focus-visible:ring-2 focus-visible:ring-lime/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
            >
              <span className="font-mono text-sm font-bold tracking-[1.5px]">{t('session.logSetButton')}</span>
              <span className="font-mono text-[11px]">{summary}</span>
            </button>
          )}
        </div>
      </div>
    </div>
  )
})

function StepButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="size-12 shrink-0 rounded-xl border border-border text-2xl active:bg-muted focus-visible:ring-2 focus-visible:ring-lime/40"
    >
      {children}
    </button>
  )
}

export default ExerciseScreen
