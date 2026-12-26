import { useRef, useState } from 'react'
import { TextInput, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Kicker } from '@/components/ui/kicker'
import { COLORS } from '@/lib/theme'
import { Segmented } from './Choice'
import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import { haptics } from '@/lib/haptics'
import { bmiCategoryKey, bmiColorClass } from '@calistenia/core/lib/bmi'
import {
  bmiFromBasics,
  validateBasics,
  type BasicsErrors,
  type BasicsField,
} from '@calistenia/core/lib/onboarding-validation'
import type { BasicsValues } from '@calistenia/core/types/onboarding'
import { StepHeader } from './StepHeader'
import { StepFooter } from './StepFooter'

export type { BasicsValues }

interface Props {
  values: BasicsValues
  onChange: (next: BasicsValues) => void
  saving: boolean
  onContinue: () => void
  onSkip: () => void
}

/** Tramos de la barra de IMC (15–35): bajo, saludable, sobrepeso, obesidad. */
const BMI_SEGMENTS = [
  { key: 'bmiUnderweight', size: 3.5 },
  { key: 'bmiNormal', size: 6.5 },
  { key: 'bmiOverweight', size: 5 },
  { key: 'bmiObese', size: 5 },
] as const

function NumberField({
  label, unit, placeholder, value, keyboardType, invalid, onChange, onBlur, inputRef,
}: {
  label: string
  unit: string
  placeholder: string
  value: string
  keyboardType: 'decimal-pad' | 'number-pad'
  invalid: boolean
  onChange: (v: string) => void
  onBlur: () => void
  inputRef: React.RefObject<TextInput | null>
}) {
  return (
    <View className="flex-1">
      <Kicker className={cn(invalid && 'text-destructive')}>{label}</Kicker>
      <View className={cn('flex-row items-baseline gap-1.5 border-b-2 py-1.5', invalid ? 'border-destructive' : 'border-border')}>
        <TextInput
          ref={inputRef}
          accessibilityLabel={label}
          keyboardType={keyboardType}
          placeholder={placeholder}
          placeholderTextColor={COLORS.placeholder}
          value={value}
          onChangeText={onChange}
          onBlur={onBlur}
          className="min-w-0 flex-1 p-0 font-bebas text-[40px] text-foreground"
        />
        <Text className="text-xs text-muted-foreground">{unit}</Text>
      </View>
    </View>
  )
}

export function StepBasics({ values, onChange, saving, onContinue, onSkip }: Props) {
  const { t } = useTranslation()
  const [touched, setTouched] = useState<Partial<Record<BasicsField, boolean>>>({})
  const refs = { weight: useRef<TextInput>(null), height: useRef<TextInput>(null), age: useRef<TextInput>(null) }
  const set = <K extends keyof BasicsValues>(key: K, v: BasicsValues[K]) => onChange({ ...values, [key]: v })
  const touch = (f: BasicsField) => setTouched((prev) => ({ ...prev, [f]: true }))

  const errors: BasicsErrors = validateBasics(values)
  const errorFor = (f: BasicsField) => (touched[f] && errors[f] ? t(errors[f]!) : undefined)
  const bmi = bmiFromBasics(values)
  const fieldErrors = (['weight', 'height', 'age'] as const).filter((f) => errorFor(f))

  const handleContinue = () => {
    const firstInvalid = (['weight', 'height', 'age'] as const).find((f) => errors[f])
    if (firstInvalid) {
      haptics.error()
      setTouched({ weight: true, height: true, age: true })
      refs[firstInvalid].current?.focus()
      return
    }
    onContinue()
  }

  return (
    <View className="flex-1">
      <StepHeader title={t('onboarding.aboutYou')} description={t('onboarding.basicsWhy')} />

      <View className="flex-row gap-4">
        <NumberField
          label={t('onboarding.weightLabel')} unit={t('onboarding.unitKg')} placeholder="70"
          keyboardType="decimal-pad" value={values.weight} invalid={!!errorFor('weight')}
          onChange={(v) => set('weight', v)} onBlur={() => touch('weight')} inputRef={refs.weight}
        />
        <NumberField
          label={t('onboarding.heightLabel')} unit={t('onboarding.unitCm')} placeholder="175"
          keyboardType="decimal-pad" value={values.height} invalid={!!errorFor('height')}
          onChange={(v) => set('height', v)} onBlur={() => touch('height')} inputRef={refs.height}
        />
        <NumberField
          label={t('onboarding.ageLabel')} unit={t('onboarding.unitYears')} placeholder="28"
          keyboardType="number-pad" value={values.age} invalid={!!errorFor('age')}
          onChange={(v) => set('age', v)} onBlur={() => touch('age')} inputRef={refs.age}
        />
      </View>

      {fieldErrors.length > 0 ? (
        <View className="mt-2 gap-0.5" accessibilityRole="alert">
          {fieldErrors.map((f) => (
            <Text key={f} className="text-xs text-destructive">{errorFor(f)}</Text>
          ))}
        </View>
      ) : null}

      <View className="mt-6 gap-2.5">
        <Kicker>{t('onboarding.sexForCalories')}</Kicker>
        <Segmented
          options={[{ value: 'male', label: t('onboarding.male') }, { value: 'female', label: t('onboarding.female') }]}
          value={values.sex}
          // Tocar la opción marcada la desmarca: el dato es opcional.
          onChange={(v) => set('sex', values.sex === v ? '' : v)}
        />
      </View>

      {bmi != null ? (
        <View className="mt-7 border-t border-border pt-4">
          <View className="flex-row items-end justify-between">
            <View>
              <Kicker>{t('onboarding.bmiLabel')}</Kicker>
              <Text className="mt-1 font-bebas text-[40px] leading-[42px] text-foreground">{bmi}</Text>
            </View>
            <Text className={cn('pb-1 font-sans-medium text-[13px]', bmiColorClass(bmi))}>
              {t(`onboarding.${bmiCategoryKey(bmi)}`)}
            </Text>
          </View>
          <View className="mt-3 flex-row gap-[3px]">
            {BMI_SEGMENTS.map((s) => (
              <View key={s.key} style={{ flex: s.size }} className={cn('h-1', bmiCategoryKey(bmi) === s.key ? 'bg-lime' : 'bg-border')} />
            ))}
            <View
              className="absolute -top-1 h-3 w-[3px] bg-foreground"
              style={{ left: `${Math.min(99, Math.max(0, ((bmi - 15) / 20) * 100))}%` }}
            />
          </View>
        </View>
      ) : null}

      <StepFooter onContinue={handleContinue} saving={saving} onSkip={onSkip} />
    </View>
  )
}
