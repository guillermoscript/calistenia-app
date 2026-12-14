/**
 * NutritionPage (mobile) — pantalla de nutrición con tres sub-vistas:
 * HOY (calorías que quedan, registrar, comidas y agua; el resto en el detalle
 * del día), PLANIFICAR (qué como ahora, despensa, semana) y AYUNOS
 * (temporizador; historial y metas plegados).
 */
import { useState, useEffect, useMemo, useCallback } from 'react'
import {
  View,
  ScrollView,
  Pressable,
  Alert,
} from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { CalendarDays, Package } from 'lucide-react-native'

import { Text } from '@/components/ui/text'
import { DisclosureChevron } from '@/components/ui/disclosure-chevron'
import { ProfileAvatarButton } from '@/components/ProfileAvatarButton'
import { cn } from '@/lib/utils'
import { haptics } from '@/lib/haptics'
import { useAuthUser } from '@/lib/use-auth-user'

import { useQueryClient } from '@tanstack/react-query'
import { todayStr, addDays, nowLocalForPB, startOfWeekStr } from '@calistenia/core/lib/dateUtils'
import { useSpendSummary } from '@calistenia/core/hooks/useSpend'
import { useNutrition } from '@calistenia/core/hooks/useNutrition'
import { useFasting } from '@calistenia/core/hooks/useFasting'
import { usePantryItems } from '@calistenia/core/hooks/usePantry'
import { usePantryPlan } from '@calistenia/core/hooks/usePantryPlan'
import { useNutritionCoach } from '@calistenia/core/hooks/useNutritionCoach'
import { useWeeklyMealPlan } from '@calistenia/core/hooks/useWeeklyMealPlan'
import { useWater } from '@calistenia/core/hooks/useWater'
import { useFrequentMeals } from '@calistenia/core/hooks/useFrequentMeals'
import { useNutritionProfilePrefill } from '@calistenia/core/hooks/useNutritionProfilePrefill'
import { syncUserPrimaryGoal, isNutritionPace } from '@calistenia/core/lib/nutrition-profile'
import { computeDailyQualityScore } from '@calistenia/core/lib/nutrition-quality'
import { op } from '@calistenia/core/lib/analytics'
import { qk } from '@calistenia/core/lib/query-keys'
import { useDayRollover } from '@/lib/use-day-rollover'
import { getUserAvatarUrl } from '@calistenia/core/lib/pocketbase'
import { BADGE_DEFINITIONS } from '@calistenia/core/lib/badge-definitions'
import { BadgeCelebrationDialog } from '@/components/nutrition/BadgeCelebrationDialog'
import type {
  BadgeType, NutritionGoal, NutritionGoalType, NutritionEntry, FoodItem, QualityScore, Sex, ActivityLevel,
} from '@calistenia/core/types'

import { useLocalSearchParams, useRouter } from 'expo-router'
import { useMobileMealLoggerActions } from '@/lib/use-mobile-meal-logger-actions'
import { syncNutritionWidget } from '@/lib/sync-nutrition-widget'
import DayHero from '@/components/nutrition/DayHero'
import MealList from '@/components/nutrition/MealList'
import WaterRow from '@/components/nutrition/WaterRow'
import SpendCard from '@/components/nutrition/SpendCard'
import DayDetailModal from '@/components/nutrition/DayDetailModal'
import { LinkRow } from '@/components/home/today-parts'
import { useThemeColors } from '@/lib/theme'
import FastingPanel, { FastingOverview } from '@/components/nutrition/FastingPanel'
import NutritionGoalSetup from '@/components/nutrition/NutritionGoalSetup'
import MealLoggerSheet from '@/components/nutrition/MealLoggerSheet'
import WaterTracker from '@/components/nutrition/WaterTracker'
import WeeklyNutritionChart from '@/components/nutrition/WeeklyNutritionChart'
import DailyMealPlan, { type PlannedMeal } from '@/components/nutrition/DailyMealPlan'
import ChangeGoalCard from '@/components/nutrition/ChangeGoalCard'
import WeeklyMealPlan from '@/components/nutrition/WeeklyMealPlan'
import { PantryPlanSection } from '@/components/nutrition/PantryPlanSection'
import { usePantryDepletion } from '@calistenia/core/hooks/usePantryDepletion'
import { PantryDepleteSheet } from '@/components/pantry/PantryDepleteSheet'
import CoachInsights from '@/components/nutrition/CoachInsights'
import NutritionShareButton from '@/components/share/NutritionShareButton'
import { Sentry } from '@/lib/instrument'

