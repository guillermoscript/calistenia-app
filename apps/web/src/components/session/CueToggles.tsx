import { useTranslation } from 'react-i18next'
import { SlidersHorizontal, Smartphone, SmartphoneNfc, Sun, SunDim, Volume2, VolumeX } from 'lucide-react'
import { setCuePrefs, useCuePrefs } from '../../lib/cue-prefs'
import { cn } from '../../lib/utils'

/**
 * Fila de avisos de la pantalla de inicio: sonido, vibración y pantalla
 * encendida, más el acceso al resto de ajustes. El estado se ve en el color y
 * en el icono (tachado cuando está apagado); `aria-pressed` lo dice en voz.
 */
export function CueChips({ onOpenSettings }: { onOpenSettings: () => void }) {
  const { t } = useTranslation()
  const prefs = useCuePrefs()
  const chips = [
    { key: 'sound' as const, label: t('session.cueSound'), on: prefs.sound, Icon: prefs.sound ? Volume2 : VolumeX },
    { key: 'vibrate' as const, label: t('session.cueVibrate'), on: prefs.vibrate, Icon: prefs.vibrate ? SmartphoneNfc : Smartphone },
    { key: 'keepAwake' as const, label: t('session.cueScreen'), on: prefs.keepAwake, Icon: prefs.keepAwake ? Sun : SunDim },
  ]
  return (
    <div className="grid grid-cols-[repeat(3,minmax(0,1fr))_52px] gap-2">
      {chips.map(({ key, label, on, Icon }) => (
        <button
          key={key}
          type="button"
          aria-pressed={on}
          onClick={() => setCuePrefs({ [key]: !on })}
          className={cn(
            'flex flex-col items-center justify-center gap-1 h-[52px] rounded-xl border transition-colors focus-visible:ring-2 focus-visible:ring-lime/40',
            on ? 'border-lime bg-lime/10 text-lime' : 'border-border bg-card text-muted-foreground',
          )}
        >
          <Icon className="size-[18px]" aria-hidden />
          <span className="text-[12px] font-medium leading-none">{label}</span>
        </button>
      ))}
      <button
        type="button"
        onClick={onOpenSettings}
        aria-label={t('session.cueMoreSettings')}
        className="h-[52px] rounded-xl border border-border bg-card flex items-center justify-center focus-visible:ring-2 focus-visible:ring-lime/40"
      >
        <SlidersHorizontal className="size-5" aria-hidden />
      </button>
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
        className={cn(base, prefs.sound ? 'text-lime' : 'text-muted-foreground')}
      >
        {prefs.sound ? <Volume2 className="size-5" aria-hidden /> : <VolumeX className="size-5" aria-hidden />}
      </button>
      <button
        type="button"
        aria-pressed={prefs.vibrate}
        aria-label={t('session.cueVibrate')}
        onClick={() => setCuePrefs({ vibrate: !prefs.vibrate })}
        className={cn(base, prefs.vibrate ? 'text-lime' : 'text-muted-foreground')}
      >
        {prefs.vibrate ? <SmartphoneNfc className="size-5" aria-hidden /> : <Smartphone className="size-5" aria-hidden />}
      </button>
    </>
  )
}
