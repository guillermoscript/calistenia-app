import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Exercise } from '@calistenia/core/types'

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (key: string) => key }) }))
vi.mock('@calistenia/core/hooks/useExerciseMedia', () => ({ useExerciseMedia: () => ({}), hasResolvedMedia: () => false }))
vi.mock('@calistenia/core/hooks/useExercise3d', () => ({
  useExercise3d: (id: string) => ({ model: id === 'con3d' ? { clip: 'x', muscles: [], mistakes: [], exact: true } : null, entry: null }),
}))
vi.mock('../ExerciseThumbnail', () => ({ default: () => null }))
vi.mock('../MediaViewer', () => ({ default: () => null }))
vi.mock('../YoutubeModal', () => ({ default: () => <span>stub-video</span> }))
vi.mock('../exercise3d/ExerciseStage', () => ({ default: () => <span>stub-stage</span> }))
vi.mock('../exercise3d/ExerciseGuide', () => ({
  default: ({ onVideo }: { onVideo: () => void }) => <button onClick={onVideo}>stub-guide</button>,
}))

import { HelpCard, HowToButton } from './ExerciseMedia'

const exercise = (id: string) => ({ id, name: id, sets: 3, reps: '10', rest: 60, muscles: '', note: '', youtube: '', priority: 'med' }) as Exercise

describe('ExerciseMedia', () => {
  it('con animación 3D la enseña, abre la guía y conserva el vídeo', async () => {
    render(<HelpCard exercise={exercise('con3d')} />)
    expect(screen.getByText('stub-stage')).toBeTruthy()
    await userEvent.click(screen.getByRole('button', { name: 'exercise3d.howTo' }))
    await userEvent.click(screen.getByText('stub-guide'))
    expect(screen.getByText('stub-video')).toBeTruthy()
    expect(screen.queryByText('stub-guide')).toBeNull()
  })

  it('sin animación ni explicación queda el botón de vídeo', async () => {
    render(<HelpCard exercise={exercise('sin3d')} />)
    expect(screen.queryByText('stub-stage')).toBeNull()
    expect(screen.queryByRole('button', { name: 'exercise3d.howTo' })).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: 'session.helpVideo' }))
    expect(screen.getByText('stub-video')).toBeTruthy()
  })

  it('«Cómo se hace» abre la guía, o el vídeo si no hay guía', async () => {
    const { unmount } = render(<HowToButton exercise={exercise('con3d')} label="abrir" />)
    await userEvent.click(screen.getByRole('button', { name: 'abrir' }))
    expect(screen.getByText('stub-guide')).toBeTruthy()
    unmount()
    render(<HowToButton exercise={exercise('sin3d')} label="abrir" />)
    await userEvent.click(screen.getByRole('button', { name: 'abrir' }))
    expect(screen.getByText('stub-video')).toBeTruthy()
  })
})
