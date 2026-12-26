import { useState, useEffect, useRef, type ReactNode } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Check, Eye, EyeOff } from 'lucide-react'
import { captureReferralCode, captureChallengeId } from '@calistenia/core/hooks/useAuth'
import { CANONICAL_ANALYTICS_EVENTS, trackCanonicalEvent } from '@calistenia/core/lib/analytics'
import { pb } from '@calistenia/core/lib/pocketbase'
import {
  isValidEmail,
  passwordStrength,
  validateAuth,
  type AuthErrors,
} from '@calistenia/core/lib/onboarding-validation'
import { cn } from '../lib/utils'

interface AuthPageProps {
  signInWithGoogle: () => Promise<void>
  signInWithEmail: (email: string, password: string) => Promise<void>
  signUpWithEmail: (email: string, password: string, displayName: string) => Promise<void>
  authError: string | null
  isLoading: boolean
}

type Mode = 'login' | 'signup' | 'reset'
type FieldName = 'displayName' | 'email' | 'password'

const INPUT_CLS =
  'w-full h-12 px-3.5 rounded-xl border bg-background text-base md:text-sm text-foreground placeholder:text-muted-foreground/60 ' +
  'transition-colors focus:outline-none focus:border-lime/60 focus:ring-4 focus:ring-lime/10'

