import { useTranslation } from 'react-i18next'
import { utcToLocalDateStr } from '@calistenia/core/lib/dateUtils'
import type { ProgramCompletion } from '@calistenia/core/lib/programCompletions'
import { Kicker } from '../ui/kicker'

/**
 * Vitrina de programas completados (#948): uno por programa y vuelta, más
 * recientes primero. En el perfil va recortada (`limit`) con «Ver todos».
 */
export function CompletedPrograms({
  completions,
  limit,
  onSeeAll,
  showEmpty = true,
  className,
}: {
  completions: readonly ProgramCompletion[]
  limit?: number
  onSeeAll?: () => void
  showEmpty?: boolean
  className?: string
}) {
  const { t } = useTranslation()
  if (completions.length === 0 && !showEmpty) return null
  const shown = limit ? completions.slice(0, limit) : completions

  return (
    <section className={className} data-testid="completed-programs">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <Kicker>{t('programCompletions.title')}{completions.length > 0 ? ` · ${completions.length}` : ''}</Kicker>
        {onSeeAll && limit && completions.length > limit ? (
          <button type="button" onClick={onSeeAll} className="font-mono text-[10px] uppercase tracking-widest text-lime hover:underline">
            {t('programCompletions.seeAll')}
          </button>
        ) : null}
      </div>
      {shown.length === 0 ? (
        <p className="text-sm text-muted-foreground">{t('programCompletions.empty')}</p>
      ) : (
        <ul className="overflow-hidden rounded-lg border border-border">
          {shown.map(c => (
            <li
              key={c.id}
              data-testid={`completed-program-${c.id}`}
              className="flex items-center gap-3 border-b border-border px-4 py-3 last:border-b-0"
            >
              <span aria-hidden className="flex size-9 shrink-0 items-center justify-center rounded-full bg-lime/15 text-lg">🎓</span>
              <div className="min-w-0 flex-1">
                <div className="truncate font-medium">{c.programName || '—'}</div>
                <div className="mt-0.5 flex flex-wrap gap-x-2 font-mono text-[10px] uppercase tracking-widest text-muted-foreground">
                  {c.completedAt ? <span>{utcToLocalDateStr(c.completedAt)}</span> : null}
                  {c.adherencePct !== null ? <span>{t('programCompletions.adherence', { pct: c.adherencePct })}</span> : null}
                  {c.durationWeeks > 0 ? <span>{t('programCompletions.weeks', { count: c.durationWeeks })}</span> : null}
                </div>
              </div>
              {c.cycle > 1 ? (
                <span className="shrink-0 rounded-full border border-lime/40 px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-lime">
                  {t('programCompletions.cycle', { cycle: c.cycle })}
                </span>
              ) : null}
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
