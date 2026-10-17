/**
 * Shared pieces of the camera form check: landmark types, angles, smoothing and the
 * angle-based rep state machine. Pure functions, no exercise-specific rules.
 */

export interface Landmark {
  x: number
  y: number
  visibility?: number
}

export interface PoseFrame {
  /** seconds from the start of the video */
  t: number
  /** 33 BlazePose landmarks, normalized image coordinates */
  landmarks: Landmark[]
}

export type Point = { x: number; y: number }

/** Angle at b formed by a-b-c, in degrees (0-180). */
export function angleDeg(a: Point, b: Point, c: Point): number {
  const v1x = a.x - b.x
  const v1y = a.y - b.y
  const v2x = c.x - b.x
  const v2y = c.y - b.y
  const mag = Math.hypot(v1x, v1y) * Math.hypot(v2x, v2y)
  if (mag === 0) return 0
  const cos = Math.max(-1, Math.min(1, (v1x * v2x + v1y * v2y) / mag))
  return (Math.acos(cos) * 180) / Math.PI
}

export function median(values: number[]): number {
  if (values.length === 0) return 0
  const s = [...values].sort((x, y) => x - y)
  const mid = s.length >> 1
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2
}

export function movingAverage(values: number[], window: number): number[] {
  const half = Math.floor(window / 2)
  return values.map((_, i) => {
    let sum = 0
    let n = 0
    for (let j = Math.max(0, i - half); j <= Math.min(values.length - 1, i + half); j++) {
      sum += values[j]
      n++
    }
    return sum / n
  })
}

/** Smooth each continuous stretch on its own so a hole in the video is not averaged across. */
export function smoothSegments(t: number[], values: number[], window: number, maxGapS: number): number[] {
  const starts: number[] = [0]
  for (let i = 1; i < t.length; i++) if (t[i] - t[i - 1] > maxGapS) starts.push(i)
  const out: number[] = []
  starts.forEach((start, k) => {
    const end = starts[k + 1] ?? t.length
    out.push(...movingAverage(values.slice(start, end), window))
  })
  return out
}

export interface RepThresholds {
  /** joint angle that counts as extended (start/end of a rep) */
  upAngle: number
  /** joint angle that starts a descent */
  downAngle: number
  /** a descent that never gets below this angle is noise, not a rep */
  maxRepAngle: number
  minRepDurationS: number
  maxRepDurationS: number
  /** a hole in the valid frames longer than this restarts rep tracking */
  maxFrameGapS: number
}

export interface RawRep {
  startIdx: number
  endIdx: number
  minIdx: number
  minAngle: number
}

/** Counts extended → flexed → extended cycles of a smoothed joint angle. */
export function detectReps(t: number[], angle: number[], o: RepThresholds): RawRep[] {
  const reps: RawRep[] = []
  let phase: 'unknown' | 'up' | 'down' = 'unknown'
  let startIdx = 0
  let minAngle = 180
  let minIdx = 0

  for (let i = 0; i < angle.length; i++) {
    if (i > 0 && t[i] - t[i - 1] > o.maxFrameGapS) {
      phase = 'unknown'
      minAngle = 180
    }
    const a = angle[i]
    if (a >= o.upAngle) {
      if (phase === 'down' && minAngle <= o.maxRepAngle) {
        const duration = t[i] - t[startIdx]
        if (duration >= o.minRepDurationS && duration <= o.maxRepDurationS) {
          reps.push({ startIdx, endIdx: i, minIdx, minAngle })
        }
      }
      phase = 'up'
      startIdx = i
      minAngle = 180
    } else if (phase === 'up' && a <= o.downAngle) {
      phase = 'down'
      minAngle = a
      minIdx = i
    } else if (phase === 'down' && a < minAngle) {
      minAngle = a
      minIdx = i
    }
  }
  return reps
}

/** Is the landmark present, visible enough and inside the image (with margin)? */
export function landmarkUsable(p: Landmark | undefined, minVisibility: number, frameMargin: number): p is Landmark {
  if (!p || (p.visibility ?? 1) < minVisibility) return false
  return p.x >= -frameMargin && p.x <= 1 + frameMargin && p.y >= -frameMargin && p.y <= 1 + frameMargin
}

/** Mean visibility of `indices` over all frames, to pick the better-seen side. */
export function meanVisibility(frames: PoseFrame[], indices: readonly number[]): number {
  let sum = 0
  let n = 0
  for (const f of frames) {
    for (const i of indices) {
      sum += f.landmarks[i]?.visibility ?? 0
      n++
    }
  }
  return n === 0 ? 0 : sum / n
}
