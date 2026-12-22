import { Pressable, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Image } from 'expo-image'
import { Moon, Sun, Sunrise, Sunset, type LucideIcon } from 'lucide-react-native'
import { Kicker } from '@/components/ui/kicker'
import { COLORS } from '@/lib/theme'
import { LIME } from '@/components/training/constants'
import { RadioDot } from './Choice'
import { Text } from '@/components/ui/text'
import { StepHeader } from './StepHeader'
import { StepFooter } from './StepFooter'
import { cn } from '@/lib/utils'
import { haptics } from '@/lib/haptics'
import {
  TRAINING_TIME_PRESETS,
  formatReminderTime,
  type TrainingTimePresetId,
} from '@calistenia/core/lib/onboarding-reminder'

export type { TrainingTimePresetId }

const PRESET_ICONS: Record<TrainingTimePresetId, LucideIcon> = {
  morning: Sunrise, midday: Sun, afternoon: Sunset, evening: Moon,
}

interface Props {
  preset: TrainingTimePresetId
  onChange: (preset: TrainingTimePresetId) => void
  onContinue: () => void
  onSkip: () => void
  saving: boolean
  permissionDenied: boolean
}

/**
 * Paso de onboarding «¿a qué hora sueles entrenar?» (#695). Deja programado un
 * `workout_reminders` por defecto: sin este paso el recordatorio solo se
 * descubría entrando a Ajustes, y casi nadie volvía a ver la app un segundo día.
 */
export function StepReminder({
  preset, onChange, onContinue, onSkip, saving, permissionDenied,
}: Props) {
  const { t } = useTranslation()

  return (
    <View className="flex-1">
      <StepHeader title={t('onboarding.reminderTitle')} description={t('onboarding.reminderSubtitle')} />

      <View className="-mt-1 border-b border-border">
        {TRAINING_TIME_PRESETS.map((p) => {
          const active = preset === p.id
          const Icon = PRESET_ICONS[p.id]
          return (
            <Pressable
              key={p.id}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => { haptics.selection(); onChange(p.id) }}
              className="h-[68px] flex-row items-center gap-4 border-t border-border active:bg-lime/10"
            >
              <Icon size={22} color={active ? LIME : COLORS.mutedIcon} />
              <Text className={cn('flex-1 font-sans-medium text-[15px]', active ? 'text-lime' : 'text-foreground')}>
                {t(p.labelKey)}
              </Text>
              <Text className={cn('font-bebas text-2xl tracking-wide', active ? 'text-foreground' : 'text-muted-foreground')}>
                {formatReminderTime(p.hour, p.minute)}
              </Text>
              <RadioDot active={active} />
            </Pressable>
          )
        })}
      </View>

      <View className="mt-7 gap-2.5">
        <Kicker>{t('onboarding.reminderExample')}</Kicker>
        <View className="flex-row items-center gap-3 rounded-[18px] bg-muted p-3.5">
          <View className="size-10 items-center justify-center rounded-[10px] bg-black">
            <Image source={require('../../../assets/images/splash-icon.png')} style={{ width: 44, height: 44 }} contentFit="contain" />
          </View>
          <View className="flex-1">
            <Text className="font-sans-bold text-[13px] text-foreground">{t('onboarding.reminderExampleTitle')}</Text>
            <Text className="mt-0.5 text-xs text-muted-foreground">{t('onboarding.reminderExampleBody')}</Text>
          </View>
        </View>
      </View>

      {permissionDenied ? (
        <Text className="mt-4 text-center text-xs text-muted-foreground">
          {t('onboarding.reminderPermissionDenied')}
        </Text>
      ) : null}

      <StepFooter
        onContinue={onContinue}
        saving={saving}
        continueLabel={t('onboarding.reminderContinue')}
        onSkip={onSkip}
        skipLabel={t('onboarding.reminderSkip')}
      />
    </View>
  )
}
