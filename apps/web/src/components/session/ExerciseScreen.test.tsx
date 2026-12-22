import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import type { Step } from '@calistenia/core/lib/session-machine'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock('./ExerciseMedia', () => ({ HelpCard: () => null }))
vi.mock('./ProgressionChip', () => ({ default: () => null }))
vi.mock('../../lib/notifications', () => ({ notifyTimerDone: () => {} }))

import ExerciseScreen from './ExerciseScreen'

const step = (exercise: object): Step => ({ exercise: exercise as never, setNumber: 1, totalSets: 3, section: 'main' })
const pushups = step({ id: 'a', name: 'Flexiones', sets: 3, reps: '10', rest: 60 })
const lastTime = [{ date: '2026-12-01', sets: [{ reps: '9', weight: 5 }] }] as never

const log = () => fireEvent.click(screen.getByRole('button', { name: 'session.logSetAriaLabel' }))

describe('ExerciseScreen', () => {
  it('registra de un toque las repeticiones del plan', () => {
    const onLogged = vi.fn()
    render(<ExerciseScreen step={pushups} onLogged={onLogged} />)
    log()
    expect(onLogged).toHaveBeenCalledWith({ reps: '10', note: '', weight: undefined, rpe: undefined })
  })

  it('arranca con el lastre de la última vez y registra lo ajustado', () => {
    const onLogged = vi.fn()
    render(<ExerciseScreen step={pushups} onLogged={onLogged} logs={lastTime} />)
    fireEvent.click(screen.getByRole('button', { name: 'session.logRowMoreReps' }))
    fireEvent.click(screen.getByRole('button', { name: 'session.logRowMoreWeight' }))
    fireEvent.click(screen.getByRole('button', { name: '8' }))
    log()
    expect(onLogged).toHaveBeenCalledWith({ reps: '11', note: '', weight: 7.5, rpe: 8 })
  })

  it('un ejercicio por tiempo se puede registrar sin usar el cronómetro', () => {
    const onLogged = vi.fn()
    const plank = step({ id: 'p', name: 'Plancha', sets: 3, reps: '40s', rest: 45, isTimer: true, timerSeconds: 40 })
    render(<ExerciseScreen step={plank} onLogged={onLogged} />)
    fireEvent.click(screen.getByText('session.timerSkip'))
    expect(onLogged).toHaveBeenCalledWith({ reps: '40s', note: '', weight: undefined, rpe: undefined })
  })
})