export default function NutritionTab() {
  const { t } = useTranslation()
  const authUser = useAuthUser()
  const userId = authUser?.id ?? null
  const router = useRouter()
  const queryClient = useQueryClient()
  const colors = useThemeColors()
  const { action, date: dateParam } = useLocalSearchParams<{ action?: string; date?: string }>()

  const [selectedDate, setSelectedDate] = useState(dateParam || todayStr())
  const [activeTab, setActiveTab] = useState<'today' | 'plan' | 'fasting'>('today')
  const [showDetail, setShowDetail] = useState(false)
  // El plan semanal se monta al abrirlo y luego solo se oculta: su estado
  // (generando, resultados) sobrevive al plegarlo.
  const [weekOpened, setWeekOpened] = useState(false)
  const [showWeek, setShowWeek] = useState(false)
  const [loggerVisible, setLoggerVisible] = useState(false)
  // Solo el enlace del widget «escribir» abre la hoja con el texto a la vista.
  const [loggerMode, setLoggerMode] = useState<'text' | undefined>()
  const [editingEntry, setEditingEntry] = useState<NutritionEntry | null>(null)
  // #243 F4b: cambio de objetivo post-onboarding — reabre el wizard sobre goals existentes
  const [showGoalSetup, setShowGoalSetup] = useState(false)
  const [pendingGoal, setPendingGoal] = useState<NutritionGoalType | null>(null)
  // Prefill del wizard desde `users` (peso/altura/actividad/ritmo/objetivo).
  const { profile: profileData, loaded: profileLoaded } = useNutritionProfilePrefill(userId)

  // ─── Core hooks ─────────────────────────────────────────────────────────────
  const nutrition = useNutrition(userId)
  const fasting = useFasting(userId)
  const pantryDepletion = usePantryDepletion(userId, {
    captureException: (e, op) => Sentry.captureException(e, { tags: { feature: 'pantry', op } }),
    onConfirmSuccess: () => haptics.success(),
    onConfirmError: () => haptics.error(),
  })
  const {
    goals,
    entries: allEntries,
    isReady,
    saveGoals,
    saveEntry,
    deleteEntry,
    updateEntry,
    calculateMacros,
    getDailyTotals,
    getEntriesForDate,
    fetchEntriesForDate,
    fetchEntriesForDateRange,
    getWeeklyHistory,
    getRecentEntries,
    scoreMealQuality,
    getRemainingMacros,
    analyzeMeal,
  } = nutrition

  const { dayTotal: waterTotal, goal: waterGoal, addWater, setGoal: setWaterGoal, adding: waterAdding } = useWater(userId, selectedDate)

  const { data: pantryItems = [] } = usePantryItems(userId)
  const pantryCount = pantryItems.length

  // F5 (#174): gasto de la semana ACTUAL (V1; días fuera de esta semana no traen badge)
  const spendData = useSpendSummary(userId, startOfWeekStr()).data

  const pantryPlan = usePantryPlan(userId)
  // Solo se usa en JSX tras el early-return de !goals; el ?? 0 es para el narrow de TS.
  const pantryGoals = {
    calories: goals?.dailyCalories ?? 0,
    protein: goals?.dailyProtein ?? 0,
    carbs: goals?.dailyCarbs ?? 0,
    fat: goals?.dailyFat ?? 0,
  }

  const {
    activePlan: weeklyPlan,
    planDays: weeklyPlanDays,
    isLoading: weeklyLoading,
    generatePlan: generateWeeklyPlan,
    regenerateDay: regenerateWeeklyDay,
    logMeal: logWeeklyMeal,
    deleteMeal: deleteWeeklyMeal,
    archivePlan: archiveWeeklyPlan,
    refresh: refreshWeeklyPlan,
  } = useWeeklyMealPlan(userId)

  const {
    dailyInsight,
    weeklyInsight,
    badges,
    generatingWeekly,
    loadBadges,
    upsertDailyInsight,
    generateWeeklyInsight,
  } = useNutritionCoach(userId)

  // Analizar/guardar: lógica compartida con web en core (`useMealLoggerActions`);
  // el adaptador solo traduce URIs → Blob y conserva la edición in-place.
  const clearEditing = useCallback(() => setEditingEntry(null), [])
  const { handleAnalyze, handleSave: handleSaveMobileEntry } = useMobileMealLoggerActions({
    userId,
    goals,
    entries: allEntries,
    analyzeMeal,
    scoreMealQuality,
    saveEntry,
    updateEntry,
    getRemainingMacros,
    editingEntry,
    onEditSaved: clearEditing,
  })

  // ─── Load badges on mount ────────────────────────────────────────────────────
  useEffect(() => { loadBadges() }, [loadBadges])

  // ─── Deep-link quick-add (calistenia://nutrition?action=camera|text) ─────────
  useEffect(() => {
    if (action === 'fasting') {
      setActiveTab('fasting')
      router.setParams({ action: undefined })
    } else if (action === 'camera' || action === 'text') {
      setLoggerMode(action === 'text' ? 'text' : undefined)
      setLoggerVisible(true)
      router.setParams({ action: undefined })
    }
  }, [action]) // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Sync entries for selected date ─────────────────────────────────────────
  useEffect(() => {
    fetchEntriesForDate(selectedDate)
  }, [selectedDate, fetchEntriesForDate])

  // Deep-link: cuando se navega aquí con ?date (p.ej. desde el Calendario), saltar
  // a ese día. El tab queda montado, así que el initializer de useState no basta.
  useEffect(() => {
    if (dateParam) { setSelectedDate(dateParam); setActiveTab('today') }
  }, [dateParam])

  // ─── Day rollover ────────────────────────────────────────────────────────────
  // The tab can stay mounted across midnight; without this, selectedDate stays
  // frozen on yesterday and the calorie ring/water/widget never reset to the new
  // day. On rollover, if the user was viewing "today", advance to the new today
  // and refetch the accumulator (its midnight boundary is recomputed on fetch).
  // A user inspecting a past day is left untouched.
  useDayRollover((newToday, prevToday) => {
    setSelectedDate(d => (d === prevToday ? newToday : d))
    if (userId) queryClient.invalidateQueries({ queryKey: qk.nutrition.today(userId) })
  })

  // ─── Preload last 7 days for weekly chart ────────────────────────────────────
  useEffect(() => {
    fetchEntriesForDateRange(addDays(todayStr(), -6), todayStr())
  }, [fetchEntriesForDateRange])

  // ─── Frequent meals (re-log quick-tap) ──────────────────────────────────────
  const frequentMeals = useFrequentMeals({ enabled: isReady && !!goals, getRecentEntries })

  const handleQuickAddFrequent = useCallback((entry: NutritionEntry) => handleSaveMobileEntry({
    mealType: entry.mealType,
    foods: entry.foods,
    totalCalories: entry.totalCalories,
    totalProtein: entry.totalProtein,
    totalCarbs: entry.totalCarbs,
    totalFat: entry.totalFat,
    loggedAt: nowLocalForPB(),
  }), [handleSaveMobileEntry])

  // ─── Daily quality score + coach badge notifications ─────────────────────────
  const entries = useMemo(() => getEntriesForDate(selectedDate), [getEntriesForDate, selectedDate])
  const dailyTotals = useMemo(() => getDailyTotals(selectedDate), [getDailyTotals, selectedDate])
  const weeklyHistory = useMemo(() => getWeeklyHistory(), [getWeeklyHistory])

  // ─── Sync widget snapshot whenever today's totals, goals, racha or agua change ─
  // dailyInsight en deps: la racha de comidas la calcula upsertDailyInsight (más
  // abajo) de forma async, así que el primer sync del día puede llegar con
  // mealStreak desactualizado hasta que ese efecto resuelva y este se re-dispare.
  useEffect(() => {
    if (selectedDate === todayStr()) {
      void syncNutritionWidget(dailyTotals, goals ?? null, {
        mealStreak: dailyInsight?.streaks?.currentGood ?? 0,
        mealStreakToday: dailyInsight?.periodStart === todayStr()
          && (dailyInsight.overallScore === 'A' || dailyInsight.overallScore === 'B'),
      }, {
        waterMl: waterTotal,
        waterGoalMl: waterGoal,
      })
    }
  }, [dailyTotals, goals, selectedDate, dailyInsight, waterTotal, waterGoal])

  const dailyQualityScore = useMemo<QualityScore | undefined>(
    () => computeDailyQualityScore(entries),
    [entries],
  )

  // Badges nuevos → cola del dialog de celebración (#231); el haptic lo
  // dispara el propio dialog al mostrar cada badge.
  const [badgeQueue, setBadgeQueue] = useState<BadgeType[]>([])
  useEffect(() => {
    if (!dailyQualityScore || selectedDate !== todayStr()) return
    upsertDailyInsight(selectedDate, dailyQualityScore, entries).then(({ newBadges }) => {
      const earned = newBadges.filter(badge => BADGE_DEFINITIONS[badge])
      if (earned.length) setBadgeQueue(q => [...q, ...earned])
    }).catch((e) => { Sentry.captureException(e, { tags: { feature: 'nutrition', op: 'upsert_daily_insight' } }) })
  }, [dailyQualityScore, selectedDate]) // eslint-disable-line react-hooks/exhaustive-deps

  // ─── Missed goals alert (US-15) ──────────────────────────────────────────────
  const missedGoalsAlert = useMemo(() => {
    if (!goals) return false
    const last3 = weeklyHistory.slice(3, 6)
    const missed = last3.filter(d => d.calories > 0 && d.calories < goals.dailyCalories * 0.7)
    return missed.length >= 2
  }, [weeklyHistory, goals])

  // ─── Remaining macros (siempre de HOY: alimentan el plan IA en PLANIFICAR,
  // que planifica el día en curso aunque se esté inspeccionando otra fecha) ────
  const todayTotals = useMemo(() => getDailyTotals(todayStr()), [getDailyTotals])
  const todayEntries = useMemo(() => getEntriesForDate(todayStr()), [getEntriesForDate])
  const remaining = useMemo(() => {
    if (!goals) return { calories: 0, protein: 0, carbs: 0, fat: 0 }
    return {
      calories: goals.dailyCalories - todayTotals.calories,
      protein: goals.dailyProtein - todayTotals.protein,
      carbs: goals.dailyCarbs - todayTotals.carbs,
      fat: goals.dailyFat - todayTotals.fat,
    }
  }, [goals, todayTotals])

  const loggedMealTypes = useMemo(
    () => [...new Set(todayEntries.map(e => e.mealType))],
    [todayEntries]
  )

  // ─── Save goals ──────────────────────────────────────────────────────────────
  const handleSaveGoals = useCallback(async (newGoals: NutritionGoal) => {
    // Wizard saves are user-reviewed/editable on the last step → 'manual'.
    await saveGoals({ ...newGoals, source: 'manual' })
    // Best-effort sync users.primary_goal (never blocks the save on failure).
    void syncUserPrimaryGoal(userId, newGoals.goal)
    // Registra el cambio venga de donde venga (picker → Ajustar, o el propio wizard).
    if (goals && newGoals.goal !== goals.goal) {
      op.track('goal_changed', { from: goals.goal, to: newGoals.goal, applied_recommended: false })
    }
    setShowGoalSetup(false)
    setPendingGoal(null)
  }, [saveGoals, userId, goals])

  // #243 F4b: aplicar el rango recomendado tal cual (sin pasar por el wizard).
  const handleApplyGoal = useCallback(async (goal: NutritionGoalType, preview: NutritionGoal) => {
    await saveGoals({ ...preview, source: 'auto' })
    void syncUserPrimaryGoal(userId, goal)
    if (goals) op.track('goal_changed', { from: goals.goal, to: goal, applied_recommended: true })
  }, [saveGoals, userId, goals])

  const handleAdjustGoal = useCallback((goal: NutritionGoalType) => {
    setShowDetail(false)
    setPendingGoal(goal)
    setShowGoalSetup(true)
  }, [])

  const handleCalculateMacros = useCallback((
    weight: number, height: number, age: number, sex: Sex,
    activityLevel: ActivityLevel, goal: NutritionGoalType, pace?: string,
  ) => {
    const result = calculateMacros(weight, height, age, sex, activityLevel, goal, isNutritionPace(pace) ? pace : undefined)
    return {
      dailyCalories: result.dailyCalories,
      dailyProtein: result.dailyProtein,
      dailyCarbs: result.dailyCarbs,
      dailyFat: result.dailyFat,
    }
  }, [calculateMacros])

  const handleSavePlannedMeal = useCallback(async (meal: PlannedMeal) => {
    const food: FoodItem = {
      name: meal.label,
      portionAmount: 1,
      portionUnit: 'unidad',
      unitWeightInGrams: 0,
      calories: meal.calories,
      protein: meal.protein,
      carbs: meal.carbs,
      fat: meal.fat,
      baseCal100: meal.calories,
      baseProt100: meal.protein,
      baseCarbs100: meal.carbs,
      baseFat100: meal.fat,
      tags: ['plan-ia'],
    }
    await saveEntry({
      user: userId || undefined,
      mealType: meal.meal_type,
      foods: [food],
      totalCalories: meal.calories,
      totalProtein: meal.protein,
      totalCarbs: meal.carbs,
      totalFat: meal.fat,
      aiModel: 'meal-plan',
      source: 'ai_daily_plan',
      loggedAt: nowLocalForPB(),
    })
  }, [saveEntry, userId])

  // Stable dashboard callbacks (so memoized meal cards don't re-render on every
  // parent render). Duplicate surfaces save failures instead of losing the meal.
  const handleDuplicateEntry = useCallback(async (entry: NutritionEntry) => {
    haptics.medium()
    try {
      await saveEntry({
        user: userId || undefined,
        mealType: entry.mealType,
        foods: entry.foods.map(f => ({ ...f })),
        totalCalories: entry.totalCalories,
        totalProtein: entry.totalProtein,
        totalCarbs: entry.totalCarbs,
        totalFat: entry.totalFat,
        loggedAt: nowLocalForPB(),
      })
    } catch (e) {
      Sentry.captureException(e, { tags: { feature: 'nutrition', op: 'duplicate_meal_entry' } })
      haptics.error()
      Alert.alert(t('nutrition.logger.saveError', { defaultValue: 'No se pudo guardar' }))
    }
  }, [saveEntry, userId, t])

  const handleEditEntry = useCallback((entry: NutritionEntry) => {
    haptics.medium()
    setEditingEntry(entry)
    setLoggerVisible(true)
  }, [])

  const isToday = selectedDate === todayStr()

  // ─── Date navigation helpers ─────────────────────────────────────────────────
  const goToPrevDay = useCallback(() => { haptics.light(); setSelectedDate(d => addDays(d, -1)) }, [])
  const goToNextDay = useCallback(() => { haptics.light(); setSelectedDate(d => addDays(d, 1)) }, [])
  const goToToday = useCallback(() => { haptics.medium(); setSelectedDate(todayStr()) }, [])

  const nutritionHeader = (
    <View className="pt-4 pb-2 flex-row items-start justify-between">
      <View className="flex-1">
        <Text className="font-mono text-[10px] uppercase tracking-[4px] text-muted-foreground mb-1">{t('nutrition.subtitle')}</Text>
        <Text className="font-bebas text-4xl text-foreground">{t('nutrition.title')}</Text>
      </View>
      <View className="mt-1"><ProfileAvatarButton /></View>
    </View>
  )
  const nutritionTabs = (
    <View className="flex-row mb-4 border-b border-border">
      {(['today', 'plan', 'fasting'] as const).map(tab => (
        <Pressable
          key={tab}
          accessibilityRole="tab"
          accessibilityState={{ selected: activeTab === tab }}
          onPress={() => { haptics.selection(); setActiveTab(tab) }}
          className={cn('flex-1 min-h-11 items-center justify-center pb-2.5 -mb-px border-b-2', activeTab === tab ? 'border-lime-400' : 'border-transparent')}
        >
          <Text className={cn('font-bebas text-base tracking-[2px]', activeTab === tab ? 'text-lime-400' : 'text-muted-foreground')}>
            {tab === 'fasting' ? t('fasting.title') : t(`nutrition.tabs.${tab}`)}
          </Text>
        </Pressable>
      ))}
    </View>
  )

  // Ayunos funciona sin configurar previamente las metas de nutrición.
  if (activeTab === 'fasting') {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        <ScrollView contentContainerClassName="px-4 pb-10" keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
          {nutritionHeader}
          {nutritionTabs}
          <FastingPanel fasting={fasting} />
        </ScrollView>
      </SafeAreaView>
    )
  }

  // ─── Loading skeleton ────────────────────────────────────────────────────────
  // Solo se espera al perfil cuando toca estrenar el wizard: congela sus props
  // en `useState`, así que montarlo antes lo deja vacío para siempre. En modo
  // edición el pre-relleno sale de `goals`, ya cargado.
  if (!isReady || (!goals && !profileLoaded)) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        <View className="px-4">
          {nutritionHeader}
          {nutritionTabs}
        </View>
        <View className="px-4 gap-3 mt-4">
          {[1, 2, 3].map(i => (
            <View key={i} className="h-20 bg-muted rounded-xl opacity-50" />
          ))}
        </View>
      </SafeAreaView>
    )
  }

  // ─── Goal setup (first run, or editing/changing goals) ───────────────────────
  if (!goals || showGoalSetup) {
    return (
      <SafeAreaView className="flex-1 bg-background" edges={['top']}>
        <ScrollView contentContainerClassName="px-4 pb-10" keyboardShouldPersistTaps="handled">
          {nutritionHeader}
          {nutritionTabs}
          <FastingOverview fasting={fasting} onOpen={() => setActiveTab('fasting')} />
          <NutritionGoalSetup
            onSave={handleSaveGoals}
            onCancel={goals ? () => { setShowGoalSetup(false); setPendingGoal(null) } : undefined}
            calculateMacros={handleCalculateMacros}
            initialWeight={goals ? goals.weight : profileData.weight}
            initialHeight={goals ? goals.height : profileData.height}
            initialAge={goals ? goals.age : profileData.age}
            initialSex={goals ? goals.sex : profileData.sex}
            initialActivityLevel={goals ? goals.activityLevel : profileData.activityLevel}
            initialGoal={goals ? (pendingGoal ?? goals.goal) : profileData.goalType}
            initialPace={profileData.pace}
          />
        </ScrollView>
      </SafeAreaView>
    )
  }

  // ─── Main nutrition screen ────────────────────────────────────────────────────
  const openLogger = () => { haptics.medium(); setLoggerVisible(true) }
  const repeatMeal = (entry: NutritionEntry) => {
    handleQuickAddFrequent(entry).catch((e) => {
      Sentry.captureException(e, { tags: { feature: 'nutrition', op: 'quick_add_recent_entry' } })
      haptics.error()
      Alert.alert(t('nutrition.logger.saveError'))
    })
  }

  return (
    <SafeAreaView className="flex-1 bg-background" edges={['top']}>
      <ScrollView
        contentContainerClassName="px-4 pb-10"
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
      >
        {nutritionHeader}
        {nutritionTabs}

        {/* ── HOY: registrar rápido, y poco más ── */}
        {activeTab === 'today' && (
          <View className="gap-3">
            <DayHero
              date={selectedDate}
              isToday={isToday}
              totals={dailyTotals}
              goals={goals}
              onPrevDay={goToPrevDay}
              onNextDay={goToNextDay}
              onToday={goToToday}
              onOpenDetail={() => { haptics.light(); setShowDetail(true) }}
              onLog={openLogger}
            />
            <View>
              <MealList
                entries={entries}
                onDeleteEntry={deleteEntry}
                onDuplicateEntry={handleDuplicateEntry}
                onEditEntry={handleEditEntry}
                selectedDate={selectedDate}
                entryCosts={spendData?.costByEntry}
                suggestion={frequentMeals[0]}
                onRepeat={repeatMeal}
              />
              <WaterRow
                total={waterTotal}
                goal={waterGoal}
                onAdd={isToday ? addWater : undefined}
                adding={waterAdding}
                onPress={() => setShowDetail(true)}
              />
            </View>
          </View>
        )}

        {/* ── PLANIFICAR: qué como ahora → despensa → semana ── */}
        {activeTab === 'plan' && (
          <View className="gap-4">
            {/* Siempre planifica HOY; se oculta solo sin presupuesto */}
            <DailyMealPlan
              remaining={remaining}
              loggedMealTypes={loggedMealTypes}
              onSaveMeal={handleSavePlannedMeal}
            />

            <View className="border-t border-border">
              <LinkRow
                title={t('pantry.title')}
                hint={pantryCount > 0 ? t('nutrition.planHub.pantryHint', { count: pantryCount }) : t('nutrition.planHub.empty')}
                icon={<Package size={16} color="#38bdf8" />}
                onPress={() => router.push('/pantry')}
              />
              <LinkRow
                title={t('nutrition.planHub.week')}
                hint={t('nutrition.planHub.weekHint')}
                icon={<CalendarDays size={16} color="#38bdf8" />}
                right={<DisclosureChevron open={showWeek} size={16} color={colors.mutedForeground} />}
                onPress={() => { haptics.light(); setWeekOpened(true); setShowWeek(v => !v) }}
              />
            </View>

            {weekOpened && (
              <View className={cn('gap-6', !showWeek && 'hidden')}>
                <PantryPlanSection userId={userId} goals={pantryGoals} />
                <WeeklyMealPlan
                  activePlan={weeklyPlan}
                  planDays={weeklyPlanDays}
                  isLoading={weeklyLoading}
                  goals={goals}
                  getDailyTotals={getDailyTotals}
                  onGenerate={() => generateWeeklyPlan(goals).then(() => {})}
                  onRegenerateDay={regenerateWeeklyDay}
                  onLogMeal={logWeeklyMeal}
                  onDeleteMeal={deleteWeeklyMeal}
                  onArchive={archiveWeeklyPlan}
                  onRefresh={refreshWeeklyPlan}
                  hasPantry={pantryPlan.hasPantry}
                  onGenerateFromPantry={() => pantryPlan.generateWeek(pantryGoals)}
                />
              </View>
            )}
          </View>
        )}
      </ScrollView>

      <DayDetailModal
        visible={showDetail}
        onClose={() => setShowDetail(false)}
        consumed={dailyTotals.calories}
        target={goals.dailyCalories}
        quality={dailyQualityScore}
        missedGoals={missedGoalsAlert}
        stats={
          <>
            <WaterTracker
              todayTotal={waterTotal}
              goal={waterGoal}
              onAdd={isToday ? addWater : undefined}
              onSetGoal={setWaterGoal}
              adding={waterAdding}
            />
            {isToday && spendData?.summary && spendData.summary.mealsWithCost > 0 && (
              <SpendCard spend={spendData.summary} />
            )}
          </>
        }
        coach={
          <>
            <CoachInsights
              entries={entries}
              dailyInsight={dailyInsight}
              weeklyInsight={weeklyInsight}
              badges={badges}
              generatingWeekly={generatingWeekly}
              onGenerateWeekly={() => {
                generateWeeklyInsight(todayStr(), allEntries, (authUser as { primary_goal?: string } | null)?.primary_goal || goals?.goal).catch((e) => { Sentry.captureException(e, { tags: { feature: 'nutrition', op: 'generate_weekly_insight' } }) })
              }}
            />
            <WeeklyNutritionChart history={weeklyHistory} calorieGoal={goals.dailyCalories} />
          </>
        }
        actions={
          <>
            <ChangeGoalCard
              goals={goals}
              pace={profileData.pace}
              onAdjust={handleAdjustGoal}
              onApply={handleApplyGoal}
            />
            {entries.length > 0 && (
              <NutritionShareButton
                date={selectedDate}
                totals={dailyTotals}
                goals={goals}
                waterMl={waterTotal}
                waterGoal={waterGoal}
                qualityScore={dailyQualityScore}
                mealCount={entries.length}
                userName={(authUser?.display_name as string) || (authUser?.name as string) || 'Atleta'}
                avatarUrl={authUser ? getUserAvatarUrl(authUser as any, '200x200') : null}
                referralCode={(authUser?.referral_code as string) || null}
                entries={entries}
              />
            )}
          </>
        }
      />

      {/* Meal logger bottom sheet */}
      <MealLoggerSheet
        visible={loggerVisible}
        onClose={() => { setLoggerVisible(false); setEditingEntry(null); setLoggerMode(undefined) }}
        initialMode={loggerMode}
        onAnalyze={handleAnalyze}
        onSave={handleSaveMobileEntry}
        onSaved={pantryDepletion.runMatch}
        userId={userId}
        dailyTotals={dailyTotals}
        goals={goals}
        getRecentEntries={getRecentEntries}
        editEntry={editingEntry}
        frequentMeals={isToday ? frequentMeals : undefined}
        onQuickAdd={handleQuickAddFrequent}
      />
      {/* Se presenta recién al CERRAR el logger: iOS no soporta dos Modals hermanos
          visibles a la vez, y así el sheet aparece después de la pantalla de éxito. */}
      <PantryDepleteSheet
        rows={loggerVisible ? null : pantryDepletion.rows}
        onConfirm={pantryDepletion.confirm}
        onDismiss={pantryDepletion.dismiss}
      />
      {/* Celebración de badges (#231) — mismo gating que PantryDepleteSheet:
          no montar mientras el logger esté abierto (iOS, Modals hermanos). */}
      <BadgeCelebrationDialog
        badges={loggerVisible ? [] : badgeQueue}
        onDone={() => setBadgeQueue([])}
      />
    </SafeAreaView>
  )
}
