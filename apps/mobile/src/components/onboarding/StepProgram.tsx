import { useState } from 'react'
import { Pressable, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Kicker } from '@/components/ui/kicker'
import { RadioDot } from './Choice'
import { Text } from '@/components/ui/text'
import { StepHeader } from './StepHeader'
import { StepFooter } from './StepFooter'
import { cn } from '@/lib/utils'
import { haptics } from '@/lib/haptics'
import type { ProgramMeta } from '@calistenia/core/types'
import { matchUserToPrograms, type MatchUserInput } from '@calistenia/core/lib/matchPrograms'

interface Props {
  programs: ProgramMeta[]
  selectedProgramId: string | null
  selecting: boolean
  userId?: string
  user: MatchUserInput
  /** #803: programa de quien te invitó; va el primero, destacado. */
  invitedProgramId?: string | null
  onSelectProgram: (programId: string) => void
  /** Abre el editor de programas nativo (#224, paridad con web). */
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

  const pinnedIds = new Set<string>([
    ...(invited ? [invited.id] : []),
    ...(primary ? [primary.id] : []),
    ...(secondary ? [secondary.id] : []),
  ])

  const featuredSort = (a: ProgramMeta, b: ProgramMeta) => {
    if (a.is_featured && !b.is_featured) return -1
    if (!a.is_featured && b.is_featured) return 1
    if (a.is_official && !b.is_official) return -1
    if (!a.is_official && b.is_official) return 1
    return a.name.localeCompare(b.name)
  }

  const ordered: ProgramMeta[] = [
    ...(invited ? [invited] : []),
    ...(primary && primary.id !== invited?.id ? [primary] : []),
    ...(secondary && secondary.id !== invited?.id ? [secondary] : []),
    ...programs.filter((p) => !pinnedIds.has(p.id)).sort(featuredSort),
  ]

  // El recomendado (#820) llega preseleccionado: el CTA lo elige y avanza en un
  // toque. Es el de la celda nivel×objetivo, o el primero si no hay match.
  const recommended = invited ?? primary ?? secondary ?? ordered[0] ?? null
  const chosenId = selectedProgramId ?? recommended?.id ?? null
  const others = ordered.filter((p) => p.id !== recommended?.id)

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

  const select = (id: string) => { haptics.selection(); onSelectProgram(id) }

  const penaltyText = (id: string) => (penalties.get(id) ?? [])
    .map((p) => t(`programs.penalty.${p === 'high_frequency' ? 'highFrequency' : p === 'equipment_missing' ? 'equipmentMissing' : 'healthFlag'}`))
    .join(' · ')

  return (
    <View className="flex-1">
      <StepHeader title={t('onboarding.chooseProgramTitle')} description={t('onboarding.chooseProgramDesc')} />

      {user.primary_goal === 'resistencia' ? (
        <Text className="mb-4 text-xs text-muted-foreground">{t('onboarding.enduranceNotice')}</Text>
      ) : null}

      {recommended ? (
        <Pressable
          onPress={() => select(recommended.id)}
          accessibilityRole="button"
          accessibilityState={{ selected: chosenId === recommended.id }}
          className={cn('rounded-[18px] border p-5', chosenId === recommended.id ? 'border-lime bg-lime/5' : 'border-border')}
        >
          <View className="flex-row items-center justify-between">
            <Kicker tone="lime">{invited ? t('onboarding.invitedProgram') : primary || secondary ? t('onboarding.pickedForYou') : t('onboarding.suggested')}</Kicker>
            <RadioDot active={chosenId === recommended.id} />
          </View>
          <Text className="mt-3.5 font-bebas text-[40px] leading-[42px] tracking-wide text-foreground">{recommended.name}</Text>
          {recommended.description ? (
            <Text className="mt-2 text-[13px] leading-5 text-muted-foreground" numberOfLines={3}>{recommended.description}</Text>
          ) : null}
          <View className="mt-4 flex-row gap-7 border-t border-border pt-3.5">
            <View>
              <Text className="font-bebas text-[26px] leading-[28px] text-foreground">{recommended.duration_weeks}</Text>
              <Kicker>{t('onboarding.weeksShort')}</Kicker>
            </View>
            {recommended.difficulty ? (
              <View>
                <Text className="font-bebas text-[26px] uppercase leading-[28px] text-foreground">{t(`difficulty.${recommended.difficulty}`)}</Text>
                <Kicker>{t('onboarding.levelShort')}</Kicker>
              </View>
            ) : null}
          </View>
          {penaltyText(recommended.id) ? (
            <Text className="mt-3 text-xs text-amber-500">{penaltyText(recommended.id)}</Text>
          ) : null}
        </Pressable>
      ) : null}

      {others.length > 0 ? <Kicker className="mb-2 mt-6">{t('onboarding.otherPrograms')}</Kicker> : null}
      {others.map((program) => {
        const active = chosenId === program.id
        const meta = [
          `${program.duration_weeks} ${t('onboarding.weeks')}`,
          program.difficulty ? t(`difficulty.${program.difficulty}`) : null,
          program.id === primary?.id ? t('onboarding.forYou') : null,
          program.id === secondary?.id ? t('onboarding.alsoForYou') : null,
          program.created_by === userId && !program.is_official ? t('onboarding.yours') : null,
          program.created_by !== userId && !program.is_official && program.created_by_name
            ? t('onboarding.by', { name: program.created_by_name }) : null,
        ].filter(Boolean).join(' · ')
        return (
          <Pressable
            key={program.id}
            onPress={() => select(program.id)}
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            className="flex-row items-center gap-3.5 border-t border-border py-3.5 active:bg-lime/10"
          >
            <View className="flex-1">
              <Text className={cn('font-bebas text-[22px] leading-[24px] tracking-wide', active ? 'text-lime' : 'text-foreground')}>
                {program.name}
              </Text>
              <Kicker className="mt-0.5">{meta}</Kicker>
              {penaltyText(program.id) ? (
                <Text className="mt-0.5 text-xs text-amber-500">{penaltyText(program.id)}</Text>
              ) : null}
            </View>
            <RadioDot active={active} />
          </Pressable>
        )
      })}

      {/* Crear tu propio programa (#224) */}
      <Pressable onPress={onCreateProgram} className="h-12 justify-center border-t border-border active:opacity-60">
        <Text className="font-sans-medium text-[13px] text-lime">{t('onboarding.createOwn')}</Text>
      </Pressable>

      <StepFooter
        onContinue={handleStart}
        saving={selecting || pickingForMe}
        disabled={!chosenId}
        continueLabel={t('onboarding.startProgram')}
      />
    </View>
  )
}
