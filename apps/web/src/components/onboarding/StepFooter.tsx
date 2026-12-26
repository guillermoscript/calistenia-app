import { useTranslation } from 'react-i18next'
import { Button } from '../ui/button'

interface Props {
  onContinue: () => void
  saving?: boolean
  disabled?: boolean
  continueLabel?: string
  onSkip?: () => void
  skipLabel?: string
}

/**
 * Pie común: un CTA lima a ancho completo y, debajo, la salida discreta. Se
 * queda pegado al borde inferior en móvil para que el pulgar siempre lo
 * alcance aunque el formulario sea largo.
 */
export function StepFooter({ onContinue, saving, disabled, continueLabel, onSkip, skipLabel }: Props) {
  const { t } = useTranslation()
  return (
    <div className="sticky bottom-0 -mx-4 mt-8 bg-gradient-to-t from-background via-background to-transparent px-4 pb-4 pt-6">
      <Button
        variant="limeSolid"
        onClick={onContinue}
        disabled={saving || disabled}
        className="h-12 w-full rounded-xl font-bebas text-xl tracking-wide"
      >
        {saving ? t('onboarding.saving') : continueLabel ?? t('onboarding.continueBtn')}
      </Button>
      {onSkip && (
        <button
          type="button"
          onClick={onSkip}
          className="mt-3 w-full text-center text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          {skipLabel ?? t('onboarding.skipForNow')}
        </button>
      )}
    </div>
  )
}
