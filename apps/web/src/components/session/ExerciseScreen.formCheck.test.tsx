/**
 * Botón «Revisar mi técnica» en la pantalla de ejercicio: solo en flexiones estándar y sentadillas de peso corporal,
 * y el resultado rellena el editor de la serie sin guardar nada.
 */
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Step } from '@calistenia/core/lib/session-machine'
import type { Exercise } from '@calistenia/core/types'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (key: string) => key }),
}))

vi.mock('@calistenia/core/hooks/useExerciseMedia', () => ({
  useExerciseMedia: () => ({}),
  hasResolvedMedia: () => false,
}))

vi.mock('./ProgressionChip', () => ({ default: () => null }))
vi.mock('../MediaViewer', () => ({ default: () => null }))
vi.mock('../YoutubeModal', () => ({ default: () => null }))
vi.mock('../Timer', () => ({ default: () => null }))
vi.mock('../ExerciseThumbnail', () => ({ default: () => null }))

// El panel real carga MediaPipe; aquí solo importa el contrato `onUseReps`.
vi.mock('../formcheck/FormCheckPanel', () => ({
  default: ({ onUseReps }: { onUseReps?: (n: number) => void }) =>
    onUseReps ? <button onClick={() => onUseReps(7)}>stub-use-reps</button> : <span>stub-no-use-reps</span>,
}))

import ExerciseScreen from './ExerciseScreen'

function step(id: string): Step {
  const exercise = {
    id, name: id, sets: 3, reps: '10', rest: 60, muscles: '', note: '', youtube: '', priority: 'med',
  } as Exercise
  return { exercise, setNumber: 1, totalSets: 3, section: 'main' }
}

describe('ExerciseScreen · revisión de técnica', () => {
  it('muestra el botón en flexiones estándar', () => {
    render(<ExerciseScreen step={step('pushup_std')} onLogged={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'formCheck.button' })).toBeTruthy()
  })

  it('muestra el botón en sentadillas de peso corporal', () => {
    render(<ExerciseScreen step={step('bodyweight_squat')} onLogged={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'formCheck.button' })).toBeTruthy()
  })

  it('muestra el botón en la plancha, pero «Usar» no existe: no se mide en repeticiones', async () => {
    render(<ExerciseScreen step={step('plank')} onLogged={vi.fn()} />)
    await userEvent.click(screen.getByRole('button', { name: 'formCheck.button' }))
    expect(await screen.findByText('stub-no-use-reps')).toBeTruthy()
  })

  it('no lo muestra en sentadillas con salto ni a una pierna', () => {
    render(<ExerciseScreen step={step('jump_squat')} onLogged={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'formCheck.button' })).toBeNull()
  })

  it('no lo muestra en ejercicios sin reglas', () => {
    render(<ExerciseScreen step={step('pullup_strict')} onLogged={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'formCheck.button' })).toBeNull()
  })

  it('no lo muestra en variantes con otra geometría', () => {
    render(<ExerciseScreen step={step('pike_pushup')} onLogged={vi.fn()} />)
    expect(screen.queryByRole('button', { name: 'formCheck.button' })).toBeNull()
  })

  it('«Usar N repeticiones» rellena el editor y no registra la serie', async () => {
    const onLogged = vi.fn()
    render(<ExerciseScreen step={step('pushup_std')} onLogged={onLogged} />)

    await userEvent.click(screen.getByRole('button', { name: 'formCheck.button' }))
    await userEvent.click(await screen.findByText('stub-use-reps'))

    const reps = (await screen.findByLabelText('exercise.repsAriaLabel')) as HTMLInputElement
    expect(reps.value).toBe('7')
    expect(onLogged).not.toHaveBeenCalled()
  })
})

describe('ExerciseScreen · registro de la serie', () => {
  it('registra lo prefijado con un toque, y − / + cambian solo las repeticiones', async () => {
    const onLogged = vi.fn()
    render(<ExerciseScreen step={step('pullup_strict')} onLogged={onLogged} />)

    await userEvent.click(screen.getByRole('button', { name: 'session.logRowRepsMore' }))
    await userEvent.click(screen.getByRole('button', { name: 'session.logRowWeightMore' }))
    await userEvent.click(screen.getByRole('button', { name: '8' }))
    await userEvent.click(screen.getByRole('button', { name: 'session.logSetAriaLabel' }))

    expect(onLogged).toHaveBeenCalledWith({ reps: '11', note: '', weight: 2.5, rpe: 8 })
  })

  it('sin tocar nada registra las repeticiones del plan y sin lastre', async () => {
    const onLogged = vi.fn()
    render(<ExerciseScreen step={step('pullup_strict')} onLogged={onLogged} />)
    await userEvent.click(screen.getByRole('button', { name: 'session.logSetAriaLabel' }))
    expect(onLogged).toHaveBeenCalledWith({ reps: '10', note: '', weight: undefined, rpe: undefined })
  })

  it('«Video» abre el tutorial y siempre está disponible', () => {
    render(<ExerciseScreen step={step('pullup_strict')} onLogged={vi.fn()} />)
    expect(screen.getByRole('button', { name: 'session.helpVideo' })).toBeTruthy()
  })
})
