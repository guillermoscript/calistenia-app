import { useTranslation } from 'react-i18next'
import { Moon, Sun, Sunrise, Sunset, type LucideIcon } from 'lucide-react'
import { cn } from '../../lib/utils'
import {
  TRAINING_TIME_PRESETS,
  formatReminderTime,
  type TrainingTimePresetId,
} from '@calistenia/core/lib/onboarding-reminder'
import { getNotificationSupport } from '../../lib/push-subscription'
import { StepHeader } from './StepHeader'
import { StepFooter } from './StepFooter'
import { KICKER, RadioDot } from './Choice'

const PRESET_ICONS: Record<TrainingTimePresetId, LucideIcon> = {
  morning: Sunrise, midday: Sun, afternoon: Sunset, evening: Moon,
}

interface Props {
  preset: TrainingTimePresetId
  onChange: (preset: TrainingTimePresetId) => void
  saving: boolean
  onContinue: () => void
  onSkip: () => void
}

export function StepReminder({ preset, onChange, saving, onContinue, onSkip }: Props) {
  const { t } = useTranslation()
  const support = getNotificationSupport()
  const showPermissionNotice = support.permission === 'denied' || !support.notifications

  return (
    <div className="flex flex-1 animate-[fadeUp_0.5s_ease] flex-col">
      <StepHeader title={t('onboarding.reminderTitle')} description={t('onboarding.reminderSubtitle')} />

      <div role="group" aria-label={t('onboarding.reminderTitle')} className="-mt-1 border-b border-border">
        {TRAINING_TIME_PRESETS.map(p => {
          const active = preset === p.id
          const Icon = PRESET_ICONS[p.id]
          return (
            <button
              key={p.id}
              type="button"
              onClick={() => onChange(p.id)}
              aria-pressed={active}
              className="flex h-[68px] w-full items-center gap-4 border-t border-border text-left"
            >
              <Icon className={cn('size-[22px] shrink-0', active ? 'text-lime' : 'text-muted-foreground')} aria-hidden />
              <span className={cn('flex-1 text-[15px] font-medium', active ? 'text-lime' : 'text-foreground')}>{t(p.labelKey)}</span>
              <span className={cn('font-bebas text-2xl tracking-wide', active ? 'text-foreground' : 'text-muted-foreground')}>
                {formatReminderTime(p.hour, p.minute)}
              </span>
              <RadioDot active={active} />
            </button>
          )
        })}
      </div>

      <div className="mt-7">
        <p className={cn(KICKER, 'mb-2.5')}>{t('onboarding.reminderExample')}</p>
        <div className="flex items-center gap-3 rounded-[18px] bg-muted p-3.5">
          <img src="/logo-bg-less.png" alt="" className="size-10 rounded-[10px] bg-black" />
          <div className="min-w-0 flex-1">
            <p className="text-[13px] font-bold">{t('onboarding.reminderExampleTitle')}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">{t('onboarding.reminderExampleBody')}</p>
          </div>
        </div>
      </div>

      {showPermissionNotice && (
        <p className="mt-4 text-center text-[11px] text-muted-foreground">{t('onboarding.reminderPermissionDenied')}</p>
      )}

      <StepFooter onContinue={onContinue} saving={saving} continueLabel={t('onboarding.reminderContinue')} onSkip={onSkip} skipLabel={t('onboarding.reminderSkip')} />
    </div>
  )
}
