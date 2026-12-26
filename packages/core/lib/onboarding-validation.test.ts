import { describe, expect, it } from 'vitest'
import {
  bmiFromBasics,
  isValidEmail,
  parseHeightCm,
  passwordStrength,
  validateAuth,
  validateBasics,
} from './onboarding-validation'

describe('parseHeightCm', () => {
  it('convierte metros a cm y deja los cm tal cual', () => {
    expect(parseHeightCm('1.75')).toBe(175)
    expect(parseHeightCm('1,75')).toBe(175)
    expect(parseHeightCm('175')).toBe(175)
  })
  it('devuelve null si no es un número', () => {
    expect(parseHeightCm('')).toBeNull()
    expect(parseHeightCm('alto')).toBeNull()
  })
})

describe('validateBasics', () => {
  it('todo vacío es válido (el paso es omisible)', () => {
    expect(validateBasics({ weight: '', height: '', age: '' })).toEqual({})
  })
  it('acepta valores típicos, con coma o punto y altura en metros', () => {
    expect(validateBasics({ weight: '72,5', height: '1.78', age: '28' })).toEqual({})
  })
  it('rechaza valores fuera de rango', () => {
    expect(validateBasics({ weight: '750', height: '60', age: '9' })).toEqual({
      weight: 'onboarding.errors.weightRange',
      height: 'onboarding.errors.heightRange',
      age: 'onboarding.errors.ageRange',
    })
  })
  it('rechaza 0 y decimales en la edad', () => {
    expect(validateBasics({ weight: '0', height: '', age: '' }).weight).toBe('onboarding.errors.weightRange')
    expect(validateBasics({ weight: '', height: '', age: '25.5' }).age).toBe('onboarding.errors.invalidNumber')
  })
  it('rechaza texto que no es número', () => {
    expect(validateBasics({ weight: '7a', height: '', age: '' }).weight).toBe('onboarding.errors.invalidNumber')
  })
})

describe('bmiFromBasics', () => {
  it('calcula el IMC con altura en metros o cm', () => {
    expect(bmiFromBasics({ weight: '70', height: '1.75' })).toBe(22.9)
    expect(bmiFromBasics({ weight: '70', height: '175' })).toBe(22.9)
  })
  it('null si falta algún dato o es inválido', () => {
    expect(bmiFromBasics({ weight: '', height: '175' })).toBeNull()
    expect(bmiFromBasics({ weight: '700', height: '175' })).toBeNull()
  })
})

describe('validateAuth', () => {
  it('signup exige nombre, email válido y 8+ caracteres', () => {
    expect(validateAuth('signup', { email: '', password: '', displayName: '' })).toEqual({
      displayName: 'auth.errors.nameRequired',
      email: 'auth.errors.emailRequired',
      password: 'auth.errors.passwordRequired',
    })
    expect(validateAuth('signup', { email: 'juan@', password: '1234567', displayName: 'Juan' })).toEqual({
      email: 'auth.errors.emailInvalid',
      password: 'auth.errors.passwordShort',
    })
    expect(validateAuth('signup', { email: 'juan@mail.com', password: '12345678', displayName: 'Juan' })).toEqual({})
  })
  it('login no aplica la longitud mínima ni pide nombre', () => {
    expect(validateAuth('login', { email: 'juan@mail.com', password: 'abc' })).toEqual({})
  })
})

describe('isValidEmail', () => {
  it.each(['a@b.co', ' juan@mail.com '])('acepta %s', (e) => expect(isValidEmail(e)).toBe(true))
  it.each(['juan', 'juan@', 'juan@mail', 'juan mail@x.com'])('rechaza %s', (e) => expect(isValidEmail(e)).toBe(false))
})

describe('passwordStrength', () => {
  it('escala con longitud y variedad', () => {
    expect(passwordStrength('abc')).toBe(0)
    expect(passwordStrength('abcdefgh')).toBe(1)
    expect(passwordStrength('abcdefgh1')).toBe(1)
    expect(passwordStrength('Abcdefg1')).toBe(2)
    expect(passwordStrength('Abcdefghijk1!')).toBe(3)
  })
})
