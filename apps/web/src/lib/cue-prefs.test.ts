import { describe, it, expect, beforeEach } from 'vitest'
import { CUE_PREFS_KEY, DEFAULT_CUE_PREFS, __resetCuePrefsForTests, getCuePrefs, setCuePrefs } from './cue-prefs'

describe('cue-prefs', () => {
  beforeEach(() => { localStorage.clear(); __resetCuePrefsForTests() })

  it('por defecto: cuenta de 10 s, sonido y vibración, pantalla sin bloquear', () => {
    expect(getCuePrefs()).toEqual(DEFAULT_CUE_PREFS)
    expect(getCuePrefs().keepAwake).toBe(false)
  })

  it('guarda y recupera un cambio', () => {
    setCuePrefs({ countdown: 5, sound: false })
    expect(getCuePrefs().countdown).toBe(5)
    expect(JSON.parse(localStorage.getItem(CUE_PREFS_KEY) as string).sound).toBe(false)
  })

  it('descarta valores inválidos en vez de romperse', () => {
    setCuePrefs({ countdown: 7 as never })
    expect(getCuePrefs().countdown).toBe(10)
  })
})
