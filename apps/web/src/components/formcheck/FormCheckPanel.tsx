import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Button } from '../ui/button'
import type { Landmark, PoseFrame } from '@calistenia/core/lib/pose-math'
import {
  activeWindow,
  analyzeForm,
  formFrameQuality,
  representativeRep,
  type FormCheckKind,
  type FormCheckResult,
  type FormWarning,
} from '@calistenia/core/lib/form-check'

// Todo el análisis corre en el navegador; el vídeo no se sube a ningún sitio.

const SAMPLE_FPS = 15
const MAX_SECONDS = 60
const PROBE_FRAMES = 9
const MAX_DETECT_SIDE = 720
// Todo se sirve desde nuestro origen: el WASM lo emite mediapipe-assets.mjs (vite.config.js) y el
// modelo está en public/mediapipe/. Si se actualiza @mediapipe/tasks-vision hay que revisar el modelo.
const WASM_URL = '/mediapipe/wasm'
const MODEL_URL = '/mediapipe/pose_landmarker_full.task'

// pares de landmarks BlazePose para dibujar el esqueleto
const BONES: Record<FormCheckKind, [number, number][]> = {
  pushup: [[11, 13], [13, 15], [11, 23], [23, 27], [12, 14], [14, 16], [12, 24], [24, 28]],
  squat: [[11, 23], [23, 25], [25, 27], [12, 24], [24, 26], [26, 28]],
  plank: [[11, 23], [23, 27], [12, 24], [24, 28]],
}

/** Giro en grados horario aplicado a la imagen antes de detectar. BlazePose se entrenó con personas de pie. */
type Rotation = 0 | 90 | -90
const ROTATIONS: Rotation[] = [0, 90, -90]

type PoseLandmarkerType = import('@mediapipe/tasks-vision').PoseLandmarker

async function createLandmarker(): Promise<PoseLandmarkerType> {
  const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision')
  const fileset = await FilesetResolver.forVisionTasks(WASM_URL)
  const make = (delegate: 'GPU' | 'CPU') =>
    PoseLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: MODEL_URL, delegate },
      // cada fotograma se busca con seek, así que no hay continuidad que seguir
      runningMode: 'IMAGE',
      numPoses: 1,
    })
  try {
    return await make('GPU')
  } catch {
    return await make('CPU')
  }
}

function seekTo(video: HTMLVideoElement, time: number): Promise<void> {
  return new Promise(resolve => {
    const done = () => {
      video.removeEventListener('seeked', done)
      resolve()
    }
    video.addEventListener('seeked', done)
    video.currentTime = time
  })
}

/** Pinta el fotograma actual en `canvas`, girado `rot` grados en sentido horario. */
function drawRotated(video: HTMLVideoElement, canvas: HTMLCanvasElement, rot: Rotation) {
  const scale = Math.min(1, MAX_DETECT_SIDE / Math.max(video.videoWidth, video.videoHeight))
  const w = Math.round(video.videoWidth * scale)
  const h = Math.round(video.videoHeight * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  if (rot === 0) {
    canvas.width = w
    canvas.height = h
    ctx.drawImage(video, 0, 0, w, h)
    return
  }
  canvas.width = h
  canvas.height = w
  ctx.save()
  ctx.translate(h / 2, w / 2)
  ctx.rotate((rot * Math.PI) / 180)
  ctx.drawImage(video, -w / 2, -h / 2, w, h)
  ctx.restore()
}

/** Landmark normalizado en la imagen girada → mismo punto en la imagen original. */
function unrotate(p: Landmark, rot: Rotation): Landmark {
  if (rot === 90) return { x: p.y, y: 1 - p.x, visibility: p.visibility }
  if (rot === -90) return { x: 1 - p.y, y: p.x, visibility: p.visibility }
  return p
}

function drawSkeleton(ctx: CanvasRenderingContext2D, kind: FormCheckKind, lm: Landmark[], w: number, h: number) {
  ctx.strokeStyle = '#a3e635'
  ctx.lineWidth = Math.max(2, w / 300)
  for (const [a, b] of BONES[kind]) {
    ctx.beginPath()
    ctx.moveTo(lm[a].x * w, lm[a].y * h)
    ctx.lineTo(lm[b].x * w, lm[b].y * h)
    ctx.stroke()
  }
}

function AngleChart({ analysis }: { analysis: FormCheckResult }) {
  const { t } = useTranslation()
  const win = activeWindow(analysis.reps)
  // se recorta lo que no es serie: colocación del móvil y recogida
  const series = win ? analysis.series.filter(p => p.t >= win.from && p.t <= win.to) : analysis.series
  if (series.length < 2) return null
  const w = 600
  const h = 140
  const t0 = series[0].t
  const t1 = series[series.length - 1].t
  const x = (time: number) => ((time - t0) / Math.max(t1 - t0, 0.001)) * w
  const y = (deg: number) => h - (deg / 180) * h
  const path = series.map((p, i) => `${i === 0 ? 'M' : 'L'}${x(p.t).toFixed(1)},${y(p.angle).toFixed(1)}`).join(' ')
  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="w-full h-36 rounded-md border border-border bg-card" role="img" aria-label={analysis.kind === 'squat' ? t('formCheck.chartAria.squat') : t('formCheck.chartAria.pushup')}>
      <line x1="0" x2={w} y1={y(analysis.depthAngle)} y2={y(analysis.depthAngle)} stroke="currentColor" strokeDasharray="4 4" className="text-muted-foreground/50" />
      <text x="4" y={y(analysis.depthAngle) - 3} className="fill-muted-foreground" fontSize="10">{t('formCheck.chartDepth')}</text>
      {analysis.reps.map(r => (
        <rect key={r.index} x={x(r.startT)} y={0} width={Math.max(x(r.endT) - x(r.startT), 1)} height={h}
          className={r.depth === 'full' ? 'fill-emerald-500/10' : 'fill-amber-500/15'} />
      ))}
      <path d={path} fill="none" stroke="currentColor" strokeWidth="2" className="text-foreground" />
    </svg>
  )
}

