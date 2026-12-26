import { Pressable, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import {
  Dumbbell, Flame, HeartPulse, RefreshCw, Timer, Trophy, type LucideIcon,
} from 'lucide-react-native'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import { haptics } from '@/lib/haptics'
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
    <View>
      <StepHeader title={t('onboarding.essentialsTitle')} description={t('onboarding.essentialsDesc')} />

      <View className="gap-6">
        <View className="gap-2">
          <Text className="font-mono text-[10px] uppercase tracking-[2px] text-muted-foreground">
            {t('onboarding.primaryGoal')}
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {PRIMARY_GOALS.map(({ value, label, desc, Icon }) => {
              const active = primaryGoal === value
              return (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => { haptics.selection(); onPrimaryGoalChange(value) }}
                  className={cn(
                    'min-w-[47%] flex-1 gap-1.5 rounded-md border p-3',
                    active ? 'border-lime bg-lime/10' : 'border-border active:bg-lime/10',
                  )}
                >
                  <Icon size={20} color="currentColor" className={active ? 'text-lime' : 'text-muted-foreground'} />
                  <Text className={cn('text-sm font-sans-medium', active ? 'text-lime' : 'text-foreground')}>{label}</Text>
                  <Text className="text-xs leading-4 text-muted-foreground">{desc}</Text>
                </Pressable>
              )
            })}
          </View>
        </View>

        <View className="gap-2">
          <View className="flex-row items-baseline justify-between gap-3">
            <Text className="font-mono text-[10px] uppercase tracking-[2px] text-muted-foreground">
              {t('onboarding.level')}
            </Text>
            <Text className="shrink text-right text-[11px] text-muted-foreground">
              {t('onboarding.essentialsLevelWhy')}
            </Text>
          </View>
          <View className="gap-2">
            {LEVELS.map((l) => {
              const active = level === l.value
              return (
                <Pressable
                  key={l.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => { haptics.selection(); onLevelChange(l.value) }}
                  className={cn(
                    'flex-row items-center gap-3 rounded-md border px-3.5 py-3',
                    active ? 'border-lime bg-lime/10' : 'border-border active:bg-lime/10',
                  )}
                >
                  <View
                    className={cn(
                      'size-4 shrink-0 rounded-full border-2',
                      active ? 'border-lime bg-lime' : 'border-muted-foreground/40',
                    )}
                  />
                  <View className="flex-1">
                    <Text className={cn('text-sm font-sans-medium', active ? 'text-lime' : 'text-foreground')}>{l.label}</Text>
                    <Text className="text-xs text-muted-foreground">{l.desc}</Text>
                  </View>
                </Pressable>
              )
            })}
          </View>
        </View>
      </View>

      <StepFooter onContinue={onContinue} saving={saving} disabled={!primaryGoal} onSkip={onSkip} />
    </View>
  )
}
