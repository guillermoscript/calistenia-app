import { parseDecimal } from './bmi'
import { calculateMacros, inferNutritionGoalType, ONBOARDING_ACTIVITY_TO_NUTRITION } from './nutritionGoal'
import type { BasicsValues, GoalsValues } from '../types/onboarding'

export interface BasicsValidationErrors {
  weight?: 'onboarding.invalidWeight'
  height?: 'onboarding.invalidHeight'
  age?: 'onboarding.invalidAge'
}

/**
 * Normaliza altura ingresada en metros (p. ej. "1.75" o "1,75") a centímetros ("175").
 * Solo convierte valores en el rango realista humano [1.0, 2.5] m.
 */
export function normalizeHeightInput(raw: string): string {
  const trimmed = raw.trim()
  if (!trimmed) return ''
  const n = parseDecimal(trimmed)
  if (n !== null && n >= 1.0 && n <= 2.5) {
    return String(Math.round(n * 100))
  }
  return trimmed
}

export function normalizeBasicsValues(values: BasicsValues): BasicsValues {
  return {
    ...values,
    weight: values.weight.trim(),
    height: normalizeHeightInput(values.height),
    age: values.age.trim(),
  }
}

/**
 * Valida los campos no vacíos de StepBasics (todos son opcionales).
 * Devuelve un objeto vacío si todo es válido.
 */
export function validateBasicsValues(values: BasicsValues): BasicsValidationErrors {
  const errors: BasicsValidationErrors = {}

  if (values.weight.trim()) {
    const w = parseDecimal(values.weight)
    if (w === null || w < 25 || w > 300) {
      errors.weight = 'onboarding.invalidWeight'
    }
  }

  if (values.height.trim()) {
    const normalized = normalizeHeightInput(values.height)
    const h = parseDecimal(normalized)
    if (h === null || h < 100 || h > 250) {
      errors.height = 'onboarding.invalidHeight'
    }
  }

  if (values.age.trim()) {
    const ageNum = Number(values.age.trim())
    if (!Number.isInteger(ageNum) || ageNum < 13 || ageNum > 99) {
      errors.age = 'onboarding.invalidAge'
    }
  }

  return errors
}

export function hasBasicsErrors(errors: BasicsValidationErrors): boolean {
  return Boolean(errors.weight || errors.height || errors.age)
}

/**
 * Calcula las calorías y proteína diarias estimadas para mostrar en el resumen
 * final del onboarding (misma fórmula que `seedNutritionGoal`).
 */
export function estimateOnboardingNutrition(
  basics: BasicsValues,
  goals: GoalsValues,
): { dailyCalories: number; dailyProtein: number } | null {
  const normalized = normalizeBasicsValues(basics)
  const weight = parseDecimal(normalized.weight)
  const height = parseDecimal(normalized.height)
  const age = parseInt(normalized.age, 10)
  const sex = normalized.sex
  if (!weight || !height || !age || (sex !== 'male' && sex !== 'female')) return null

  const activityLevel = goals.activity_level
    ? ONBOARDING_ACTIVITY_TO_NUTRITION[goals.activity_level]
    : 'moderate'
  if (!activityLevel) return null

  const goalType = inferNutritionGoalType(weight, parseDecimal(goals.goal_weight) ?? undefined, goals.primary_goal) ?? 'maintain'
  const result = calculateMacros(weight, height, age, sex, activityLevel, goalType, goals.pace || undefined)
  return { dailyCalories: result.dailyCalories, dailyProtein: result.dailyProtein }
}
