/**
 * La escena 3D sola, sin React ni la app: la abre la app nativa en un WebView
 * (`apps/mobile/src/components/exercise3d/ExerciseStage.tsx`). El modelo recalcula toda la malla en
 * cada fotograma, y eso necesita el JIT del navegador: Hermes no lo tiene.
 */
import type { Exercise3dStageEvent, Exercise3dStageState } from '@calistenia/core/lib/exercise3d'
import { ExercisePlayer } from '../lib/exercise3d/player'

declare global {
  interface Window {
    ReactNativeWebView?: { postMessage: (message: string) => void }
    setStage?: (state: Exercise3dStageState) => void
  }
}

const send = (event: Exercise3dStageEvent) => window.ReactNativeWebView?.postMessage(JSON.stringify(event))

let player: ExercisePlayer | null = null
let state: Exercise3dStageState | null = null
let shown: string | null = null
let loading: string | null = null

function apply() {
  if (!player || !state || shown !== state.clip) return
  player.speed = state.speed
  player.select(state.muscle)
  player.compare(state.mistake, state.wrong)
  if (state.paused) player.pause()
  else player.play()
}

window.setStage = next => {
  state = next
  const { clip } = next
  try {
    player ??= new ExercisePlayer(document.getElementById('stage') as HTMLCanvasElement, {
      data: '/exercise-3d',
      interactive: next.interactive,
    })
  } catch {
    send({ type: 'error', clip }) // sin WebGL
    return
  }
  if (shown === clip) return apply()
  if (loading === clip) return
  loading = clip
  player.load(clip, 'male', next.shares)
    .then(ok => {
      if (!ok || loading !== clip) return
      loading = null
      shown = clip
      apply()
      send({ type: 'ready', clip })
    })
    .catch(() => {
      if (loading !== clip) return // la canceló otro ejercicio
      loading = null
      send({ type: 'error', clip })
    })
}

send({ type: 'boot' })
