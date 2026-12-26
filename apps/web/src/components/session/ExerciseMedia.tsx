import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Maximize2, Play } from 'lucide-react'
import { useExerciseMedia, hasResolvedMedia } from '@calistenia/core/hooks/useExerciseMedia'
import { useExercise3d } from '@calistenia/core/hooks/useExercise3d'
import type { Exercise } from '@calistenia/core/types'
import ExerciseThumbnail from '../ExerciseThumbnail'
import YoutubeModal from '../YoutubeModal'
import MediaViewer from '../MediaViewer'
import ExerciseGuide from '../exercise3d/ExerciseGuide'
import ExerciseStage from '../exercise3d/ExerciseStage'
import { cn } from '../../lib/utils'

const videoQuery = (exercise: Exercise): string => exercise.youtube?.trim() || exercise.name

export function Thumb({ exercise, className }: { exercise: Exercise; className: string }) {
  return (
    <ExerciseThumbnail
      exercise={exercise}
      alt={exercise.name}
      className={cn('overflow-hidden bg-muted', className)}
      imgClassName="size-full object-cover"
      fallback={<div className={cn('bg-muted', className)} />}
    />
  )
}

/** Círculo de play que abre el vídeo del ejercicio. */
export function VideoButton({ exercise }: { exercise: Exercise }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={t('exercise.viewTutorial')}
        className="shrink-0 size-11 rounded-full flex items-center justify-center border border-lime text-lime focus-visible:ring-2 focus-visible:ring-lime/40"
      >
        <Play className="size-4 fill-current" aria-hidden />
      </button>
      {open && <YoutubeModal query={videoQuery(exercise)} onClose={() => setOpen(false)} />}
    </>
  )
}

/** Botón «Cómo se hace»: abre la guía (3D, pasos y vídeo). Sin guía para ese ejercicio, abre el vídeo. */
export function HowToButton({ exercise, label }: { exercise: Exercise; label: string }) {
  const { model, entry } = useExercise3d(exercise.id, exercise.name)
  const [open, setOpen] = useState<'guide' | 'video' | null>(null)
  const hasGuide = !!(model || entry?.description)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(hasGuide ? 'guide' : 'video')}
        className="shrink-0 h-11 px-3 rounded-lg border border-lime text-lime text-[13px] font-semibold focus-visible:ring-2 focus-visible:ring-lime/40"
      >
        {label}
      </button>
      {open === 'guide' && <ExerciseGuide exercise={exercise} onClose={() => setOpen(null)} onVideo={() => setOpen('video')} />}
      {open === 'video' && <YoutubeModal query={videoQuery(exercise)} onClose={() => setOpen(null)} />}
    </>
  )
}

const HELP_BUTTON = 'flex-1 h-11 rounded-lg text-sm font-semibold focus-visible:ring-2 focus-visible:ring-lime/40'
const HELP_MAIN = 'bg-lime text-lime-foreground'
const HELP_ALT = 'border border-lime text-lime'

/** «¿Cómo se hace?»: la ayuda a la vista para quien no conoce el ejercicio. Con animación 3D, la enseña. */
export function HelpCard({ exercise }: { exercise: Exercise }) {
  const { t } = useTranslation()
  const { model, entry } = useExercise3d(exercise.id, exercise.name)
  const [open, setOpen] = useState<'guide' | 'video' | 'media' | null>(null)
  // El botón de fotos depende de lo que resuelva `exerciseMedia`, no de que
  // `demoImages` venga lleno (#608).
  const hasMedia = hasResolvedMedia(useExerciseMedia(exercise))
  const hasGuide = !!(model || entry?.description)

  const buttons = (
    <div className="flex gap-2">
      {hasGuide && (
        <button type="button" onClick={() => setOpen('guide')} className={cn(HELP_BUTTON, HELP_MAIN)}>
          {t('exercise3d.howTo')}
        </button>
      )}
      <button type="button" onClick={() => setOpen('video')} className={cn(HELP_BUTTON, hasGuide ? HELP_ALT : HELP_MAIN)}>
        {t('session.helpVideo')}
      </button>
      {hasMedia && (
        <button type="button" onClick={() => setOpen('media')} className={cn(HELP_BUTTON, HELP_ALT)}>
          {t('session.helpPhotos')}
        </button>
      )}
    </div>
  )

  return (
    <div className="rounded-2xl border border-border bg-card overflow-hidden">
      {model ? (
        <button
          type="button"
          onClick={() => setOpen('guide')}
          aria-label={t('exercise3d.open', { name: exercise.name })}
          className="relative block w-full h-[clamp(150px,22dvh,220px)] bg-[radial-gradient(circle_at_50%_40%,hsl(var(--muted))_0%,hsl(var(--card))_75%)] focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-lime/40"
        >
          <ExerciseStage model={model} paused={open !== null} className="size-full" />
          <span className="absolute right-3 top-3 size-9 rounded-full bg-background/80 border border-border flex items-center justify-center">
            <Maximize2 className="size-4" aria-hidden />
          </span>
        </button>
      ) : (
        <div className="flex items-center gap-3 px-2.5 pt-2.5">
          <Thumb exercise={exercise} className="size-16 shrink-0 rounded-xl" />
          <div className="text-[15px] font-semibold">{t('session.helpTitle')}</div>
        </div>
      )}
      <div className="p-2.5">{buttons}</div>
      {open === 'guide' && <ExerciseGuide exercise={exercise} onClose={() => setOpen(null)} onVideo={() => setOpen('video')} />}
      {open === 'video' && <YoutubeModal query={videoQuery(exercise)} onClose={() => setOpen(null)} />}
      {open === 'media' && <MediaViewer exercise={exercise} onClose={() => setOpen(null)} />}
    </div>
  )
}
