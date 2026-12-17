import { useEffect, useState } from 'react'
import { Pressable, ScrollView, View } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useTranslation } from 'react-i18next'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { Image } from 'expo-image'

import {
  completeNewUserRegistration,
  discardCapturedReferralCode,
  useAuth,
} from '@calistenia/core/hooks/useAuth'
import { CANONICAL_ANALYTICS_EVENTS, op, trackCanonicalEvent } from '@calistenia/core/lib/analytics'

import { Sentry } from '@/lib/instrument'
import { haptics } from '@/lib/haptics'
import { Card, CardContent } from '@/components/ui/card'
import { Text } from '@/components/ui/text'
import { Kicker } from '@/components/ui/kicker'
import { GoogleIcon } from '@/components/ui/google-icon'
import { loginWithGoogle, isAuthCancelled } from '@/lib/auth'

export default function LoginScreen() {
  const { t } = useTranslation()
  const router = useRouter()
  const { mode: requestedMode } = useLocalSearchParams<{ mode?: string }>()
  const { isLoading, authError } = useAuth()

  const mode: 'login' | 'signup' = requestedMode === 'signup' ? 'signup' : 'login'
  const [localError, setLocalError] = useState<string | null>(null)
  const [googleLoading, setGoogleLoading] = useState(false)

  const error = authError ?? localError

  // Espeja el de web (#636 §4).
  useEffect(() => {
    trackCanonicalEvent(CANONICAL_ANALYTICS_EVENTS.authViewed, {
      surface: 'auth', source: 'login_screen', mode,
    })
  }, []) // eslint-disable-line react-hooks/exhaustive-deps -- una vista por visita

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

  const busy = isLoading || googleLoading

  return (
    <SafeAreaView className="bg-background flex-1">
      <ScrollView
        contentContainerClassName="flex-grow justify-center p-6"
        keyboardShouldPersistTaps="handled"
      >
        <Animated.View entering={FadeInDown.duration(450)}>
          <View className="mb-8 items-center gap-2">
            <Image
              source={require('../../assets/images/splash-icon.png')}
              style={{ width: 80, height: 80 }}
              contentFit="contain"
            />
            <Text className="font-bebas text-5xl leading-none tracking-[6px] text-foreground">CALISTENIA</Text>
            <Kicker>{t('auth.tagline')}</Kicker>
          </View>

          <Card>
            <CardContent className="p-6 gap-4">
              <Text className="text-center text-sm text-muted-foreground">
                {t('auth.googleOnlySubtitle')}
              </Text>

              {error ? <Text className="text-destructive text-sm text-center">{error}</Text> : null}

              <Pressable
                onPress={handleGoogleLogin}
                disabled={busy}
                className="w-full rounded-full border border-zinc-200 bg-white py-3.5 px-6 active:opacity-80 disabled:opacity-50"
              >
                <View className="flex-row items-center justify-center gap-3">
                  <GoogleIcon size={20} />
                  <Text className="font-sans-medium text-sm text-zinc-900">
                    {busy ? t('auth.connecting') : t('auth.continueWithGoogle')}
                  </Text>
                </View>
              </Pressable>
            </CardContent>
          </Card>
        </Animated.View>
      </ScrollView>
    </SafeAreaView>
  )
}
