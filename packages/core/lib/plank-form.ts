/**
 * Plank hold timing from pose landmarks (MediaPipe BlazePose, 33 points).
 * Measures how long the hips stay near the shoulder-ankle line. Assumes a side-on camera
 * with the whole body in frame. Thresholds are starting values: not calibrated on real clips.
 */
import {
  landmarkUsable,
  meanVisibility,
  median,
  smoothSegments,
  type Landmark,
  type Point,
  type PoseFrame,
} from './pose-math'

export type PlankSide = 'left' | 'right'
export type PlankWarning = 'low_visibility' | 'not_side_view' | 'no_hold'

export interface PlankHold {
  startT: number
  endT: number
  durationS: number
  /** median hip offset from the shoulder-ankle line over the hold, fraction of that line's length (+ = hips low) */
  hipOffset: number
}

export interface PlankAnalysis {
  side: PlankSide
  holds: PlankHold[]
  /** longest unbroken stretch with the hips inside the tolerance */
  longestHoldS: number
  /** time inside the tolerance, summed over all holds */
  heldS: number
  /** time in the plank position (body horizontal), inside the tolerance or not */
  plankS: number
  /** share of the plank position with the hips beyond the tolerance, by direction */
  sagShare: number
  pikeShare: number
  validFrames: number
  totalFrames: number
  warnings: PlankWarning[]
  reliable: boolean
  /** middle of the longest hold, a fair frame to show */
  keyT: number | null
  series: { t: number; offset: number }[]
}

export interface PlankOptions {
  aspect?: number
  minVisibility?: number
  frameMargin?: number
  minHorizontalRatio?: number
  /** hip offset beyond this fraction of the shoulder-ankle length breaks the hold */
  hipTolerance?: number
  smoothingWindow?: number
  /** a hole in the valid frames longer than this ends the hold */
  maxFrameGapS?: number
  /** a stretch shorter than this is not counted as a hold */
  minHoldS?: number
}

const DEFAULTS: Required<PlankOptions> = {
  aspect: 1,
  minVisibility: 0.5,
  frameMargin: 0.02,
  minHorizontalRatio: 0.75,
  hipTolerance: 0.1,
  smoothingWindow: 5,
  maxFrameGapS: 0.5,
  minHoldS: 2,
}

// BlazePose indices: shoulder, hip, ankle
const SIDE_INDICES: Record<PlankSide, readonly [number, number, number]> = {
  left: [11, 23, 27],
  right: [12, 24, 28],
}

type FrameCheck = 'ok' | 'hidden' | 'not_horizontal'

function checkSide(landmarks: Landmark[], side: PlankSide, o: Required<PlankOptions>): FrameCheck {
  const pts = SIDE_INDICES[side].map(i => landmarks[i])
  for (const p of pts) if (!landmarkUsable(p, o.minVisibility, o.frameMargin)) return 'hidden'
  const dx = Math.abs(pts[2].x - pts[0].x) * o.aspect
  const line = Math.hypot(dx, pts[2].y - pts[0].y)
  if (line === 0) return 'hidden'
  return dx / line >= o.minHorizontalRatio ? 'ok' : 'not_horizontal'
}

/** Frame trust for a plank: mean visibility of the best side's chain, or 0 when hidden, cut off or not horizontal. */
export function plankFrameQuality(landmarks: Landmark[], options: PlankOptions = {}): number {
  const o = { ...DEFAULTS, ...options }
  let best = 0
  for (const side of ['left', 'right'] as const) {
    if (checkSide(landmarks, side, o) !== 'ok') continue
    const idx = SIDE_INDICES[side]
    best = Math.max(best, idx.reduce((sum, i) => sum + (landmarks[i].visibility ?? 1), 0) / idx.length)
  }
  return best
}

