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
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{label}</label>
      <div className="relative">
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
          className={cn(
            'h-14 w-full rounded-xl border bg-background pl-3.5 pr-10 font-bebas text-2xl tracking-wide text-foreground placeholder:text-muted-foreground/40',
            'transition-colors focus:border-lime/60 focus:outline-none focus:ring-4 focus:ring-lime/10',
            error ? 'border-red-500/50' : 'border-border',
          )}
        />
        <span className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted-foreground">{unit}</span>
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

  const SEX_OPTIONS = [
    { value: 'male', label: t('onboarding.male') },
    { value: 'female', label: t('onboarding.female') },
  ]
  const fieldErrors = (['weight', 'height', 'age'] as const).filter(f => errorFor(f))

  return (
    <div className="animate-[fadeUp_0.5s_ease]">
      <StepHeader title={t('onboarding.aboutYou')} description={t('onboarding.basicsWhy')} />

      <div className="flex flex-col gap-5">
        <div className="grid grid-cols-3 gap-3">
          <NumberField id="ob-weight" label={t('onboarding.weightLabel')} unit={t('onboarding.unitKg')} placeholder="70" inputMode="decimal"
            value={values.weight} error={errorFor('weight')} onChange={(v) => set('weight', v)} onBlur={() => touch('weight')} />
          <NumberField id="ob-height" label={t('onboarding.heightLabel')} unit={t('onboarding.unitCm')} placeholder="175" inputMode="decimal"
            value={values.height} error={errorFor('height')} onChange={(v) => set('height', v)} onBlur={() => touch('height')} />
          <NumberField id="ob-age" label={t('onboarding.ageLabel')} unit={t('onboarding.unitYears')} placeholder="28" inputMode="numeric"
            value={values.age} error={errorFor('age')} onChange={(v) => set('age', v)} onBlur={() => touch('age')} />
        </div>

        {fieldErrors.length > 0 && (
          <div role="alert" className="-mt-2 flex flex-col gap-0.5">
            {fieldErrors.map(f => <p key={f} id={`ob-${f}-error`} className="text-xs text-red-400">{errorFor(f)}</p>)}
          </div>
        )}

        <div className="flex flex-col gap-1.5">
          <div className="flex items-baseline justify-between">
            <span className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">{t('onboarding.sex')}</span>
            <span className="text-[11px] text-muted-foreground">{t('onboarding.sexWhy')}</span>
          </div>
          <div className="grid grid-cols-2 gap-2" role="group" aria-label={t('onboarding.sex')}>
            {SEX_OPTIONS.map(s => (
              <button
                key={s.value}
                type="button"
                onClick={() => set('sex', values.sex === s.value ? '' : s.value)}
                aria-pressed={values.sex === s.value}
                className={cn(
                  'h-12 rounded-xl border text-sm font-medium transition-colors',
                  values.sex === s.value
                    ? 'border-lime bg-lime/10 text-lime'
                    : 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                )}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>

        {bmi != null && (
          <div className="flex items-center justify-between rounded-xl border border-border bg-card px-4 py-3" aria-live="polite">
            <span className="text-sm text-muted-foreground">{t('onboarding.bmiCurrent', { bmi })}</span>
            <span className={cn('text-sm font-medium', bmiColorClass(bmi))}>{t(`onboarding.${bmiCategoryKey(bmi)}`)}</span>
          </div>
        )}
      </div>

      <StepFooter onContinue={handleContinue} saving={saving} onSkip={onSkip} />
    </div>
  )
}
