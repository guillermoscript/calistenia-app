/**
 * Tarjeta principal de HOY: cambio de día, calorías que quedan, macros y el
 * único botón grande de la pantalla. Tocar el anillo abre el detalle del día.
 */
import { View, Pressable } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Camera, ChevronLeft, ChevronRight } from 'lucide-react-native'
import { Gesture, GestureDetector } from 'react-native-gesture-handler'
import { runOnJS } from 'react-native-reanimated'

import { Text } from '@/components/ui/text'
import { PrimaryAction, TodayCard } from '@/components/home/today-parts'
import { cn } from '@/lib/utils'
import { useThemeColors } from '@/lib/theme'
import { useCountUp } from '@/lib/use-count-up'
import type { DailyTotals } from '@calistenia/core/types'
import ProgressRing from './ProgressRing'

interface DayHeroProps {
  date: string
  isToday: boolean
  totals: DailyTotals
  goals: { dailyCalories: number; dailyProtein: number; dailyCarbs: number; dailyFat: number }
  onPrevDay: () => void
  onNextDay: () => void
  onToday: () => void
  onOpenDetail: () => void
  onLog: () => void
}

function Macro({ label, current, target, color }: { label: string; current: number; target: number; color: string }) {
  const over = target > 0 && current > target
  return (
    <View className="flex-1 gap-1.5">
      <Text className="font-mono text-[10px] uppercase tracking-[1px] text-muted-foreground" numberOfLines={1}>{label}</Text>
      <View className="flex-row items-baseline gap-1">
        <Text className={cn('font-bebas text-2xl leading-none', over ? 'text-red-400' : 'text-foreground')}>{Math.round(current)}</Text>
        <Text className="font-mono text-[10px] text-muted-foreground" numberOfLines={1}>/ {Math.round(target)} g</Text>
      </View>
      <View className="h-1 overflow-hidden rounded-full bg-border">
        <View className={cn('h-1 rounded-full', over ? 'bg-red-400' : color)} style={{ width: `${target > 0 ? Math.min(current / target, 1) * 100 : 0}%` }} />
      </View>
    </View>
  )
}

export default function DayHero({ date, isToday, totals, goals, onPrevDay, onNextDay, onToday, onOpenDetail, onLog }: DayHeroProps) {
  const { t, i18n } = useTranslation()
  const colors = useThemeColors()

  const remaining = Math.round(goals.dailyCalories - totals.calories)
  const over = remaining < 0
  const shown = useCountUp(Math.abs(remaining))

  const day = new Date(`${date}T12:00:00`).toLocaleDateString(i18n.language, { weekday: 'short', day: 'numeric', month: 'short' })

  const swipe = Gesture.Pan()
    .activeOffsetX([-20, 20])
    .failOffsetY([-15, 15])
    .onEnd((e) => {
      if (e.translationX < -60 && !isToday) runOnJS(onNextDay)()
      else if (e.translationX > 60) runOnJS(onPrevDay)()
    })

  return (
    <GestureDetector gesture={swipe}>
      <View>
        <TodayCard label={t('nutrition.summary.title')}>
          <View className="-mx-3 -my-2.5 flex-row items-center justify-between">
            <Pressable onPress={onPrevDay} accessibilityRole="button" accessibilityLabel={t('nutrition.previousDay')} className="size-11 items-center justify-center active:opacity-60">
              <ChevronLeft size={18} color={colors.mutedForeground} />
            </Pressable>
            <Pressable onPress={onToday} disabled={isToday} className="min-h-11 flex-1 items-center justify-center">
              <Text className="font-mono text-[10px] uppercase tracking-[2px] text-foreground" numberOfLines={1}>
                {isToday ? `${t('common.today')} · ${day}` : day}
              </Text>
              {!isToday && (
                <Text className="font-mono text-[10px] uppercase tracking-[2px] text-lime">{t('common.today')}</Text>
              )}
            </Pressable>
            <Pressable onPress={onNextDay} disabled={isToday} accessibilityRole="button" accessibilityLabel={t('nutrition.nextDay')} className={cn('size-11 items-center justify-center active:opacity-60', isToday && 'opacity-30')}>
              <ChevronRight size={18} color={colors.mutedForeground} />
            </Pressable>
          </View>

          <Pressable onPress={onOpenDetail} accessibilityRole="button" accessibilityLabel={t('nutrition.dayDetail.open')} className="items-center active:opacity-80">
            <ProgressRing
              progress={goals.dailyCalories > 0 ? totals.calories / goals.dailyCalories : 0}
              size={164}
              color={over ? '#f87171' : undefined}
            >
              <Text className="font-bebas text-[40px] leading-none text-foreground">{shown}</Text>
              <Text className="mt-1 font-mono text-[10px] uppercase tracking-[1px] text-muted-foreground">
                {t(over ? 'nutrition.kcalOver' : 'nutrition.kcalLeft')}
              </Text>
            </ProgressRing>
          </Pressable>

          <View className="flex-row gap-3">
            <Macro label={t('nutrition.protein')} current={totals.protein} target={goals.dailyProtein} color="bg-sky-400" />
            <Macro label={t('nutrition.carbs')} current={totals.carbs} target={goals.dailyCarbs} color="bg-amber-400" />
            <Macro label={t('nutrition.fat')} current={totals.fat} target={goals.dailyFat} color="bg-pink-400" />
          </View>

          <PrimaryAction label={t('nutrition.logMeal')} onPress={onLog} icon={<Camera size={18} color={colors.background} />} />
        </TodayCard>
      </View>
    </GestureDetector>
  )
}
