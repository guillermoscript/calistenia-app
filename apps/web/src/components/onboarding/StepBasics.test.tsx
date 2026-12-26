import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k: string, o?: object) => (o ? `${k}:${JSON.stringify(o)}` : k) }) }))

import { StepBasics } from './StepBasics'

const base = { weight: '', height: '', age: '', sex: '' }
const mount = (values = base) => {
  const onContinue = vi.fn()
  render(<StepBasics values={values} onChange={vi.fn()} saving={false} onContinue={onContinue} onSkip={vi.fn()} />)
  return onContinue
}

describe('StepBasics', () => {
  it('bloquea continuar con un peso fuera de rango', () => {
    const onContinue = mount({ ...base, weight: '750' })
    fireEvent.click(screen.getByText('onboarding.continueBtn'))
    expect(onContinue).not.toHaveBeenCalled()
    expect(screen.getByText('onboarding.errors.weightRange')).toBeTruthy()
  })
  it('continúa con todo vacío (paso opcional)', () => {
    const onContinue = mount()
    fireEvent.click(screen.getByText('onboarding.continueBtn'))
    expect(onContinue).toHaveBeenCalledTimes(1)
  })
  it('acepta altura en metros y muestra el IMC', () => {
    const onContinue = mount({ weight: '72', height: '1,75', age: '28', sex: 'male' })
    expect(screen.getByText(/onboarding.bmiCurrent/)).toBeTruthy()
    fireEvent.click(screen.getByText('onboarding.continueBtn'))
    expect(onContinue).toHaveBeenCalledTimes(1)
  })
})
