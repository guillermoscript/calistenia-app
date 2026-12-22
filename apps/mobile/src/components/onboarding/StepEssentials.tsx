import { Pressable, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  Dumbbell, Flame, HeartPulse, RefreshCw, Timer, Trophy, type LucideIcon,
} from 'lucide-react-native'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import { haptics } from '@/lib/haptics'
import { Kicker } from '@/components/ui/kicker'
import { COLORS } from '@/lib/theme'
import { LIME } from '@/components/training/constants'
import { RadioDot, Segmented } from './Choice'
import type { PrimaryGoal } from '@calistenia/core/types/onboarding'
import { StepHeader } from './StepHeader'
import { StepFooter } from './StepFooter'

/**
 * Paso «lo esencial» (#820), port nativo de la versión web. Objetivo + nivel;
 * el resto de campos finos vive en Perfil > Entrenamiento.
 */

interface Props {
  primaryGoal: PrimaryGoal | ''
  onPrimaryGoalChange: (goal: PrimaryGoal) => void
  level: string
  onLevelChange: (level: string) => void
  saving: boolean
  onContinue: () => void
  onSkip: () => void
}

export function StepEssentials({
  primaryGoal, onPrimaryGoalChange, level, onLevelChange, saving, onContinue, onSkip,
}: Props) {
  const { t } = useTranslation()

  const PRIMARY_GOALS: { value: PrimaryGoal; label: string; desc: string; Icon: LucideIcon }[] = [
    { value: 'ganar_musculo', label: t('onboarding.primaryGoalMuscle'), desc: t('onboarding.primaryGoalMuscleDesc'), Icon: Dumbbell },
    { value: 'perder_grasa', label: t('onboarding.primaryGoalFatLoss'), desc: t('onboarding.primaryGoalFatLossDesc'), Icon: Flame },
    { value: 'recomposicion', label: t('onboarding.primaryGoalRecomp'), desc: t('onboarding.primaryGoalRecompDesc'), Icon: RefreshCw },
    { value: 'resistencia', label: t('onboarding.primaryGoalEndurance'), desc: t('onboarding.primaryGoalEnduranceDesc'), Icon: Timer },
    { value: 'habilidades', label: t('onboarding.primaryGoalSkills'), desc: t('onboarding.primaryGoalSkillsDesc'), Icon: Trophy },
    { value: 'salud_general', label: t('onboarding.primaryGoalHealth'), desc: t('onboarding.primaryGoalHealthDesc'), Icon: HeartPulse },
  ]

  const LEVELS = [
    { value: 'principiante', label: t('onboarding.beginner'), desc: t('onboarding.beginnerDesc') },
    { value: 'intermedio', label: t('onboarding.intermediate'), desc: t('onboarding.intermediateDesc') },
    { value: 'avanzado', label: t('onboarding.advanced'), desc: t('onboarding.advancedDesc') },
  ]

  return (
    <View className="flex-1">
      <StepHeader title={t('onboarding.essentialsTitle')} description={t('onboarding.essentialsDesc')} />

      <View className="-mt-2">
        {PRIMARY_GOALS.map(({ value, label, desc, Icon }) => {
          const active = primaryGoal === value
          return (
            <Pressable
              key={value}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => { haptics.selection(); onPrimaryGoalChange(value) }}
              className="flex-row items-center gap-4 border-t border-border py-3 active:bg-lime/10"
            >
              <Icon size={22} color={active ? LIME : COLORS.mutedIcon} />
              <View className="flex-1">
                <Text className={cn('font-sans-medium text-[15px]', active ? 'text-lime' : 'text-foreground')}>{label}</Text>
                <Text className="mt-0.5 text-xs text-muted-foreground">{desc}</Text>
              </View>
              <RadioDot active={active} />
            </Pressable>
          )
        })}
      </View>

      <View className="gap-2.5 border-t border-border pt-3.5">
        <Kicker>{t('onboarding.yourLevel')}</Kicker>
        <Segmented options={LEVELS} value={level} onChange={onLevelChange} />
        <Text className="text-xs text-muted-foreground">
          {LEVELS.find((l) => l.value === level)?.desc} {t('onboarding.essentialsLevelWhy')}
        </Text>
      </View>

      <StepFooter onContinue={onContinue} saving={saving} disabled={!primaryGoal} onSkip={onSkip} />
    </View>
  )
}
