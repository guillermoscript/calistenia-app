/**
 * Squat rep counting and depth check from pose landmarks (MediaPipe BlazePose, 33 points).
 * Assumes a side-on camera at roughly hip height with the whole body in frame.
 * Thresholds are starting values: not calibrated on real clips yet.
 */
import {
  angleDeg,
  detectReps,
  landmarkUsable,
  meanVisibility,
  smoothSegments,
  type Landmark,
  type Point,
  type PoseFrame,
} from './pose-math'

export type SquatSide = 'left' | 'right'
export type SquatDepth = 'full' | 'partial'
export type SquatWarning = 'low_visibility' | 'not_side_view' | 'no_reps'

export interface SquatRep {
  index: number
  startT: number
  endT: number
  /** time of the lowest point of the rep */
  bottomT: number
  /** smallest smoothed knee angle in the rep, degrees */
  minKneeAngle: number
  depth: SquatDepth
  durationS: number
}

export interface SquatAnalysis {
  side: SquatSide
  reps: SquatRep[]
  count: number
  fullDepthCount: number
  validFrames: number
  totalFrames: number
  warnings: SquatWarning[]
  /** false when the video itself is the problem (body hidden, cut off or filmed from the front) */
  reliable: boolean
  /** smoothed knee angle per valid frame, for charting */
  series: { t: number; knee: number }[]
}

export interface SquatOptions {
  /** video width / height; x is scaled by it so angles are not distorted */
  aspect?: number
  minVisibility?: number
  frameMargin?: number
  /** |ankle-shoulder vertical| / length below this means the body is not roughly upright */
  minVerticalRatio?: number
  /** shoulder-to-shoulder distance / torso length above this means the camera sees the body from the front */
  maxShoulderWidthRatio?: number
  upAngle?: number
  downAngle?: number
  /** MediaPipe reads knee angles a few degrees low, so 100 leaves margin over the 90 a parallel squat has */
  fullDepthAngle?: number
  maxRepAngle?: number
  smoothingWindow?: number
  maxFrameGapS?: number
  minRepDurationS?: number
  maxRepDurationS?: number
}

const DEFAULTS: Required<SquatOptions> = {
  aspect: 1,
  minVisibility: 0.5,
  frameMargin: 0.02,
  minVerticalRatio: 0.75,
  maxShoulderWidthRatio: 0.6,
  upAngle: 160,
  downAngle: 140,
  fullDepthAngle: 100,
  maxRepAngle: 130,
  smoothingWindow: 5,
  maxFrameGapS: 0.5,
  minRepDurationS: 0.6,
  maxRepDurationS: 10,
}

// BlazePose indices: shoulder, hip, knee, ankle
const SIDE_INDICES: Record<SquatSide, readonly [number, number, number, number]> = {
  left: [11, 23, 25, 27],
  right: [12, 24, 26, 28],
}

type FrameCheck = 'ok' | 'hidden' | 'not_upright' | 'frontal'

function scaled(p: Landmark, aspect: number): Point {
  return { x: p.x * aspect, y: p.y }
}

function checkSide(landmarks: Landmark[], side: SquatSide, o: Required<SquatOptions>): FrameCheck {
  const pts = SIDE_INDICES[side].map(i => landmarks[i])
  for (const p of pts) if (!landmarkUsable(p, o.minVisibility, o.frameMargin)) return 'hidden'
  const s = scaled(pts[0], o.aspect)
  const a = scaled(pts[3], o.aspect)
  const line = Math.hypot(a.x - s.x, a.y - s.y)
  if (line === 0) return 'hidden'
  // at the bottom of a squat the torso leans, so judge by the shoulder-ankle line, which stays near vertical
  if (Math.abs(a.y - s.y) / line < o.minVerticalRatio) return 'not_upright'
  // from the front both shoulders are far apart; from the side they overlap
  const l = landmarks[11]
  const r = landmarks[12]
  if (landmarkUsable(l, o.minVisibility, o.frameMargin) && landmarkUsable(r, o.minVisibility, o.frameMargin)) {
    const hipMid = scaled(landmarks[SIDE_INDICES[side][1]], o.aspect)
    const torso = Math.hypot(s.x - hipMid.x, s.y - hipMid.y)
    const width = Math.hypot((l.x - r.x) * o.aspect, l.y - r.y)
    if (torso > 0 && width / torso > o.maxShoulderWidthRatio) return 'frontal'
  }
  return 'ok'
}

/** Frame trust for a squat: mean visibility of the best side's chain, or 0 when hidden, cut off, not upright or frontal. */
export function squatFrameQuality(landmarks: Landmark[], options: SquatOptions = {}): number {
  const o = { ...DEFAULTS, ...options }
  let best = 0
  for (const side of ['left', 'right'] as const) {
    if (checkSide(landmarks, side, o) !== 'ok') continue
    const idx = SIDE_INDICES[side]
    best = Math.max(best, idx.reduce((sum, i) => sum + (landmarks[i].visibility ?? 1), 0) / idx.length)
  }
  return best
}

export function analyzeSquats(frames: PoseFrame[], options: SquatOptions = {}): SquatAnalysis {
  const o = { ...DEFAULTS, ...options }
  const side: SquatSide = meanVisibility(frames, SIDE_INDICES.left) >= meanVisibility(frames, SIDE_INDICES.right) ? 'left' : 'right'
  const [, iH, iK, iA] = SIDE_INDICES[side]

  const t: number[] = []
  const rawKnee: number[] = []
  let visibleFrames = 0
  let sideOnFrames = 0

  for (const f of frames) {
    const check = checkSide(f.landmarks, side, o)
    if (check === 'hidden') continue
    visibleFrames++
    if (check !== 'ok') continue
    sideOnFrames++
    const [h, k, a] = [iH, iK, iA].map(i => scaled(f.landmarks[i], o.aspect)) as [Point, Point, Point]
    t.push(f.t)
    rawKnee.push(angleDeg(h, k, a))
  }

  const knee = smoothSegments(t, rawKnee, o.smoothingWindow, o.maxFrameGapS)
  const series = t.map((ti, i) => ({ t: ti, knee: knee[i] }))

  const reps: SquatRep[] = detectReps(t, knee, o).map((r, k) => ({
    index: k + 1,
    startT: t[r.startIdx],
    endT: t[r.endIdx],
    bottomT: t[r.minIdx],
    minKneeAngle: Math.round(r.minAngle),
    depth: r.minAngle <= o.fullDepthAngle ? 'full' : 'partial',
    durationS: Number((t[r.endIdx] - t[r.startIdx]).toFixed(2)),
  }))

  const warnings: SquatWarning[] = []
  if (frames.length === 0 || visibleFrames / frames.length < 0.6) warnings.push('low_visibility')
  if (visibleFrames > 0 && sideOnFrames / visibleFrames < 0.5) warnings.push('not_side_view')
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
