import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Image } from 'expo-image'
import { WebView, type WebViewMessageEvent } from 'react-native-webview'
import {
  EXERCISE_3D_EMBED_PATH, parseStageEvent, type Exercise3d, type Exercise3dStageState,
} from '@calistenia/core/lib/exercise3d'
import { cn } from '@/lib/utils'

/** En producción la web y PocketBase comparten origen; en local son dos puertos. */
const WEB_URL = (process.env.EXPO_PUBLIC_WEB_URL || process.env.EXPO_PUBLIC_PB_URL || 'https://gym.guille.tech').replace(/\/$/, '')
const EMBED_URL = `${WEB_URL}${EXERCISE_3D_EMBED_PATH}`

interface ExerciseStageProps {
  model: Exercise3d
  /** Girar con el dedo. Sin ella, la escena no captura gestos. Fija al montar. */
  interactive?: boolean
  paused?: boolean
  speed?: number
  /** 0 = todos; 1 = el primer músculo de `model.muscles`… */
  muscle?: number
  /** Índice en `model.mistakes`, o `null` para la vista completa. */
  mistake?: number | null
  /** Con un error elegido: enseñar el error (`true`) o la forma correcta. */
  wrong?: boolean
  className?: string
}

/**
 * El ejercicio en 3D. Pinta la imagen fija al instante y la cambia por la animación cuando está lista;
 * sin conexión o sin WebGL se queda la imagen.
 *
 * Va en un WebView con el reproductor de la web (`apps/web/src/embed/exercise-3d.ts`): deforma toda la
 * malla en JS en cada fotograma y Hermes, sin JIT, no está hecho para eso.
 */
export default function ExerciseStage({
  model, interactive = false, paused = false, speed = 1, muscle = 0, mistake = null, wrong = true, className,
}: ExerciseStageProps) {
  const web = useRef<WebView>(null)
  const [booted, setBooted] = useState(false)
  const [ready, setReady] = useState<string | null>(null)
  const [broken, setBroken] = useState(false)
  const { clip } = model

  const message = useMemo(() => {
    const chosen = mistake === null ? undefined : model.mistakes[mistake]
    const state: Exercise3dStageState = {
      clip,
      shares: model.muscles.map(([, share]) => share),
      interactive,
      paused,
      speed,
      muscle,
      mistake: chosen ? { id: chosen.id, region: chosen.region } : null,
      wrong,
    }
    return `window.setStage && window.setStage(${JSON.stringify(state)}); true;`
  }, [model, clip, interactive, paused, speed, muscle, mistake, wrong])

  useEffect(() => {
    if (booted) web.current?.injectJavaScript(message)
  }, [booted, message])

  const onMessage = useCallback((event: WebViewMessageEvent) => {
    const data = parseStageEvent(event.nativeEvent.data)
    if (data?.type === 'boot') setBooted(true)
    else if (data?.type === 'ready') setReady(data.clip)
  }, [])
  const giveUp = useCallback(() => setBroken(true), [])

  const isReady = !broken && ready === clip

  return (
    <View className={cn('overflow-hidden', className)}>
      {!isReady && (
        <Image
          source={{ uri: `${WEB_URL}/exercise-3d/posters/${clip}.webp` }}
          style={StyleSheet.absoluteFill}
          contentFit="contain"
          cachePolicy="memory-disk"
        />
      )}
      {!broken && (
        <View
          style={[StyleSheet.absoluteFill, { opacity: isReady ? 1 : 0 }]}
          pointerEvents={interactive ? 'auto' : 'none'}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <WebView
            ref={web}
            source={{ uri: EMBED_URL }}
            style={{ flex: 1, backgroundColor: 'transparent' }}
            onMessage={onMessage}
            onError={giveUp}
            onHttpError={giveUp}
            onRenderProcessGone={giveUp}
            onContentProcessDidTerminate={giveUp}
            // Solo la escena: nada de navegar a otro sitio desde aquí.
            onShouldStartLoadWithRequest={request => request.url.startsWith(EMBED_URL)}
            scrollEnabled={false}
            overScrollMode="never"
            setSupportMultipleWindows={false}
            textZoom={100}
          />
        </View>
      )}
    </View>
  )
}
