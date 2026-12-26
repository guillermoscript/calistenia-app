import { useEffect } from 'react'
import { Pressable, View } from 'react-native'
import type { ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { ChevronLeft } from 'lucide-react-native'
import Animated, { useSharedValue, useAnimatedStyle, withTiming } from 'react-native-reanimated'
import { Text } from '@/components/ui/text'

interface Props {
  /** Índice 0-based del paso actual. */
  step: number
  totalSteps: number
  /** null en el primer paso y en el de cierre: no hay a dónde volver. */
  onBack?: (() => void) | null
  right?: ReactNode
}

/** Cabecera del flujo: «atrás», «Paso X de N», selector (slot) y barra continua. */
export function OnboardingProgress({ step, totalSteps, onBack, right }: Props) {
  const { t } = useTranslation()
  const pct = totalSteps > 1 ? Math.min(1, (step + 1) / totalSteps) : 1
  const width = useSharedValue(pct)

  useEffect(() => {
    width.value = withTiming(pct, { duration: 300 })
  }, [pct]) // eslint-disable-line react-hooks/exhaustive-deps

  const barStyle = useAnimatedStyle(() => ({ width: `${width.value * 100}%` }))

  return (
    <View className="mb-6">
      <View className="mb-3 h-9 flex-row items-center justify-between">
        <View className="flex-row items-center gap-2">
          {onBack ? (
            <Pressable
              onPress={onBack}
              hitSlop={8}
              accessibilityRole="button"
              accessibilityLabel={t('onboarding.back')}
              className="-ml-2 size-9 items-center justify-center rounded-md active:bg-lime/10"
            >
              <ChevronLeft size={22} className="text-foreground" color="currentColor" />
            </Pressable>
          ) : null}
          <Text className="font-mono text-[10px] uppercase tracking-[2px] text-muted-foreground">
            {t('onboarding.stepOf', { current: step + 1, total: totalSteps })}
          </Text>
        </View>
        {right}
      </View>
      <View className="h-[3px] overflow-hidden rounded-full bg-border">
        <Animated.View style={barStyle} className="h-full rounded-full bg-lime" />
      </View>
    </View>
  )
}
