import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { act, fireEvent, render, screen } from '@testing-library/react'
import type { Step } from '@calistenia/core/lib/session-machine'
import type { Workout } from '@calistenia/core/types'

vi.mock('react-i18next', () => ({
  useTranslation: () => ({ t: (k: string) => k }),
}))
vi.mock('@calistenia/core/lib/duration', () => ({ calculateWorkoutDuration: () => 30 }))
vi.mock('./ExerciseMedia', () => ({ HowToButton: () => null, Thumb: () => null, VideoButton: () => null }))

const tick = vi.fn()
const go = vi.fn()
const speak = vi.fn()
vi.mock('../../lib/sounds', () => ({
  playCountdownTick: () => tick(),
  playGo: () => go(),
  vibrate: () => {},
  canSpeak: () => true,
  speakCount: (n: number) => speak(n),
}))

import SessionIntro from './SessionIntro'
import { __resetCuePrefsForTests, setCuePrefs } from '../../lib/cue-prefs'

const ex = { id: 'a', name: 'Flexiones', sets: 3, reps: '10', rest: 60 } as never
const workout = { title: 'Push', exercises: [ex] } as unknown as Workout
const steps: Step[] = [1, 2, 3].map(n => ({ exercise: ex, setNumber: n, totalSets: 3, section: 'main' as const }))

describe('SessionIntro', () => {
  beforeEach(() => { vi.useFakeTimers(); tick.mockClear(); go.mockClear(); __resetCuePrefsForTests() })
  afterEach(() => { vi.useRealTimers() })

  it('suena un tic en cada uno de los últimos 3 s y el «ya» al llegar a 0, una sola vez', () => {
    const onStart = vi.fn()
    render(<SessionIntro workout={workout} steps={steps} onStart={onStart} />)
    fireEvent.click(screen.getByText('session.introStart'))

    act(() => { vi.advanceTimersByTime(6900) })
    expect(tick).not.toHaveBeenCalled()

    act(() => { vi.advanceTimersByTime(3000) }) // 3, 2, 1
    expect(tick).toHaveBeenCalledTimes(3)
    expect(onStart).not.toHaveBeenCalled()

    act(() => { vi.advanceTimersByTime(1000) })
    expect(go).toHaveBeenCalledTimes(1)
    expect(onStart).toHaveBeenCalledTimes(1)
  })

  it('con voz dice 3, 2, 1 en lugar de los tics', () => {
    setCuePrefs({ countdown: 5, voice: true })
    speak.mockClear()
    render(<SessionIntro workout={workout} steps={steps} onStart={vi.fn()} />)
    fireEvent.click(screen.getByText('session.introStart'))
    for (let i = 0; i < 5; i++) act(() => { vi.advanceTimersByTime(1000) })
    expect(speak.mock.calls.map(c => c[0])).toEqual([3, 2, 1])
    expect(tick).not.toHaveBeenCalled()
    expect(go).toHaveBeenCalledTimes(1)
  })

  it('+5 s alarga la cuenta', () => {
    setCuePrefs({ countdown: 5 })
    const onStart = vi.fn()
    render(<SessionIntro workout={workout} steps={steps} onStart={onStart} />)
    fireEvent.click(screen.getByText('session.introStart'))
    fireEvent.click(screen.getByText('+5 s'))
    act(() => { vi.advanceTimersByTime(9000) })
    expect(onStart).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(1500) })
    expect(onStart).toHaveBeenCalledTimes(1)
  })

  it('cancelar vuelve al resumen sin arrancar ni sonar', () => {
    const onStart = vi.fn()
    render(<SessionIntro workout={workout} steps={steps} onStart={onStart} />)
    fireEvent.click(screen.getByText('session.introStart'))
    fireEvent.click(screen.getByText('common.cancel'))
    act(() => { vi.advanceTimersByTime(12000) })
    expect(onStart).not.toHaveBeenCalled()
    expect(tick).not.toHaveBeenCalled()
    expect(screen.getByText('session.introStart')).toBeTruthy()
  })

  it('con «sin cuenta» arranca al instante y suena el «ya»', () => {
    setCuePrefs({ countdown: 0 })
    const onStart = vi.fn()
    render(<SessionIntro workout={workout} steps={steps} onStart={onStart} />)
    fireEvent.click(screen.getByText('session.introStart'))
    expect(onStart).toHaveBeenCalledTimes(1)
    expect(go).toHaveBeenCalledTimes(1)
  })

  it('con 5 s la cuenta dura 5 s y solo los 3 últimos suenan', () => {
    setCuePrefs({ countdown: 5 })
    const onStart = vi.fn()
    render(<SessionIntro workout={workout} steps={steps} onStart={onStart} />)
    fireEvent.click(screen.getByText('session.introStart'))
    act(() => { vi.advanceTimersByTime(1900) })
    expect(tick).not.toHaveBeenCalled()
    act(() => { vi.advanceTimersByTime(3200) })
    expect(tick).toHaveBeenCalledTimes(3)
    expect(onStart).toHaveBeenCalledTimes(1)
  })

  it('la rutina lista todos los ejercicios y cada uno se abre', () => {
    const ex2 = { id: 'b', name: 'Fondos', sets: 2, reps: '8', rest: 90, muscles: 'Pecho' } as never
    const two: Step[] = [...steps, { exercise: ex2, setNumber: 1, totalSets: 2, section: 'main' }]
    render(<SessionIntro workout={workout} steps={two} onStart={vi.fn()} />)
    const row = screen.getByText('Fondos').closest('button') as HTMLButtonElement
    expect(row.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(row)
    expect(row.getAttribute('aria-expanded')).toBe('true')
  })
})
