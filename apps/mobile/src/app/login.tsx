import { useEffect, useRef, useState, type ReactNode } from 'react'
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, View, type TextInput } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { Image } from 'expo-image'
import { Check, Eye, EyeOff } from 'lucide-react-native'

import {
  completeNewUserRegistration,
  discardCapturedReferralCode,
  useAuth,
} from '@calistenia/core/hooks/useAuth'
import { CANONICAL_ANALYTICS_EVENTS, op, trackCanonicalEvent } from '@calistenia/core/lib/analytics'
import { WEB_BASE_URL } from '@calistenia/core/lib/app-urls'
import { pb } from '@calistenia/core/lib/pocketbase'
import {
  isValidEmail,
  passwordStrength,
  validateAuth,
  type AuthErrors,
} from '@calistenia/core/lib/onboarding-validation'

import { Sentry } from '@/lib/instrument'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Text } from '@/components/ui/text'
import { Kicker } from '@/components/ui/kicker'
import { GoogleIcon } from '@/components/ui/google-icon'
import { loginWithGoogle, isAuthCancelled } from '@/lib/auth'

type Mode = 'login' | 'signup' | 'reset'
type FieldName = 'displayName' | 'email' | 'password'

function Field({
  label, error, trailing, children,
}: {
  label: string
  error?: string
  trailing?: ReactNode
  children: ReactNode
}) {
  return (
    <View className="gap-1.5">
      <View className="flex-row items-baseline justify-between">
        <Text className="font-mono text-[10px] uppercase tracking-[2px] text-muted-foreground">{label}</Text>
        {trailing}
      </View>
      {children}
      {error ? <Text accessibilityRole="alert" className="text-xs text-destructive">{error}</Text> : null}
    </View>
  )
}

function StrengthMeter({ level, label }: { level: 0 | 1 | 2 | 3; label: string }) {
  const color = level === 3 ? 'bg-lime' : level === 2 ? 'bg-lime/70' : 'bg-amber-400'
  return (
    <View className="flex-row items-center gap-2">
      <View className="flex-1 flex-row gap-1">
        {[1, 2, 3].map((i) => (
          <View key={i} className={cn('h-1 flex-1 rounded-full', level >= i ? color : 'bg-border')} />
        ))}
      </View>
      <Text className="w-14 text-right text-[11px] text-muted-foreground">{label}</Text>
    </View>
  )
}

