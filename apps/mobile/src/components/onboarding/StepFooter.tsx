import { Pressable, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Button } from '@/components/ui/button'
import { Text } from '@/components/ui/text'

interface Props {
  onContinue: () => void
  saving?: boolean
  disabled?: boolean
  continueLabel?: string
  onSkip?: () => void
  skipLabel?: string
}

/** CTA lima a todo el ancho + enlace «saltar». Sustituye a la fila Atrás/Continuar:
 *  «atrás» vive ahora en la cabecera del flujo. */
export function StepFooter({ onContinue, saving, disabled, continueLabel, onSkip, skipLabel }: Props) {
  const { t } = useTranslation()
  return (
    <View className="mt-auto pt-6">
      <Button
        onPress={onContinue}
        disabled={saving || disabled}
        className="h-14 w-full rounded-[14px] bg-lime active:bg-lime/90"
      >
        <Text className="font-bebas text-[22px] uppercase tracking-wider text-lime-foreground">
          {saving ? t('onboarding.saving') : (continueLabel ?? t('onboarding.continueBtn'))}
        </Text>
      </Button>
      {onSkip ? (
        <Pressable onPress={onSkip} className="mt-1.5 h-11 justify-center active:opacity-60">
          <Text className="text-center text-[13px] text-muted-foreground">
            {skipLabel ?? t('onboarding.skipForNow')}
          </Text>
        </Pressable>
      ) : null}
    </View>
  )
}
