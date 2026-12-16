import { createContext, use, useMemo, type ReactNode } from 'react'
import { useAuth } from '@calistenia/core/hooks/useAuth'
import type { AuthUser, UserRole, UserTier } from '@calistenia/core/types'

// ── Context interface ───────────────────────────────────────────────────────

interface AuthState {
  user: AuthUser | null
  userId: string | null
  authReady: boolean
  authError: string | null
  isLoading: boolean
  userRole: UserRole
  userTier: UserTier
  isAdmin: boolean
  isEditor: boolean
}

interface AuthActions {
  signInWithGoogle: () => Promise<void>
  signInWithOAuth2: (provider: string, displayName?: string) => Promise<void>
  signInWithEmail: (email: string, password: string) => Promise<void>
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<void>
  signOut: () => void
}

interface AuthContextValue {
  state: AuthState
  actions: AuthActions
}

const AuthContext = createContext<AuthContextValue | null>(null)

// ── Hooks ───────────────────────────────────────────────────────────────────

export function useAuthContext() {
  const ctx = use(AuthContext)
  if (!ctx) throw new Error('useAuthContext must be used within AuthProvider')
  return ctx
}

export function useAuthState() {
  return useAuthContext().state
}

export function useAuthActions() {
  return useAuthContext().actions
}

// ── Provider ────────────────────────────────────────────────────────────────

export function AuthProvider({ children }: { children: ReactNode }) {
  const {
    user, authReady, authError, isLoading,
    userRole, userTier, isAdmin, isEditor,
    signInWithGoogle, signInWithOAuth2, signInWithEmail, signUpWithEmail, signOut,
  } = useAuth()

  const state = useMemo<AuthState>(() => ({
    user,
    userId: user?.id ?? null,
    authReady,
    authError,
    isLoading,
    userRole,
    userTier,
    isAdmin,
    isEditor,
  }), [user, authReady, authError, isLoading, userRole, userTier, isAdmin, isEditor])

  const actions = useMemo<AuthActions>(() => ({
    signInWithGoogle, signInWithOAuth2, signInWithEmail, signUpWithEmail, signOut,
  }), [signInWithGoogle, signInWithOAuth2, signInWithEmail, signUpWithEmail, signOut])

  const value = useMemo(() => ({ state, actions }), [state, actions])

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}
