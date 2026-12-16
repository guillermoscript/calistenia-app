/**
 * La pantalla de acceso pinta lo que el servidor PocketBase tenga activado:
 * proveedores OAuth2 y/o email+contraseña. Sin respuesta, se queda como siempre.
 */
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest'
import { render, screen, fireEvent, waitFor, cleanup } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'

const { listAuthMethods } = vi.hoisted(() => ({ listAuthMethods: vi.fn() }))

vi.mock('@calistenia/core/lib/pocketbase', () => ({
  pb: { collection: () => ({ listAuthMethods }) },
}))
vi.mock('@calistenia/core/hooks/useAuth', () => ({
  captureReferralCode: vi.fn(),
  captureChallengeId: vi.fn(),
}))
vi.mock('@calistenia/core/lib/analytics', () => ({
  CANONICAL_ANALYTICS_EVENTS: { authViewed: 'auth_viewed' },
  trackCanonicalEvent: vi.fn(),
}))
vi.mock('react-i18next', () => ({
  useTranslation: () => ({
    t: (key: string, opts?: { provider?: string }) => (opts?.provider ? `${key}:${opts.provider}` : key),
  }),
}))

import AuthPage from './AuthPage'

const signInWithOAuth2 = vi.fn()

function renderPage() {
  render(
    <MemoryRouter>
      <AuthPage
        signInWithOAuth2={signInWithOAuth2}
        signInWithEmail={vi.fn()}
        signUpWithEmail={vi.fn()}
        authError={null}
        isLoading={false}
      />
    </MemoryRouter>,
  )
}

const google = { name: 'google', displayName: 'Google' }
const oidc = { name: 'oidc', displayName: 'Authentik' }

beforeEach(() => { vi.clearAllMocks() })
afterEach(cleanup)

describe('AuthPage — métodos de acceso del servidor', () => {
  it('con Google y contraseña se ve como siempre', async () => {
    listAuthMethods.mockResolvedValue({ oauth2: { enabled: true, providers: [google] }, password: { enabled: true } })
    renderPage()
    await waitFor(() => expect(listAuthMethods).toHaveBeenCalled())

    fireEvent.click(screen.getByText('auth.continueWithGoogle'))
    expect(signInWithOAuth2).toHaveBeenCalledWith('google', 'Google')
    expect(screen.getByPlaceholderText('auth.password')).toBeTruthy()
  })

  it('con solo OIDC muestra ese proveedor y oculta contraseña y registro', async () => {
    listAuthMethods.mockResolvedValue({ oauth2: { enabled: true, providers: [oidc] }, password: { enabled: false } })
    renderPage()

    fireEvent.click(await screen.findByText('auth.continueWith:Authentik'))
    expect(signInWithOAuth2).toHaveBeenCalledWith('oidc', 'Authentik')
    expect(screen.queryByText('auth.continueWithGoogle')).toBeNull()
    expect(screen.queryByPlaceholderText('auth.password')).toBeNull()
    expect(screen.queryByText('auth.register')).toBeNull()
  })

  it('si el servidor no responde, se queda la pantalla por defecto', async () => {
    listAuthMethods.mockRejectedValue(new Error('offline'))
    renderPage()
    await waitFor(() => expect(listAuthMethods).toHaveBeenCalled())

    expect(screen.getByText('auth.continueWithGoogle')).toBeTruthy()
    expect(screen.getByPlaceholderText('auth.password')).toBeTruthy()
  })
})
