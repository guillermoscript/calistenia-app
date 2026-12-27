/**
 * Preferencias de avisos del entreno (sonido, vibración, cuenta atrás…).
 *
 * Viven en localStorage y se leen de forma síncrona porque `sounds.ts` las
 * consulta en cada tono: un interruptor apagado en la sesión tiene que callar
 * el siguiente tic, no el de «después de re-renderizar». Es un almacén externo
 * mínimo (suscripción + snapshot) para que cualquier componente las lea con
 * `useCuePrefs` y se actualice a la vez que los demás.
 */
import { useSyncExternalStore } from 'react'

export type IntroCountdown = 0 | 5 | 10

export interface CuePrefs {
  /** Segundos de «prepárate» antes de la primera serie. 0 = empezar al instante. */
  countdown: IntroCountdown
  sound: boolean
  vibrate: boolean
  /** Mantener la pantalla encendida durante la sesión. Apagado por defecto. */
  keepAwake: boolean
  /** La pantalla late con cada tic de la cuenta, para quien no oye el audio. */
  flash: boolean
  /** Los últimos 3 s se dicen en voz alta en vez de sonar como tics. */
  voice: boolean
}

export const DEFAULT_CUE_PREFS: CuePrefs = {
  countdown: 10,
  sound: true,
  vibrate: true,
  keepAwake: false,
  flash: true,
  voice: false,
}

export const CUE_PREFS_KEY = 'calistenia:session-cues:v1'

function sanitize(raw: unknown): CuePrefs {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<CuePrefs>
  const countdown = r.countdown === 0 || r.countdown === 5 || r.countdown === 10
    ? r.countdown
    : DEFAULT_CUE_PREFS.countdown
  const bool = (v: unknown, d: boolean): boolean => (typeof v === 'boolean' ? v : d)
  return {
    countdown,
    sound: bool(r.sound, DEFAULT_CUE_PREFS.sound),
    vibrate: bool(r.vibrate, DEFAULT_CUE_PREFS.vibrate),
    keepAwake: bool(r.keepAwake, DEFAULT_CUE_PREFS.keepAwake),
    flash: bool(r.flash, DEFAULT_CUE_PREFS.flash),
    voice: bool(r.voice, DEFAULT_CUE_PREFS.voice),
  }
}

function read(): CuePrefs {
  try {
    const raw = typeof localStorage !== 'undefined' ? localStorage.getItem(CUE_PREFS_KEY) : null
    return sanitize(raw ? JSON.parse(raw) : null)
  } catch {
    return { ...DEFAULT_CUE_PREFS }
  }
}

let snapshot: CuePrefs = read()
const listeners = new Set<() => void>()

export function getCuePrefs(): CuePrefs {
  return snapshot
}

export function setCuePrefs(patch: Partial<CuePrefs>): void {
  snapshot = sanitize({ ...snapshot, ...patch })
  try {
    localStorage.setItem(CUE_PREFS_KEY, JSON.stringify(snapshot))
  } catch {
    // Sin almacenamiento (modo privado): la preferencia dura lo que dure la pestaña.
  }
  listeners.forEach(l => l())
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => { listeners.delete(listener) }
}

export function useCuePrefs(): CuePrefs {
  return useSyncExternalStore(subscribe, getCuePrefs, getCuePrefs)
}

/** Solo para tests: vuelve al estado de fábrica sin tocar localStorage. */
export function __resetCuePrefsForTests(): void {
  snapshot = { ...DEFAULT_CUE_PREFS }
  listeners.forEach(l => l())
}
