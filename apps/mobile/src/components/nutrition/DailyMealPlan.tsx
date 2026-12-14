/**
 * AI-generated daily meal plan suggestions — port of web DailyMealPlan.
 * Presentacional (#470): el job + polling viven en core `useDailyMealPlan`.
 */
import { useMemo, useState } from 'react'
import { View, Pressable, ActivityIndicator } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Sparkles } from 'lucide-react-native'
import { PrimaryAction, TodayCard, TodayKicker, TodayTitle } from '@/components/home/today-parts'
import { useThemeColors } from '@/lib/theme'
import { Text } from '@/components/ui/text'
import { Loader } from '@/components/ui/loader'
import { cn } from '@/lib/utils'
import { Sentry } from '@/lib/instrument'
import { useDailyMealPlan, type DailyPlannedMeal } from '@calistenia/core/hooks/useDailyMealPlan'

export type PlannedMeal = DailyPlannedMeal

interface DailyMealPlanProps {
  remaining: { calories: number; protein: number; carbs: number; fat: number }
  loggedMealTypes: string[]
  onSaveMeal: (meal: PlannedMeal) => Promise<void>
}

const MEAL_TYPE_COLORS: Record<string, { text: string; bg: string }> = {
  desayuno: { text: 'text-amber-400', bg: 'bg-amber-400/10 border-amber-400/30' },
  almuerzo: { text: 'text-sky-500',   bg: 'bg-sky-500/10 border-sky-500/30' },
  cena:     { text: 'text-pink-500',  bg: 'bg-pink-500/10 border-pink-500/30' },
  snack:    { text: 'text-lime-400',  bg: 'bg-lime-400/10 border-lime-400/30' },
}

const MEAL_ICONS: Record<string, string> = {
  desayuno: '🍳',
  almuerzo: '🥗',
  cena:     '🍽️',
  snack:    '🍎',
}

