import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/utils'
import { DISCOVERY_SOURCES, type DiscoverySourceId } from '@calistenia/core/lib/discovery-source'
import { DISCOVERY_SOURCE_ICONS } from '@/lib/discovery-icons'
import { KICKER } from './Choice'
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
    <div className="flex flex-1 animate-[fadeUp_0.5s_ease] flex-col">
      <div className="flex h-11 justify-end">
        <button
          type="button"
          onClick={() => i18n.changeLanguage(currentLang === 'es' ? 'en' : 'es')}
          aria-label={currentLang === 'es' ? 'Switch to English' : 'Cambiar a español'}
          className="h-11 px-1.5 font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground transition-colors hover:text-foreground"
        >
          {currentLang === 'es' ? 'EN' : 'ES'}
        </button>
      </div>

      <img src="/logo-bg-less.png" alt="" className="-mt-9 size-24 self-center" />

      <p className="mb-2 font-mono text-[11px] uppercase tracking-[0.14em] text-lime">
        {firstName ? t('onboarding.welcomeHello', { name: firstName }) : t('onboarding.welcomeHelloDefault')}
      </p>
      <h1 className="text-balance font-bebas text-5xl leading-[0.95] tracking-wide text-foreground">{t('onboarding.welcomeTitle')}</h1>
      <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{t('onboarding.welcomeLead')}</p>

      <ol className="mt-5">
        {steps.map((s, i) => (
          <li key={s.title} className="flex items-center gap-[18px] border-t border-border py-2.5">
            <span aria-hidden className="w-5 font-bebas text-[28px] text-lime">{i + 1}</span>
            <span>
              <span className="block text-[15px] font-medium text-foreground">{s.title}</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">{s.desc}</span>
            </span>
          </li>
        ))}
      </ol>

      {/* Una sola pregunta, opcional, antes del CTA: aquí todavía la contesta
          casi todo el mundo; al final del onboarding llega menos de la mitad. */}
      <div className="border-t border-border pt-3.5">
        <p className={cn(KICKER, 'mb-2.5')}>
          {t('onboarding.discoveryTitle')} · {t('onboarding.discoveryOptional')}
        </p>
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
                  'inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 text-xs transition-colors',
                  active ? 'border-lime bg-lime/10 text-lime' : 'border-border text-muted-foreground hover:border-foreground/30 hover:text-foreground',
                )}
              >
                <Icon className="size-3.5" aria-hidden />
                {t(option.labelKey)}
              </button>
            )
          })}
        </div>
      </div>

      <StepFooter
        onContinue={onStart}
        continueLabel={needsProfile ? t('onboarding.startBtn') : t('onboarding.chooseProgramBtn')}
        onSkip={onSkipAll}
        skipLabel={t('onboarding.skipAll')}
      />
    </div>
  )
}
