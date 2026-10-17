import { analyzePushups, pushupFrameQuality, type HipLine } from './pushup-form'
import { analyzeSquats, squatFrameQuality } from './squat-form'
import type { Landmark, PoseFrame } from './pose-math'

/** Standard-geometry push-ups only: pike, archer, knee and one-arm variants need their own rules. */
const PUSHUP_IDS: ReadonlySet<string> = new Set(['pushup_std', 'wide_pushup', 'diamond_pushup'])
/** Bodyweight squats facing the camera side-on. Single-leg, jump and loaded variants need their own rules. */
const SQUAT_IDS: ReadonlySet<string> = new Set(['squat', 'bodyweight_squat', 'squat_pause'])

export type FormCheckKind = 'pushup' | 'squat'

export function formCheckKind(exerciseId: string | null | undefined): FormCheckKind | null {
  if (!exerciseId) return null
  if (PUSHUP_IDS.has(exerciseId)) return 'pushup'
  if (SQUAT_IDS.has(exerciseId)) return 'squat'
  return null
}

export type FormWarning = 'low_visibility' | 'not_side_view' | 'no_reps'

/** One rep in the exercise-independent shape the UI renders. `minAngle` is the elbow (push-up) or knee (squat). */
export interface FormRep {
  index: number
  startT: number
  endT: number
  bottomT: number
  minAngle: number
  depth: 'full' | 'partial'
  durationS: number
  /** push-ups only */
  hipLine?: HipLine
}

export interface FormCheckResult {
  kind: FormCheckKind
  reps: FormRep[]
  count: number
  fullDepthCount: number
  validFrames: number
  totalFrames: number
  warnings: FormWarning[]
  reliable: boolean
  series: { t: number; angle: number }[]
  /** angle drawn as the depth line on the chart */
  depthAngle: number
}

const DEPTH_ANGLE: Record<FormCheckKind, number> = { pushup: 100, squat: 100 }

export function analyzeForm(kind: FormCheckKind, frames: PoseFrame[], opts: { aspect?: number } = {}): FormCheckResult {
  const depthAngle = DEPTH_ANGLE[kind]
  if (kind === 'squat') {
    const a = analyzeSquats(frames, opts)
    return {
      kind,
      reps: a.reps.map(r => ({
        index: r.index, startT: r.startT, endT: r.endT, bottomT: r.bottomT,
        minAngle: r.minKneeAngle, depth: r.depth, durationS: r.durationS,
      })),
      count: a.count,
      fullDepthCount: a.fullDepthCount,
      validFrames: a.validFrames,
      totalFrames: a.totalFrames,
      warnings: a.warnings,
      reliable: a.reliable,
      series: a.series.map(p => ({ t: p.t, angle: p.knee })),
      depthAngle,
    }
  }
  const a = analyzePushups(frames, opts)
  return {
    kind,
    reps: a.reps.map(r => ({
      index: r.index, startT: r.startT, endT: r.endT, bottomT: r.bottomT,
      minAngle: r.minElbowAngle, depth: r.depth, durationS: r.durationS, hipLine: r.hipLine,
    })),
    count: a.count,
    fullDepthCount: a.fullDepthCount,
    validFrames: a.validFrames,
    totalFrames: a.totalFrames,
    warnings: a.warnings,
    reliable: a.reliable,
    series: a.series.map(p => ({ t: p.t, angle: p.elbow })),
    depthAngle,
  }
}

/** How trustworthy one frame is for this exercise (0 = unusable). Used to pick the image rotation. */
export function formFrameQuality(kind: FormCheckKind, landmarks: Landmark[], opts: { aspect?: number } = {}): number {
  return kind === 'squat' ? squatFrameQuality(landmarks, opts) : pushupFrameQuality(landmarks, opts)
}

/** Seconds of video that actually contain the set: first rep start to last rep end, padded. Null when there are no reps. */
export function activeWindow(reps: Pick<FormRep, 'startT' | 'endT'>[], padS = 1): { from: number; to: number } | null {
  if (reps.length === 0) return null
  return { from: Math.max(0, reps[0].startT - padS), to: reps[reps.length - 1].endT + padS }
}

/** The rep whose depth is the median of the set: a fair frame to show, neither the best nor the worst. */
export function representativeRep<T extends Pick<FormRep, 'minAngle'>>(reps: T[]): T | null {
  if (reps.length === 0) return null
  return [...reps].sort((a, b) => a.minAngle - b.minAngle)[reps.length >> 1]
}
