import { useMemo, useState, type SyntheticEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { Check, Pause, Play, Rotate3d, X } from 'lucide-react'
import { useExercise3d } from '@calistenia/core/hooks/useExercise3d'
import { useLocalize } from '@calistenia/core/hooks/useLocalize'
import { explanationSteps } from '@calistenia/core/lib/exercise3d'
import { Button } from '../ui/button'
import { Sheet, SheetClose, SheetContent, SheetDescription, SheetTitle } from '../ui/sheet'
import ExerciseStage from './ExerciseStage'
import { cn } from '../../lib/utils'

export interface GuideExercise {
  id?: string
  name: string
  muscles?: string
  note?: string
}

interface ExerciseGuideProps {
  exercise: GuideExercise
  onClose: () => void
  /** El botón de vídeo de siempre, también a mano desde aquí. */
  onVideo?: () => void
}

// El panel es un portal, pero React propaga sus gestos al árbol que lo abrió: sin esto,
// girar el modelo pasaría de ejercicio en la sesión.
const stop = (event: SyntheticEvent) => event.stopPropagation()

/** Cómo se hace un ejercicio: modelo 3D que se gira, músculos, errores comunes y pasos. */
export default function ExerciseGuide({ exercise, onClose, onVideo }: ExerciseGuideProps) {
  const { t } = useTranslation()
  const l = useLocalize()
  const { model, entry } = useExercise3d(exercise.id, exercise.name)
  const [paused, setPaused] = useState(false)
  const [slow, setSlow] = useState(false)
  const [muscle, setMuscle] = useState(0)
  const [mistake, setMistake] = useState<number | null>(null)
  const [wrong, setWrong] = useState(true)

  const steps = useMemo(() => explanationSteps(l(entry?.description)), [entry, l])
  const chosen = mistake === null ? null : model?.mistakes[mistake] ?? null

  const pickMistake = (index: number) => {
    setMuscle(0)
    setPaused(false)
    setWrong(true)
    setMistake(mistake === index ? null : index)
  }

  return (
    <Sheet open onOpenChange={open => { if (!open) onClose() }}>
      <SheetContent
        side="bottom"
        onTouchStart={stop}
        onTouchMove={stop}
        onTouchEnd={stop}
        className="flex flex-col gap-0 p-0 h-[92dvh] rounded-t-3xl overflow-hidden sm:max-w-2xl sm:mx-auto [&>button:last-child]:hidden"
      >
        <SheetClose
          aria-label={t('common.close')}
          className="absolute right-3 top-3 z-10 size-11 rounded-full bg-background/80 border border-border flex items-center justify-center focus-visible:ring-2 focus-visible:ring-lime/40"
        >
          <X className="size-5" aria-hidden />
        </SheetClose>

        {model && (
          <div className="relative shrink-0 h-[40dvh] min-h-[220px] border-b border-border bg-[radial-gradient(circle_at_50%_40%,hsl(var(--muted))_0%,hsl(var(--background))_75%)]">
            <ExerciseStage
              model={model}
              interactive
              paused={paused}
              speed={slow ? 0.4 : 1}
              muscle={muscle}
              mistake={mistake}
              wrong={wrong}
              className="size-full"
            />
            {!chosen && (
              <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-1.5 text-[12px] text-muted-foreground">
                <Rotate3d className="size-4" aria-hidden />
                {t('exercise3d.drag')}
              </div>
            )}
            <div className="absolute inset-x-3 bottom-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setPaused(p => !p)}
                aria-label={paused ? t('exercise3d.play') : t('exercise3d.pause')}
                className="size-11 rounded-full bg-background/80 border border-border flex items-center justify-center focus-visible:ring-2 focus-visible:ring-lime/40"
              >
                {paused ? <Play className="size-4 fill-current" aria-hidden /> : <Pause className="size-4 fill-current" aria-hidden />}
              </button>
              <button
                type="button"
                aria-pressed={slow}
                onClick={() => setSlow(s => !s)}
                className={cn(
                  'h-11 px-4 rounded-full border text-[13px] font-medium focus-visible:ring-2 focus-visible:ring-lime/40',
                  slow ? 'bg-lime text-lime-foreground border-lime' : 'bg-background/80 border-border',
                )}
              >
                {t('exercise3d.slow')}
              </button>
              {chosen && (
                <div role="group" aria-label={t('exercise3d.compare')} className="ml-auto flex p-1 gap-1 rounded-full bg-background/80 border border-border">
                  <button
                    type="button"
                    aria-pressed={wrong}
                    onClick={() => setWrong(true)}
                    className={cn('h-9 px-3 rounded-full text-[13px] font-medium flex items-center gap-1', wrong ? 'bg-red-500 text-white' : 'text-muted-foreground')}
                  >
                    <X className="size-3.5" aria-hidden />{t('exercise3d.wrong')}
                  </button>
                  <button
                    type="button"
                    aria-pressed={!wrong}
                    onClick={() => setWrong(false)}
                    className={cn('h-9 px-3 rounded-full text-[13px] font-medium flex items-center gap-1', !wrong ? 'bg-lime text-lime-foreground' : 'text-muted-foreground')}
                  >
                    <Check className="size-3.5" aria-hidden />{t('exercise3d.right')}
                  </button>
                </div>
              )}
            </div>
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-5 flex flex-col gap-6">
          <div className={cn(!model && 'pr-12')}>
            <SheetTitle className="font-bebas text-[34px] leading-none tracking-[1px]">{exercise.name}</SheetTitle>
            <SheetDescription className={cn('mt-1.5 text-[14px]', !exercise.muscles && 'sr-only')}>
              {exercise.muscles || t('exercise3d.howTo')}
            </SheetDescription>
            {model && !model.exact && (
              <p className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2.5 text-[13px] leading-snug">
                {t('exercise3d.similar')}
              </p>
            )}
          </div>

          {model && model.muscles.length > 0 && (
            <section>
              <h3 className="text-[15px] font-semibold mb-2">{t('exercise3d.muscles')}</h3>
              <div className="flex flex-wrap gap-2">
                {model.muscles.map(([name], i) => (
                  <button
                    key={name}
                    type="button"
                    aria-pressed={muscle === i + 1}
                    onClick={() => { setMistake(null); setMuscle(muscle === i + 1 ? 0 : i + 1) }}
                    className={cn(
                      'min-h-11 px-4 rounded-full border text-[13px] transition-colors focus-visible:ring-2 focus-visible:ring-lime/40',
                      muscle === i + 1 ? 'border-lime bg-lime/10 text-lime-text' : 'border-border bg-card',
                    )}
                  >
                    {t(`exercise3d.muscle.${name.toLowerCase().replace(/ /g, '_')}`)}
                  </button>
                ))}
              </div>
            </section>
          )}

          {steps.length > 0 && (
            <section>
              <h3 className="text-[15px] font-semibold mb-3">{t('exercise3d.howTo')}</h3>
              <ol className="flex flex-col gap-3">
                {steps.map((step, i) => (
                  <li key={i} className="flex gap-3 text-[15px] leading-relaxed">
                    <span className="size-6 shrink-0 rounded-full bg-lime/15 text-lime-text font-mono text-[12px] flex items-center justify-center" aria-hidden>{i + 1}</span>
                    <span className="flex-1">{step}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {exercise.note && (
            <section>
              <h3 className="text-[15px] font-semibold mb-2">{t('exercise3d.tip')}</h3>
              <p className="text-[14px] leading-relaxed text-foreground/80">{exercise.note}</p>
            </section>
          )}

          {model && model.mistakes.length > 0 && (
            <section>
              <h3 className="text-[15px] font-semibold">{t('exercise3d.mistakes')}</h3>
              <p className="text-[13px] text-muted-foreground mt-0.5 mb-2.5">{t('exercise3d.mistakesHint')}</p>
              <div className="flex flex-col gap-2">
                {model.mistakes.map((m, i) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-pressed={mistake === i}
                    onClick={() => pickMistake(i)}
                    className={cn(
                      'min-h-12 px-3.5 rounded-xl border text-left text-[14px] flex items-center gap-3 transition-colors focus-visible:ring-2 focus-visible:ring-lime/40',
                      mistake === i ? 'border-red-500/60 bg-red-500/10' : 'border-border bg-card',
                    )}
                  >
                    <X className="size-4 shrink-0 text-red-500" aria-hidden />
                    {l(m.label)}
                  </button>
                ))}
              </div>
            </section>
          )}
        </div>

        {onVideo && (
          <div className="shrink-0 border-t border-border px-5 pt-3 pb-[calc(1rem+env(safe-area-inset-bottom,0px))]">
            <Button variant="outline" onClick={onVideo} className="w-full h-12 text-[14px] font-semibold gap-2">
              <Play className="size-4 fill-current" aria-hidden />
              {t('session.helpVideo')}
            </Button>
          </div>
        )}
      </SheetContent>
    </Sheet>
  )
}
