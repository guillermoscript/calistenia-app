import { useTranslation } from 'react-i18next'
import { Smartphone, Sun, Volume2, VolumeX } from 'lucide-react'
import { setCuePrefs, useCuePrefs } from '../../lib/cue-prefs'
import { cn } from '../../lib/utils'

/** Tres botones grandes de la pantalla de inicio: sonido, vibración y pantalla encendida. */
export function CueChips() {
  const { t } = useTranslation()
  const prefs = useCuePrefs()
  const chips = [
    { key: 'sound' as const, label: t('session.cueSound'), on: prefs.sound, Icon: prefs.sound ? Volume2 : VolumeX },
    { key: 'vibrate' as const, label: t('session.cueVibrate'), on: prefs.vibrate, Icon: Smartphone },
    { key: 'keepAwake' as const, label: t('session.cueScreen'), on: prefs.keepAwake, Icon: Sun },
  ]
  return (
    <div className="grid grid-cols-3 gap-2">
      {chips.map(({ key, label, on, Icon }) => (
        <button
          key={key}
          type="button"
          aria-pressed={on}
          onClick={() => setCuePrefs({ [key]: !on })}
          className={cn(
            'flex flex-col items-center justify-center gap-0.5 h-[56px] rounded-xl border transition-colors focus-visible:ring-2 focus-visible:ring-lime/40',
            on ? 'border-lime bg-lime/10 text-lime' : 'border-border bg-card text-muted-foreground',
          )}
        >
          <span className="flex items-center gap-1.5 text-[13px] font-medium">
            <Icon className="size-4" aria-hidden />
            {label}
          </span>
          <span className="font-mono text-[11px]">{on ? 'ON' : 'OFF'}</span>
        </button>
      ))}
    </div>
  )
}

/** Iconos de sonido y vibración para la barra superior de la sesión. */
export function CueIconButtons() {
  const { t } = useTranslation()
  const prefs = useCuePrefs()
  const base = 'min-w-[40px] min-h-[44px] flex items-center justify-center rounded-lg transition-colors focus-visible:ring-2 focus-visible:ring-lime/40'
  return (
    <>
      <button
        type="button"
        aria-pressed={prefs.sound}
        aria-label={t('session.cueSound')}
        onClick={() => setCuePrefs({ sound: !prefs.sound })}
        className={cn(base, prefs.sound ? 'text-lime' : 'text-muted-foreground/60')}
      >
        {prefs.sound ? <Volume2 className="size-5" aria-hidden /> : <VolumeX className="size-5" aria-hidden />}
      </button>
      <button
        type="button"
        aria-pressed={prefs.vibrate}
        aria-label={t('session.cueVibrate')}
        onClick={() => setCuePrefs({ vibrate: !prefs.vibrate })}
        className={cn(base, prefs.vibrate ? 'text-lime' : 'text-muted-foreground/60')}
      >
        <Smartphone className="size-5" aria-hidden />
      </button>
    </>
  )
}
