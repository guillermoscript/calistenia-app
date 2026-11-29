/**
 * Re-test opcional de la pantalla de cierre (#947). La lógica (pruebas,
 * comparación, veredicto) vive en `@calistenia/core/lib/programRetest` y el
 * estado en `useProgramRetest`, que la página monta porque el veredicto
 * también ordena la recomendación del siguiente programa.
 *
 * Estados: oferta (hacer / ahora no) → formulario → resultados. Saltado y sin
 * test: no se pinta nada.
 */
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { toast } from 'sonner'
import { Button } from '../ui/button'
import { Input } from '../ui/input'
import { cn } from '../../lib/utils'
import { RETEST_KEYS, RETEST_UNIT, normalizeRetestResults, retestCount, type RetestKey } from '@calistenia/core/lib/programRetest'
import type { useProgramRetest } from '@calistenia/core/hooks/useProgramRetest'

type Retest = ReturnType<typeof useProgramRetest>

function Kicker({ children }: { children: React.ReactNode }) {
  return <div className="font-mono text-[10px] uppercase tracking-[3px] text-muted-foreground">{children}</div>
}

export default function ProgramRetestSection({ retest }: { retest: Retest }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [values, setValues] = useState<Partial<Record<RetestKey, string>>>({})

  const unit = (key: RetestKey) => t(`programRetest.unit.${RETEST_UNIT[key]}`)

  if (retest.loading) return null

  // ── Resultados ────────────────────────────────────────────────────────────
  if (retest.current) {
    return (
      <section className="flex flex-col gap-3" aria-labelledby="recap-retest" data-testid="program-retest-results">
        <h2 id="recap-retest" className="m-0"><Kicker>{t('programRetest.resultsTitle')}</Kicker></h2>
        <ul className="m-0 flex list-none flex-col p-0">
          {retest.deltas.map(d => (
            <li key={d.key} className="flex items-baseline justify-between gap-3 border-b border-border py-2.5 last:border-b-0">
              <span className="text-sm">{t(`programRetest.${d.key}.name`)}</span>
              <span className="flex items-baseline gap-2">
                {d.previous !== null && (
                  <span className="font-mono text-[10px] uppercase tracking-wider text-muted-foreground">
                    {t('programRetest.before', { value: `${d.previous} ${unit(d.key)}` })}
                  </span>
                )}
                <span className="font-bebas text-2xl leading-none">{d.current}</span>
                <span className="font-mono text-[10px] uppercase text-muted-foreground">{unit(d.key)}</span>
                {d.diff !== null && d.diff !== 0 && (
                  <span className={cn('font-mono text-xs', d.diff > 0 ? 'text-lime-text' : 'text-muted-foreground')}>
                    {d.diff > 0 ? `+${d.diff}` : d.diff}
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
        <p className="m-0 text-xs text-muted-foreground">
          {retest.previous
            ? t('programRetest.comparedWith', { name: retest.previous.programName || '—' })
            : t('programRetest.firstTest')}
        </p>
        {retest.readiness && (
          <p className="m-0 text-sm" data-testid="program-retest-verdict">
            {t(retest.readiness === 'level_up' ? 'programRetest.levelUp' : 'programRetest.stay')}
          </p>
        )}
      </section>
    )
  }

  if (retest.skipped) return null

  // ── Oferta ────────────────────────────────────────────────────────────────
  if (!open) {
    return (
      <section className="flex flex-col gap-3 rounded-lg border border-border p-4" aria-labelledby="recap-retest" data-testid="program-retest-offer">
        <h2 id="recap-retest" className="m-0"><Kicker>{t('programRetest.title')}</Kicker></h2>
        <p className="m-0 text-sm text-muted-foreground">{t('programRetest.body')}</p>
        <div className="flex gap-2">
          <Button onClick={() => { retest.start(); setOpen(true) }}>{t('programRetest.start')}</Button>
          <Button variant="ghost" onClick={retest.skip}>{t('programRetest.skip')}</Button>
        </div>
      </section>
    )
  }

  // ── Formulario ────────────────────────────────────────────────────────────
  const submit = async () => {
    if (retestCount(normalizeRetestResults(values)) === 0) {
      toast.error(t('programRetest.emptyError'))
      return
    }
    const ok = await retest.save(values)
    if (!ok) toast.error(t('programRetest.saveError'))
  }

  return (
    <section className="flex flex-col gap-3 rounded-lg border border-border p-4" aria-labelledby="recap-retest" data-testid="program-retest-form">
      <h2 id="recap-retest" className="m-0"><Kicker>{t('programRetest.title')}</Kicker></h2>
      <p className="m-0 text-xs text-muted-foreground">{t('programRetest.hint')}</p>
      <div className="flex flex-col">
        {RETEST_KEYS.map(key => (
          <label key={key} className="flex items-center justify-between gap-3 border-b border-border py-2.5 last:border-b-0" htmlFor={`retest-${key}`}>
            <span className="flex min-w-0 flex-col">
              <span className="text-sm font-medium">{t(`programRetest.${key}.name`)}</span>
              <span className="text-xs text-muted-foreground">{t(`programRetest.${key}.how`)}</span>
            </span>
            <span className="flex shrink-0 items-center gap-1.5">
              <Input
                id={`retest-${key}`}
                inputMode="numeric"
                type="number"
                min={0}
                className="h-10 w-20 text-right"
                value={values[key] ?? ''}
                onChange={(e) => setValues(v => ({ ...v, [key]: e.target.value }))}
              />
              <span className="w-8 font-mono text-[10px] uppercase text-muted-foreground">{unit(key)}</span>
            </span>
          </label>
        ))}
      </div>
      <div className="flex gap-2">
        <Button disabled={retest.saving} onClick={() => void submit()}>{t('programRetest.save')}</Button>
        <Button variant="ghost" disabled={retest.saving} onClick={() => setOpen(false)}>{t('programRetest.cancel')}</Button>
      </div>
    </section>
  )
}
