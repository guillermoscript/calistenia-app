import { lazy, memo, Suspense, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Camera, Maximize2, Minus, Play, Plus } from 'lucide-react'
import type { ExerciseLog, SetData } from '@calistenia/core/types'
import type { Step } from '@calistenia/core/lib/session-machine'
import { formatTempo, quickReps } from '@calistenia/core/lib/exercise-format'
import { formCheckKind } from '@calistenia/core/lib/form-check'
import { useExerciseMedia, hasResolvedMedia } from '@calistenia/core/hooks/useExerciseMedia'
import { useExercise3d } from '@calistenia/core/hooks/useExercise3d'
import ProgressionChip from './ProgressionChip'
import YoutubeModal from '../YoutubeModal'
import MediaViewer from '../MediaViewer'
import Timer from '../Timer'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import ExerciseThumbnail from '../ExerciseThumbnail'
import ExerciseStage from '../exercise3d/ExerciseStage'
import ExerciseGuide from '../exercise3d/ExerciseGuide'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '../ui/dialog'
import { cn } from '../../lib/utils'

// El análisis de pose (MediaPipe) pesa: solo se descarga al abrir la revisión.
const FormCheckPanel = lazy(() => import('../formcheck/FormCheckPanel'))

interface ExerciseScreenProps {
  step: Step
  onLogged: (data: { reps: string; note: string; weight?: number; rpe?: number }) => void
  logs?: ExerciseLog[]
}

