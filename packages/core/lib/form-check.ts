import { analyzePushups, pushupFrameQuality, type HipLine } from './pushup-form'
import { analyzeSquats, squatFrameQuality } from './squat-form'
import { analyzePlank, plankFrameQuality } from './plank-form'
import type { Landmark, PoseFrame } from './pose-math'

/** Standard-geometry push-ups only: pike, archer, knee and one-arm variants need their own rules. */
const PUSHUP_IDS: ReadonlySet<string> = new Set(['pushup_std', 'wide_pushup', 'diamond_pushup'])
/** Bodyweight squats facing the camera side-on. Single-leg, jump and loaded variants need their own rules. */
const SQUAT_IDS: ReadonlySet<string> = new Set(['squat', 'bodyweight_squat', 'squat_pause'])
/** Front plank on the forearms or hands. Side planks, hollow holds and dynamic variants need their own rules. */
const PLANK_IDS: ReadonlySet<string> = new Set(['plank'])

export type FormCheckKind = 'pushup' | 'squat' | 'plank'

export function formCheckKind(exerciseId: string | null | undefined): FormCheckKind | null {
  if (!exerciseId) return null
  if (PUSHUP_IDS.has(exerciseId)) return 'pushup'
  if (SQUAT_IDS.has(exerciseId)) return 'squat'
  if (PLANK_IDS.has(exerciseId)) return 'plank'
  return null
}

export type FormWarning = 'low_visibility' | 'not_side_view' | 'no_reps' | 'no_hold'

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

/** Plank result: time held with the hips inside the tolerance. Only present for the plank kind. */
export interface FormHold {
  longestS: number
  heldS: number
  /** time in the plank position, inside the tolerance or not */
  plankS: number
  sagShare: number
  pikeShare: number
  holds: { startT: number; endT: number; durationS: number; hipLine: HipLine }[]
  /** middle of the longest hold, a fair frame to show */
  keyT: number | null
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
  hold?: FormHold
}

const DEPTH_ANGLE: Record<FormCheckKind, number> = { pushup: 100, squat: 100, plank: 0 }

export function analyzeForm(kind: FormCheckKind, frames: PoseFrame[], opts: { aspect?: number } = {}): FormCheckResult {
  const depthAngle = DEPTH_ANGLE[kind]
  if (kind === 'plank') {
    const a = analyzePlank(frames, opts)
    return {
      kind,
      reps: [],
      count: 0,
      fullDepthCount: 0,
      validFrames: a.validFrames,
      totalFrames: a.totalFrames,
      warnings: a.warnings,
      reliable: a.reliable,
      series: a.series.map(p => ({ t: p.t, angle: p.offset })),
      depthAngle,
      hold: {
        longestS: a.longestHoldS,
        heldS: a.heldS,
        plankS: a.plankS,
        sagShare: a.sagShare,
        pikeShare: a.pikeShare,
        holds: a.holds.map(h => ({
          startT: h.startT, endT: h.endT, durationS: h.durationS,
          hipLine: h.hipOffset > 0.1 ? 'sag' : h.hipOffset < -0.1 ? 'pike' : 'ok',
        })),
        keyT: a.keyT,
      },
    }
  }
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
  if (kind === 'squat') return squatFrameQuality(landmarks, opts)
  if (kind === 'plank') return plankFrameQuality(landmarks, opts)
  return pushupFrameQuality(landmarks, opts)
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
