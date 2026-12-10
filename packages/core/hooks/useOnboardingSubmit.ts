/**
 * Escrituras a PocketBase del flujo de onboarding, compartidas entre web y
 * móvil (#472). El hook es dueño de los flags de guardado y de `saveError`;
 * la navegación entre pasos queda en cada app: cada guardado devuelve
 * `false` al fallar y el componente NO avanza de paso (#222).
 * Lo específico de plataforma se inyecta: `captureException` (el Sentry de
 * cada app) y `onSaveError` (haptics en móvil).
 */
import { useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { pb } from '../lib/pocketbase'
import { op } from '../lib/analytics'
import { parseDecimal } from '../lib/bmi'
import { inferNutritionGoalType, ONBOARDING_ACTIVITY_TO_NUTRITION } from '../lib/nutritionGoal'
import { seedAutoNutritionGoal } from '../lib/nutrition-profile'
import { markOnboardingDone } from '../lib/onboarding-state'
import { normalizeBasicsValues } from '../lib/onboarding-basics'
import { upsertUserHealth } from './useUserHealth'
import type { BasicsValues, GoalsValues, HealthValues, TrainingValues } from '../types/onboarding'

export interface OnboardingSubmitOptions {
  userId: string | undefined
  /** Reporta la excepción al Sentry de la plataforma, con el nombre del paso. */
  captureException: (e: unknown, stepName: string) => void
  /** Feedback extra al fallar un guardado (haptics en móvil). */
  onSaveError?: () => void
}

export function useOnboardingSubmit({ userId, captureException, onSaveError }: OnboardingSubmitOptions) {
  const queryClient = useQueryClient()
  const [savingProfile, setSavingProfile] = useState(false)
  const [savingGoals, setSavingGoals] = useState(false)
  const [savingHealth, setSavingHealth] = useState(false)
  const [savingTraining, setSavingTraining] = useState(false)
  const [saveError, setSaveError] = useState(false)

  const handleSaveFailed = (e: unknown, stepName: string) => {
    captureException(e, stepName)
    op.track('onboarding_save_failed', { step_name: stepName })
    onSaveError?.()
    setSaveError(true)
  }

  const saveBasics = async (basics: BasicsValues): Promise<boolean> => {
    if (!userId) return false
    setSavingProfile(true)
    const normalized = normalizeBasicsValues(basics)
    try {
      // Edad/sexo no van aquí: en `users` son PII borrada (1781800000) y viven
      // en `nutrition_goals`. Los persiste `seedNutritionGoal` al guardar las
      // metas, que es el primer punto del flujo con todos los datos a mano.
      await pb.collection('users').update(userId, {
        weight: parseDecimal(normalized.weight),
        height: parseDecimal(normalized.height),
      })
    } catch (e) {
      handleSaveFailed(e, 'profile')
      return false
    } finally {
      setSavingProfile(false)
    }
    return true
  }

  /**
   * Con los básicos (peso/altura/edad/sexo) y las metas (actividad, objetivo,
   * ritmo) ya está todo lo que necesita la fórmula de macros, así que aquí se
   * siembra el objetivo de nutrición en vez de que el wizard de `/nutrition`
   * vuelva a preguntar lo mismo. Es también lo que salva edad y sexo: `users`
   * ya no los guarda (PII borrada en 1781800000) y su sitio es la fila de
   * `nutrition_goals`.
   *
   * Best-effort: si faltan datos (pasos omitidos) o la escritura falla, no se
   * siembra nada y el wizard sigue siendo el camino, ahora pre-rellenado.
   */
  const seedNutritionGoal = async (basics: BasicsValues, goals: GoalsValues): Promise<void> => {
    if (!userId) return
    const normalized = normalizeBasicsValues(basics)
    const weight = parseDecimal(normalized.weight)
    const height = parseDecimal(normalized.height)
    const age = parseInt(normalized.age, 10)
    const sex = normalized.sex
    if (!weight || !height || !age || (sex !== 'male' && sex !== 'female')) return

    // #820 eliminó la pregunta de nivel de actividad del onboarding; sin ella,
    // usar 'moderate' como default razonable permite sembrar el objetivo inicial
    // (y conservar edad/sexo en `nutrition_goals`). Si el usuario ajusta su
    // actividad después en Perfil, `shouldRecomputeAutoGoal` recalcula.
    const activityLevel = goals.activity_level
      ? ONBOARDING_ACTIVITY_TO_NUTRITION[goals.activity_level]
      : 'moderate'
    if (!activityLevel) return

    const goalType = inferNutritionGoalType(weight, parseDecimal(goals.goal_weight) ?? undefined, goals.primary_goal) ?? 'maintain'

    await seedAutoNutritionGoal(userId, {
      weight, height, age, sex,
      activityLevel,
      goal: goalType,
      pace: goals.pace || undefined,
    }, queryClient)
  }

  const saveGoals = async (goals: GoalsValues, basics?: BasicsValues): Promise<boolean> => {
    if (!userId) return false
    setSavingGoals(true)
    const waist = parseDecimal(goals.waist)
    try {
      await pb.collection('users').update(userId, {
        primary_goal: goals.primary_goal || '',
        goal_weight: parseDecimal(goals.goal_weight),
        waist,
        activity_level: goals.activity_level || '',
        pace: goals.pace || '',
      })
    } catch (e) {
      handleSaveFailed(e, 'goals')
      setSavingGoals(false)
      return false
    }
    // La cintura también se registra como medición corporal con fecha (historial).
    if (waist) {
      try {
        await pb.collection('body_measurements').create({
          user: userId,
          date: new Date().toISOString().slice(0, 10),
          waist,
        })
      } catch (e) {
        console.warn('Failed to save waist measurement:', e)
      }
    }
    if (basics) await seedNutritionGoal(basics, goals)
    setSavingGoals(false)
    return true
  }

  // Salud → colección `user_health` (en `users` estos campos son PII ocultos
  // que no se pueden escribir con token de usuario; ver #247).
  const saveHealth = async (values: HealthValues): Promise<boolean> => {
    if (!userId) return false
    setSavingHealth(true)
    try {
      await upsertUserHealth(userId, {
        medical_conditions: values.medical_conditions,
        injuries: values.injuries,
      })
    } catch (e) {
      handleSaveFailed(e, 'health')
      return false
    } finally {
      setSavingHealth(false)
    }
    return true
  }

  const saveTraining = async (training: TrainingValues): Promise<boolean> => {
    if (!userId) return false
    setSavingTraining(true)
    try {
      await pb.collection('users').update(userId, {
        level: training.level || 'principiante',
        focus_areas: training.focus_areas,
        training_days: training.training_days,
        intensity: training.intensity || '',
        goal: training.goal || '',
      })
    } catch (e) {
      handleSaveFailed(e, 'training')
      return false
    } finally {
      setSavingTraining(false)
    }
    return true
  }

  const completeOnboarding = () => {
    if (!userId) return
    markOnboardingDone(userId)
    void pb.collection('users').update(userId, { onboarding_done: true }).catch(() => {})
  }

  return {
    savingProfile,
    savingGoals,
    savingHealth,
    savingTraining,
    saveError,
    setSaveError,
    saveBasics,
    saveGoals,
    saveHealth,
    saveTraining,
    completeOnboarding,
  }
}
