import { useRef, useState } from 'react'
import { Pressable, View, type TextInput } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Input } from '@/components/ui/input'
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
    <View className="flex-1 gap-1.5">
      <Text className="font-mono text-[10px] uppercase tracking-[2px] text-muted-foreground">{label}</Text>
      <View className="justify-center">
        <Input
          ref={inputRef}
          accessibilityLabel={label}
          keyboardType={keyboardType}
          placeholder={placeholder}
          value={value}
          onChangeText={onChange}
          onBlur={onBlur}
          className={cn('h-14 pr-9 font-bebas text-2xl tracking-wide', invalid && 'border-destructive')}
        />
        <Text className="pointer-events-none absolute right-3 text-xs text-muted-foreground">{unit}</Text>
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

  const SEX_OPTIONS = [
    { value: 'male', label: t('onboarding.male') },
    { value: 'female', label: t('onboarding.female') },
  ]

  return (
    <View>
      <StepHeader title={t('onboarding.aboutYou')} description={t('onboarding.basicsWhy')} />

      <View className="gap-5">
        <View className="flex-row gap-3">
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
          <View className="-mt-2 gap-0.5" accessibilityRole="alert">
            {fieldErrors.map((f) => (
              <Text key={f} className="text-xs text-destructive">{errorFor(f)}</Text>
            ))}
          </View>
        ) : null}

        <View className="gap-1.5">
          <View className="flex-row items-baseline justify-between">
            <Text className="font-mono text-[10px] uppercase tracking-[2px] text-muted-foreground">
              {t('onboarding.sex')}
            </Text>
            <Text className="text-[11px] text-muted-foreground">{t('onboarding.sexWhy')}</Text>
          </View>
          <View className="flex-row gap-2">
            {SEX_OPTIONS.map((s) => {
              const active = values.sex === s.value
              return (
                <Pressable
                  key={s.value}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  onPress={() => { haptics.selection(); set('sex', active ? '' : s.value) }}
                  className={cn(
                    'h-12 flex-1 items-center justify-center rounded-md border',
                    active ? 'border-lime bg-lime/10' : 'border-border active:bg-lime/10',
                  )}
                >
                  <Text className={cn('text-sm font-sans-medium', active ? 'text-lime' : 'text-muted-foreground')}>
                    {s.label}
                  </Text>
                </Pressable>
              )
            })}
          </View>
        </View>

        {bmi != null ? (
          <View className="flex-row items-center justify-between rounded-md border border-border bg-card px-4 py-3">
            <Text className="text-sm text-muted-foreground">{t('onboarding.bmiCurrent', { bmi })}</Text>
            <Text className={cn('text-sm font-sans-medium', bmiColorClass(bmi))}>
              {t(`onboarding.${bmiCategoryKey(bmi)}`)}
            </Text>
          </View>
        ) : null}
      </View>

      <StepFooter onContinue={handleContinue} saving={saving} onSkip={onSkip} />
    </View>
  )
}
