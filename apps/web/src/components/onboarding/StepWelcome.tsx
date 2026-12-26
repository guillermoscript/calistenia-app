import { useTranslation } from 'react-i18next'
import { Button } from '../ui/button'
import { cn } from '../../lib/utils'
import { DISCOVERY_SOURCES, type DiscoverySourceId } from '@calistenia/core/lib/discovery-source'
import { DISCOVERY_SOURCE_ICONS } from '@/lib/discovery-icons'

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
    <div className="animate-[fadeUp_0.5s_ease]">
      <div className="mb-6 flex items-center gap-2.5">
        <img src="/logo.png" alt="" className="size-8 rounded-lg" />
        <span className="font-bebas text-2xl tracking-[0.15em] text-foreground">CALISTENIA</span>
      </div>

      <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.16em] text-lime">{t('onboarding.welcomeKicker')}</p>
      <h1 className="font-bebas text-[42px] leading-[0.95] tracking-wide text-foreground">
        {firstName ? t('onboarding.welcomeMsg', { name: firstName }) : t('onboarding.welcomeDefault')}
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{t('onboarding.welcomeHeadline')}</p>

      <ol className="mt-5 flex flex-col gap-0">
        {steps.map((label, i) => (
          <li key={label} className="relative flex items-center gap-4 py-2.5">
            {i < steps.length - 1 && <span aria-hidden className="absolute left-[15px] top-[34px] h-[calc(100%-10px)] w-px bg-border" />}
            <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-lime/40 bg-lime/10 font-mono text-xs text-lime">
              {i + 1}
            </span>
            <span className="text-sm font-medium text-foreground">{label}</span>
          </li>
        ))}
      </ol>

      {/* Una sola pregunta, opcional, antes del CTA: aquí todavía la contesta
          casi todo el mundo; al final del onboarding llega menos de la mitad. */}
      <div className="mt-5">
        <div className="mb-2.5 flex items-baseline justify-between">
          <span className="text-sm font-medium">{t('onboarding.discoveryTitle')}</span>
          <span className="font-mono text-[10px] uppercase tracking-wide text-muted-foreground">
            {t('onboarding.discoveryOptional')}
          </span>
        </div>
        <div className="flex flex-wrap gap-2" role="group" aria-label={t('onboarding.discoveryTitle')}>
          {DISCOVERY_SOURCES.map((option) => {
            const active = discoverySource === option.id
            const Icon = DISCOVERY_SOURCE_ICONS[option.id]
            return (
              <button
                key={option.id}
                type="button"
                onClick={() => onDiscoverySourceChange(active ? null : option.id)}
                aria-pressed={active}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-3.5 py-2 text-xs transition-colors',
                  active
                    ? 'border-lime bg-lime/10 text-foreground'
                    : 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                )}
              >
                <Icon className="size-3.5" aria-hidden />
                {t(option.labelKey)}
              </button>
            )
          })}
        </div>
      </div>

      <div className="sticky bottom-0 -mx-4 mt-8 bg-gradient-to-t from-background via-background to-transparent px-4 pb-4 pt-6">
        <Button variant="limeSolid" onClick={onStart} className="h-12 w-full rounded-xl font-bebas text-xl tracking-wide">
          {needsProfile ? t('onboarding.startBtn') : t('onboarding.chooseProgramBtn')}
        </Button>
        <button
          type="button"
          onClick={onSkipAll}
          className="mt-3 w-full text-center text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          {t('onboarding.skipAll')}
        </button>
      </div>
    </div>
  )
}
