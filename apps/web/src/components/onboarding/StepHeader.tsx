import type { ReactNode } from 'react'

/** Título + descripción de un paso. Un solo sitio para el ritmo tipográfico. */
export function StepHeader({ title, description }: { title: string; description?: ReactNode }) {
  return (
    <div className="mb-7">
      <h1 className="text-balance font-bebas text-[40px] leading-[0.95] tracking-wide text-foreground">{title}</h1>
      {description && <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{description}</p>}
    </div>
  )
}
