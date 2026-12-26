import { ChevronLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/utils'

interface Props {
  /** Número 1-based de la pregunta actual. */
  current: number
  total: number
  onBack?: () => void
}

/**
 * Cabecera de las preguntas: volver, un tramo por pregunta y «n/N». Solo cuenta
 * los pasos que preguntan algo (ni la bienvenida ni el cierre).
 */
export function OnboardingProgress({ current, total, onBack }: Props) {
  const { t } = useTranslation()

  return (
    <div className="mb-6 flex h-11 items-center gap-3">
      {onBack && (
        <button
          type="button"
          onClick={onBack}
          aria-label={t('onboarding.back')}
          className="-ml-3 flex size-11 shrink-0 items-center justify-center rounded-full text-foreground"
        >
          <ChevronLeft className="size-5" />
        </button>
      )}
      <div
        role="progressbar"
        aria-label={t('onboarding.stepOf', { current, total })}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={current}
        className="flex flex-1 gap-1"
      >
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={cn('h-[3px] flex-1 rounded-full transition-colors duration-500', i < current ? 'bg-lime' : 'bg-border')} />
        ))}
      </div>
      <span aria-hidden className="font-mono text-[11px] tracking-[0.14em] text-muted-foreground">{current}/{total}</span>
    </div>
  )
}
