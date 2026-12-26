import { View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Chip } from '@/components/ui/chip'
import { Text } from '@/components/ui/text'
import { Kicker } from '@/components/ui/kicker'
import { StepHeader } from './StepHeader'
import { StepFooter } from './StepFooter'

import {
  CONDITION_IDS, INJURY_IDS,
  type ConditionId, type InjuryId, type HealthValues,
} from '@calistenia/core/types/onboarding'

export { CONDITION_IDS, INJURY_IDS }
export type { ConditionId, InjuryId, HealthValues }

interface Props {
  values: HealthValues
  onChange: (next: HealthValues) => void
  saving: boolean
  onContinue: () => void
  onSkipAsNone: () => void
}

export function StepHealth({ values, onChange, saving, onContinue, onSkipAsNone }: Props) {
  const { t } = useTranslation()

  const toggleCondition = (id: ConditionId) => {
    const next = values.medical_conditions.includes(id)
      ? values.medical_conditions.filter((c) => c !== id)
      : [...values.medical_conditions, id]
    onChange({ ...values, medical_conditions: next })
  }

  const toggleInjury = (id: InjuryId) => {
    const next = values.injuries.includes(id)
      ? values.injuries.filter((i) => i !== id)
      : [...values.injuries, id]
    onChange({ ...values, injuries: next })
  }

  // Sin nada marcado, el propio CTA dice que se sigue «sin nada»: un solo botón.
  const nothing = values.medical_conditions.length === 0 && values.injuries.length === 0

  return (
    <View className="flex-1">
      <StepHeader title={t('onboarding.healthTitle')} description={t('onboarding.healthDesc')} />

      <View className="gap-3">
        <Kicker>{t('onboarding.medicalConditions')}</Kicker>
        <View className="flex-row flex-wrap gap-2">
          {CONDITION_IDS.map((id) => (
            <Chip
              key={id}
              label={t(`onboarding.conditions.${id}`)}
              active={values.medical_conditions.includes(id)}
              onPress={() => toggleCondition(id)}
            />
          ))}
        </View>
      </View>

      <View className="mt-6 gap-3 border-t border-border pt-5">
        <Kicker>{t('onboarding.injuriesLabel')}</Kicker>
        <View className="flex-row flex-wrap gap-2">
          {INJURY_IDS.map((id) => (
            <Chip
              key={id}
              label={t(`onboarding.injuries.${id}`)}
              active={values.injuries.includes(id)}
              onPress={() => toggleInjury(id)}
            />
          ))}
        </View>
      </View>

      <Text className="mt-6 text-[11px] leading-4 text-muted-foreground">{t('onboarding.healthDisclaimer')}</Text>

      <StepFooter
        onContinue={nothing ? onSkipAsNone : onContinue}
        saving={saving}
        continueLabel={nothing ? t('onboarding.noneContinue') : undefined}
      />
    </View>
  )
}
