import { Pressable, View } from 'react-native'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import { haptics } from '@/lib/haptics'

/** Marca de selección única: anillo vacío o relleno lima. */
export function RadioDot({ active }: { active: boolean }) {
  return (
    <View
      className={cn('size-5 shrink-0 rounded-full', active ? 'border-[6px] border-lime' : 'border-[1.5px] border-muted-foreground/40')}
    />
  )
}

/** Control segmentado: opciones cortas y excluyentes en una sola fila. */
export function Segmented({
  options, value, onChange,
}: {
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <View className="flex-row gap-1 rounded-[14px] border border-border p-1">
      {options.map((o) => {
        const active = value === o.value
        return (
          <Pressable
            key={o.value}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            onPress={() => { haptics.selection(); onChange(o.value) }}
            className={cn('h-11 flex-1 items-center justify-center rounded-[10px]', active ? 'bg-lime' : 'active:bg-lime/10')}
          >
            <Text className={cn('text-[13px]', active ? 'font-sans-bold text-lime-foreground' : 'text-muted-foreground')}>
              {o.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}