export function analyzePlank(frames: PoseFrame[], options: PlankOptions = {}): PlankAnalysis {
  const o = { ...DEFAULTS, ...options }
  const side: PlankSide = meanVisibility(frames, SIDE_INDICES.left) >= meanVisibility(frames, SIDE_INDICES.right) ? 'left' : 'right'
  const [iS, iH, iA] = SIDE_INDICES[side]

  const t: number[] = []
  const rawOffset: number[] = []
  let visibleFrames = 0
  let horizontalFrames = 0

  for (const f of frames) {
    const check = checkSide(f.landmarks, side, o)
    if (check === 'hidden') continue
    visibleFrames++
    if (check === 'not_horizontal') continue
    horizontalFrames++
    const [s, h, a] = [iS, iH, iA].map(i => ({ x: f.landmarks[i].x * o.aspect, y: f.landmarks[i].y })) as [Point, Point, Point]
    const line = Math.hypot(a.x - s.x, a.y - s.y)
    // hip height relative to the straight shoulder-ankle line; image y grows downward, so + = hips low
    const lineYAtHip = Math.abs(a.x - s.x) < 1e-9 ? s.y : s.y + ((h.x - s.x) / (a.x - s.x)) * (a.y - s.y)
    t.push(f.t)
    rawOffset.push((h.y - lineYAtHip) / line)
  }

  const offset = smoothSegments(t, rawOffset, o.smoothingWindow, o.maxFrameGapS)
  const series = t.map((ti, i) => ({ t: ti, offset: offset[i] }))

  // a hold is a run of consecutive in-tolerance frames with no gap in the video
  const holds: PlankHold[] = []
  let runStart = -1
  const close = (endIdx: number) => {
    if (runStart < 0) return
    const durationS = t[endIdx] - t[runStart]
    if (durationS >= o.minHoldS) {
      holds.push({
        startT: t[runStart],
        endT: t[endIdx],
        durationS: Number(durationS.toFixed(2)),
        hipOffset: Number(median(offset.slice(runStart, endIdx + 1)).toFixed(3)),
      })
    }
    runStart = -1
  }
  for (let i = 0; i < offset.length; i++) {
    if (runStart >= 0 && t[i] - t[i - 1] > o.maxFrameGapS) close(i - 1)
    if (Math.abs(offset[i]) <= o.hipTolerance) {
      if (runStart < 0) runStart = i
    } else {
      close(i - 1)
    }
  }
  close(offset.length - 1)

  // time spent in the plank position, by hip direction (frame durations; a gap is not counted)
  let plankS = 0
  let sagS = 0
  let pikeS = 0
  for (let i = 1; i < t.length; i++) {
    const dt = t[i] - t[i - 1]
    if (dt > o.maxFrameGapS) continue
    plankS += dt
    if (offset[i] > o.hipTolerance) sagS += dt
    else if (offset[i] < -o.hipTolerance) pikeS += dt
  }

  const longest = holds.reduce<PlankHold | null>((best, h) => (!best || h.durationS > best.durationS ? h : best), null)

  const warnings: PlankWarning[] = []
  if (frames.length === 0 || visibleFrames / frames.length < 0.6) warnings.push('low_visibility')
  if (visibleFrames > 0 && horizontalFrames / visibleFrames < 0.5) warnings.push('not_side_view')
  if (holds.length === 0) warnings.push('no_hold')

  return {
    side,
    holds,
    longestHoldS: longest?.durationS ?? 0,
    heldS: Number(holds.reduce((sum, h) => sum + h.durationS, 0).toFixed(2)),
    plankS: Number(plankS.toFixed(2)),
    sagShare: plankS > 0 ? Number((sagS / plankS).toFixed(2)) : 0,
    pikeShare: plankS > 0 ? Number((pikeS / plankS).toFixed(2)) : 0,
    validFrames: t.length,
    totalFrames: frames.length,
    warnings,
    reliable: !warnings.includes('low_visibility') && !warnings.includes('not_side_view'),
    keyT: longest ? (longest.startT + longest.endT) / 2 : null,
    series,
  }
}
