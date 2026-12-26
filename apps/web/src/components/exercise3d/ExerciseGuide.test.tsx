import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import i18n from '../../lib/i18n'
import ExerciseGuide from './ExerciseGuide'

// jsdom no tiene WebGL: el reproductor se prueba en navegador; aquí, lo que lo rodea.
vi.mock('./ExerciseStage', () => ({
  default: ({ model, mistake, wrong }: { model: { clip: string }; mistake: number | null; wrong: boolean }) => (
    <div data-testid="stage" data-clip={model.clip} data-mistake={String(mistake)} data-wrong={String(wrong)} />
  ),
  posterUrl: (clip: string) => clip,
}))

beforeEach(async () => { await i18n.changeLanguage('es') })

describe('ExerciseGuide', () => {
  it('enseña el modelo, los pasos y el botón de vídeo', async () => {
    const onVideo = vi.fn()
    render(<ExerciseGuide exercise={{ id: 'pushup_std', name: 'Push-up Estándar' }} onClose={() => {}} onVideo={onVideo} />)
    expect((await screen.findByTestId('stage')).dataset.clip).toBe('push-up')
    expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0)
    expect(screen.queryByText(i18n.t('exercise3d.similar'))).toBeNull()
    fireEvent.click(screen.getByRole('button', { name: i18n.t('session.helpVideo') }))
    expect(onVideo).toHaveBeenCalled()
  })

  it('un error común se compara con la forma correcta', async () => {
    render(<ExerciseGuide exercise={{ id: 'pushup_std', name: 'Push-up Estándar' }} onClose={() => {}} />)
    const stage = await screen.findByTestId('stage')
    fireEvent.click(screen.getByRole('button', { name: 'La cadera se hunde' }))
    expect(stage.dataset).toMatchObject({ mistake: '0', wrong: 'true' })
    fireEvent.click(screen.getByRole('button', { name: i18n.t('exercise3d.right') }))
    expect(stage.dataset.wrong).toBe('false')
  })

  it('avisa cuando la animación es de un movimiento similar', async () => {
    render(<ExerciseGuide exercise={{ id: 'staggered_push_up', name: 'Flexión Escalonada' }} onClose={() => {}} />)
    expect(await screen.findByText(i18n.t('exercise3d.similar'))).toBeTruthy()
  })

  it('sin animación, sigue explicando el ejercicio con texto', async () => {
    render(<ExerciseGuide exercise={{ id: 'front_lever_tuck', name: 'Front Lever Tucked' }} onClose={() => {}} />)
    await waitFor(() => expect(screen.getAllByRole('listitem').length).toBeGreaterThan(0))
    expect(screen.queryByTestId('stage')).toBeNull()
  })

  it('sus gestos no llegan a la pantalla que lo abrió (pasaría de ejercicio)', async () => {
    const onTouchStart = vi.fn()
    render(<div onTouchStart={onTouchStart}><ExerciseGuide exercise={{ id: 'pushup_std', name: 'Push-up Estándar' }} onClose={() => {}} /></div>)
    fireEvent.touchStart(await screen.findByTestId('stage'))
    expect(onTouchStart).not.toHaveBeenCalled()
  })
})
