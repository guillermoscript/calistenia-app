/**
 * Push-up rep counting and form checks from pose landmarks (MediaPipe BlazePose, 33 points).
 * Pure functions: the caller extracts landmarks from video, this turns them into numbers.
 * Assumes a side-on camera with the whole body in frame.
 */

import {
  angleDeg,
  detectReps,
  landmarkUsable,
  meanVisibility,
  median,
  smoothSegments,
  type Landmark,
  type Point,
  type PoseFrame,
} from './pose-math'

export { angleDeg }
export type { Landmark, PoseFrame }

export type PushupSide = 'left' | 'right'
export type PushupDepth = 'full' | 'partial'
export type HipLine = 'ok' | 'sag' | 'pike'
export type PushupWarning = 'low_visibility' | 'not_side_view' | 'no_reps'

export interface PushupRep {
  index: number
  startT: number
  endT: number
  /** time of the lowest point of the rep */
  bottomT: number
  /** smallest smoothed elbow angle in the rep, degrees */
  minElbowAngle: number
  depth: PushupDepth
  /** median hip offset from the shoulder-ankle line, as a fraction of that line's length (+ = hips low) */
  hipOffset: number
  hipLine: HipLine
  durationS: number
}

export interface PushupAnalysis {
  side: PushupSide
  reps: PushupRep[]
  count: number
  fullDepthCount: number
  /** frames that passed every check and were used for the analysis */
  validFrames: number
  totalFrames: number
  warnings: PushupWarning[]
  /** false when the video itself is the problem (body hidden, cut off or not horizontal): the numbers should not be shown */
  reliable: boolean
  /** smoothed elbow angle per valid frame, for charting */
  series: { t: number; elbow: number }[]
}

export interface PushupOptions {
  /** video width / height; x is scaled by it so angles are not distorted */
  aspect?: number
  /** frames whose key landmarks fall below this visibility are skipped */
  minVisibility?: number
  /** landmarks this far outside the image (normalized units) count as cut off */
  frameMargin?: number
  /** |shoulder→ankle horizontal| / length below this means the body is not lying roughly horizontal */
  minHorizontalRatio?: number
  /** elbow angle that counts as arms extended */
  upAngle?: number
  /** elbow angle that starts a descent */
  downAngle?: number
  /** a rep with a smaller minimum angle than this is full depth. MediaPipe reads elbow/knee angles a few degrees low, so keep a margin */
  fullDepthAngle?: number
  /** a descent that never gets below this angle is treated as noise, not a rep */
  maxRepAngle?: number
  /** hip offset beyond this fraction of the shoulder-ankle length is flagged */
  hipTolerance?: number
  smoothingWindow?: number
  /** a hole in the valid frames longer than this restarts rep tracking */
  maxFrameGapS?: number
  minRepDurationS?: number
  maxRepDurationS?: number
}

const DEFAULTS: Required<PushupOptions> = {
  aspect: 1,
  minVisibility: 0.5,
  frameMargin: 0.02,
  minHorizontalRatio: 0.75,
  upAngle: 155,
  downAngle: 140,
  fullDepthAngle: 100,
  maxRepAngle: 125,
  hipTolerance: 0.1,
  smoothingWindow: 5,
  maxFrameGapS: 0.5,
  minRepDurationS: 0.5,
  maxRepDurationS: 10,
}

// BlazePose indices: shoulder, elbow, wrist, hip, ankle
const SIDE_INDICES: Record<PushupSide, readonly [number, number, number, number, number]> = {
  left: [11, 13, 15, 23, 27],
  right: [12, 14, 16, 24, 28],
}

type FrameCheck = 'ok' | 'hidden' | 'not_horizontal'

/** Is the side's chain (shoulder…ankle) visible, inside the image and lying roughly horizontal? */
function checkSide(landmarks: Landmark[], side: PushupSide, o: Required<PushupOptions>): FrameCheck {
  const pts = SIDE_INDICES[side].map(i => landmarks[i])
  for (const p of pts) if (!landmarkUsable(p, o.minVisibility, o.frameMargin)) return 'hidden'
  const s = pts[0]
  const a = pts[4]
  const dx = Math.abs(a.x - s.x) * o.aspect
  const line = Math.hypot(dx, a.y - s.y)
  if (line === 0) return 'hidden'
  return dx / line >= o.minHorizontalRatio ? 'ok' : 'not_horizontal'
}