function Field({
  id, label, error, hint, trailing, children,
}: {
  id: string
  label: string
  error?: string
  hint?: string
  trailing?: ReactNode
  children: ReactNode
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-baseline justify-between">
        <label htmlFor={id} className="text-[11px] font-medium uppercase tracking-[0.14em] text-muted-foreground">
          {label}
        </label>
        {trailing}
      </div>
      {children}
      {error ? (
        <p id={`${id}-error`} role="alert" className="text-xs text-red-400">{error}</p>
      ) : hint ? (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  )
}

function StrengthMeter({ level, label }: { level: 0 | 1 | 2 | 3; label: string }) {
  const color = level === 3 ? 'bg-lime' : level === 2 ? 'bg-lime/70' : 'bg-amber-400'
  return (
    <div className="flex items-center gap-2" aria-live="polite">
      <div className="flex flex-1 gap-1">
        {[1, 2, 3].map(i => (
          <div key={i} className={cn('h-1 flex-1 rounded-full transition-colors', level >= i ? color : 'bg-border')} />
        ))}
      </div>
      <span className="w-12 text-right text-[11px] text-muted-foreground">{label}</span>
    </div>
  )
}

export default function AuthPage({ signInWithGoogle, signInWithEmail, signUpWithEmail, authError, isLoading }: AuthPageProps) {
  const { t } = useTranslation()
  const [searchParams] = useSearchParams()
  const initialMode: 'login' | 'signup' = searchParams.get('mode') === 'signup' ? 'signup' : searchParams.get('ref') && searchParams.get('mode') !== 'login' ? 'signup' : 'login'
  const [mode, setMode] = useState<Mode>(initialMode)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  // Los errores se enseñan al salir del campo o al enviar, no mientras se
  // teclea: «juan@» a medio escribir no es todavía un error.
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  const [resetState, setResetState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const refs = { displayName: useRef<HTMLInputElement>(null), email: useRef<HTMLInputElement>(null), password: useRef<HTMLInputElement>(null) }

  // Capture ?ref= and ?challenge= query params to localStorage — useAuth
  // consumes them post-auth (referral tracking + express-challenge join, #313)
  useEffect(() => {
    const ref = searchParams.get('ref')
    if (ref) captureReferralCode(ref)
    const challenge = searchParams.get('challenge')
    if (challenge) captureChallengeId(challenge)
  }, [searchParams])

  // #636 §4: la pantalla de acceso no emitía nada, así que el embudo de
  // registro empezaba en `signup_completed` y no había denominador para nada.
  useEffect(() => {
    trackCanonicalEvent(CANONICAL_ANALYTICS_EVENTS.authViewed, {
      surface: 'auth', source: 'auth_page',
      mode: initialMode,
      // Solo si venía con invitación o reto, NO el código: es un identificador
      // que apunta a otra persona (§6).
      has_referral: !!searchParams.get('ref'),
      has_challenge: !!searchParams.get('challenge'),
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- una vista por visita

  const formMode = mode === 'signup' ? 'signup' : 'login'
  const errors: AuthErrors = validateAuth(formMode, { email, password, displayName })
  const shown = (f: FieldName) => (touched[f] && errors[f] ? t(errors[f]!) : undefined)
  const touch = (f: FieldName) => setTouched(prev => (prev[f] ? prev : { ...prev, [f]: true }))

  const switchMode = (next: Mode) => {
    setMode(next)
    setTouched({})
    setShowPassword(false)
    setResetState('idle')
  }

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    if (mode === 'reset') return handleReset()
    const order: FieldName[] = mode === 'signup' ? ['displayName', 'email', 'password'] : ['email', 'password']
    const firstInvalid = order.find(f => errors[f])
    if (firstInvalid) {
      setTouched({ displayName: true, email: true, password: true })
      refs[firstInvalid].current?.focus()
      return
    }
    if (mode === 'login') signInWithEmail(email.trim(), password)
    else signUpWithEmail(email.trim(), password, displayName.trim())
  }

  const handleReset = async () => {
    if (!isValidEmail(email)) {
      setTouched(prev => ({ ...prev, email: true }))
      refs.email.current?.focus()
      return
    }
    setResetState('sending')
    try {
      await pb.collection('users').requestPasswordReset(email.trim())
      setResetState('sent')
    } catch {
      setResetState('error')
    }
  }

  const strength = passwordStrength(password)
  const strengthLabel = strength === 3 ? t('auth.strength.strong') : strength === 2 ? t('auth.strength.good') : t('auth.strength.weak')
  const busy = isLoading || resetState === 'sending'
  const borderFor = (f: FieldName) => (shown(f) ? 'border-red-500/50' : 'border-border')
  const describe = (f: FieldName, hasHint = false) => (shown(f) ? `${f}-error` : hasHint ? `${f}-hint` : undefined)

  const title = mode === 'reset' ? t('auth.resetTitle') : mode === 'signup' ? t('auth.signupTitle') : t('auth.loginTitle')
  const lead = mode === 'reset' ? t('auth.resetLead') : mode === 'signup' ? t('auth.signupLead') : t('auth.loginLead')

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      {/* Resplandor lima apenas insinuado: da profundidad sin competir con el formulario. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-0 h-[420px] opacity-60"
        style={{ background: 'radial-gradient(60% 100% at 50% 0%, hsl(var(--lime) / 0.10), transparent 70%)' }}
      />

      <div className="relative mx-auto flex min-h-screen w-full max-w-sm flex-col justify-center px-6 py-8">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <img src="/logo.png" alt="" className="size-8 rounded-lg" />
          <span className="font-bebas text-2xl tracking-[0.15em] text-foreground">CALISTENIA</span>
        </div>

        <div className="mb-6 text-center">
          <h1 className="font-bebas text-[40px] leading-none tracking-wide text-foreground">{title}</h1>
          <p className="mt-2 text-sm text-muted-foreground">{lead}</p>
        </div>

        {authError && mode !== 'reset' && (
          <div role="alert" className="mb-4 rounded-xl border border-red-500/25 bg-red-500/10 px-3.5 py-2.5 text-sm text-red-400">
            {authError}
          </div>
        )}

        {mode !== 'reset' && (
          <>
            <button
              type="button"
              onClick={signInWithGoogle}
              disabled={busy}
              className="flex h-12 w-full items-center justify-center gap-2.5 rounded-xl border border-border bg-card text-sm font-medium text-foreground transition-colors hover:border-foreground/25 disabled:opacity-50"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden>
                <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 01-2.2 3.32v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.1z" fill="#4285F4" />
                <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
                <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18A10.96 10.96 0 001 12c0 1.77.42 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05" />
                <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
              </svg>
              {isLoading ? t('auth.connecting') : t('auth.continueWithGoogle')}
            </button>

            <div className="my-5 flex items-center gap-3">
              <div className="h-px flex-1 bg-border" />
              <span className="text-[10px] uppercase tracking-widest text-muted-foreground">{t('common.or')}</span>
              <div className="h-px flex-1 bg-border" />
            </div>
          </>
        )}

        {mode === 'reset' && resetState === 'sent' ? (
          <div role="status" className="flex flex-col items-center gap-3 rounded-xl border border-lime/30 bg-lime/5 px-4 py-5 text-center">
            <div className="flex size-9 items-center justify-center rounded-full bg-lime text-lime-foreground"><Check className="size-5" /></div>
            <p className="text-sm text-foreground">{t('auth.resetSent')}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
            {mode === 'signup' && (
              <Field id="displayName" label={t('auth.name')} error={shown('displayName')}>
                <input
                  ref={refs.displayName}
                  id="displayName"
                  type="text"
                  autoComplete="name"
                  autoCapitalize="words"
                  placeholder={t('auth.namePlaceholder')}
                  value={displayName}
                  onChange={e => setDisplayName(e.target.value)}
                  onBlur={() => touch('displayName')}
                  aria-invalid={!!shown('displayName')}
                  aria-describedby={describe('displayName')}
                  className={cn(INPUT_CLS, borderFor('displayName'))}
                />
              </Field>
            )}

            <Field id="email" label={t('auth.email')} error={shown('email')}>
              <input
                ref={refs.email}
                id="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                placeholder={t('auth.emailPlaceholder')}
                value={email}
                onChange={e => setEmail(e.target.value)}
                onBlur={() => touch('email')}
                aria-invalid={!!shown('email')}
                aria-describedby={describe('email')}
                className={cn(INPUT_CLS, borderFor('email'))}
              />
            </Field>

            {mode !== 'reset' && (
              <Field
                id="password"
                label={t('auth.password')}
                error={shown('password')}
                trailing={mode === 'login' ? (
                  <button type="button" onClick={() => switchMode('reset')} className="text-xs text-muted-foreground transition-colors hover:text-lime">
                    {t('auth.forgotPassword')}
                  </button>
                ) : undefined}
              >
                <div className="relative">
                  <input
                    ref={refs.password}
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                    placeholder={mode === 'signup' ? t('auth.passwordPlaceholderSignup') : '••••••••'}
                    value={password}
                    onChange={e => setPassword(e.target.value)}
                    onBlur={() => touch('password')}
                    aria-invalid={!!shown('password')}
                    aria-describedby={describe('password')}
                    className={cn(INPUT_CLS, 'pr-12', borderFor('password'))}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(v => !v)}
                    aria-label={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                    aria-pressed={showPassword}
                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center text-muted-foreground transition-colors hover:text-foreground"
                  >
                    {showPassword ? <EyeOff className="size-[18px]" /> : <Eye className="size-[18px]" />}
                  </button>
                </div>
                {mode === 'signup' && password.length > 0 && <StrengthMeter level={strength} label={strength ? strengthLabel : ''} />}
              </Field>
            )}

            {mode === 'reset' && resetState === 'error' && (
              <p role="alert" className="text-xs text-red-400">{t('auth.resetError')}</p>
            )}

            <button
              type="submit"
              disabled={busy}
              className="mt-1 h-12 w-full rounded-xl bg-lime font-bebas text-xl tracking-wide text-lime-foreground transition-all hover:bg-lime/90 active:scale-[0.99] disabled:opacity-50"
            >
              {busy
                ? t('common.loading')
                : mode === 'login' ? t('auth.login') : mode === 'signup' ? t('auth.createAccount') : t('auth.resetSend')}
            </button>
          </form>
        )}

        {mode === 'signup' && (
          <>
            <p className="mt-4 text-center text-[11px] leading-relaxed text-muted-foreground">
              {t('auth.consentPrefix')}{' '}
              <Link to="/legal#terms" className="text-foreground/80 underline-offset-2 hover:underline">{t('auth.terms')}</Link>{' '}
              {t('common.and')}{' '}
              <Link to="/legal#privacy" className="text-foreground/80 underline-offset-2 hover:underline">{t('auth.privacy')}</Link>.
            </p>
            <ul className="mt-5 flex flex-col gap-1.5 border-t border-border pt-4">
              {(['auth.perk1', 'auth.perk2', 'auth.perk3'] as const).map(key => (
                <li key={key} className="flex items-center gap-2.5 text-xs text-muted-foreground">
                  <Check className="size-3.5 shrink-0 text-lime" aria-hidden />
                  {t(key)}
                </li>
              ))}
            </ul>
          </>
        )}

        <p className="mt-6 text-center text-sm text-muted-foreground">
          {mode === 'login' && (
            <>
              {t('auth.noAccount')}{' '}
              <button type="button" onClick={() => switchMode('signup')} className="font-medium text-lime hover:underline">{t('auth.register')}</button>
            </>
          )}
          {mode === 'signup' && (
            <>
              {t('auth.hasAccount')}{' '}
              <button type="button" onClick={() => switchMode('login')} className="font-medium text-lime hover:underline">{t('auth.loginLink')}</button>
            </>
          )}
          {mode === 'reset' && (
            <button type="button" onClick={() => switchMode('login')} className="font-medium text-lime hover:underline">{t('auth.backToLogin')}</button>
          )}
        </p>

        {mode !== 'signup' && (
          <div className="mt-5 flex items-center justify-center gap-3 text-xs text-muted-foreground/70">
            <Link to="/legal#privacy" className="transition-colors hover:text-foreground">{t('auth.privacy')}</Link>
            <span>·</span>
            <Link to="/legal#terms" className="transition-colors hover:text-foreground">{t('auth.terms')}</Link>
          </div>
        )}
      </div>
    </div>
  )
}
