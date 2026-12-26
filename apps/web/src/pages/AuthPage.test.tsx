import { describe, it, expect, vi } from 'vitest'
import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

vi.mock('react-i18next', () => ({ useTranslation: () => ({ t: (k: string) => k }) }))
vi.mock('@calistenia/core/lib/analytics', () => ({
  CANONICAL_ANALYTICS_EVENTS: { authViewed: 'auth_viewed' },
  trackCanonicalEvent: () => {},
}))
vi.mock('@calistenia/core/hooks/useAuth', () => ({ captureReferralCode: () => {}, captureChallengeId: () => {} }))
vi.mock('@calistenia/core/lib/pocketbase', () => ({ pb: { collection: () => ({ requestPasswordReset: vi.fn() }) } }))

import AuthPage from './AuthPage'

function setup(url = '/auth?mode=signup') {
  const signUp = vi.fn()
  const signIn = vi.fn()
  render(
    <MemoryRouter initialEntries={[url]}>
      <AuthPage signInWithGoogle={vi.fn()} signInWithEmail={signIn} signUpWithEmail={signUp} authError={null} isLoading={false} />
    </MemoryRouter>,
  )
  return { signUp, signIn }
}

describe('AuthPage', () => {
  it('no envía un registro inválido y muestra los errores', () => {
    const { signUp } = setup()
    fireEvent.click(screen.getByText('auth.createAccount'))
    expect(signUp).not.toHaveBeenCalled()
    expect(screen.getByText('auth.errors.nameRequired')).toBeTruthy()
    expect(screen.getByText('auth.errors.emailRequired')).toBeTruthy()
    expect(screen.getByText('auth.errors.passwordRequired')).toBeTruthy()
  })

  it('envía el registro con email recortado cuando todo es válido', () => {
    const { signUp } = setup()
    fireEvent.change(document.getElementById('displayName')!, { target: { value: ' Ana ' } })
    fireEvent.change(document.getElementById('email')!, { target: { value: ' ana@mail.com ' } })
    fireEvent.change(document.getElementById('password')!, { target: { value: 'abcdefgh1' } })
    fireEvent.click(screen.getByText('auth.createAccount'))
    expect(signUp).toHaveBeenCalledWith('ana@mail.com', 'abcdefgh1', 'Ana')
  })

  it('el ojo alterna la visibilidad de la contraseña', () => {
    setup()
    const input = document.getElementById('password') as HTMLInputElement
    expect(input.type).toBe('password')
    fireEvent.click(screen.getByLabelText('auth.showPassword'))
    expect(input.type).toBe('text')
  })

  it('login no exige la longitud mínima', () => {
    const { signIn } = setup('/auth')
    fireEvent.change(document.getElementById('email')!, { target: { value: 'a@b.co' } })
    fireEvent.change(document.getElementById('password')!, { target: { value: 'abc' } })
    fireEvent.click(screen.getByText('auth.login'))
    expect(signIn).toHaveBeenCalledWith('a@b.co', 'abc')
  })
})
