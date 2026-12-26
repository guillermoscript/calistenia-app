import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/utils'
import { StepHeader } from './StepHeader'
import { StepFooter } from './StepFooter'
import { KICKER } from './Choice'

import { CONDITION_IDS, INJURY_IDS, type ConditionId, type InjuryId, type HealthValues } from '@calistenia/core/types/onboarding'

export { CONDITION_IDS, INJURY_IDS }
export type { ConditionId, InjuryId, HealthValues }

/**
 * Pastilla de selección múltiple de este paso (condiciones y lesiones).
 *
 * Vivía dentro del render de `StepHealth`, así que React la veía como un tipo
 * de componente nuevo en cada render y desmontaba y volvía a montar las dos
 * listas de chips enteras cada vez que cambiaba cualquier valor (issue #488).
 * Al nivel del módulo su identidad es estable y el remontaje desaparece.
 */
function Chip({ active, label, onClick }: { active: boolean; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'min-h-11 rounded-full border px-4 text-[13px] transition-colors',
        active
          ? 'border-lime bg-lime/10 text-lime'
          : 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground'
      )}
    >
      {label}
    </button>
  )
}

interface Props {
  values: HealthValues
  onChange: (next: HealthValues) => void
  saving: boolean
  onContinue: () => void
  onSkipAsNone: () => void  // "No issues" shortcut: clears both arrays and advances
}

export function StepHealth({ values, onChange, saving, onContinue, onSkipAsNone }: Props) {
  const { t } = useTranslation()

  const toggleCondition = (id: ConditionId) => {
    const next = values.medical_conditions.includes(id)
      ? values.medical_conditions.filter(c => c !== id)
      : [...values.medical_conditions, id]
    onChange({ ...values, medical_conditions: next })
  }
  const toggleInjury = (id: InjuryId) => {
    const next = values.injuries.includes(id)
      ? values.injuries.filter(i => i !== id)
      : [...values.injuries, id]
    onChange({ ...values, injuries: next })
  }

  // Sin nada marcado, el propio CTA dice que se sigue «sin nada»: un solo botón.
  const nothing = values.medical_conditions.length === 0 && values.injuries.length === 0

  return (
    <div className="flex flex-1 animate-[fadeUp_0.5s_ease] flex-col">
      <StepHeader title={t('onboarding.healthTitle')} description={t('onboarding.healthDesc')} />

      <section aria-labelledby="ob-conditions">
        <h2 id="ob-conditions" className={cn(KICKER, 'mb-3')}>{t('onboarding.medicalConditions')}</h2>
        <div className="flex flex-wrap gap-2">
          {CONDITION_IDS.map(id => (
            <Chip key={id} active={values.medical_conditions.includes(id)} label={t(`onboarding.conditions.${id}`)} onClick={() => toggleCondition(id)} />
          ))}
        </div>
      </section>

      <section aria-labelledby="ob-injuries" className="mt-6 border-t border-border pt-5">
        <h2 id="ob-injuries" className={cn(KICKER, 'mb-3')}>{t('onboarding.injuriesLabel')}</h2>
        <div className="flex flex-wrap gap-2">
          {INJURY_IDS.map(id => (
            <Chip key={id} active={values.injuries.includes(id)} label={t(`onboarding.injuries.${id}`)} onClick={() => toggleInjury(id)} />
          ))}
        </div>
      </section>

      <p className="mt-6 text-[11px] leading-snug text-muted-foreground">{t('onboarding.healthDisclaimer')}</p>

      <StepFooter
        onContinue={nothing ? onSkipAsNone : onContinue}
        saving={saving}
        continueLabel={nothing ? t('onboarding.noneContinue') : undefined}
      />
    </div>
  )
}
