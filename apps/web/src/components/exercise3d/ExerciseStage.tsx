import { useEffect, useRef, useState } from 'react'
import type { Exercise3d } from '@calistenia/core/lib/exercise3d'
import type { ExercisePlayer } from '../../lib/exercise3d/player'
import { cn } from '../../lib/utils'

export const posterUrl = (clip: string) => `/exercise-3d/posters/${clip}.webp`

interface ExerciseStageProps {
  model: Exercise3d
  /** Girar con el dedo. Sin ella, la escena no captura gestos. */
  interactive?: boolean
  paused?: boolean
  speed?: number
  /** 0 = todos; 1 = el primer músculo de `model.muscles`… */
  muscle?: number
  /** Índice en `model.mistakes`, o `null` para la vista completa. */
  mistake?: number | null
  /** Con un error elegido: enseñar el error (`true`) o la forma correcta en ese mismo sitio. */
  wrong?: boolean
  className?: string
}

/**
 * El ejercicio en 3D. Pinta la imagen fija al instante y la cambia por la animación cuando está lista;
 * si no hay WebGL o falla la descarga, se queda la imagen.
 */
export default function ExerciseStage({
  model, interactive = false, paused = false, speed = 1, muscle = 0, mistake = null, wrong = true, className,
}: ExerciseStageProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [player, setPlayer] = useState<ExercisePlayer | null>(null)
  const [ready, setReady] = useState<string | null>(null)
  const { clip, muscles, mistakes } = model

  useEffect(() => {
    let alive = true
    let created: ExercisePlayer | null = null
    // three.js pesa: solo se descarga cuando hay un ejercicio que enseñar.
    import('../../lib/exercise3d/player')
      .then(({ ExercisePlayer }) => {
        if (!alive || !canvasRef.current) return
        created = new ExercisePlayer(canvasRef.current, { data: '/exercise-3d', interactive })
        setPlayer(created)
      })
      .catch(() => {})
    return () => {
      alive = false
      created?.dispose()
      setPlayer(null)
      setReady(null)
    }
  }, [interactive])

  useEffect(() => {
    if (!player) return
    let alive = true
    player.load(clip, 'male', muscles.map(([, share]) => share))
      .then(ok => { if (ok && alive) setReady(clip) })
      .catch(() => {})
    return () => { alive = false }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `muscles` sale siempre del mismo clip
  }, [player, clip])

  const isReady = ready === clip

  useEffect(() => {
    if (!player || !isReady) return
    if (paused) player.pause()
    else player.play()
  }, [player, isReady, paused])
  useEffect(() => { if (player) player.speed = speed }, [player, speed])
  useEffect(() => { if (player && isReady) player.select(muscle) }, [player, isReady, muscle])
  useEffect(() => {
    if (!player || !isReady) return
    const chosen = mistake === null ? undefined : mistakes[mistake]
    player.compare(chosen ? { id: chosen.id, region: chosen.region } : null, wrong)
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `mistakes` sale siempre del mismo clip
  }, [player, isReady, mistake, wrong])

  return (
    <div className={cn('relative overflow-hidden', className)}>
      <img
        src={posterUrl(clip)}
        alt=""
        className={cn('absolute inset-0 size-full object-contain transition-opacity duration-300', isReady && 'opacity-0')}
      />
      <canvas
        ref={canvasRef}
        aria-hidden
        className={cn(
          'absolute inset-0 size-full transition-opacity duration-300',
          isReady ? 'opacity-100' : 'opacity-0',
          interactive ? 'cursor-grab active:cursor-grabbing' : 'pointer-events-none',
        )}
      />
    </div>
  )
}
