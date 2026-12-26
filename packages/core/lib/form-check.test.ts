import { describe, it, expect } from 'vitest'
import { formCheckKind, activeWindow, representativeRep, analyzeForm, formFrameQuality } from './form-check'
import type { Landmark, PoseFrame } from './pose-math'

describe('formCheckKind', () => {
  it('recognises standard push-ups', () => {
    expect(formCheckKind('pushup_std')).toBe('pushup')
    expect(formCheckKind('diamond_pushup')).toBe('pushup')
  })
  it('recognises bodyweight squats', () => {
    expect(formCheckKind('squat')).toBe('squat')
    expect(formCheckKind('bodyweight_squat')).toBe('squat')
    expect(formCheckKind('squat_pause')).toBe('squat')
  })
  it('recognises the front plank only', () => {
    expect(formCheckKind('plank')).toBe('plank')
    expect(formCheckKind('side_plank')).toBeNull()
    expect(formCheckKind('hollow_hold')).toBeNull()
    expect(formCheckKind('plank_shoulder')).toBeNull()
  })
  it('rejects variants with different geometry and unknown ids', () => {
    expect(formCheckKind('pike_pushup')).toBeNull()
    expect(formCheckKind('knee_push_up')).toBeNull()
    expect(formCheckKind('jump_squat')).toBeNull()
    expect(formCheckKind('goblet_squat')).toBeNull()
    expect(formCheckKind('shrimp_squat')).toBeNull()
    expect(formCheckKind('')).toBeNull()
    expect(formCheckKind(undefined)).toBeNull()
  })
})

describe('activeWindow', () => {
  it('spans first to last rep with padding, never below 0', () => {
    expect(activeWindow([{ startT: 0.4, endT: 2 }, { startT: 8, endT: 9.5 }])).toEqual({ from: 0, to: 10.5 })
  })
  it('is null with no reps', () => {
    expect(activeWindow([])).toBeNull()
  })
})

describe('representativeRep', () => {
  it('returns the median-depth rep', () => {
    const reps = [{ minAngle: 60 }, { minAngle: 110 }, { minAngle: 80 }]
    expect(representativeRep(reps)).toEqual({ minAngle: 80 })
  })
  it('is null with no reps', () => {
    expect(representativeRep([])).toBeNull()
  })
})

/** Upright side-on skeleton with a given interior knee angle (thigh = shin = 0.2), ankle planted. */
function squatFrame(t: number, kneeDeg: number): PoseFrame {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 1 }))
  const d = 0.4 * Math.sin((kneeDeg * Math.PI) / 360)
  const hip = { x: 0.5, y: 0.9 - d }
  const knee = { x: 0.5 + Math.sqrt(Math.max(0.04 - (d / 2) ** 2, 0)), y: 0.9 - d / 2 }
  const shoulder = { x: 0.5, y: hip.y - 0.25 }
  const ankle = { x: 0.5, y: 0.9 }
  for (const [s, h, k, a] of [[11, 23, 25, 27], [12, 24, 26, 28]]) {
    lm[s] = { ...shoulder, visibility: 1 }; lm[h] = { ...hip, visibility: 1 }
    lm[k] = { ...knee, visibility: 1 }; lm[a] = { ...ankle, visibility: 1 }
  }
  return { t, landmarks: lm }
}

describe('analyzeForm', () => {
  it('maps squats to the common shape', () => {
    const frames: PoseFrame[] = []
    let t = 0
    for (let r = 0; r < 3; r++) {
      for (let i = 0; i < 4; i++) { frames.push(squatFrame(t, 172)); t += 0.1 }
      for (let i = 1; i <= 10; i++) { frames.push(squatFrame(t, 172 - (102 * i) / 10)); t += 0.1 }
      for (let i = 1; i <= 10; i++) { frames.push(squatFrame(t, 70 + (102 * i) / 10)); t += 0.1 }
    }
    frames.push(squatFrame(t, 172))
    const r = analyzeForm('squat', frames)
    expect(r.kind).toBe('squat')
    expect(r.count).toBe(3)
    expect(r.fullDepthCount).toBe(3)
    expect(r.reps[0].minAngle).toBeLessThanOrEqual(100)
    expect(r.reps[0].hipLine).toBeUndefined()
    expect(r.series.length).toBe(r.validFrames)
  })

  it('routes frame quality by kind: an upright body is a squat, not a push-up', () => {
    const lm = squatFrame(0, 170).landmarks
    expect(formFrameQuality('squat', lm)).toBeGreaterThan(0.9)
    expect(formFrameQuality('pushup', lm)).toBe(0)
  })
})

describe('analyzeForm · plank', () => {
  it('maps a hold to the common shape', () => {
    const frames: PoseFrame[] = []
    for (let i = 0; i < 100; i++) {
      const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility: 1 }))
      for (const [s, h, a] of [[11, 23, 27], [12, 24, 28]]) {
        lm[s] = { x: 0.3, y: 0.5, visibility: 1 }; lm[h] = { x: 0.55, y: 0.525, visibility: 1 }; lm[a] = { x: 0.8, y: 0.55, visibility: 1 }
      }
      frames.push({ t: i / 10, landmarks: lm })
    }
    const r = analyzeForm('plank', frames)
    expect(r.kind).toBe('plank')
    expect(r.count).toBe(0)
    expect(r.hold?.longestS).toBeGreaterThan(9)
    expect(r.hold?.holds[0].hipLine).toBe('ok')
    expect(r.reliable).toBe(true)
  })
})