const ExerciseScreen = memo(function ExerciseScreen({ step, onLogged, logs = [] }: ExerciseScreenProps) {
  const { t } = useTranslation()
  const [reps,       setReps]       = useState<string>('')
  const [weight,     setWeight]     = useState<string>('')
  const [rpe,        setRpe]        = useState<number | null>(null)
  const [note,       setNote]       = useState<string>('')
  const [noteOpen,   setNoteOpen]   = useState<boolean>(false)
  const [showYoutube, setShowYoutube] = useState<boolean>(false)
  const [showMedia, setShowMedia]   = useState<boolean>(false)
  const [showFormCheck, setShowFormCheck] = useState<boolean>(false)
  const [showGuide, setShowGuide] = useState<boolean>(false)
  const [flash, setFlash]           = useState<boolean>(false)
  const [flyUp, setFlyUp]           = useState<number>(0)

  const { exercise, setNumber, totalSets } = step
  const formKind = formCheckKind(exercise.id)
  const recentLogs = logs.slice(0, 2)

  // Misma corrección que en `ExerciseCard`: el botón depende de lo que resuelva
  // `exerciseMedia`, no de que `demoImages` venga lleno (#608).
  const media = useExerciseMedia(exercise)
  const hasMedia = hasResolvedMedia(media)
  const { model, entry } = useExercise3d(exercise.id, exercise.name)

  // Progressive overload hint
  const lastLog = logs[0]
  const lastBestReps = lastLog?.sets?.reduce((max: number, s: SetData) => {
    const n = parseInt(s.reps); return (!isNaN(n) && n > max) ? n : max
  }, 0) || 0
  const lastBestWeight = lastLog?.sets?.reduce((max: number, s: SetData) => (s.weight || 0) > max ? (s.weight || 0) : max, 0) || 0

  const defaultReps = quickReps(exercise.reps)
  // El registro arranca con lo que toca hacer (y con el lastre de la última vez):
  // quien no toca nada registra «10 reps» con un solo gesto, como antes.
  const repsValue = reps !== '' ? reps : defaultReps
  const weightValue = weight !== '' ? weight : (lastBestWeight > 0 ? String(lastBestWeight) : '')
  const weightNum = parseFloat(weightValue.replace(',', '.'))
  const hasWeight = Number.isFinite(weightNum) && weightNum > 0
  const repsNum = parseInt(repsValue, 10)
  const repsDelta = lastBestReps > 0 && Number.isFinite(repsNum) ? repsNum - lastBestReps : null

  const doLog = (): void => {
    setFlash(true)
    setFlyUp(n => n + 1)
    setTimeout(() => setFlash(false), 350)
    onLogged({
      reps: repsValue,
      note,
      weight: hasWeight ? weightNum : undefined,
      rpe: rpe ?? undefined,
    })
  }

  /** Cambia el primer número de «12», «12/lado»… sin perder el sufijo. */
  const stepReps = (delta: number): void => {
    const n = Number.isFinite(repsNum) ? repsNum : 0
    const next = Math.max(1, n + delta)
    setReps(/\d+/.test(repsValue) ? repsValue.replace(/\d+/, String(next)) : String(next))
  }
  const stepWeight = (delta: number): void => {
    const base = Number.isFinite(weightNum) ? weightNum : 0
    const next = Math.max(0, Math.round((base + delta) * 2) / 2)
    setWeight(next === 0 ? '0' : String(next))
  }

  const logLabel = exercise.isTimer
    ? t('session.logSetLabel', { reps: repsValue })
    : t('session.logButton', { label: `${repsValue} ${t('common.reps').toUpperCase()}${hasWeight ? ` + ${weightNum} KG` : ''}` })

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      <style>{`
        @keyframes sessionFlash {
          0%   { background: hsl(var(--lime) / 0.1); }
          100% { background: transparent; }
        }
        .ex-session-flash { animation: sessionFlash 0.35s ease-out; }
        @keyframes exerciseEnter {
          from { opacity: 0; transform: translateY(12px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .exercise-enter { animation: exerciseEnter 0.3s cubic-bezier(0.25, 1, 0.5, 1) both; }
        @keyframes dotPulse {
          0%   { transform: scaleY(1); }
          50%  { transform: scaleY(1.8); }
          100% { transform: scaleY(1); }
        }
        @keyframes formSlideIn {
          from { opacity: 0; transform: translateY(-8px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        .form-slide-in { animation: formSlideIn 0.25s cubic-bezier(0.22, 1, 0.36, 1) both; }
        @keyframes setFlyUp {
          0%   { transform: translateY(0); opacity: 1; }
          100% { transform: translateY(-48px); opacity: 0; }
        }
        @keyframes dotGlow {
          0%   { box-shadow: 0 0 0 0 hsl(var(--lime) / 0.6); }
          50%  { box-shadow: 0 0 8px 3px hsl(var(--lime) / 0.3); }
          100% { box-shadow: 0 0 0 0 hsl(var(--lime) / 0); }
        }
        @keyframes dotBreathe {
          0%, 100% { opacity: 0.35; }
          50% { opacity: 0.6; }
        }
      `}</style>

      <div className={`flex-1 flex flex-col px-5 sm:px-8 pt-5 pb-4 overflow-auto max-w-2xl mx-auto w-full motion-safe:exercise-enter ${flash ? 'ex-session-flash' : ''}`}>

        {/* Exercise name + set counter */}
        <div className="mb-2">
          <div className="font-bebas leading-none tracking-[2px] mb-1.5"
            style={{ fontSize: 'clamp(42px, 10vw, 64px)' }}>
            {exercise.name}
          </div>
          <div className="flex items-baseline gap-3 flex-wrap">
            <span className="font-mono text-[13px] text-lime tracking-wide">{exercise.reps}</span>
            <span className="font-mono text-[11px] text-muted-foreground">· {t('common.rest')} {exercise.rest}s</span>
            <span className="font-mono text-[10px] tracking-wide text-muted-foreground">
              {exercise.muscles}
            </span>
          </div>
        </div>

        {/* Ayuda para quien no conoce el ejercicio: la animación a la vista y los botones con su nombre */}
        <div className="flex flex-col gap-1 mb-4">
          <div className="rounded-2xl border border-border bg-card overflow-hidden">
            {model ? (
              <button
                type="button"
                onClick={() => setShowGuide(true)}
                aria-label={t('exercise3d.open', { name: exercise.name })}
                className="relative block w-full h-[clamp(170px,27dvh,260px)] bg-[radial-gradient(circle_at_50%_40%,hsl(var(--muted))_0%,hsl(var(--card))_75%)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lime/40"
              >
                <ExerciseStage model={model} paused={showGuide || showYoutube || showMedia || showFormCheck} className="size-full" />
                <span className="absolute right-3 top-3 size-9 rounded-full bg-background/80 border border-border flex items-center justify-center">
                  <Maximize2 className="size-4" aria-hidden />
                </span>
              </button>
            ) : (
              <div className="flex items-center gap-3 px-3.5 pt-3.5">
                <ExerciseThumbnail
                  exercise={exercise}
                  alt=""
                  className="size-16 shrink-0 rounded-xl overflow-hidden bg-muted"
                  imgClassName="size-full object-cover"
                />
                <div className="text-[14px] font-semibold leading-tight">{t('session.helpTitle')}</div>
              </div>
            )}
            <div className="flex gap-2 p-2.5">
              {(model || entry?.description) && (
                <Button variant="limeSolid" onClick={() => setShowGuide(true)} className="flex-1 h-11 px-3 text-[14px] font-semibold">
                  {t('exercise3d.howTo')}
                </Button>
              )}
              <Button variant="outline" onClick={() => setShowYoutube(true)} className="flex-1 h-11 px-3 text-[14px] font-semibold gap-2">
                <Play className="size-3.5 fill-current" aria-hidden />
                {t('session.helpVideo')}
              </Button>
              {hasMedia && (
                <Button variant="outline" onClick={() => setShowMedia(true)} className="flex-1 h-11 px-3 text-[14px] font-semibold">
                  {t('session.helpPhotos')}
                </Button>
              )}
            </div>
          </div>
          {formKind && (
            <button
              type="button"
              onClick={() => setShowFormCheck(true)}
              className="min-h-[44px] px-1 flex items-center gap-2 text-[13px] text-foreground/80 hover:text-lime focus-visible:ring-2 focus-visible:ring-lime/40 rounded-md"
            >
              <Camera size={16} aria-hidden />
              {t('formCheck.button')}
            </button>
          )}
        </div>

        {/* Progresión automática (#617): solo con el opt-in encendido y algo
            seguro que proponer — el propio chip decide si se pinta. */}
        <ProgressionChip exercise={exercise} logs={logs} />

        {/* Superset badge */}
        {exercise.supersetGroup && (
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 mb-3 rounded-md bg-pink-500/10 border border-pink-500/30">
            <span className="text-[10px] font-mono tracking-wide text-pink-500">SUPERSET</span>
          </div>
        )}

        {/* Set tracker dots */}
        <div className="flex gap-2 items-center mb-5">
          {Array.from({ length: totalSets }).map((_, i) => (
            <div key={i} className={cn(
              'w-7 h-1.5 rounded transition-all duration-300',
              i < setNumber - 1 ? 'bg-lime' : i === setNumber - 1 ? 'bg-lime/40' : 'bg-border'
            )}
            style={
              i === setNumber - 2 && setNumber > 1
                ? { animation: 'dotPulse 0.4s cubic-bezier(0.25, 1, 0.5, 1), dotGlow 0.8s cubic-bezier(0.22, 1, 0.36, 1)' }
                : i === setNumber - 1
                  ? { animation: 'dotBreathe 2s ease-in-out infinite' }
                  : undefined
            }
            />
          ))}
          <span className="font-mono text-[10px] text-muted-foreground ml-1">{t('session.set').toUpperCase()} {setNumber}/{totalSets}</span>
        </div>

        {/* Exercise note */}
        {exercise.note && (
          <div className="text-[13px] text-muted-foreground bg-muted/30 rounded-md px-3.5 py-2.5 mb-3 border-l-[3px] border-lime/20 italic leading-relaxed">
            {exercise.note}
          </div>
        )}

        {/* Structured tempo cues (plan-013) */}
        {formatTempo(exercise.tempo) && (
          <div className="text-[12px] text-cyan-400/80 bg-cyan-400/5 rounded-md px-3 py-2 mb-5 border-l-[3px] border-cyan-400/20 font-mono tracking-wide">
            Tempo: {formatTempo(exercise.tempo)}
          </div>
        )}

        {/* Recent history */}
        {recentLogs.length > 0 && (
          <div className="mb-5">
            <div className="text-[9px] text-muted-foreground/50 tracking-[2px] mb-1.5 uppercase font-mono">{t('exercise.recentHistory')}</div>
            {recentLogs.map((log, i) => (
              <div key={i} className="text-[12px] text-muted-foreground/50 mb-0.5">
                <span className="font-mono text-muted-foreground/30 mr-2">{log.date}</span>
                {log.sets?.map((s: SetData, j: number) => (
                  <span key={j} className="mr-1.5">
                    {j + 1}: <span className="text-muted-foreground/60">{s.reps}</span>
                    {s.weight && <span className="text-amber-400/60 ml-0.5">+{s.weight}kg</span>}
                    {s.rpe && <span className="text-pink-500/60 ml-0.5">RPE {s.rpe}</span>}
                    {s.note && <span className="text-muted-foreground/40 ml-0.5">({s.note})</span>}
                  </span>
                ))}
              </div>
            ))}
          </div>
        )}

        {/* Timer for timed exercises */}
        {exercise.isTimer && (
          <div className="mb-5 py-6 flex justify-center">
            <Timer initialSeconds={exercise.timerSeconds} label={exercise.name} />
          </div>
        )}

        {/* ── Registro de la serie: cada dato con su nombre y su unidad ── */}
        {!exercise.isTimer && (
          <div className="rounded-2xl border border-border bg-card divide-y divide-border mb-4">
            <div className="flex items-center gap-2.5 p-3.5">
              <div className="flex-1 min-w-0">
                <div className="text-[15px] font-semibold">{t('session.logRowReps')}</div>
                <div className="text-[12px] text-muted-foreground mt-0.5">
                  {lastBestReps > 0 ? t('session.logRowLast', { value: lastBestReps }) : t('session.logRowNoLast')}
                  {repsDelta !== null && (
                    <span className={cn('ml-1.5 font-semibold', repsDelta > 0 ? 'text-lime' : 'text-muted-foreground')}>
                      {repsDelta === 0
                        ? t('session.logRowSame')
                        : t('session.logRowVsLast', { delta: repsDelta > 0 ? `+${repsDelta}` : repsDelta })}
                    </span>
                  )}
                </div>
              </div>
              <StepButton label={t('session.logRowRepsLess')} onClick={() => stepReps(-1)}><Minus className="size-5" aria-hidden /></StepButton>
              <div className="w-16 text-center">
                <Input
                  value={repsValue}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setReps(e.target.value)}
                  maxLength={20}
                  inputMode="numeric"
                  aria-label={t('exercise.repsAriaLabel')}
                  className="h-11 px-0 text-center font-bebas text-[38px] md:text-[38px] leading-none border-0 bg-transparent shadow-none focus-visible:ring-1"
                />
                <div className="text-[11px] text-muted-foreground -mt-0.5">{t('common.reps')}</div>
              </div>
              <StepButton label={t('session.logRowRepsMore')} onClick={() => stepReps(1)}><Plus className="size-5" aria-hidden /></StepButton>
            </div>

            <div className="flex items-center gap-2.5 p-3.5">
              <div className="flex-1 min-w-0">
                <div className="text-[15px] font-semibold">{t('session.logRowWeight')}</div>
                <div className="text-[12px] text-muted-foreground mt-0.5">
                  {t('session.logRowWeightHint')} · {lastBestWeight > 0
                    ? t('session.logRowLast', { value: `${lastBestWeight} kg` })
                    : t('session.logRowLast', { value: t('session.logRowNoWeight') })}
                </div>
              </div>
              <StepButton label={t('session.logRowWeightLess')} onClick={() => stepWeight(-2.5)}><Minus className="size-5" aria-hidden /></StepButton>
              <div className="w-16 text-center">
                <Input
                  type="number"
                  step="0.5"
                  min="0"
                  max="999"
                  inputMode="decimal"
                  value={weightValue === '' ? '0' : weightValue}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setWeight(e.target.value)}
                  aria-label={t('session.weightPlaceholder')}
                  className="h-11 px-0 text-center font-bebas text-[38px] md:text-[38px] leading-none border-0 bg-transparent shadow-none focus-visible:ring-1 [appearance:textfield] [&::-webkit-inner-spin-button]:appearance-none [&::-webkit-outer-spin-button]:appearance-none"
                />
                <div className="text-[11px] text-muted-foreground -mt-0.5">kg</div>
              </div>
              <StepButton label={t('session.logRowWeightMore')} onClick={() => stepWeight(2.5)}><Plus className="size-5" aria-hidden /></StepButton>
            </div>

            <div className="p-3.5">
              <div className="flex items-baseline justify-between mb-2">
                <span className="text-[15px] font-semibold">{t('session.logRowEffort')}</span>
                <span className="text-[12px] text-muted-foreground" title={t('session.rpeTitle')}>{t('session.logRowEffortHint')}</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5" role="group" aria-label={t('exercise.rpeAriaLabel')}>
                {[6, 7, 8, 9, 10].map(n => (
                  <button
                    key={n}
                    type="button"
                    aria-pressed={rpe === n}
                    onClick={() => setRpe(rpe === n ? null : n)}
                    className={cn(
                      'h-11 rounded-lg border font-mono text-[14px] transition-colors focus-visible:ring-2 focus-visible:ring-lime/40',
                      rpe === n ? 'border-lime bg-lime/10 text-lime' : 'border-border bg-muted/30 text-foreground/80',
                    )}
                  >
                    {n}
                  </button>
                ))}
              </div>
            </div>

            <div className="px-3.5 py-2">
              {noteOpen ? (
                <Input
                  value={note}
                  onChange={(e: React.ChangeEvent<HTMLInputElement>) => setNote(e.target.value)}
                  placeholder={t('session.optionalNote')}
                  maxLength={200}
                  autoFocus
                  aria-label={t('session.optionalNote')}
                  className="h-11 text-sm"
                />
              ) : (
                <button
                  type="button"
                  onClick={() => setNoteOpen(true)}
                  className="min-h-[44px] text-[13px] text-muted-foreground hover:text-foreground focus-visible:ring-2 focus-visible:ring-lime/40 rounded-md"
                >
                  {t('session.logAddNote')}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Botón de registrar fijo abajo: se ve siempre, aunque la pantalla sea larga */}
      <div className="shrink-0 border-t border-border bg-background px-5 sm:px-8 pt-3 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]">
        <div className="relative max-w-2xl mx-auto w-full">
          <button
            onClick={doLog}
            aria-label={t('session.logSetAriaLabel', { reps: repsValue })}
            className="w-full h-[60px] px-4 rounded-2xl cursor-pointer bg-lime text-lime-foreground font-mono text-[14px] font-medium tracking-[1px] flex items-center justify-center gap-2.5 transition-[background-color,transform] duration-100 hover:bg-lime/90 active:scale-[0.98] focus-visible:ring-2 focus-visible:ring-lime/40 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          >
            {logLabel}
          </button>
          {flyUp > 0 && (
            <span
              key={flyUp}
              aria-hidden="true"
              className="absolute right-5 top-1/2 font-bebas text-2xl text-lime-foreground pointer-events-none"
              style={{ animation: 'setFlyUp 0.5s cubic-bezier(0.22, 1, 0.36, 1) forwards' }}
            >
              +1
            </span>
          )}
        </div>
      </div>

      {showGuide && (
        <ExerciseGuide exercise={exercise} onClose={() => setShowGuide(false)} onVideo={() => { setShowGuide(false); setShowYoutube(true) }} />
      )}
      {showYoutube && <YoutubeModal query={exercise.youtube?.trim() || exercise.name} onClose={() => setShowYoutube(false)} />}
      {showMedia && <MediaViewer exercise={exercise} onClose={() => setShowMedia(false)} />}
      {showFormCheck && formKind && (
        <Dialog open onOpenChange={open => { if (!open) setShowFormCheck(false) }}>
          <DialogContent className="max-w-[640px] max-sm:max-w-[95vw] max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>{formKind === 'squat' ? t('formCheck.title.squat') : formKind === 'plank' ? t('formCheck.title.plank') : t('formCheck.title.pushup')}</DialogTitle>
            </DialogHeader>
            <Suspense fallback={null}>
              <FormCheckPanel
                kind={formKind}
                // la plancha se mide en segundos: no se precarga el editor de repeticiones
                onUseReps={formKind === 'plank' ? undefined : count => {
                  setReps(String(count))
                  setShowFormCheck(false)
                }}
              />
            </Suspense>
          </DialogContent>
        </Dialog>
      )}
    </div>
  )
})

/** Botón − / + del registro: 48 px, con nombre accesible. */
function StepButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="size-12 shrink-0 rounded-xl border border-border bg-muted/40 text-foreground flex items-center justify-center active:scale-95 transition-transform focus-visible:ring-2 focus-visible:ring-lime/40"
    >
      {children}
    </button>
  )
}

export default ExerciseScreen
