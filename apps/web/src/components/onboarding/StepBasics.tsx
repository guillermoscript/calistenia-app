import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/utils'
import { bmiCategoryKey, bmiColorClass } from '@calistenia/core/lib/bmi'
import {
  bmiFromBasics,
  validateBasics,
  type BasicsErrors,
  type BasicsField,
} from '@calistenia/core/lib/onboarding-validation'
import type { BasicsValues } from '@calistenia/core/types/onboarding'
import { KICKER, Segmented } from './Choice'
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
  id, label, unit, placeholder, value, inputMode, error, onChange, onBlur,
}: {
  id: string
  label: string
  unit: string
  placeholder: string
  value: string
  inputMode: 'decimal' | 'numeric'
  error?: string
  onChange: (v: string) => void
  onBlur: () => void
}) {
  return (
    <div className="flex min-w-0 flex-col">
      <label htmlFor={id} className={cn(KICKER, error && 'text-red-400')}>{label}</label>
      <div className={cn('flex items-baseline gap-1.5 border-b-2 py-1.5 transition-colors focus-within:border-lime', error ? 'border-red-400' : 'border-border')}>
        <input
          id={id}
          type="text"
          inputMode={inputMode}
          autoComplete="off"
          placeholder={placeholder}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onBlur={onBlur}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          className="w-full min-w-0 bg-transparent font-bebas text-[40px] leading-none tracking-wide text-foreground placeholder:text-muted-foreground/30 focus:outline-none"
        />
        <span className="text-xs text-muted-foreground">{unit}</span>
      </div>
    </div>
  )
}

export function StepBasics({ values, onChange, saving, onContinue, onSkip }: Props) {
  const { t } = useTranslation()
  const [touched, setTouched] = useState<Partial<Record<BasicsField, boolean>>>({})
  const set = <K extends keyof BasicsValues>(key: K, v: BasicsValues[K]) => onChange({ ...values, [key]: v })
  const touch = (f: BasicsField) => setTouched(prev => ({ ...prev, [f]: true }))

  const errors: BasicsErrors = validateBasics(values)
  const errorFor = (f: BasicsField) => (touched[f] && errors[f] ? t(errors[f]!) : undefined)
  const bmi = bmiFromBasics(values)

  const handleContinue = () => {
    if (Object.keys(errors).length > 0) {
      setTouched({ weight: true, height: true, age: true })
      return
    }
    onContinue()
  }

  const fieldErrors = (['weight', 'height', 'age'] as const).filter(f => errorFor(f))

  return (
    <div className="flex flex-1 animate-[fadeUp_0.5s_ease] flex-col">
      <StepHeader title={t('onboarding.aboutYou')} description={t('onboarding.basicsWhy')} />

      <div className="grid grid-cols-3 gap-4">
        <NumberField id="ob-weight" label={t('onboarding.weightLabel')} unit={t('onboarding.unitKg')} placeholder="70" inputMode="decimal"
          value={values.weight} error={errorFor('weight')} onChange={(v) => set('weight', v)} onBlur={() => touch('weight')} />
        <NumberField id="ob-height" label={t('onboarding.heightLabel')} unit={t('onboarding.unitCm')} placeholder="175" inputMode="decimal"
          value={values.height} error={errorFor('height')} onChange={(v) => set('height', v)} onBlur={() => touch('height')} />
        <NumberField id="ob-age" label={t('onboarding.ageLabel')} unit={t('onboarding.unitYears')} placeholder="28" inputMode="numeric"
          value={values.age} error={errorFor('age')} onChange={(v) => set('age', v)} onBlur={() => touch('age')} />
      </div>

      {fieldErrors.length > 0 && (
        <div role="alert" className="mt-2 flex flex-col gap-0.5">
          {fieldErrors.map(f => <p key={f} id={`ob-${f}-error`} className="text-xs text-red-400">{errorFor(f)}</p>)}
        </div>
      )}

      <div className="mt-6">
        <p className={cn(KICKER, 'mb-2.5')}>{t('onboarding.sexForCalories')}</p>
        <Segmented
          label={t('onboarding.sex')}
          options={[{ value: 'male', label: t('onboarding.male') }, { value: 'female', label: t('onboarding.female') }]}
          value={values.sex}
          // Tocar la opción marcada la desmarca: el dato es opcional.
          onChange={(v) => set('sex', values.sex === v ? '' : v)}
        />
      </div>

      {bmi != null && (
        <div className="mt-7 border-t border-border pt-4" aria-live="polite">
          <div className="flex items-end justify-between">
            <div>
              <span className={KICKER}>{t('onboarding.bmiLabel')}</span>
              <p className="mt-1 font-bebas text-[40px] leading-none">{bmi}</p>
            </div>
            <span className={cn('pb-1 text-[13px] font-medium', bmiColorClass(bmi))}>{t(`onboarding.${bmiCategoryKey(bmi)}`)}</span>
          </div>
          <div aria-hidden className="relative mt-3 flex gap-[3px]">
            {BMI_SEGMENTS.map(s => (
              <span key={s.key} style={{ flex: s.size }} className={cn('h-1', bmiCategoryKey(bmi) === s.key ? 'bg-lime' : 'bg-border')} />
            ))}
            <span
              className="absolute -top-1 h-3 w-[3px] bg-foreground"
              style={{ left: `${Math.min(99, Math.max(0, ((bmi - 15) / 20) * 100))}%` }}
            />
          </div>
        </div>
      )}

      <StepFooter onContinue={handleContinue} saving={saving} onSkip={onSkip} />
    </div>
  )
}
