import { Pressable, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Rotate3d } from 'lucide-react-native'
import type { Exercise3d } from '@calistenia/core/lib/exercise3d'

import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import ExerciseStage from './ExerciseStage'

/** El ejercicio en 3D en movimiento; al tocarlo se abre la guía completa. */
export default function ExercisePreview({ model, name, paused, onPress, className }: {
  model: Exercise3d
  name: string
  paused?: boolean
  onPress: () => void
  className?: string
}) {
  const { t } = useTranslation()
  return (
    <Pressable
      onPress={onPress}
      className={cn('h-60 overflow-hidden rounded-xl border border-border bg-card active:opacity-80', className)}
      accessibilityRole="button"
      accessibilityLabel={t('exercise3d.open', { name })}
    >
      <ExerciseStage model={model} paused={paused} className="flex-1" />
      <View pointerEvents="none" className="absolute bottom-2.5 right-2.5 flex-row items-center gap-1.5 rounded-full bg-background/80 px-3 py-1.5">
        <Rotate3d size={14} color="white" />
        <Text className="text-[12px] text-foreground">{t('exercise3d.howTo')}</Text>
      </View>
    </Pressable>
  )
}
