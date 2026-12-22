import { cn } from '../../lib/utils'

/** Marca de selección única: anillo vacío o relleno lima. */
export function RadioDot({ active }: { active: boolean }) {
  return (
    <span
      aria-hidden
      className={cn('size-5 shrink-0 rounded-full', active ? 'border-[6px] border-lime' : 'border-[1.5px] border-muted-foreground/40')}
    />
  )
}

/** Control segmentado: opciones cortas y excluyentes en una sola fila. */
export function Segmented({
  label, options, value, onChange,
}: {
  label: string
  options: { value: string; label: string }[]
  value: string
  onChange: (value: string) => void
}) {
  return (
    <div role="group" aria-label={label} className="flex gap-1 rounded-[14px] border border-border p-1">
      {options.map(o => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          aria-pressed={value === o.value}
          className={cn(
            'h-11 flex-1 rounded-[10px] text-[13px] transition-colors',
            value === o.value ? 'bg-lime font-bold text-lime-foreground' : 'text-muted-foreground hover:text-foreground',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/** Kicker de sección: mono, mayúsculas, espaciado amplio. */
export const KICKER = 'font-mono text-[11px] uppercase tracking-[0.14em] text-muted-foreground'
