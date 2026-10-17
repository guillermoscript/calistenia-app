import { describe, it, expect } from 'vitest'
import { formCheckKind, activeWindow, representativeRep } from './form-check'

describe('formCheckKind', () => {
  it('recognises standard push-ups', () => {
    expect(formCheckKind('pushup_std')).toBe('pushup')
    expect(formCheckKind('diamond_pushup')).toBe('pushup')
  })
  it('rejects variants with different geometry and unknown ids', () => {
    expect(formCheckKind('pike_pushup')).toBeNull()
    expect(formCheckKind('knee_push_up')).toBeNull()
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
    const reps = [{ minElbowAngle: 60 }, { minElbowAngle: 110 }, { minElbowAngle: 80 }]
    expect(representativeRep(reps)).toEqual({ minElbowAngle: 80 })
  })
  it('is null with no reps', () => {
    expect(representativeRep([])).toBeNull()
  })
})
