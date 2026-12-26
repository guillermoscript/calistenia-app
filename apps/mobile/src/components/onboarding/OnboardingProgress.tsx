import { Pressable, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useColorScheme } from 'nativewind'
import { ChevronLeft } from 'lucide-react-native'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'

interface Props {
  /** Número 1-based de la pregunta actual. */
  current: number
  total: number
  onBack?: (() => void) | null
}

/**
 * Cabecera de las preguntas: volver, un tramo por pregunta y «n/N». Solo cuenta
 * los pasos que preguntan algo (ni la bienvenida ni el cierre).
 */
export function OnboardingProgress({ current, total, onBack }: Props) {
  const { t } = useTranslation()
  const { colorScheme } = useColorScheme()

  return (
    <View className="mb-6 h-11 flex-row items-center gap-3">
      {onBack ? (
        <Pressable
          onPress={onBack}
          accessibilityRole="button"
          accessibilityLabel={t('onboarding.back')}
          className="-ml-3 size-11 items-center justify-center rounded-full active:bg-lime/10"
        >
          <ChevronLeft size={22} color={colorScheme === 'light' ? '#141414' : '#fafafa'} />
        </Pressable>
      ) : null}
      <View
        accessible
        accessibilityRole="progressbar"
        accessibilityLabel={t('onboarding.stepOf', { current, total })}
        className="flex-1 flex-row gap-1"
      >
        {Array.from({ length: total }, (_, i) => (
          <View key={i} className={cn('h-[3px] flex-1 rounded-full', i < current ? 'bg-lime' : 'bg-border')} />
        ))}
      </View>
      <Text className="font-mono text-[11px] tracking-[2px] text-muted-foreground">{current}/{total}</Text>
    </View>
  )
}
