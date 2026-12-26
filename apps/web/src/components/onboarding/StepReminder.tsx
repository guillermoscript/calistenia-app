import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/utils'
import {
  TRAINING_TIME_PRESETS,
  formatReminderTime,
  type TrainingTimePresetId,
} from '@calistenia/core/lib/onboarding-reminder'
import { getNotificationSupport } from '../../lib/push-subscription'
import { StepHeader } from './StepHeader'
import { StepFooter } from './StepFooter'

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
    <div className="animate-[fadeUp_0.5s_ease]">
      <StepHeader title={t('onboarding.reminderTitle')} description={t('onboarding.reminderSubtitle')} />

      <div className="grid grid-cols-2 gap-2.5">
        {TRAINING_TIME_PRESETS.map(p => (
          <button
            key={p.id}
            type="button"
            onClick={() => onChange(p.id)}
            aria-pressed={preset === p.id}
            className={cn(
              'flex flex-col items-center gap-1 rounded-xl border px-3 py-5 text-center transition-all active:scale-[0.98]',
              preset === p.id ? 'border-lime bg-lime/10' : 'border-border bg-card hover:border-foreground/25',
            )}
          >
            <span className={cn('text-sm font-medium', preset === p.id ? 'text-lime' : 'text-foreground')}>{t(p.labelKey)}</span>
            <span className="font-bebas text-2xl tracking-wide text-muted-foreground">{formatReminderTime(p.hour, p.minute)}</span>
          </button>
        ))}
      </div>

      {showPermissionNotice && (
        <p className="mt-4 text-center text-[11px] text-muted-foreground">{t('onboarding.reminderPermissionDenied')}</p>
      )}

      <StepFooter onContinue={onContinue} saving={saving} continueLabel={t('onboarding.reminderContinue')} onSkip={onSkip} skipLabel={t('onboarding.reminderSkip')} />
    </div>
  )
}
