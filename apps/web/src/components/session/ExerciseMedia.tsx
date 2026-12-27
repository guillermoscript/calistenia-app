import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Play } from 'lucide-react'
import { useExerciseMedia, hasResolvedMedia } from '@calistenia/core/hooks/useExerciseMedia'
import type { Exercise } from '@calistenia/core/types'
import ExerciseThumbnail from '../ExerciseThumbnail'
import YoutubeModal from '../YoutubeModal'
import MediaViewer from '../MediaViewer'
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

/** Botón que abre el vídeo del ejercicio. Sin `label` queda como círculo de play. */
export function VideoButton({ exercise, label, className }: { exercise: Exercise; label?: string; className?: string }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={label ? undefined : t('exercise.viewTutorial')}
        className={cn(
          'shrink-0 flex items-center justify-center gap-1.5 border border-lime text-lime focus-visible:ring-2 focus-visible:ring-lime/40',
          label ? 'h-11 px-3 rounded-lg text-[13px] font-semibold' : 'size-11 rounded-full',
          className,
        )}
      >
        <Play className="size-4 fill-current" aria-hidden />
        {label}
      </button>
      {open && <YoutubeModal query={videoQuery(exercise)} onClose={() => setOpen(false)} />}
    </>
  )
}

/** «¿Cómo se hace?»: la ayuda a la vista para quien no conoce el ejercicio. */
export function HelpCard({ exercise }: { exercise: Exercise }) {
  const { t } = useTranslation()
  const [showVideo, setShowVideo] = useState(false)
  const [showMedia, setShowMedia] = useState(false)
  // El botón de fotos depende de lo que resuelva `exerciseMedia`, no de que
  // `demoImages` venga lleno (#608).
  const hasMedia = hasResolvedMedia(useExerciseMedia(exercise))

  return (
    <div className="flex gap-3 p-2.5 rounded-2xl border border-border bg-card">
      <div className="relative w-28 h-[88px] shrink-0">
        <Thumb exercise={exercise} className="size-full rounded-xl" />
        <button
          type="button"
          onClick={() => setShowVideo(true)}
          aria-label={t('exercise.viewTutorial')}
          className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 size-11 rounded-full bg-lime text-lime-foreground flex items-center justify-center focus-visible:ring-2 focus-visible:ring-lime/40"
        >
          <Play className="size-4 fill-current" aria-hidden />
        </button>
      </div>
      <div className="flex-1 min-w-0 flex flex-col justify-center gap-2">
        <div className="text-[15px] font-semibold">{t('session.helpTitle')}</div>
        <div className="flex gap-2">
          <button type="button" onClick={() => setShowVideo(true)} className="flex-1 h-11 rounded-lg bg-lime text-lime-foreground text-sm font-semibold">
            {t('session.helpVideo')}
          </button>
          {hasMedia && (
            <button type="button" onClick={() => setShowMedia(true)} className="flex-1 h-11 rounded-lg border border-lime text-lime text-sm font-semibold">
              {t('session.helpPhotos')}
            </button>
          )}
        </div>
      </div>
      {showVideo && <YoutubeModal query={videoQuery(exercise)} onClose={() => setShowVideo(false)} />}
      {showMedia && <MediaViewer exercise={exercise} onClose={() => setShowMedia(false)} />}
    </div>
  )
}
