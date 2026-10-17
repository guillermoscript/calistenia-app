import type { PushupRep } from './pushup-form'

/** Exercises the camera form check understands. Standard-geometry push-ups only: pike, archer, knee and one-arm variants need their own rules. */
const PUSHUP_IDS: ReadonlySet<string> = new Set(['pushup_std', 'wide_pushup', 'diamond_pushup'])

export type FormCheckKind = 'pushup'

export function formCheckKind(exerciseId: string | null | undefined): FormCheckKind | null {
  if (exerciseId && PUSHUP_IDS.has(exerciseId)) return 'pushup'
  return null
}

/** Seconds of video that actually contain the set: first rep start to last rep end, padded. Null when there are no reps. */
export function activeWindow(reps: Pick<PushupRep, 'startT' | 'endT'>[], padS = 1): { from: number; to: number } | null {
  if (reps.length === 0) return null
  return { from: Math.max(0, reps[0].startT - padS), to: reps[reps.length - 1].endT + padS }
}

/** The rep whose depth is the median of the set: a fair frame to show, neither the best nor the worst. */
export function representativeRep<T extends Pick<PushupRep, 'minElbowAngle'>>(reps: T[]): T | null {
  if (reps.length === 0) return null
  return [...reps].sort((a, b) => a.minElbowAngle - b.minElbowAngle)[reps.length >> 1]
}
