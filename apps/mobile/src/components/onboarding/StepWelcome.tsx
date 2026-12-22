import { Pressable, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import Animated, { FadeInDown } from 'react-native-reanimated'
import { Image } from 'expo-image'
import { Text } from '@/components/ui/text'
import { Kicker } from '@/components/ui/kicker'
import { haptics } from '@/lib/haptics'
import { cn } from '@/lib/utils'
import { DISCOVERY_SOURCES, type DiscoverySourceId } from '@calistenia/core/lib/discovery-source'
import { DISCOVERY_SOURCE_ICONS } from '@/lib/discovery-icons'
import { COLORS } from '@/lib/theme'
import { LIME } from '@/components/training/constants'
import { StepFooter } from './StepFooter'

interface Props {
  firstName: string
  needsProfile: boolean
  /** «¿Cómo conociste la app?» (#586): null = sin contestar. */
  discoverySource: DiscoverySourceId | null
  onDiscoverySourceChange: (source: DiscoverySourceId | null) => void
  onStart: () => void
  onSkipAll: () => void
}

export function StepWelcome({
  firstName, needsProfile, discoverySource, onDiscoverySourceChange, onStart, onSkipAll,
}: Props) {
  const { t, i18n } = useTranslation()
  const currentLang = i18n.language.startsWith('en') ? 'en' : 'es'

  // Con perfil ya hecho el flujo salta directo a elegir programa: no se
  // prometen preguntas que no van a ocurrir.
  const steps = [
    ...(needsProfile ? [
      { title: t('onboarding.welcomeStep1'), desc: t('onboarding.welcomeStep1Desc') },
      { title: t('onboarding.welcomeStep2'), desc: t('onboarding.welcomeStep2Desc') },
    ] : [
      { title: t('onboarding.chooseProgramTitle'), desc: t('onboarding.welcomeStep2Desc') },
    ]),
    { title: t('onboarding.welcomeStep3'), desc: t('onboarding.welcomeStep3Desc') },
  ]

  return (
    <Animated.View entering={FadeInDown.duration(450)} className="flex-1">
      <View className="h-11 flex-row justify-end">
        <Pressable
          onPress={() => { haptics.light(); i18n.changeLanguage(currentLang === 'es' ? 'en' : 'es') }}
          accessibilityRole="button"
          accessibilityLabel={currentLang === 'es' ? 'Switch to English' : 'Cambiar a español'}
          className="h-11 justify-center px-1.5 active:opacity-60"
        >
          <Text className="font-mono text-[11px] uppercase tracking-[2px] text-muted-foreground">
            {currentLang === 'es' ? 'EN' : 'ES'}
          </Text>
        </Pressable>
      </View>

      <Image
        source={require('../../../assets/images/splash-icon.png')}
        style={{ width: 160, height: 160, alignSelf: 'center', marginTop: -48, marginBottom: -20 }}
        contentFit="contain"
      />

      <Kicker tone="lime" className="mb-2">
        {firstName ? t('onboarding.welcomeHello', { name: firstName }) : t('onboarding.welcomeHelloDefault')}
      </Kicker>
      <Text className="font-bebas text-5xl leading-[50px] tracking-wide text-foreground">{t('onboarding.welcomeTitle')}</Text>
      <Text className="mt-2.5 text-sm leading-5 text-muted-foreground">{t('onboarding.welcomeLead')}</Text>

      <View className="mt-5">
        {steps.map((s, i) => (
          <View key={s.title} className="flex-row items-center gap-[18px] border-t border-border py-2.5">
            <Text className="w-5 font-bebas text-[28px] leading-[30px] text-lime">{i + 1}</Text>
            <View className="flex-1">
              <Text className="font-sans-medium text-[15px] text-foreground">{s.title}</Text>
              <Text className="mt-0.5 text-xs text-muted-foreground">{s.desc}</Text>
            </View>
          </View>
        ))}
      </View>

      {/* Una sola pregunta, opcional, antes del CTA: aquí todavía la contesta
          casi todo el mundo; al final del onboarding llega menos de la mitad. */}
      <View className="border-t border-border pt-3.5">
        <Kicker className="mb-2.5">
          {t('onboarding.discoveryTitle')} · {t('onboarding.discoveryOptional')}
        </Kicker>
        <View className="flex-row flex-wrap gap-2">
          {DISCOVERY_SOURCES.map((option) => {
            const active = discoverySource === option.id
            const Icon = DISCOVERY_SOURCE_ICONS[option.id]
            return (
              <Pressable
                key={option.id}
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                onPress={() => { haptics.selection(); onDiscoverySourceChange(active ? null : option.id) }}
                hitSlop={4}
                className={cn(
                  'min-h-9 flex-row items-center gap-1.5 rounded-full border px-3 active:opacity-70',
                  active ? 'border-lime bg-lime/10' : 'border-border',
                )}
              >
                <Icon size={13} color={active ? LIME : COLORS.mutedIcon} />
                <Text className={cn('text-xs', active ? 'text-lime' : 'text-muted-foreground')}>{t(option.labelKey)}</Text>
              </Pressable>
            )
          })}
        </View>
      </View>

      <StepFooter
        onContinue={onStart}
        continueLabel={needsProfile ? t('onboarding.startBtn') : t('onboarding.chooseProgramBtn')}
        onSkip={onSkipAll}
        skipLabel={t('onboarding.skipAll')}
      />
    </Animated.View>
  )
}
