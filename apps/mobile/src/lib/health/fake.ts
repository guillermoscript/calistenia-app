/**
 * Datos falsos de Health Connect para probar la UI sin reloj ni Health Connect.
 *
 * Solo se activa en desarrollo con `EXPO_PUBLIC_FAKE_HEALTH=1` (ver `bridge.ts`).
 * Genera 14 noches de sueño (con etapas "awake"), peso y grasa corporal con
 * variación determinista, para que `syncHealth` los vuelque a `sleep_entries`,
 * `weight_entries` y `daily_health_cache` como si vinieran del reloj.
 */

const DAY_MS = 24 * 60 * 60 * 1000
const HOUR_MS = 60 * 60 * 1000
const MIN_MS = 60 * 1000

/** Horas de sueño (en cama) por noche, de la más antigua a la de anoche. */
const NIGHT_HOURS = [7.5, 6.2, 8.1, 5.4, 7.0, 9.8, 6.8, 7.4, 4.6, 7.9, 6.5, 8.3, 7.1, 7.6]
/** Minutos despierto dentro de cada noche. */
const NIGHT_AWAKE_MIN = [18, 35, 12, 48, 22, 10, 30, 15, 55, 14, 28, 9, 20, 16]

export interface FakeSleepRecord {
  startTime: string
  endTime: string
  stages: { stage: number; startTime: string; endTime: string }[]
  metadata: { id: string }
}

/** Sesiones de sueño de las últimas 14 noches (despertar a las ~07:00 locales). */
export function fakeSleepRecords(now = new Date()): FakeSleepRecord[] {
  return NIGHT_HOURS.map((hours, i) => {
    const daysBack = NIGHT_HOURS.length - 1 - i
    const wake = new Date(now)
    wake.setHours(7, (i * 7) % 30, 0, 0)
    wake.setTime(wake.getTime() - daysBack * DAY_MS)
    const start = new Date(wake.getTime() - hours * HOUR_MS)
    const awakeStart = new Date(start.getTime() + 3 * HOUR_MS)
    const awakeEnd = new Date(awakeStart.getTime() + NIGHT_AWAKE_MIN[i] * MIN_MS)
    return {
      startTime: start.toISOString(),
      endTime: wake.toISOString(),
      // stage 1 = AWAKE, 4 = LIGHT (enum de Health Connect)
      stages: [
        { stage: 4, startTime: start.toISOString(), endTime: awakeStart.toISOString() },
        { stage: 1, startTime: awakeStart.toISOString(), endTime: awakeEnd.toISOString() },
        { stage: 4, startTime: awakeEnd.toISOString(), endTime: wake.toISOString() },
      ],
      metadata: { id: `fake-sleep-${i}` },
    }
  })
}

/** Un peso por día, bajando ~0.1 kg/día. */
export function fakeWeightRecords(now = new Date()) {
  return NIGHT_HOURS.map((_, i) => {
    const t = new Date(now.getTime() - (NIGHT_HOURS.length - 1 - i) * DAY_MS)
    t.setHours(8, 0, 0, 0)
    return {
      time: t.toISOString(),
      weight: { inKilograms: Math.round((74.8 - i * 0.1) * 10) / 10 },
      metadata: { id: `fake-weight-${i}` },
    }
  })
}

export function fakeBodyFatRecords(now = new Date()) {
  const t = new Date(now)
  t.setHours(8, 0, 0, 0)
  return [{ time: t.toISOString(), percentage: 14.2, metadata: { id: 'fake-bodyfat-0' } }]
}
