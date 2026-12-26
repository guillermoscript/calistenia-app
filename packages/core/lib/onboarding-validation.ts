/**
 * Validación pura de los formularios de acceso y de onboarding. Vive en core
 * para que web y móvil rechacen exactamente lo mismo y los mensajes salgan de
 * las mismas claves i18n (`error` es una clave, no texto).
 *
 * Los rangos son de «persona plausible entrenando», no clínicos: sirven para
 * cazar el typo (750 kg, 17 cm, 1.75 sin convertir) antes de que llegue a la
 * fórmula de macros o al IMC.
 */
import { calculateBmi, normalizeHeightCm, parseDecimal } from './bmi'

export const WEIGHT_RANGE_KG = { min: 30, max: 300 } as const
export const HEIGHT_RANGE_CM = { min: 100, max: 250 } as const
export const AGE_RANGE = { min: 13, max: 99 } as const

export type BasicsField = 'weight' | 'height' | 'age'

export type BasicsErrorKey =
  | 'onboarding.errors.weightRange'
  | 'onboarding.errors.heightRange'
  | 'onboarding.errors.ageRange'
  | 'onboarding.errors.invalidNumber'

export type BasicsErrors = Partial<Record<BasicsField, BasicsErrorKey>>

export interface BasicsInput {
  weight: string
  height: string
  age: string
}

const inRange = (n: number, r: { min: number; max: number }) => n >= r.min && n <= r.max

/**
 * Altura normalizada a cm (acepta «1.75» / «1,75» como metros) o null si no es
 * un número. Es la ÚNICA conversión que debe llegar a la base de datos.
 */
export function parseHeightCm(input: string): number | null {
  const n = parseDecimal(input)
  if (n == null) return null
  return Math.round(normalizeHeightCm(n) * 10) / 10
}

/**
 * Cada campo es opcional (el paso se puede omitir), pero si se escribe algo
 * tiene que ser un número dentro de rango. Devuelve solo los campos con error.
 */
export function validateBasics(values: BasicsInput): BasicsErrors {
  const errors: BasicsErrors = {}

  if (values.weight.trim()) {
    const w = parseDecimal(values.weight)
    if (w == null) errors.weight = 'onboarding.errors.invalidNumber'
    else if (!inRange(w, WEIGHT_RANGE_KG)) errors.weight = 'onboarding.errors.weightRange'
  }

  if (values.height.trim()) {
    const h = parseHeightCm(values.height)
    if (h == null) errors.height = 'onboarding.errors.invalidNumber'
    else if (!inRange(h, HEIGHT_RANGE_CM)) errors.height = 'onboarding.errors.heightRange'
  }

  if (values.age.trim()) {
    const raw = values.age.trim()
    const a = /^\d+$/.test(raw) ? Number(raw) : null
    if (a == null) errors.age = 'onboarding.errors.invalidNumber'
    else if (!inRange(a, AGE_RANGE)) errors.age = 'onboarding.errors.ageRange'
  }

  return errors
}

/** IMC de los datos tecleados, solo si peso y altura son válidos. */
export function bmiFromBasics(values: Pick<BasicsInput, 'weight' | 'height'>): number | null {
  const errors = validateBasics({ ...values, age: '' })
  if (errors.weight || errors.height) return null
  return calculateBmi(parseDecimal(values.weight), parseHeightCm(values.height))
}

// ── Cuenta (email + contraseña) ────────────────────────────────────────────

export type AuthErrorKey =
  | 'auth.errors.nameRequired'
  | 'auth.errors.emailRequired'
  | 'auth.errors.emailInvalid'
  | 'auth.errors.passwordRequired'
  | 'auth.errors.passwordShort'

export const PASSWORD_MIN_LENGTH = 8

// Deliberadamente laxo: lo bastante para cazar «juan@» o «juan gmail.com»;
// la verdad la dice el servidor al enviar el correo.
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

export function isValidEmail(email: string): boolean {
  return EMAIL_RE.test(email.trim())
}

export interface AuthInput {
  email: string
  password: string
  displayName?: string
}

export type AuthErrors = Partial<Record<'email' | 'password' | 'displayName', AuthErrorKey>>

/**
 * `mode: 'login'` solo exige que haya algo: aplicar la longitud mínima al
 * entrar bloquearía a quien creó su cuenta con una regla anterior.
 */
export function validateAuth(mode: 'login' | 'signup', input: AuthInput): AuthErrors {
  const errors: AuthErrors = {}

  if (mode === 'signup' && !input.displayName?.trim()) errors.displayName = 'auth.errors.nameRequired'

  if (!input.email.trim()) errors.email = 'auth.errors.emailRequired'
  else if (!isValidEmail(input.email)) errors.email = 'auth.errors.emailInvalid'

  if (!input.password) errors.password = 'auth.errors.passwordRequired'
  else if (mode === 'signup' && input.password.length < PASSWORD_MIN_LENGTH) errors.password = 'auth.errors.passwordShort'

  return errors
}

export type PasswordStrength = 0 | 1 | 2 | 3

/**
 * 0 = vacía/corta, 1 = justa, 2 = buena, 3 = fuerte. Heurística de longitud y
 * variedad, no un estimador de entropía: solo guía visual, el único requisito
 * duro es `PASSWORD_MIN_LENGTH`.
 */
export function passwordStrength(password: string): PasswordStrength {
  if (password.length < PASSWORD_MIN_LENGTH) return 0
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter(re => re.test(password)).length
  let score = 1
  if (password.length >= 12 || classes >= 3) score = 2
  if (password.length >= 12 && classes >= 3) score = 3
  return score as PasswordStrength
}