export default function DailyMealPlan({ remaining, loggedMealTypes, onSaveMeal }: DailyMealPlanProps) {
  const { t } = useTranslation()
  const colors = useThemeColors()
  const messages = useMemo(
    () => ({ timeout: t('nutrition.dailyPlan.timeout'), failed: t('nutrition.dailyPlan.error') }),
    [t],
  )
  const { plan, loading, error, generate: generatePlan, setError } = useDailyMealPlan({ remaining, loggedMealTypes, messages })
  const [savedMeals, setSavedMeals] = useState<Set<number>>(new Set())
  const [savingIndex, setSavingIndex] = useState<number | null>(null)

  const generate = () => {
    setSavedMeals(new Set())
    void generatePlan()
  }

  const nothingRemaining = remaining.calories <= 50
  if (nothingRemaining) return null

  return (
    <View className="gap-3">
      <TodayCard label={t('nutrition.dailyPlan.title')}>
        <TodayKicker>{t('nutrition.dailyPlan.kcalLeft', { kcal: Math.round(remaining.calories) })}</TodayKicker>
        <TodayTitle>{t('nutrition.dailyPlan.whatNow')}</TodayTitle>
        <PrimaryAction
          label={loading
            ? t('nutrition.dailyPlan.generating')
            : plan ? t('nutrition.dailyPlan.regenerate') : t('nutrition.dailyPlan.idea')}
          onPress={generate}
          disabled={loading}
          icon={loading
            ? <ActivityIndicator size="small" color={colors.background} />
            : <Sparkles size={18} color={colors.background} />}
        />
      </TodayCard>

      {/* Error */}
      {error && (
        <View className="rounded-xl border border-red-500/20 bg-red-500/10 px-4 py-3">
          <Text className="font-sans text-sm text-red-400">{error}</Text>
        </View>
      )}

      {/* Loading skeletons */}
      {loading && (
        <View className="rounded-xl border border-border bg-card p-4 gap-2">
          <Text className="font-mono text-[10px] uppercase tracking-widest text-muted-foreground mb-1">
            {t('nutrition.dailyPlan.calculating', 'Calculando opciones...')}
          </Text>
          {[0, 1, 2].map((i) => (
            <View
              key={i}
              className="h-16 rounded-lg bg-muted/60"
              style={{ opacity: 1 - i * 0.2 }}
            />
          ))}
        </View>
      )}

      {/* Meal plan list */}
      {plan && !loading && plan.length > 0 && (
        <View className="gap-2.5">
          {plan.map((meal, i) => {
            const colors = MEAL_TYPE_COLORS[meal.meal_type] || MEAL_TYPE_COLORS.snack
            const icon = MEAL_ICONS[meal.meal_type] || '🍽️'
            const isSaved = savedMeals.has(i)
            const isSaving = savingIndex === i
            const isAlreadyLogged = loggedMealTypes.includes(meal.meal_type)

            return (
              <View
                key={i}
                className={cn(
                  'rounded-xl border border-border bg-card px-4 py-3 gap-2',
                  isAlreadyLogged && 'opacity-50',
                )}
              >
                {/* Top row: type badge + calories */}
                <View className="flex-row items-center justify-between">
                  <View className={cn('flex-row items-center gap-1.5 rounded border px-2 py-0.5', colors.bg)}>
                    <Text className="text-[11px]">{icon}</Text>
                    <Text className={cn('font-mono text-[9px] uppercase tracking-widest', colors.text)}>
                      {meal.label || meal.meal_type}
                    </Text>
                  </View>
                  <Text className="font-bebas text-lg leading-none text-foreground">
                    {meal.calories} kcal
                  </Text>
                </View>

                {/* Description */}
                {!!meal.description && (
                  <Text className="font-sans text-xs text-muted-foreground leading-relaxed">
                    {meal.description}
                  </Text>
                )}

                {/* Bottom row: macros + save button */}
                <View className="flex-row items-center justify-between pt-2 border-t border-border">
                  <View className="flex-row gap-3">
                    <Text className="font-mono text-[11px] text-sky-500">{meal.protein}g P</Text>
                    <Text className="font-mono text-[11px] text-amber-400">{meal.carbs}g C</Text>
                    <Text className="font-mono text-[11px] text-pink-500">{meal.fat}g G</Text>
                  </View>

                  <Pressable
                    onPress={async () => {
                      if (isSaved || isSaving || isAlreadyLogged) return
                      setSavingIndex(i)
                      try {
                        await onSaveMeal(meal)
                        setSavedMeals(prev => new Set(prev).add(i))
                      } catch (e) {
                        Sentry.captureException(e, { tags: { feature: 'nutrition', op: 'save_ai_plan_meal' } })
                        setError(t('nutrition.dailyPlan.logError'))
                      } finally {
                        setSavingIndex(null)
                      }
                    }}
                    disabled={isSaving || isSaved || isAlreadyLogged}
                    className={cn(
                      'rounded-lg border px-3 py-1.5',
                      isSaved || isAlreadyLogged
                        ? 'border-emerald-500/30 bg-emerald-500/10'
                        : 'border-lime-400/30 active:bg-lime-400/10',
                    )}
                  >
                    {isSaving ? (
                      <Loader size="sm" />
                    ) : (
                      <Text
                        className={cn(
                          'font-mono text-[10px] uppercase tracking-widest',
                          isSaved || isAlreadyLogged ? 'text-emerald-400' : 'text-lime-400',
                        )}
                      >
                        {isSaved || isAlreadyLogged
                          ? t('nutrition.dailyPlan.logged')
                          : t('nutrition.dailyPlan.log')}
                      </Text>
                    )}
                  </Pressable>
                </View>
              </View>
            )
          })}
        </View>
      )}

      {/* Empty result */}
      {plan && !loading && plan.length === 0 && (
        <View className="rounded-xl border border-border bg-card p-5 items-center">
          <Text className="font-sans text-sm text-muted-foreground text-center">
            {t('nutrition.dailyPlan.noSuggestions')}
          </Text>
        </View>
      )}
    </View>
  )
}
