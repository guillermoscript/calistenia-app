import { useEffect, useMemo } from 'react'
import { Pressable, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import Confetti from '@/components/Confetti'
import { haptics } from '@/lib/haptics'
import type { ProgramMeta } from '@calistenia/core/types'
import type { Pace, PrimaryGoal } from '@calistenia/core/types/onboarding'

const PRIMARY_GOAL_KEYS: Record<PrimaryGoal, string> = {
  ganar_musculo: 'onboarding.primaryGoalMuscle',
  perder_grasa: 'onboarding.primaryGoalFatLoss',
  recomposicion: 'onboarding.primaryGoalRecomp',
  resistencia: 'onboarding.primaryGoalEndurance',
  habilidades: 'onboarding.primaryGoalSkills',
  salud_general: 'onboarding.primaryGoalHealth',
}

const LEVEL_KEYS: Record<string, string> = {
  principiante: 'onboarding.beginner',
  intermedio: 'onboarding.intermediate',
  avanzado: 'onboarding.advanced',
}

const PACE_KG_PER_WEEK: Record<Pace, number> = {
  gradual: 0.25,
  balanced: 0.5,
  aggressive: 1.0,
}

interface Props {
  currentWeightKg: number | null
  goalWeightKg: number | null
  pace: Pace | ''
  program: ProgramMeta | null
  primaryGoal?: PrimaryGoal | ''
  level?: string
  estimatedNutrition?: { dailyCalories: number; dailyProtein: number } | null
  onFinish: () => void
  /** Cierra el onboarding y lleva a registrar la primera medición corporal (#227). */
  onFirstMeasurement?: () => void
  /** Cierra el onboarding y arranca el primer entreno en vez de ir al home (#694). */
  onStartFirstWorkout?: () => void
  /** Minutos estimados del primer entreno, para el CTA. */
  firstWorkoutMinutes?: number
}

export function StepPersonalizing({
  currentWeightKg,
  goalWeightKg,
  pace,
  program,
  primaryGoal,
  level,
  estimatedNutrition,
  onFinish,
  onFirstMeasurement,
  onStartFirstWorkout,
  firstWorkoutMinutes,
}: Props) {
  const { t, i18n } = useTranslation()

  // Sin trabajo real pendiente en este punto (programa y recordatorio ya se
  // guardaron en los pasos anteriores), así que el plan se muestra directo:
  // nada de spinner ni mensajes falsos rotando durante 2.4s fijos (#820).
  useEffect(() => {
    haptics.success()
  }, [])

  const projection = useMemo(() => {
    if (!currentWeightKg || !goalWeightKg || !pace) return null
    const kgPerWeek = PACE_KG_PER_WEEK[pace]
    const delta = Math.abs(goalWeightKg - currentWeightKg)
    if (delta < 0.1) return null
    const weeks = Math.max(1, Math.ceil(delta / kgPerWeek))
    const lang = i18n.language.startsWith('en') ? 'en' : 'es'
    const targetDate = new Date()
    targetDate.setDate(targetDate.getDate() + weeks * 7)
    const months: Record<string, string[]> = {
      en: ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'],
      es: ['Ene','Feb','Mar','Abr','May','Jun','Jul','Ago','Sep','Oct','Nov','Dic'],
    }
    const m = months[lang] ?? months['en']!
    const dateLabel = `${targetDate.getDate()} ${m[targetDate.getMonth()]} ${targetDate.getFullYear()}`
    return { weeks, dateLabel }
  }, [currentWeightKg, goalWeightKg, pace, i18n.language])

  return (
    <View>
      <Confetti />

      <Animated.View entering={FadeInDown.duration(400)}>
        <View className="items-center mb-6">
          <Text className="font-bebas text-3xl mb-1">{t('onboarding.yourPlanTitle')}</Text>
          <Text className="text-sm text-muted-foreground text-center">{t('onboarding.yourPlanDesc')}</Text>
        </View>

        <View className="gap-3 mb-6">
          {currentWeightKg !== null ? (
            <Card>
              <CardContent className="p-4 flex-row items-center justify-between">
                <View>
                  <Text className="text-[10px] text-muted-foreground tracking-[2px] uppercase">
                    {t('onboarding.timelineWeight')}
                  </Text>
                  <Text className="font-bebas text-2xl text-foreground leading-none">
                    {currentWeightKg} kg
                  </Text>
                </View>
                {goalWeightKg !== null ? (
                  <>
                    <Text className="text-muted-foreground/60">→</Text>
                    <View className="items-end">
                      <Text className="text-[10px] text-muted-foreground tracking-[2px] uppercase">
                        {t('onboarding.timelineGoal')}
                      </Text>
                      <Text className="font-bebas text-2xl text-lime leading-none">
                        {goalWeightKg} kg
                      </Text>
                    </View>
                  </>
                ) : null}
              </CardContent>
            </Card>
          ) : null}

          {projection !== null && pace ? (
            <Animated.View entering={FadeInDown.delay(120).duration(400)}>
              <Card>
                <CardContent className="p-4">
                  <Text className="text-sm text-foreground font-sans-medium">
                    {t('onboarding.timelineProjection', { date: projection.dateLabel })}
                  </Text>
                  <Text className="text-[11px] text-muted-foreground mt-0.5">
                    {t('onboarding.timelineProjectionNote', {
                      pace: t(`onboarding.pace${pace.charAt(0).toUpperCase()}${pace.slice(1)}`).toLowerCase(),
                      weeks: projection.weeks,
                    })}
                  </Text>
                </CardContent>
              </Card>
            </Animated.View>
          ) : null}

          {(primaryGoal || level) ? (
            <Card>
              <CardContent className="p-4">
                <Text className="text-[10px] text-muted-foreground tracking-[2px] uppercase">
                  {t('onboarding.timelineProfile')}
                </Text>
                <Text className="text-sm font-sans-medium text-foreground mt-0.5">
                  {[
                    primaryGoal && PRIMARY_GOAL_KEYS[primaryGoal] ? t(PRIMARY_GOAL_KEYS[primaryGoal]) : null,
                    level && LEVEL_KEYS[level] ? t(LEVEL_KEYS[level]) : null,
                  ].filter(Boolean).join(' · ')}
                </Text>
              </CardContent>
            </Card>
          ) : null}

          {estimatedNutrition ? (
            <Card>
              <CardContent className="p-4">
                <Text className="text-[10px] text-muted-foreground tracking-[2px] uppercase">
                  {t('onboarding.timelineCalories')}
                </Text>
                <Text className="font-bebas text-2xl text-lime leading-tight mt-0.5">
                  {t('onboarding.timelineCaloriesValue', {
                    kcal: estimatedNutrition.dailyCalories,
                    protein: estimatedNutrition.dailyProtein,
                  })}
                </Text>
              </CardContent>
            </Card>
          ) : null}

          {program !== null ? (
            <Card>
              <CardContent className="p-4 flex-row items-center gap-3">
                <View className={cn(
                  'w-10 h-10 rounded-lg items-center justify-center shrink-0',
                  'bg-lime/10'
                )}>
                  <Text className="font-bebas text-lg text-lime">
                    {program.name[0]?.toUpperCase() ?? '?'}
                  </Text>
                </View>
                <View className="flex-1 min-w-0">
                  <Text className="text-[10px] text-muted-foreground tracking-[2px] uppercase">
                    {t('onboarding.timelineProgram')}
                  </Text>
                  <Text className="text-sm font-sans-medium" numberOfLines={1}>
                    {program.name}
                  </Text>
                  <Text className="text-[10px] text-muted-foreground">
                    {t('onboarding.timelineWeeks', { weeks: program.duration_weeks })}
                  </Text>
                </View>
              </CardContent>
            </Card>
          ) : null}
        </View>

        <Button
          onPress={onStartFirstWorkout ?? onFinish}
          className="w-full h-12 bg-lime active:bg-lime/90"
        >
          <Text className="font-bebas text-xl tracking-wide text-lime-foreground">
            {onStartFirstWorkout
              ? t('onboarding.firstWorkoutCta', { minutes: firstWorkoutMinutes })
              : t('onboarding.startTraining')}
          </Text>
        </Button>

        {onStartFirstWorkout && (
          <Text className="mt-2 text-center text-xs text-muted-foreground">
            {t('onboarding.firstWorkoutHint')}
          </Text>
        )}

        {onStartFirstWorkout && (
          <Pressable onPress={onFinish} hitSlop={8} className="mt-3 items-center py-1">
            <Text className="font-mono text-[11px] tracking-wide text-muted-foreground underline">
              {t('onboarding.goHomeInstead')}
            </Text>
          </Pressable>
        )}

        {onFirstMeasurement && (
          <Pressable onPress={onFirstMeasurement} hitSlop={8} className="mt-3 items-center py-1">
            <Text className="font-mono text-[11px] tracking-wide text-muted-foreground underline">
              {t('onboarding.firstMeasurementCta')}
            </Text>
          </Pressable>
        )}
      </Animated.View>
    </View>
  )
}
