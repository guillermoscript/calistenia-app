import { describe, it, expect, vi, afterEach } from 'vitest'

async function load(value: string) {
  vi.resetModules()
  vi.stubEnv('VITE_DISABLE_TELEMETRY', value)
  return (await import('./telemetry')).telemetryDisabled
}

afterEach(() => { vi.unstubAllEnvs() })

describe('telemetryDisabled', () => {
  it('solo se desactiva con "1"', async () => {
    expect(await load('1')).toBe(true)
    expect(await load('')).toBe(false)
    expect(await load('0')).toBe(false)
  })
})
