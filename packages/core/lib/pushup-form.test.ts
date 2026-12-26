import { describe, it, expect } from 'vitest'
import { angleDeg, analyzePushups, pushupFrameQuality, type PoseFrame, type Landmark } from './pushup-form'

const ARM = 0.1

/** Side-on skeleton facing right. elbowDeg is the angle at the elbow; hipDrop moves the hip down (+) or up (-). */
function frame(t: number, elbowDeg: number, hipDrop = 0, visibility = 1): PoseFrame {
  const lm: Landmark[] = Array.from({ length: 33 }, () => ({ x: 0, y: 0, visibility }))
  const shoulder = { x: 0.3, y: 0.5 }
  const ankle = { x: 0.8, y: 0.55 }
  // upper arm points down, forearm rotated elbowDeg from the upper arm
  const elbow = { x: shoulder.x, y: shoulder.y + ARM }
  const rad = (elbowDeg * Math.PI) / 180
  const wrist = { x: elbow.x + ARM * Math.sin(rad), y: elbow.y - ARM * Math.cos(rad) }
  const hip = { x: 0.55, y: 0.525 + hipDrop }
  const set = (i: number, p: { x: number; y: number }) => {
    lm[i] = { ...p, visibility }
  }
  for (const [s, e, w, h, a] of [[11, 13, 15, 23, 27], [12, 14, 16, 24, 28]]) {
    set(s, shoulder); set(e, elbow); set(w, wrist); set(h, hip); set(a, ankle)
  }
  return { t, landmarks: lm }
}

/** `reps` push-ups at 10 fps: 170° -> bottomDeg -> 170°, 1 s down and 1 s up. */
function pushupVideo(reps: number, bottomDeg: number, hipDrop = 0, perPhase = 10): PoseFrame[] {
  const frames: PoseFrame[] = []
  let t = 0
  frames.push(frame(t, 170, hipDrop)); t += 0.1
  for (let r = 0; r < reps; r++) {
    for (let i = 1; i <= perPhase; i++) { frames.push(frame(t, 170 + ((bottomDeg - 170) * i) / perPhase, hipDrop)); t += 0.1 }
    for (let i = 1; i <= perPhase; i++) { frames.push(frame(t, bottomDeg + ((170 - bottomDeg) * i) / perPhase, hipDrop)); t += 0.1 }
  }
  return frames
}

