import { useTranslation } from 'react-i18next'
import { Dumbbell, Flame, HeartPulse, RefreshCw, Timer, Trophy, type LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'
import type { PrimaryGoal } from '@calistenia/core/types/onboarding'
import { StepHeader } from './StepHeader'
import { StepFooter } from './StepFooter'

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
    <div className="animate-[fadeUp_0.5s_ease]">
      <StepHeader title={t('onboarding.essentialsTitle')} description={t('onboarding.essentialsDesc')} />

      <div className="flex flex-col gap-7">
        <section aria-labelledby="ob-goal">
          <h2 id="ob-goal" className="mb-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {t('onboarding.primaryGoal')}
          </h2>
          <div className="grid grid-cols-2 gap-2.5">
            {PRIMARY_GOALS.map(({ value, label, desc, icon: Icon }) => {
              const active = primaryGoal === value
              return (
                <button
                  key={value}
                  type="button"
                  onClick={() => onPrimaryGoalChange(value)}
                  aria-pressed={active}
                  className={cn(
                    'flex flex-col items-start gap-2 rounded-xl border p-3.5 text-left transition-all active:scale-[0.98]',
                    active ? 'border-lime bg-lime/10' : 'border-border bg-card hover:border-foreground/25',
                  )}
                >
                  <Icon className={cn('size-5', active ? 'text-lime' : 'text-muted-foreground')} aria-hidden />
                  <span>
                    <span className={cn('block text-sm font-medium', active ? 'text-lime' : 'text-foreground')}>{label}</span>
                    <span className="mt-0.5 block text-xs leading-snug text-muted-foreground">{desc}</span>
                  </span>
                </button>
              )
            })}
          </div>
        </section>

        <section aria-labelledby="ob-level">
          <h2 id="ob-level" className="mb-2.5 text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
            {t('onboarding.level')}
          </h2>
          <div className="flex flex-col gap-2">
            {LEVELS.map(l => {
              const active = level === l.value
              return (
                <button
                  key={l.value}
                  type="button"
                  onClick={() => onLevelChange(l.value)}
                  aria-pressed={active}
                  className={cn(
                    'flex items-center gap-3 rounded-xl border px-4 py-3 text-left transition-all active:scale-[0.99]',
                    active ? 'border-lime bg-lime/10' : 'border-border bg-card hover:border-foreground/25',
                  )}
                >
                  <span className={cn('size-4 shrink-0 rounded-full border-2', active ? 'border-lime bg-lime' : 'border-muted-foreground/40')} />
                  <span>
                    <span className={cn('block text-sm font-medium', active ? 'text-lime' : 'text-foreground')}>{l.label}</span>
                    <span className="block text-xs text-muted-foreground">{l.desc}</span>
                  </span>
                </button>
              )
            })}
          </div>
          <p className="mt-2.5 text-xs text-muted-foreground">{t('onboarding.essentialsLevelWhy')}</p>
        </section>
      </div>

      <StepFooter onContinue={onContinue} saving={saving} disabled={!primaryGoal} onSkip={onSkip} />
    </div>
  )
}
