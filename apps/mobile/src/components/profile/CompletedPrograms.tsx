/**
 * Vitrina de programas completados (#948). Paridad con
 * `apps/web/src/components/profile/CompletedPrograms.tsx`: uno por programa y
 * vuelta, más recientes primero; en el perfil va recortada con «Ver todos».
 */

import { View, Pressable } from 'react-native'
import { useTranslation } from 'react-i18next'

import { Text } from '@/components/ui/text'
import { Kicker } from '@/components/ui/kicker'
import { Card } from '@/components/ui/card'
import { cn } from '@/lib/utils'
import { utcToLocalDateStr } from '@calistenia/core/lib/dateUtils'
import type { ProgramCompletion } from '@calistenia/core/lib/programCompletions'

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
    <View className={cn('gap-2', className)} testID="completed-programs">
      <View className="flex-row items-baseline justify-between gap-2">
        <Kicker>{t('programCompletions.title')}{completions.length > 0 ? ` · ${completions.length}` : ''}</Kicker>
        {onSeeAll && limit && completions.length > limit ? (
          <Pressable onPress={onSeeAll} hitSlop={8} accessibilityRole="button">
            <Text className="font-mono text-[10px] uppercase tracking-[2px] text-lime">{t('programCompletions.seeAll')}</Text>
          </Pressable>
        ) : null}
      </View>
      {shown.length === 0 ? (
        <Text className="font-sans text-sm text-muted-foreground">{t('programCompletions.empty')}</Text>
      ) : (
        <Card className="gap-0 overflow-hidden py-0">
          {shown.map((c, i) => (
            <View
              key={c.id}
              testID={`completed-program-${c.id}`}
              className={cn('flex-row items-center gap-3 px-4 py-3', i > 0 && 'border-t border-border')}
            >
              <View className="size-9 items-center justify-center rounded-full bg-lime/15">
                <Text className="text-lg">🎓</Text>
              </View>
              <View className="flex-1">
                <Text className="font-sans-medium text-base text-foreground" numberOfLines={1}>{c.programName || '—'}</Text>
                <View className="mt-0.5 flex-row flex-wrap gap-x-2">
                  {c.completedAt ? <Kicker size="xs">{utcToLocalDateStr(c.completedAt)}</Kicker> : null}
                  {c.adherencePct !== null ? <Kicker size="xs">{t('programCompletions.adherence', { pct: c.adherencePct })}</Kicker> : null}
                  {c.durationWeeks > 0 ? <Kicker size="xs">{t('programCompletions.weeks', { count: c.durationWeeks })}</Kicker> : null}
                </View>
              </View>
              {c.cycle > 1 ? (
                <View className="rounded-full border border-lime/40 px-2 py-0.5">
                  <Text className="font-mono text-[10px] uppercase tracking-[2px] text-lime">{t('programCompletions.cycle', { cycle: c.cycle })}</Text>
                </View>
              ) : null}
            </View>
          ))}
        </Card>
      )}
    </View>
  )
}
