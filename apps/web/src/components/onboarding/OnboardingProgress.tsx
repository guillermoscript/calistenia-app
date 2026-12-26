import type { ReactNode } from 'react'
import { ChevronLeft } from 'lucide-react'
import { useTranslation } from 'react-i18next'

interface Props {
  /** Índice 0-based del paso actual. */
  step: number
  totalSteps: number
  /** Sin handler (bienvenida / último paso) no se pinta el botón de volver. */
  onBack?: () => void
  /** Hueco derecho de la fila (selector de idioma). */
  right?: ReactNode
}

/**
 * Cabecera del onboarding: volver, «Paso X de N» y una barra continua. Una
 * barra que se llena transmite «ya casi» mejor que N puntos, y el botón de
 * volver vive aquí para que cada paso tenga una sola acción principal.
 */
export function OnboardingProgress({ step, totalSteps, onBack, right }: Props) {
  const { t } = useTranslation()
  const pct = totalSteps > 1 ? Math.round(((step + 1) / totalSteps) * 100) : 100

  return (
    <div className="mb-6">
      <div className="mb-3 flex h-8 items-center justify-between">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label={t('onboarding.back')}
            className="-ml-2 flex size-8 items-center justify-center rounded-full text-muted-foreground transition-colors hover:text-foreground"
          >
            <ChevronLeft className="size-5" />
          </button>
        ) : <span className="size-8" />}
        <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground">
          {t('onboarding.stepOf', { current: step + 1, total: totalSteps })}
        </span>
        <div className="flex min-w-8 justify-end">{right}</div>
      </div>
      <div
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={pct}
        className="h-1 overflow-hidden rounded-full bg-border"
      >
        <div className="h-full rounded-full bg-lime transition-[width] duration-500 ease-out" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}