export default function LoginScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const { mode: requestedMode } = useLocalSearchParams<{ mode?: string }>()
  const { signInWithEmail, signUpWithEmail, isLoading, authError } = useAuth()

  const [mode, setMode] = useState<Mode>(requestedMode === 'signup' ? 'signup' : 'login')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [localError, setLocalError] = useState<string | null>(null)
  const [googleLoading, setGoogleLoading] = useState(false)
  // Los errores se enseñan al salir del campo o al enviar, no mientras se teclea.
  const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({})
  const [resetState, setResetState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const refs = { displayName: useRef<TextInput>(null), email: useRef<TextInput>(null), password: useRef<TextInput>(null) }

  const error = mode === 'reset' ? null : (authError ?? localError)

  // Espeja el de web (#636 §4).
  useEffect(() => {
    trackCanonicalEvent(CANONICAL_ANALYTICS_EVENTS.authViewed, {
      surface: 'auth', source: 'login_screen', mode,
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- una vista por visita

  const formMode = mode === 'signup' ? 'signup' : 'login'
  const errors: AuthErrors = validateAuth(formMode, { email, password, displayName })
  const shown = (f: FieldName) => (touched[f] && errors[f] ? t(errors[f]!) : undefined)
  const touch = (f: FieldName) => setTouched((prev) => (prev[f] ? prev : { ...prev, [f]: true }))

  const switchMode = (next: Mode) => {
    setMode(next)
    setTouched({})
    setLocalError(null)
    setShowPassword(false)
    setResetState('idle')
  }

  const handleEmailSubmit = async () => {
    setLocalError(null)
    const order: FieldName[] = mode === 'signup' ? ['displayName', 'email', 'password'] : ['email', 'password']
    const firstInvalid = order.find((f) => errors[f])
    if (firstInvalid) {
      haptics.error()
      setTouched({ displayName: true, email: true, password: true })
      refs[firstInvalid].current?.focus()
      return
    }
    try {
      if (mode === 'login') {
        await signInWithEmail(email.trim(), password)
      } else {
        await signUpWithEmail(email.trim(), password, displayName.trim())
      }
      if (pb.authStore.isValid) {
        haptics.success()
        router.replace('/')
      }
    } catch (e) {
      haptics.error()
      Sentry.captureException(e, { tags: { flow: mode === 'login' ? 'email_login' : 'email_signup' } })
      if (!authError) setLocalError(t('common.error'))
    }
  }

  const handleReset = async () => {
    if (!isValidEmail(email)) {
      haptics.error()
      setTouched((prev) => ({ ...prev, email: true }))
      refs.email.current?.focus()
      return
    }
    setResetState('sending')
    try {
      await pb.collection('users').requestPasswordReset(email.trim())
      setResetState('sent')
      haptics.success()
    } catch {
      setResetState('error')
      haptics.error()
    }
  }

  const handleGoogleLogin = async () => {
    setLocalError(null)
    setGoogleLoading(true)
    // El OAuth nativo no pasa por `signInWithGoogle` de core, así que los dos
    // eventos del intento hay que emitirlos aquí (#636 §4).
    trackCanonicalEvent(CANONICAL_ANALYTICS_EVENTS.loginStarted, {
      surface: 'auth', source: 'login_screen', method: 'google',
    })
    try {
      const result = await loginWithGoogle()
      if (result.record && !result.record.referral_code) {
        await completeNewUserRegistration(result.record, 'google')
      } else {
        discardCapturedReferralCode()
        op.track('login_completed', { method: 'google' })
      }
      haptics.success()
      router.replace('/')
    } catch (e) {
      // Cancelar el diálogo no es un fallo: contarlo hundiría la tasa de éxito
      // del login con una acción deliberada del usuario.
      if (isAuthCancelled(e)) return
      haptics.error()
      trackCanonicalEvent(CANONICAL_ANALYTICS_EVENTS.loginFailed, {
        surface: 'auth', source: 'login_screen', method: 'google',
        status: (e as { status?: number })?.status ?? 0,
      })
      Sentry.captureException(e, { tags: { flow: 'google_login' } })
      setLocalError(t('auth.googleError'))
    } finally {
      setGoogleLoading(false)
    }
  }

  const strength = passwordStrength(password)
  const strengthLabel =
    strength === 3 ? t('auth.strength.strong') : strength === 2 ? t('auth.strength.good') : t('auth.strength.weak')
  const busy = isLoading || googleLoading || resetState === 'sending'
  const inputCls = (f: FieldName) => cn('h-12 rounded-md', shown(f) && 'border-destructive')

  const title = mode === 'reset' ? t('auth.resetTitle') : mode === 'signup' ? t('auth.signupTitle') : t('auth.loginTitle')
  const lead = mode === 'reset' ? t('auth.resetLead') : mode === 'signup' ? t('auth.signupLead') : t('auth.loginLead')
  const submitLabel =
    mode === 'login' ? t('auth.login') : mode === 'signup' ? t('auth.createAccount') : t('auth.resetSend')
  const openLegal = (anchor: 'terms' | 'privacy') => {
    Linking.openURL(`${WEB_BASE_URL}/legal#${anchor}`).catch(() => {})
  }

  return (
    <SafeAreaView className="bg-background flex-1">
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} className="flex-1">
        <ScrollView contentContainerClassName="flex-grow justify-center px-6 py-8" keyboardShouldPersistTaps="handled">
          <Animated.View entering={FadeInDown.duration(450)}>
            <View className="mb-6 flex-row items-center justify-center gap-2.5">
              <Image
                source={require('../../assets/images/splash-icon.png')}
                style={{ width: 32, height: 32 }}
                contentFit="contain"
              />
              <Text className="font-bebas text-2xl tracking-[4px] text-foreground">CALISTENIA</Text>
            </View>

            <View className="mb-6 items-center">
              <Text className="font-bebas text-[40px] leading-[40px] tracking-wide text-foreground">{title}</Text>
              <Text className="mt-2 text-center text-sm text-muted-foreground">{lead}</Text>
            </View>

            {error ? (
              <View accessibilityRole="alert" className="mb-4 rounded-md border border-red-500/25 bg-red-500/10 px-3.5 py-2.5">
                <Text className="text-sm text-red-400">{error}</Text>
              </View>
            ) : null}

            {mode !== 'reset' ? (
              <>
                <Pressable
                  onPress={handleGoogleLogin}
                  disabled={busy}
                  className="h-12 w-full flex-row items-center justify-center gap-3 rounded-md border border-zinc-200 bg-white active:opacity-80 disabled:opacity-50"
                >
                  <GoogleIcon size={18} />
                  <Text className="text-sm text-zinc-900">
                    {googleLoading ? t('auth.connecting') : t('auth.continueWithGoogle')}
                  </Text>
                </Pressable>

                <View className="my-5 flex-row items-center gap-3">
                  <View className="bg-border h-px flex-1" />
                  <Kicker>{t('common.or')}</Kicker>
                  <View className="bg-border h-px flex-1" />
                </View>
              </>
            ) : null}

            {mode === 'reset' && resetState === 'sent' ? (
              <View accessibilityRole="alert" className="items-center gap-3 rounded-md border border-lime/30 bg-lime/5 px-4 py-5">
                <View className="size-9 items-center justify-center rounded-full bg-lime">
                  <Check size={20} color="black" />
                </View>
                <Text className="text-center text-sm text-foreground">{t('auth.resetSent')}</Text>
              </View>
            ) : (
              <View className="gap-4">
                {mode === 'signup' ? (
                  <Field label={t('auth.name')} error={shown('displayName')}>
                    <Input
                      ref={refs.displayName}
                      accessibilityLabel={t('auth.name')}
                      autoCapitalize="words"
                      autoComplete="name"
                      placeholder={t('auth.namePlaceholder')}
                      value={displayName}
                      onChangeText={setDisplayName}
                      onBlur={() => touch('displayName')}
                      returnKeyType="next"
                      onSubmitEditing={() => refs.email.current?.focus()}
                      className={inputCls('displayName')}
                    />
                  </Field>
                ) : null}

                <Field label={t('auth.email')} error={shown('email')}>
                  <Input
                    ref={refs.email}
                    accessibilityLabel={t('auth.email')}
                    autoCapitalize="none"
                    autoComplete="email"
                    autoCorrect={false}
                    keyboardType="email-address"
                    placeholder={t('auth.emailPlaceholder')}
                    value={email}
                    onChangeText={setEmail}
                    onBlur={() => touch('email')}
                    returnKeyType={mode === 'reset' ? 'send' : 'next'}
                    onSubmitEditing={() => (mode === 'reset' ? handleReset() : refs.password.current?.focus())}
                    className={inputCls('email')}
                  />
                </Field>

                {mode !== 'reset' ? (
                  <Field
                    label={t('auth.password')}
                    error={shown('password')}
                    trailing={mode === 'login' ? (
                      <Pressable onPress={() => switchMode('reset')} hitSlop={8} className="active:opacity-60">
                        <Text className="text-xs text-muted-foreground">{t('auth.forgotPassword')}</Text>
                      </Pressable>
                    ) : undefined}
                  >
                    <View className="justify-center">
                      <Input
                        ref={refs.password}
                        accessibilityLabel={t('auth.password')}
                        secureTextEntry={!showPassword}
                        autoCapitalize="none"
                        autoCorrect={false}
                        autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                        placeholder={mode === 'signup' ? t('auth.passwordPlaceholderSignup') : '••••••••'}
                        value={password}
                        onChangeText={setPassword}
                        onBlur={() => touch('password')}
                        returnKeyType="go"
                        onSubmitEditing={handleEmailSubmit}
                        className={cn(inputCls('password'), 'pr-12')}
                      />
                      <Pressable
                        onPress={() => setShowPassword((v) => !v)}
                        accessibilityRole="button"
                        accessibilityLabel={showPassword ? t('auth.hidePassword') : t('auth.showPassword')}
                        className="absolute right-0 h-12 w-12 items-center justify-center"
                      >
                        {showPassword
                          ? <EyeOff size={18} color="currentColor" className="text-muted-foreground" />
                          : <Eye size={18} color="currentColor" className="text-muted-foreground" />}
                      </Pressable>
                    </View>
                    {mode === 'signup' && password.length > 0 ? (
                      <StrengthMeter level={strength} label={strength ? strengthLabel : ''} />
                    ) : null}
                  </Field>
                ) : null}

                {mode === 'reset' && resetState === 'error' ? (
                  <Text accessibilityRole="alert" className="text-xs text-destructive">{t('auth.resetError')}</Text>
                ) : null}

                <Button
                  className="mt-1 h-12 bg-lime active:bg-lime/90"
                  onPress={mode === 'reset' ? handleReset : handleEmailSubmit}
                  disabled={busy}
                >
                  <Text className="font-bebas text-xl tracking-wide text-lime-foreground">
                    {busy ? t('common.loading') : submitLabel}
                  </Text>
                </Button>
              </View>
            )}

            {mode === 'signup' ? (
              <>
                <Text className="mt-4 text-center text-[11px] leading-4 text-muted-foreground">
                  {t('auth.consentPrefix')}{' '}
                  <Text className="text-[11px] text-foreground/80 underline" onPress={() => openLegal('terms')}>
                    {t('auth.terms')}
                  </Text>{' '}
                  {t('common.and')}{' '}
                  <Text className="text-[11px] text-foreground/80 underline" onPress={() => openLegal('privacy')}>
                    {t('auth.privacy')}
                  </Text>.
                </Text>
                <View className="mt-5 gap-1.5 border-t border-border pt-4">
                  {(['auth.perk1', 'auth.perk2', 'auth.perk3'] as const).map((key) => (
                    <View key={key} className="flex-row items-center gap-2.5">
                      <Check size={14} color="currentColor" className="text-lime" />
                      <Text className="text-xs text-muted-foreground">{t(key)}</Text>
                    </View>
                  ))}
                </View>
              </>
            ) : null}

            <View className="mt-6 flex-row flex-wrap justify-center gap-1">
              {mode === 'login' ? (
                <>
                  <Text className="text-sm text-muted-foreground">{t('auth.noAccount')}</Text>
                  <Text className="text-sm font-sans-medium text-lime" onPress={() => switchMode('signup')}>
                    {t('auth.register')}
                  </Text>
                </>
              ) : null}
              {mode === 'signup' ? (
                <>
                  <Text className="text-sm text-muted-foreground">{t('auth.hasAccount')}</Text>
                  <Text className="text-sm font-sans-medium text-lime" onPress={() => switchMode('login')}>
                    {t('auth.loginLink')}
                  </Text>
                </>
              ) : null}
              {mode === 'reset' ? (
                <Text className="text-sm font-sans-medium text-lime" onPress={() => switchMode('login')}>
                  {t('auth.backToLogin')}
                </Text>
              ) : null}
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
