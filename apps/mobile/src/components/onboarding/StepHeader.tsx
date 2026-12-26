import { View } from 'react-native'
import { Text } from '@/components/ui/text'

/** Título Bebas + descripción, alineados a la izquierda. Común a todos los pasos. */
export function StepHeader({ title, description }: { title: string; description?: string }) {
  return (
    <View className="mb-7">
      <Text className="font-bebas text-[40px] leading-[42px] tracking-wide text-foreground">{title}</Text>
      {description ? (
        <Text className="mt-2.5 text-sm leading-5 text-muted-foreground">{description}</Text>
      ) : null}
    </View>
  )
}