interface FormCheckPanelProps {
  kind: FormCheckKind
  /** Con esto aparece el botón «Usar N repeticiones»: el llamante decide qué hacer con el número. */
  onUseReps?: (count: number) => void
}

export default function FormCheckPanel({ kind, onUseReps }: FormCheckPanelProps) {
  const { t } = useTranslation()
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const workRef = useRef<HTMLCanvasElement | null>(null)
  const landmarkerRef = useRef<PoseLandmarkerType | null>(null)
  const [src, setSrc] = useState<string | null>(null)
  const [status, setStatus] = useState<'idle' | 'loading' | 'probing' | 'running' | 'done' | 'error'>('idle')
  const [progress, setProgress] = useState(0)
  const [analysis, setAnalysis] = useState<FormCheckResult | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => () => { if (src) URL.revokeObjectURL(src) }, [src])
  useEffect(() => () => { landmarkerRef.current?.close() }, [])

  const onFile = useCallback((file: File | undefined) => {
    if (!file) return
    setSrc(prev => {
      if (prev) URL.revokeObjectURL(prev)
      return URL.createObjectURL(file)
    })
    setAnalysis(null)
    setError(null)
    setStatus('idle')
    setProgress(0)
  }, [])

  const run = useCallback(async () => {
    const video = videoRef.current
    const canvas = canvasRef.current
    if (!video || !canvas || !src) return
    setError(null)
    setAnalysis(null)
    try {
      setStatus('loading')
      landmarkerRef.current ??= await createLandmarker()
      const landmarker = landmarkerRef.current
      if (video.readyState < 1) await new Promise(r => video.addEventListener('loadedmetadata', r, { once: true }))
      video.pause()

      const vw = video.videoWidth
      const vh = video.videoHeight
      const aspect = vw / vh
      const duration = Math.min(video.duration, MAX_SECONDS)
      const work = (workRef.current ??= document.createElement('canvas'))
      const ctx = canvas.getContext('2d')
      const scale = Math.min(1, MAX_DETECT_SIDE / Math.max(vw, vh))
      canvas.width = Math.round(vw * scale)
      canvas.height = Math.round(vh * scale)

      const detect = (rot: Rotation): Landmark[] | null => {
        drawRotated(video, work, rot)
        const lm = landmarker.detect(work).landmarks[0]
        return lm ? lm.map(p => unrotate({ x: p.x, y: p.y, visibility: p.visibility }, rot)) : null
      }

      // 1) Sondeo: probar cada giro en unos pocos fotogramas y quedarse con el que da un cuerpo horizontal y visible
      setStatus('probing')
      const scores: Record<number, number> = { 0: 0, 90: 0, [-90]: 0 }
      const probeFrames: PoseFrame[] = []
      for (let i = 0; i < PROBE_FRAMES; i++) {
        const time = duration * (0.1 + (0.8 * i) / (PROBE_FRAMES - 1))
        await seekTo(video, time)
        for (const rot of ROTATIONS) {
          const lm = detect(rot)
          if (!lm) continue
          scores[rot] += formFrameQuality(kind, lm, { aspect })
          if (rot === 0) probeFrames.push({ t: time, landmarks: lm })
        }
        setProgress((i + 1) / PROBE_FRAMES / 4)
      }
      const best = ROTATIONS.reduce((a, b) => (scores[b] > scores[a] ? b : a), 0 as Rotation)

      // Ningún giro da un cuerpo utilizable: el fallo está en el vídeo. Se informa sin analizar todos los fotogramas.
      if (scores[best] === 0) {
        setProgress(1)
        setAnalysis(analyzeForm(kind, probeFrames, { aspect }))
        setStatus('done')
        return
      }

      // 2) Análisis completo con el giro elegido
      setStatus('running')
      const total = Math.floor(duration * SAMPLE_FPS)
      const frames: PoseFrame[] = []
      for (let i = 0; i < total; i++) {
        const time = i / SAMPLE_FPS
        await seekTo(video, time)
        const lm = detect(best)
        if (lm) frames.push({ t: time, landmarks: lm })
        if (i % 5 === 0) setProgress(0.25 + (0.75 * (i + 1)) / total)
      }
      setProgress(1)
      const result = analyzeForm(kind, frames, { aspect })

      // 3) Fotograma representativo: el punto más bajo de una repetición de profundidad mediana, o el medio del tramo más largo de plancha
      const rep = result.reliable ? representativeRep(result.reps) : null
      const keyT = result.reliable ? (rep?.bottomT ?? result.hold?.keyT ?? null) : null
      if (keyT !== null && ctx) {
        await seekTo(video, keyT)
        const lm = detect(best)
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
        if (lm) drawSkeleton(ctx, kind, lm, canvas.width, canvas.height)
      }

      setAnalysis(result)
      setStatus('done')
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setStatus('error')
    }
  }, [src, kind])

  const busy = status === 'loading' || status === 'probing' || status === 'running'
  const label =
    status === 'loading' ? t('formCheck.loadingModel')
    : status === 'probing' ? t('formCheck.probing')
    : status === 'running' ? t('formCheck.analyzing', { percent: Math.round(progress * 100) })
    : t('formCheck.analyze')

  const warningText = (w: FormWarning): string =>
    w === 'low_visibility' ? t('formCheck.warn.lowVisibility')
    : w === 'not_side_view' ? (kind === 'squat' ? t('formCheck.warn.notSideView.squat') : kind === 'plank' ? t('formCheck.warn.notSideView.plank') : t('formCheck.warn.notSideView.pushup'))
    : w === 'no_hold' ? t('formCheck.warn.noHold')
    : t('formCheck.warn.noReps')

  const hipText = (line: 'ok' | 'sag' | 'pike'): string =>
    line === 'ok' ? t('formCheck.hips.ok') : line === 'sag' ? t('formCheck.hips.sag') : t('formCheck.hips.pike')

  const showKeyFrame = status === 'done' && !!analysis?.reliable && (analysis.count > 0 || analysis.hold?.keyT != null)

  return (
    <div className="space-y-4">
      <p className="text-sm text-muted-foreground">{t('formCheck.intro')}</p>

      <ul className="list-disc space-y-1 pl-5 text-sm text-muted-foreground">
        <li>{kind === 'squat' ? t('formCheck.tip1.squat') : kind === 'plank' ? t('formCheck.tip1.plank') : t('formCheck.tip1.pushup')}</li>
        <li>{t('formCheck.tip2')}</li>
        <li>{kind === 'squat' ? t('formCheck.tip3.squat') : kind === 'plank' ? t('formCheck.tip3.plank') : t('formCheck.tip3.pushup')}</li>
        <li>{t('formCheck.tip4')}</li>
      </ul>

      <input
        type="file"
        accept="video/*"
        disabled={busy}
        onChange={e => onFile(e.target.files?.[0])}
        className="block w-full text-sm file:mr-3 file:rounded-md file:border-0 file:bg-secondary file:px-3 file:py-2 file:text-sm"
        aria-label={kind === 'squat' ? t('formCheck.videoAria.squat') : kind === 'plank' ? t('formCheck.videoAria.plank') : t('formCheck.videoAria.pushup')}
      />

      <video ref={videoRef} src={src ?? undefined} muted playsInline preload="auto" className={src && !busy && status !== 'done' ? 'w-full rounded-md' : 'hidden'} />
      <canvas
        ref={canvasRef}
        role="img"
        aria-label={t('formCheck.keyFrameAlt')}
        className={showKeyFrame ? 'w-full rounded-md border border-border' : 'hidden'}
      />

      {src && <Button onClick={run} disabled={busy} className="w-full">{label}</Button>}

      {error && <p role="alert" className="text-sm text-destructive">{t('formCheck.error', { message: error })}</p>}

      {analysis && !analysis.reliable && (
        <section role="alert" className="space-y-2 rounded-md border border-amber-500/40 bg-amber-500/10 p-4 text-sm">
          <p className="font-medium">{t('formCheck.failTitle')}</p>
          {analysis.warnings.filter(w => w !== 'no_reps' && w !== 'no_hold').map(w => <p key={w}>{warningText(w)}</p>)}
          <p className="text-muted-foreground">{t('formCheck.failFrames', { valid: analysis.validFrames, total: analysis.totalFrames })}</p>
        </section>
      )}

      {analysis?.reliable && (
        <section className="space-y-3">
          <div className="grid grid-cols-3 gap-2 text-center">
            {analysis.hold ? (
              <>
                <div className="rounded-md border border-border p-3"><div className="text-2xl font-bold">{t('formCheck.seconds', { value: Math.round(analysis.hold.longestS) })}</div><div className="text-xs text-muted-foreground">{t('formCheck.stat.longestHold')}</div></div>
                <div className="rounded-md border border-border p-3"><div className="text-2xl font-bold">{t('formCheck.seconds', { value: Math.round(analysis.hold.heldS) })}</div><div className="text-xs text-muted-foreground">{t('formCheck.stat.heldTotal')}</div></div>
              </>
            ) : (
              <>
                <div className="rounded-md border border-border p-3"><div className="text-2xl font-bold">{analysis.count}</div><div className="text-xs text-muted-foreground">{t('formCheck.stat.reps')}</div></div>
                <div className="rounded-md border border-border p-3"><div className="text-2xl font-bold">{analysis.fullDepthCount}</div><div className="text-xs text-muted-foreground">{t('formCheck.stat.fullDepth')}</div></div>
              </>
            )}
            <div className="rounded-md border border-border p-3"><div className="text-2xl font-bold">{`${Math.round((analysis.validFrames / Math.max(analysis.totalFrames, 1)) * 100)}%`}</div><div className="text-xs text-muted-foreground">{t('formCheck.stat.usableFrames')}</div></div>
          </div>

          {analysis.warnings.map(w => (
            <p key={w} className="rounded-md border border-amber-500/40 bg-amber-500/10 p-3 text-sm">{warningText(w)}</p>
          ))}

          {analysis.hold ? (
            <>
              {analysis.hold.sagShare >= 0.2 && <p className="text-sm">{t('formCheck.hold.sagShare', { percent: Math.round(analysis.hold.sagShare * 100) })}</p>}
              {analysis.hold.pikeShare >= 0.2 && <p className="text-sm">{t('formCheck.hold.pikeShare', { percent: Math.round(analysis.hold.pikeShare * 100) })}</p>}
              {analysis.hold.holds.length > 0 && (
                <table className="w-full text-sm">
                  <thead className="text-left text-muted-foreground">
                    <tr>
                      <th className="py-1">{t('formCheck.table.rep')}</th>
                      <th>{t('formCheck.table.duration')}</th>
                      <th>{t('formCheck.table.hips')}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {analysis.hold.holds.map((h, i) => (
                      <tr key={h.startT} className="border-t border-border">
                        <td className="py-1">{i + 1}</td>
                        <td>{t('formCheck.seconds', { value: h.durationS })}</td>
                        <td>{hipText(h.hipLine)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          ) : (
            <AngleChart analysis={analysis} />
          )}

          {analysis.reps.length > 0 && (
            <table className="w-full text-sm">
              <thead className="text-left text-muted-foreground">
                <tr>
                  <th className="py-1">{t('formCheck.table.rep')}</th>
                  <th>{kind === 'squat' ? t('formCheck.table.knee') : t('formCheck.table.elbow')}</th>
                  <th>{t('formCheck.table.depth')}</th>
                  {kind === 'pushup' && <th>{t('formCheck.table.hips')}</th>}
                  <th>{t('formCheck.table.duration')}</th>
                </tr>
              </thead>
              <tbody>
                {analysis.reps.map(r => (
                  <tr key={r.index} className="border-t border-border">
                    <td className="py-1">{r.index}</td>
                    <td>{`${r.minAngle}°`}</td>
                    <td>{r.depth === 'full' ? t('formCheck.depth.full') : t('formCheck.depth.partial')}</td>
                    {kind === 'pushup' && <td>{hipText(r.hipLine ?? 'ok')}</td>}
                    <td>{t('formCheck.seconds', { value: r.durationS })}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {onUseReps && analysis.count > 0 && (
            <div className="space-y-1">
              <Button onClick={() => onUseReps(analysis.count)} className="w-full">{t('formCheck.useReps', { count: analysis.count })}</Button>
              <p className="text-xs text-muted-foreground">{t('formCheck.useRepsHint')}</p>
            </div>
          )}

          <p className="text-xs text-muted-foreground">{kind === 'squat' ? t('formCheck.disclaimer.squat') : kind === 'plank' ? t('formCheck.disclaimer.plank') : t('formCheck.disclaimer.pushup')}</p>
        </section>
      )}
    </div>
  )
}
