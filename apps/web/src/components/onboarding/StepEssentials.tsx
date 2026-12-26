import { useTranslation } from 'react-i18next'
import { Dumbbell, Flame, HeartPulse, RefreshCw, Timer, Trophy, type LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { PrimaryGoal } from '@calistenia/core/types/onboarding'
import { StepHeader } from './StepHeader'
import { StepFooter } from './StepFooter'
import { KICKER, RadioDot, Segmented } from './Choice'

/**
 * Paso «lo esencial» (#820): fusiona los antiguos StepGoals + StepTraining en
 * una sola pregunta de objetivo + nivel. El resto de campos finos que pedían
 * esos dos pasos (peso objetivo, cintura, actividad, ritmo, áreas de foco,
 * días de entreno, intensidad, objetivo libre) se movieron a «completa tu
 * perfil» (ProfilePage), accesible después del primer entreno — nunca se
 * pierden, solo dejan de bloquear el camino crítico.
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

  const PRIMARY_GOALS: { value: PrimaryGoal; label: string; desc: string; icon: LucideIcon }[] = [
    { value: 'ganar_musculo', label: t('onboarding.primaryGoalMuscle'), desc: t('onboarding.primaryGoalMuscleDesc'), icon: Dumbbell },
    { value: 'perder_grasa', label: t('onboarding.primaryGoalFatLoss'), desc: t('onboarding.primaryGoalFatLossDesc'), icon: Flame },
    { value: 'recomposicion', label: t('onboarding.primaryGoalRecomp'), desc: t('onboarding.primaryGoalRecompDesc'), icon: RefreshCw },
    { value: 'resistencia', label: t('onboarding.primaryGoalEndurance'), desc: t('onboarding.primaryGoalEnduranceDesc'), icon: Timer },
    { value: 'habilidades', label: t('onboarding.primaryGoalSkills'), desc: t('onboarding.primaryGoalSkillsDesc'), icon: Trophy },
    { value: 'salud_general', label: t('onboarding.primaryGoalHealth'), desc: t('onboarding.primaryGoalHealthDesc'), icon: HeartPulse },
  ]

  const LEVELS = [
    { value: 'principiante', label: t('onboarding.beginner'), desc: t('onboarding.beginnerDesc') },
    { value: 'intermedio', label: t('onboarding.intermediate'), desc: t('onboarding.intermediateDesc') },
    { value: 'avanzado', label: t('onboarding.advanced'), desc: t('onboarding.advancedDesc') },
  ]

  return (
    <div className="flex flex-1 animate-[fadeUp_0.5s_ease] flex-col">
      <StepHeader title={t('onboarding.essentialsTitle')} description={t('onboarding.essentialsDesc')} />

      <div role="group" aria-label={t('onboarding.primaryGoal')} className="-mt-2">
        {PRIMARY_GOALS.map(({ value, label, desc, icon: Icon }) => {
          const active = primaryGoal === value
          return (
            <button
              key={value}
              type="button"
              onClick={() => onPrimaryGoalChange(value)}
              aria-pressed={active}
              className="flex w-full items-center gap-4 border-t border-border py-3 text-left"
            >
              <Icon className={cn('size-[22px] shrink-0', active ? 'text-lime' : 'text-muted-foreground')} aria-hidden />
              <span className="flex-1">
                <span className={cn('block text-[15px] font-medium', active ? 'text-lime' : 'text-foreground')}>{label}</span>
                <span className="mt-0.5 block text-xs text-muted-foreground">{desc}</span>
              </span>
              <RadioDot active={active} />
            </button>
          )
        })}
      </div>

      <div className="border-t border-border pt-3.5">
        <p className={cn(KICKER, 'mb-2.5')}>{t('onboarding.yourLevel')}</p>
        <Segmented label={t('onboarding.level')} options={LEVELS} value={level} onChange={onLevelChange} />
        <p className="mt-2 text-xs text-muted-foreground">
          {LEVELS.find(l => l.value === level)?.desc} {t('onboarding.essentialsLevelWhy')}
        </p>
      </div>

      <StepFooter onContinue={onContinue} saving={saving} disabled={!primaryGoal} onSkip={onSkip} />
    </div>
  )
}
