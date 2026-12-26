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
  const { t } = useTranslation()

  // Con perfil ya hecho el flujo salta directo a elegir programa: no se
  // promete el paso de «lo básico» si no va a ocurrir.
  const steps = [
    ...(needsProfile ? [t('onboarding.welcomeStep1')] : []),
    t('onboarding.welcomeStep2'),
    t('onboarding.welcomeStep3'),
  ]

  return (
    <Animated.View entering={FadeInDown.duration(450)}>
      <View className="mb-6 flex-row items-center gap-2.5">
        <Image
          source={require('../../../assets/images/splash-icon.png')}
          style={{ width: 32, height: 32 }}
          contentFit="contain"
        />
        <Text className="font-bebas text-2xl tracking-[4px] text-foreground">CALISTENIA</Text>
      </View>

      <Kicker tone="lime" className="mb-2">{t('onboarding.welcomeKicker')}</Kicker>
      <Text className="font-bebas text-[42px] leading-[42px] tracking-wide text-foreground">
        {firstName ? t('onboarding.welcomeMsg', { name: firstName }) : t('onboarding.welcomeDefault')}
      </Text>
      <Text className="mt-3 text-sm leading-5 text-muted-foreground">{t('onboarding.welcomeHeadline')}</Text>

      <View className="mt-5">
        {steps.map((label, i) => (
          <View key={label} className="flex-row items-center gap-4 py-2.5">
            <View className="size-8 items-center justify-center rounded-full border border-lime/40 bg-lime/10">
              <Text className="font-mono text-xs text-lime">{i + 1}</Text>
            </View>
            <Text className="text-sm font-sans-medium text-foreground">{label}</Text>
          </View>
        ))}
      </View>

      {/* Una sola pregunta, opcional, antes del CTA: aquí todavía la contesta
          casi todo el mundo; al final del onboarding llega menos de la mitad. */}
      <View className="mt-5">
        <View className="mb-2.5 flex-row items-baseline justify-between">
          <Text className="text-sm font-sans-medium text-foreground">{t('onboarding.discoveryTitle')}</Text>
          <Text className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
            {t('onboarding.discoveryOptional')}
          </Text>
        </View>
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
                className={cn(
                  'flex-row items-center gap-1.5 rounded-full border px-3.5 py-2 active:opacity-70',
                  active ? 'border-lime bg-lime/10' : 'border-border',
                )}
              >
                <Icon size={13} color={active ? 'hsl(74 90% 57%)' : 'rgba(255,255,255,0.55)'} />
                <Text className={cn('text-xs', active ? 'text-foreground' : 'text-muted-foreground')}>
                  {t(option.labelKey)}
                </Text>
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
