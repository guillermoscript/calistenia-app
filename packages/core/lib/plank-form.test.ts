import { describe, it, expect } from 'vitest'
import { analyzePlank, plankFrameQuality } from './plank-form'
import type { Landmark, PoseFrame } from './pose-math'

/** Side-on plank facing right. hipDrop moves the hip down (+) or up (-), as a fraction of the 0.5-wide body. */
function frame(t: number, hipDrop = 0, visibility = 1): PoseFrame {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility }))
  const shoulder = { x: 0.3, y: 0.5 }
  const ankle = { x: 0.8, y: 0.55 }
  const hip = { x: 0.55, y: 0.525 + hipDrop }
  for (const [s, h, a] of [[11, 23, 27], [12, 24, 28]]) {
    lm[s] = { ...shoulder, visibility }; lm[h] = { ...hip, visibility }; lm[a] = { ...ankle, visibility }
  }
  return { t, landmarks: lm }
}

/** 10 fps video; `segments` are [seconds, hipDrop]. */
function video(segments: [number, number][]): PoseFrame[] {
  const frames: PoseFrame[] = []
  let t = 0
  for (const [secs, drop] of segments) {
    for (let i = 0; i < Math.round(secs * 10); i++) { frames.push(frame(t, drop)); t += 0.1 }
  }
  return frames
}

describe('analyzePlank', () => {
  it('times a straight hold', () => {
    const r = analyzePlank(video([[30, 0]]))
    expect(r.reliable).toBe(true)
    expect(r.holds.length).toBe(1)
    expect(r.longestHoldS).toBeGreaterThan(28)
    expect(r.sagShare).toBe(0)
    expect(r.keyT).not.toBeNull()
    expect(r.warnings).toEqual([])
  })

  it('splits the hold when the hips sag and recover', () => {
    const r = analyzePlank(video([[10, 0], [5, 0.08], [10, 0]]))
    expect(r.holds.length).toBe(2)
    expect(r.longestHoldS).toBeLessThan(11)
    expect(r.heldS).toBeGreaterThan(17)
    expect(r.sagShare).toBeGreaterThan(0.15)
    expect(r.pikeShare).toBe(0)
  })

  it('reports piked hips', () => {
    const r = analyzePlank(video([[10, -0.08]]))
    expect(r.holds.length).toBe(0)
    expect(r.pikeShare).toBeGreaterThan(0.9)
    expect(r.warnings).toContain('no_hold')
  })

  it('tolerates a small drop', () => {
    expect(analyzePlank(video([[10, 0.03]])).holds.length).toBe(1)
  })

  it('does not count a blip shorter than the minimum hold', () => {
    expect(analyzePlank(video([[1, 0], [5, 0.08]])).holds.length).toBe(0)
  })

  it('does not stitch a hold across a hole in the video', () => {
    const frames = video([[20, 0]]).filter(f => f.t < 9 || f.t > 11)
    expect(analyzePlank(frames).holds.length).toBe(2)
  })

  it('warns and skips frames when landmarks are not visible', () => {
    const frames = video([[10, 0]]).map(f => ({ ...f, landmarks: f.landmarks.map(l => ({ ...l, visibility: 0.2 })) }))
    const r = analyzePlank(frames)
    expect(r.validFrames).toBe(0)
    expect(r.reliable).toBe(false)
    expect(r.warnings).toContain('low_visibility')
  })

  it('marks an upright body as not reliable', () => {
    const frames = video([[10, 0]]).map(f => ({ ...f, landmarks: f.landmarks.map(l => ({ ...l, x: l.y, y: l.x })) }))
    const r = analyzePlank(frames)
    expect(r.reliable).toBe(false)
    expect(r.warnings).toContain('not_side_view')
    expect(r.holds.length).toBe(0)
  })

  it('handles an empty video', () => {
    const r = analyzePlank([])
    expect(r.holds.length).toBe(0)
    expect(r.warnings).toContain('low_visibility')
    expect(r.keyT).toBeNull()
  })
})

describe('plankFrameQuality', () => {
  it('scores a clean side view', () => {
    expect(plankFrameQuality(frame(0).landmarks)).toBeGreaterThan(0.9)
  })
  it('is 0 for an upright body', () => {
    expect(plankFrameQuality(frame(0).landmarks.map(l => ({ ...l, x: l.y, y: l.x })))).toBe(0)
  })
})
