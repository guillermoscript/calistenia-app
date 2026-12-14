/** Agua en una fila: total del día y +250 ml. El resto vive en el detalle. */
import { ActivityIndicator, Pressable, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Droplets } from 'lucide-react-native'
import { Text } from '@/components/ui/text'
import { LinkRow } from '@/components/home/today-parts'
import { haptics } from '@/lib/haptics'

interface WaterRowProps {
  total: number // ml
  goal: number // ml
  /** Ausente = día pasado, solo lectura. */
  onAdd?: (ml: number) => void
  adding?: boolean
  onPress: () => void
}

export default function WaterRow({ total, goal, onAdd, adding, onPress }: WaterRowProps) {
  const { t, i18n } = useTranslation()
  const liters = (ml: number) => (ml / 1000).toLocaleString(i18n.language, { maximumFractionDigits: 2 })
  return (
    <LinkRow
      title={`${t('nutrition.water')} · ${liters(total)} L`}
      hint={t('nutrition.waterOf', { goal: liters(goal) })}
      icon={<Droplets size={16} color="#38bdf8" />}
      onPress={onPress}
      right={onAdd ? (
        <Pressable
          onPress={() => { if (!adding) { haptics.light(); onAdd(250) } }}
          disabled={adding}
          accessibilityRole="button"
          accessibilityLabel={`${t('nutrition.water')} +250 ml`}
          className="h-11 min-w-[88px] items-center justify-center rounded-[10px] border border-border px-3 active:bg-sky-400/10"
        >
          {adding
            ? <ActivityIndicator size="small" color="#38bdf8" />
            : <Text className="font-mono text-[10px] uppercase tracking-[1px] text-sky-400">+250 ml</Text>}
        </Pressable>
      ) : <View />}
    />
  )
}