/**
 * How trustworthy one frame is for a push-up: mean visibility of the best side's chain,
 * or 0 when it is hidden, cut off by the image edge or not horizontal.
 * Used to pick the right image rotation before analysing the whole video.
 */
export function pushupFrameQuality(landmarks: Landmark[], options: PushupOptions = {}): number {
  const o = { ...DEFAULTS, ...options }
  let best = 0
  for (const side of ['left', 'right'] as const) {
    if (checkSide(landmarks, side, o) !== 'ok') continue
    const idx = SIDE_INDICES[side]
    const q = idx.reduce((sum, i) => sum + (landmarks[i].visibility ?? 1), 0) / idx.length
    best = Math.max(best, q)
  }
  return best
}

export function analyzePushups(frames: PoseFrame[], options: PushupOptions = {}): PushupAnalysis {
  const o = { ...DEFAULTS, ...options }
  const side: PushupSide = meanVisibility(frames, SIDE_INDICES.left) >= meanVisibility(frames, SIDE_INDICES.right) ? 'left' : 'right'
  const [iS, iE, iW, iH, iA] = SIDE_INDICES[side]

  const t: number[] = []
  const rawElbow: number[] = []
  const hipOffsets: number[] = []
  let visibleFrames = 0
  let horizontalFrames = 0

  for (const f of frames) {
    const check = checkSide(f.landmarks, side, o)
    if (check === 'hidden') continue
    visibleFrames++
    if (check === 'not_horizontal') continue
    horizontalFrames++

    const [s, e, w, h, a] = [iS, iE, iW, iH, iA].map(i => ({ x: f.landmarks[i].x * o.aspect, y: f.landmarks[i].y })) as [Point, Point, Point, Point, Point]
    const line = Math.hypot(a.x - s.x, a.y - s.y)

    // hip height relative to the straight shoulder-ankle line; image y grows downward, so + = hips low
    const lineYAtHip = Math.abs(a.x - s.x) < 1e-9 ? s.y : s.y + ((h.x - s.x) / (a.x - s.x)) * (a.y - s.y)

    t.push(f.t)
    rawElbow.push(angleDeg(s, e, w))
    hipOffsets.push((h.y - lineYAtHip) / line)
  }

  const elbow = smoothSegments(t, rawElbow, o.smoothingWindow, o.maxFrameGapS)
  const series = t.map((ti, i) => ({ t: ti, elbow: elbow[i] }))

  const reps: PushupRep[] = detectReps(t, elbow, o).map((r, k) => {
    const offset = median(hipOffsets.slice(r.startIdx, r.endIdx + 1))
    return {
      index: k + 1,
      startT: t[r.startIdx],
      endT: t[r.endIdx],
      bottomT: t[r.minIdx],
      minElbowAngle: Math.round(r.minAngle),
      depth: r.minAngle <= o.fullDepthAngle ? 'full' : 'partial',
      hipOffset: Number(offset.toFixed(3)),
      hipLine: offset > o.hipTolerance ? 'sag' : offset < -o.hipTolerance ? 'pike' : 'ok',
      durationS: Number((t[r.endIdx] - t[r.startIdx]).toFixed(2)),
    }
  })

  const warnings: PushupWarning[] = []
  if (frames.length === 0 || visibleFrames / frames.length < 0.6) warnings.push('low_visibility')
  if (visibleFrames > 0 && horizontalFrames / visibleFrames < 0.5) warnings.push('not_side_view')
  if (reps.length === 0) warnings.push('no_reps')

  return {
    side,
    reps,
    count: reps.length,
    fullDepthCount: reps.filter(r => r.depth === 'full').length,
    validFrames: t.length,
    totalFrames: frames.length,
    warnings,
    reliable: !warnings.includes('low_visibility') && !warnings.includes('not_side_view'),
    series,
  }
}