describe('angleDeg', () => {
  it('right angle', () => {
    expect(angleDeg({ x: 0, y: 1 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(90)
  })
  it('straight line', () => {
    expect(angleDeg({ x: -1, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBeCloseTo(180)
  })
  it('zero-length vector does not produce NaN', () => {
    expect(angleDeg({ x: 0, y: 0 }, { x: 0, y: 0 }, { x: 1, y: 0 })).toBe(0)
  })
})

describe('analyzePushups', () => {
  it('counts reps and marks full depth', () => {
    const r = analyzePushups(pushupVideo(5, 80))
    expect(r.count).toBe(5)
    expect(r.fullDepthCount).toBe(5)
    expect(r.reps[0].minElbowAngle).toBeLessThanOrEqual(100)
    // lowest point of the first rep is at the end of its 1 s descent
    expect(r.reps[0].bottomT).toBeGreaterThan(r.reps[0].startT)
    expect(r.reps[0].bottomT).toBeLessThan(r.reps[0].endT)
    expect(r.warnings).toEqual([])
  })

  it('flags shallow reps as partial', () => {
    const r = analyzePushups(pushupVideo(4, 115))
    expect(r.count).toBe(4)
    expect(r.fullDepthCount).toBe(0)
    expect(r.reps.every(x => x.depth === 'partial')).toBe(true)
  })

  it('ignores a wobble that never gets deep enough to be a rep', () => {
    const r = analyzePushups(pushupVideo(3, 135))
    expect(r.count).toBe(0)
    expect(r.warnings).toContain('no_reps')
  })

  it('detects sagging hips', () => {
    const r = analyzePushups(pushupVideo(3, 80, 0.06))
    expect(r.reps.every(x => x.hipLine === 'sag')).toBe(true)
  })

  it('detects piked hips', () => {
    const r = analyzePushups(pushupVideo(3, 80, -0.06))
    expect(r.reps.every(x => x.hipLine === 'pike')).toBe(true)
  })

  it('tolerates a small hip drop (below 10 % of the body line)', () => {
    const r = analyzePushups(pushupVideo(3, 80, 0.03))
    expect(r.reps.every(x => x.hipLine === 'ok')).toBe(true)
  })

  it('accepts a straight body line', () => {
    const r = analyzePushups(pushupVideo(3, 80, 0))
    expect(r.reps.every(x => x.hipLine === 'ok')).toBe(true)
  })

  it('warns and skips frames when landmarks are not visible', () => {
    const frames = pushupVideo(3, 80).map(f => ({ ...f, landmarks: f.landmarks.map(l => ({ ...l, visibility: 0.2 })) }))
    const r = analyzePushups(frames)
    expect(r.validFrames).toBe(0)
    expect(r.warnings).toContain('low_visibility')
  })

  it('warns when the body is not side-on', () => {
    const frames = pushupVideo(3, 80).map(f => ({
      ...f,
      // squash the horizontal axis: camera facing the head
      landmarks: f.landmarks.map(l => ({ ...l, x: 0.5 + (l.x - 0.5) * 0.02 })),
    }))
    expect(analyzePushups(frames).warnings).toContain('not_side_view')
  })

  it('handles an empty video', () => {
    const r = analyzePushups([])
    expect(r.count).toBe(0)
    expect(r.warnings).toContain('low_visibility')
  })

  it('picks the side that is better visible', () => {
    const frames = pushupVideo(3, 80).map(f => ({
      ...f,
      landmarks: f.landmarks.map((l, i) => (i % 2 === 0 ? { ...l, visibility: 0.1 } : l)),
    }))
    expect(analyzePushups(frames).side).toBe('left')
  })

  it('marks a vertical body as not reliable and reports no reps', () => {
    // upright skeleton like the ones the model hallucinates when a lying body is cut off
    const frames = pushupVideo(4, 80).map(f => ({ ...f, landmarks: f.landmarks.map(l => ({ ...l, x: l.y, y: l.x })) }))
    const r = analyzePushups(frames)
    expect(r.reliable).toBe(false)
    expect(r.warnings).toContain('not_side_view')
    expect(r.count).toBe(0)
  })

  it('treats landmarks outside the image as hidden', () => {
    const frames = pushupVideo(3, 80).map(f => ({
      ...f,
      landmarks: f.landmarks.map((l, i) => (i === 27 || i === 28 ? { ...l, y: 1.4 } : l)),
    }))
    const r = analyzePushups(frames)
    expect(r.validFrames).toBe(0)
    expect(r.reliable).toBe(false)
  })

  it('does not stitch a rep across a hole in the video', () => {
    const frames = pushupVideo(3, 80).filter(f => f.t < 1.25 || f.t > 1.95)
    expect(analyzePushups(frames).count).toBe(2)
  })

  it('ignores a rep that takes implausibly long', () => {
    const r = analyzePushups(pushupVideo(1, 80, 0, 80)) // 8 s down + 8 s up
    expect(r.count).toBe(0)
  })

  it('ignores a rep that is implausibly fast', () => {
    const r = analyzePushups(pushupVideo(2, 80, 0, 2)) // 0.4 s per rep
    expect(r.count).toBe(0)
  })
})

describe('pushupFrameQuality', () => {
  it('scores a clean side view', () => {
    expect(pushupFrameQuality(frame(0, 170).landmarks)).toBeGreaterThan(0.9)
  })
  it('is 0 for a vertical body', () => {
    const lm = frame(0, 170).landmarks.map(l => ({ ...l, x: l.y, y: l.x }))
    expect(pushupFrameQuality(lm)).toBe(0)
  })
  it('is 0 when the feet are cut off by the frame edge', () => {
    const lm = frame(0, 170).landmarks.map((l, i) => (i === 27 || i === 28 ? { ...l, y: 1.4 } : l))
    expect(pushupFrameQuality(lm)).toBe(0)
  })
})
