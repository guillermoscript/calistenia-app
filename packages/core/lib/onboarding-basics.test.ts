import { describe, it, expect } from 'vitest'
import {
  hasBasicsErrors,
  normalizeBasicsValues,
  normalizeHeightInput,
  validateBasicsValues,
} from './onboarding-basics'

describe('onboarding-basics', () => {
  it('permite todos los campos vacíos (son opcionales)', () => {
    const errors = validateBasicsValues({ weight: '', height: '', age: '', sex: '' })
    expect(hasBasicsErrors(errors)).toBe(false)
  })

  it('normaliza altura en metros (1.75 o 1,75) a centímetros (175)', () => {
    expect(normalizeHeightInput('1.75')).toBe('175')
    expect(normalizeHeightInput('1,82')).toBe('182')
    expect(normalizeHeightInput('175')).toBe('175')
    const normalized = normalizeBasicsValues({ weight: ' 75 ', height: '1.75', age: ' 28 ', sex: 'male' })
    expect(normalized).toEqual({ weight: '75', height: '175', age: '28', sex: 'male' })
    expect(hasBasicsErrors(validateBasicsValues({ weight: '75', height: '1.75', age: '28', sex: 'male' }))).toBe(false)
  })

  it('rechaza valores fuera de rango realista', () => {
    const errors = validateBasicsValues({ weight: '5', height: '50', age: '120', sex: '' })
    expect(errors.weight).toBe('onboarding.invalidWeight')
    expect(errors.height).toBe('onboarding.invalidHeight')
    expect(errors.age).toBe('onboarding.invalidAge')
    expect(hasBasicsErrors(errors)).toBe(true)
  })

  it('acepta valores válidos con decimales en peso', () => {
    const errors = validateBasicsValues({ weight: '74.5', height: '178', age: '30', sex: 'female' })
    expect(hasBasicsErrors(errors)).toBe(false)
  })
})
