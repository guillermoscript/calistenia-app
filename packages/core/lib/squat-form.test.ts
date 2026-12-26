import { describe, it, expect } from 'vitest'
import { analyzeSquats, squatFrameQuality } from './squat-form'
import type { Landmark, PoseFrame } from './pose-math'

const L = 0.2 // thigh and shin length

/** Side-on skeleton facing right, ankle planted, hip straight above it. kneeDeg is the interior knee angle. */
function frame(t: number, kneeDeg: number, visibility = 1): PoseFrame {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility }))
  const ankle = { x: 0.5, y: 0.9 }
  const d = 2 * L * Math.sin((kneeDeg * Math.PI) / 360)
  const hip = { x: 0.5, y: ankle.y - d }
  const knee = { x: 0.5 + Math.sqrt(Math.max(L * L - (d / 2) ** 2, 0)), y: ankle.y - d / 2 }
  const shoulder = { x: 0.5, y: hip.y - 0.25 }
  const set = (i: number, p: { x: number; y: number }) => {
    lm[i] = { ...p, visibility }
  }
  for (const [s, h, k, a] of [[11, 23, 25, 27], [12, 24, 26, 28]]) {
    set(s, shoulder); set(h, hip); set(k, knee); set(a, ankle)
  }
  return { t, landmarks: lm }
}

/** `reps` squats at 10 fps: 172° -> bottomDeg -> 172°, 1 s down, 1 s up and a 0.4 s pause standing (a real squat dwells at the top). */
function squatVideo(reps: number, bottomDeg: number, perPhase = 10): PoseFrame[] {
  const frames: PoseFrame[] = []
  let t = 0
  frames.push(frame(t, 172)); t += 0.1
  for (let r = 0; r < reps; r++) {
    for (let i = 1; i <= perPhase; i++) { frames.push(frame(t, 172 + ((bottomDeg - 172) * i) / perPhase)); t += 0.1 }
    for (let i = 1; i <= perPhase; i++) { frames.push(frame(t, bottomDeg + ((172 - bottomDeg) * i) / perPhase)); t += 0.1 }
    for (let i = 0; i < 4; i++) { frames.push(frame(t, 172)); t += 0.1 }
  }
  return frames
}

describe('analyzeSquats', () => {
  it('counts reps and marks full depth', () => {
    const r = analyzeSquats(squatVideo(5, 70))
    expect(r.count).toBe(5)
    expect(r.fullDepthCount).toBe(5)
    expect(r.reps[0].minKneeAngle).toBeLessThanOrEqual(100)
    expect(r.reps[0].bottomT).toBeGreaterThan(r.reps[0].startT)
    expect(r.reps[0].bottomT).toBeLessThan(r.reps[0].endT)
    expect(r.reliable).toBe(true)
    expect(r.warnings).toEqual([])
  })

  it('flags shallow squats as partial', () => {
    const r = analyzeSquats(squatVideo(4, 120))
    expect(r.count).toBe(4)
    expect(r.fullDepthCount).toBe(0)
    expect(r.reps.every(x => x.depth === 'partial')).toBe(true)
  })

  it('ignores a wobble that never bends the knee enough', () => {
    const r = analyzeSquats(squatVideo(3, 150))
    expect(r.count).toBe(0)
    expect(r.warnings).toContain('no_reps')
  })

  it('warns and skips frames when landmarks are not visible', () => {
    const frames = squatVideo(3, 70).map(f => ({ ...f, landmarks: f.landmarks.map(l => ({ ...l, visibility: 0.2 })) }))
    const r = analyzeSquats(frames)
    expect(r.validFrames).toBe(0)
    expect(r.warnings).toContain('low_visibility')
    expect(r.reliable).toBe(false)
  })

  it('treats feet cut off by the image edge as hidden', () => {
    const frames = squatVideo(3, 70).map(f => ({
      ...f,
      landmarks: f.landmarks.map((l, i) => (i === 27 || i === 28 ? { ...l, y: 1.4 } : l)),
    }))
    const r = analyzeSquats(frames)
    expect(r.validFrames).toBe(0)
    expect(r.reliable).toBe(false)
  })

  it('marks a lying body as not reliable', () => {
    const frames = squatVideo(4, 70).map(f => ({ ...f, landmarks: f.landmarks.map(l => ({ ...l, x: l.y, y: l.x })) }))
    const r = analyzeSquats(frames)
    expect(r.reliable).toBe(false)
    expect(r.warnings).toContain('not_side_view')
    expect(r.count).toBe(0)
  })

  it('marks a front view as not reliable', () => {
    const frames = squatVideo(4, 70).map(f => ({
      ...f,
      landmarks: f.landmarks.map((l, i) => (i === 11 ? { ...l, x: l.x - 0.15 } : i === 12 ? { ...l, x: l.x + 0.15 } : l)),
    }))
    const r = analyzeSquats(frames)
    expect(r.reliable).toBe(false)
    expect(r.warnings).toContain('not_side_view')
  })

  it('picks the side that is better visible', () => {
    const frames = squatVideo(3, 70).map(f => ({
      ...f,
      landmarks: f.landmarks.map((l, i) => (i % 2 === 0 ? { ...l, visibility: 0.1 } : l)),
    }))
    expect(analyzeSquats(frames).side).toBe('left')
  })

  it('does not stitch a rep across a hole in the video', () => {
    const frames = squatVideo(3, 70).filter(f => f.t < 1.25 || f.t > 1.95)
    expect(analyzeSquats(frames).count).toBe(2)
  })

  it('ignores a rep that is implausibly fast', () => {
    expect(analyzeSquats(squatVideo(2, 70, 2)).count).toBe(0) // 0.4 s per rep
  })

  it('handles an empty video', () => {
    const r = analyzeSquats([])
    expect(r.count).toBe(0)
    expect(r.warnings).toContain('low_visibility')
  })
})

describe('squatFrameQuality', () => {
  it('scores a clean side view', () => {
    expect(squatFrameQuality(frame(0, 170).landmarks)).toBeGreaterThan(0.9)
  })
  it('is 0 for a lying body', () => {
    expect(squatFrameQuality(frame(0, 170).landmarks.map(l => ({ ...l, x: l.y, y: l.x })))).toBe(0)
  })
})
