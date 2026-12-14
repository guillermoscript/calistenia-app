/**
 * Detalle del día: lo que no hace falta para registrar rápido (calidad, agua
 * completa, gasto, coach, cambiar objetivo, compartir).
 */
import { useState, type ReactNode } from 'react'
import { Modal, Platform, Pressable, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useTranslation } from 'react-i18next'
import { BarChart3, ChevronLeft, Info } from 'lucide-react-native'
import { Text } from '@/components/ui/text'
import { LinkRow } from '@/components/home/today-parts'
import { DisclosureChevron } from '@/components/ui/disclosure-chevron'
import { haptics } from '@/lib/haptics'
import { useThemeColors } from '@/lib/theme'
import type { QualityScore } from '@calistenia/core/types'
import ScoreCriteriaSheet from './ScoreCriteriaSheet'

interface DayDetailModalProps {
  visible: boolean
  onClose: () => void
  consumed: number
  target: number
  quality?: QualityScore
  missedGoals: boolean
  /** Agua, gasto. */
  stats: ReactNode
  /** Contenido plegable del coach. */
  coach: ReactNode
  /** Cambiar objetivo y compartir. */
  actions: ReactNode
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <View className="flex-1 gap-1">
      <Text className="font-bebas text-[32px] leading-none text-foreground">{value}</Text>
      <Text className="font-mono text-[10px] uppercase tracking-[1px] text-muted-foreground">{label}</Text>
    </View>
  )
}

export default function DayDetailModal({ visible, onClose, consumed, target, quality, missedGoals, stats, coach, actions }: DayDetailModalProps) {
  const { t } = useTranslation()
  const colors = useThemeColors()
  const [showCoach, setShowCoach] = useState(false)
  const [showCriteria, setShowCriteria] = useState(false)
  const remaining = Math.round(target - consumed)

  return (
    <Modal visible={visible} animationType="slide" presentationStyle={Platform.OS === 'ios' ? 'pageSheet' : 'fullScreen'} onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-background">
        <View className="flex-row items-center gap-2 px-2 py-2">
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('common.back')} className="size-11 items-center justify-center active:opacity-60">
            <ChevronLeft size={22} color={colors.mutedForeground} />
          </Pressable>
          <Text className="font-bebas text-3xl text-foreground">{t('nutrition.dayDetail.title')}</Text>
        </View>

        <ScrollView contentContainerClassName="px-4 pb-10 gap-5" showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View className="flex-row gap-3 rounded-xl border border-border bg-card p-[18px]">
            <Figure value={String(Math.round(consumed))} label={t('nutrition.dayDetail.eaten')} />
            <Figure value={String(Math.abs(remaining))} label={t(remaining < 0 ? 'nutrition.dayDetail.over' : 'nutrition.dayDetail.left')} />
            {quality ? (
              <Pressable onPress={() => { haptics.light(); setShowCriteria(true) }} accessibilityRole="button" className="flex-1 gap-1 active:opacity-60">
                <Text className="font-bebas text-[32px] leading-none text-lime">{quality}</Text>
                <View className="flex-row items-center gap-1">
                  <Text className="font-mono text-[10px] uppercase tracking-[1px] text-muted-foreground">{t('nutrition.dayDetail.quality')}</Text>
                  <Info size={10} color={colors.mutedForeground} />
                </View>
              </Pressable>
            ) : <Figure value="—" label={t('nutrition.dayDetail.quality')} />}
          </View>

          {missedGoals && (
            <View className="flex-row gap-3 px-1">
              <View className="w-1 shrink-0 rounded-full bg-amber-400/60" />
              <View className="flex-1">
                <Text className="font-sans-medium text-sm text-amber-400">{t('nutrition.missedGoalsTitle')}</Text>
                <Text className="mt-0.5 text-xs leading-relaxed text-muted-foreground">{t('nutrition.missedGoalsDesc')}</Text>
              </View>
            </View>
          )}

          {stats}

          <View className="border-t border-border">
            <LinkRow
              title={t('nutrition.coach.title')}
              hint={t('nutrition.dayDetail.coachHint')}
              icon={<BarChart3 size={16} color="#38bdf8" />}
              right={<DisclosureChevron open={showCoach} size={16} color={colors.mutedForeground} />}
              onPress={() => { haptics.light(); setShowCoach(v => !v) }}
            />
          </View>
          {showCoach && <View className="gap-4">{coach}</View>}

          {actions}
        </ScrollView>

        <ScoreCriteriaSheet visible={showCriteria} onClose={() => setShowCriteria(false)} />
      </SafeAreaView>
    </Modal>
  )
}
