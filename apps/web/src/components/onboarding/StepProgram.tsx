import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { cn } from '../../lib/utils'
import { StepFooter } from './StepFooter'
import { StepHeader } from './StepHeader'
import { KICKER, RadioDot } from './Choice'
import type { ProgramMeta } from '@calistenia/core/types'
import { matchUserToPrograms, type MatchUserInput } from '@calistenia/core/lib/matchPrograms'

interface Props {
  programs: ProgramMeta[]
  selectedProgramId: string | null
  selecting: boolean
  userId?: string
  /** Full user signals used by matchUserToPrograms. */
  user: MatchUserInput
  /** #803: programa de quien te invitó; va el primero, destacado. */
  invitedProgramId?: string | null
  onSelectProgram: (programId: string) => void
  onCreateProgram: () => void
  onContinue: () => void
  /** Atajo «elígelo por mí» (#820): selecciona y avanza en un solo toque. */
  onPickForMe: (programId: string) => Promise<void>
}

export function StepProgram({
  programs, selectedProgramId, selecting, userId, user, invitedProgramId,
  onSelectProgram, onCreateProgram, onContinue, onPickForMe,
}: Props) {
  const { t } = useTranslation()
  const [pickingForMe, setPickingForMe] = useState(false)

  const { primary, secondary, penalties } = matchUserToPrograms(user, programs)
  const invited = invitedProgramId ? programs.find(p => p.id === invitedProgramId) ?? null : null

  // Build the full ordered list:
  //   1. primary (FOR YOU) if non-null
  //   2. secondary (ALSO FOR YOU) if non-null
  //   3. the rest, sorted: featured > official > alpha
  const featuredSort = (a: ProgramMeta, b: ProgramMeta) => {
    if (a.is_featured && !b.is_featured) return -1
    if (!a.is_featured && b.is_featured) return 1
    if (a.is_official && !b.is_official) return -1
    if (!a.is_official && b.is_official) return 1
    return a.name.localeCompare(b.name)
  }
  const pinnedIds = new Set<string>([
    ...(invited ? [invited.id] : []),
    ...(primary ? [primary.id] : []),
    ...(secondary ? [secondary.id] : []),
  ])
  const rest = programs.filter(p => !pinnedIds.has(p.id)).sort(featuredSort)
  const ordered: Array<{ program: ProgramMeta; tier: 'primary' | 'secondary' | 'other' }> = [
    ...(invited ? [{ program: invited, tier: 'other' as const }] : []),
    ...(primary && primary.id !== invited?.id ? [{ program: primary, tier: 'primary' as const }] : []),
    ...(secondary && secondary.id !== invited?.id ? [{ program: secondary, tier: 'secondary' as const }] : []),
    ...rest.map(p => ({ program: p, tier: 'other' as const })),
  ]

  // El recomendado (#820) llega preseleccionado: el CTA lo elige y avanza en un
  // toque. Es el de la celda nivel×objetivo, o el primero si no hay match.
  const recommended = invited ?? primary ?? secondary ?? ordered[0]?.program ?? null
  const chosenId = selectedProgramId ?? recommended?.id ?? null
  const others = ordered.filter(o => o.program.id !== recommended?.id)

  const handleStart = async () => {
    if (selectedProgramId) return onContinue()
    if (!recommended || pickingForMe) return
    setPickingForMe(true)
    try {
      await onPickForMe(recommended.id)
    } finally {
      setPickingForMe(false)
    }
  }

  const penaltyText = (id: string) => (penalties.get(id) || [])
    .map(p => t(`programs.penalty.${p === 'high_frequency' ? 'highFrequency' : p === 'equipment_missing' ? 'equipmentMissing' : 'healthFlag'}`))
    .join(' · ')

  return (
    <div className="flex flex-1 animate-[fadeUp_0.5s_ease] flex-col">
      <StepHeader title={t('onboarding.chooseProgramTitle')} description={t('onboarding.chooseProgramDesc')} />

      {user.primary_goal === 'resistencia' && (
        <p className="mb-4 text-xs text-muted-foreground">{t('onboarding.enduranceNotice')}</p>
      )}

      {recommended && (
        <button
          type="button"
          onClick={() => onSelectProgram(recommended.id)}
          aria-pressed={chosenId === recommended.id}
          className={cn(
            'w-full rounded-[18px] border p-5 text-left transition-colors',
            chosenId === recommended.id ? 'border-lime bg-lime/5' : 'border-border',
          )}
        >
          <span className="flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-lime">
              {invited ? t('onboarding.invitedProgram') : primary || secondary ? t('onboarding.pickedForYou') : t('onboarding.suggested')}
            </span>
            <RadioDot active={chosenId === recommended.id} />
          </span>
          <span className="mt-3.5 block font-bebas text-[40px] leading-none tracking-wide">{recommended.name}</span>
          {recommended.description && (
            <span className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-muted-foreground">{recommended.description}</span>
          )}
          <span className="mt-4 flex gap-7 border-t border-border pt-3.5">
            <span>
              <span className="block font-bebas text-[26px] leading-none">{recommended.duration_weeks}</span>
              <span className={KICKER}>{t('onboarding.weeksShort')}</span>
            </span>
            {recommended.difficulty && (
              <span>
                <span className="block font-bebas text-[26px] uppercase leading-none">{t(`difficulty.${recommended.difficulty}`)}</span>
                <span className={KICKER}>{t('onboarding.levelShort')}</span>
              </span>
            )}
          </span>
          {penaltyText(recommended.id) && (
            <span className="mt-3 block text-xs text-amber-500">{penaltyText(recommended.id)}</span>
          )}
        </button>
      )}

      {others.length > 0 && <p className={cn(KICKER, 'mb-2 mt-6')}>{t('onboarding.otherPrograms')}</p>}
      {others.map(({ program, tier }) => {
        const active = chosenId === program.id
        const meta = [
          `${program.duration_weeks} ${t('onboarding.weeks')}`,
          program.difficulty ? t(`difficulty.${program.difficulty}`) : null,
          tier === 'primary' ? t('onboarding.forYou') : null,
          tier === 'secondary' ? t('onboarding.alsoForYou') : null,
          program.created_by === userId && !program.is_official ? t('onboarding.yours') : null,
          program.created_by !== userId && !program.is_official && program.created_by_name
            ? t('onboarding.by', { name: program.created_by_name }) : null,
        ].filter(Boolean).join(' · ')
        return (
          <button
            key={program.id}
            type="button"
            onClick={() => onSelectProgram(program.id)}
            aria-pressed={active}
            className="flex w-full items-center gap-3.5 border-t border-border py-3.5 text-left"
          >
            <span className="min-w-0 flex-1">
              <span className={cn('block font-bebas text-[22px] leading-tight tracking-wide', active && 'text-lime')}>{program.name}</span>
              <span className={cn(KICKER, 'mt-0.5 block')}>{meta}</span>
              {penaltyText(program.id) && <span className="mt-0.5 block text-xs text-amber-500">{penaltyText(program.id)}</span>}
            </span>
            <RadioDot active={active} />
          </button>
        )
      })}

      <button
        type="button"
        onClick={onCreateProgram}
        className="h-12 w-full border-t border-border text-left text-[13px] font-medium text-lime"
      >
        {t('onboarding.createOwn')}
      </button>

      <StepFooter
        onContinue={handleStart}
        saving={selecting || pickingForMe}
        disabled={!chosenId}
        continueLabel={t('onboarding.startProgram')}
      />
    </div>
  )
}
