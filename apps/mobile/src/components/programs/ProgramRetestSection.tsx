/**
 * Re-test opcional de la pantalla de cierre (#947). Paridad con
 * `apps/web/src/components/programs/ProgramRetestSection.tsx`; la lógica vive
 * en `@calistenia/core/lib/programRetest` y el estado en `useProgramRetest`,
 * que monta la pantalla porque el veredicto también ordena la recomendación.
 *
 * Estados: oferta (hacer / ahora no) → formulario → resultados. Saltado y sin
 * test: no se pinta nada.
 */
import { useState } from 'react'
import { View } from 'react-native'
import { useTranslation } from 'react-i18next'

import { Text } from '@/components/ui/text'
import { Kicker } from '@/components/ui/kicker'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { cn } from '@/lib/utils'
import { haptics } from '@/lib/haptics'
import { RETEST_KEYS, RETEST_UNIT, normalizeRetestResults, retestCount, type RetestKey } from '@calistenia/core/lib/programRetest'
import type { useProgramRetest } from '@calistenia/core/hooks/useProgramRetest'

type Retest = ReturnType<typeof useProgramRetest>

export default function ProgramRetestSection({ retest }: { retest: Retest }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const [values, setValues] = useState<Partial<Record<RetestKey, string>>>({})
  const [error, setError] = useState<string | null>(null)

  const unit = (key: RetestKey) => t(`programRetest.unit.${RETEST_UNIT[key]}`)

  if (retest.loading) return null

  // ── Resultados ────────────────────────────────────────────────────────────
  if (retest.current) {
    return (
      <View className="gap-2" testID="program-retest-results">
        <Kicker>{t('programRetest.resultsTitle')}</Kicker>
        <View>
          {retest.deltas.map((d, i) => (
            <View key={d.key} className={cn('flex-row items-baseline justify-between gap-3 py-2.5', i > 0 && 'border-t border-border')}>
              <Text className="font-sans text-sm text-foreground">{t(`programRetest.${d.key}.name`)}</Text>
              <View className="flex-row items-baseline gap-2">
                {d.previous !== null ? (
                  <Text className="font-mono text-[10px] uppercase tracking-[1px] text-muted-foreground">
                    {t('programRetest.before', { value: `${d.previous} ${unit(d.key)}` })}
                  </Text>
                ) : null}
                <Text className="font-bebas text-2xl leading-none text-foreground">{d.current}</Text>
                <Text className="font-mono text-[10px] uppercase text-muted-foreground">{unit(d.key)}</Text>
                {d.diff !== null && d.diff !== 0 ? (
                  <Text className={cn('font-mono text-xs', d.diff > 0 ? 'text-lime' : 'text-muted-foreground')}>
                    {d.diff > 0 ? `+${d.diff}` : String(d.diff)}
                  </Text>
                ) : null}
              </View>
            </View>
          ))}
        </View>
        <Text className="font-sans text-xs text-muted-foreground">
          {retest.previous
            ? t('programRetest.comparedWith', { name: retest.previous.programName || '—' })
            : t('programRetest.firstTest')}
        </Text>
        {retest.readiness ? (
          <Text className="font-sans text-sm text-foreground" testID="program-retest-verdict">
            {t(retest.readiness === 'level_up' ? 'programRetest.levelUp' : 'programRetest.stay')}
          </Text>
        ) : null}
      </View>
    )
  }

  if (retest.skipped) return null

  // ── Oferta ────────────────────────────────────────────────────────────────
  if (!open) {
    return (
      <View className="gap-3 rounded-lg border border-border p-4" testID="program-retest-offer">
        <Kicker>{t('programRetest.title')}</Kicker>
        <Text className="font-sans text-sm text-muted-foreground">{t('programRetest.body')}</Text>
        <View className="flex-row gap-2">
          <Button onPress={() => { haptics.selection(); retest.start(); setOpen(true) }}>
            <Text>{t('programRetest.start')}</Text>
          </Button>
          <Button variant="ghost" onPress={retest.skip}>
            <Text>{t('programRetest.skip')}</Text>
          </Button>
        </View>
      </View>
    )
  }

  // ── Formulario ────────────────────────────────────────────────────────────
  const submit = async () => {
    setError(null)
    if (retestCount(normalizeRetestResults(values)) === 0) {
      setError(t('programRetest.emptyError'))
      return
    }
    const ok = await retest.save(values)
    if (!ok) setError(t('programRetest.saveError'))
    else haptics.success()
  }

  return (
    <View className="gap-3 rounded-lg border border-border p-4" testID="program-retest-form">
      <Kicker>{t('programRetest.title')}</Kicker>
      <Text className="font-sans text-xs text-muted-foreground">{t('programRetest.hint')}</Text>
      <View>
        {RETEST_KEYS.map((key, i) => (
          <View key={key} className={cn('flex-row items-center justify-between gap-3 py-2.5', i > 0 && 'border-t border-border')}>
            <View className="flex-1">
              <Text className="font-sans-medium text-sm text-foreground">{t(`programRetest.${key}.name`)}</Text>
              <Text className="font-sans text-xs text-muted-foreground">{t(`programRetest.${key}.how`)}</Text>
            </View>
            <View className="flex-row items-center gap-1.5">
              <Input
                testID={`retest-${key}`}
                keyboardType="number-pad"
                className="h-11 w-20 text-right"
                value={values[key] ?? ''}
                onChangeText={(text) => setValues(v => ({ ...v, [key]: text }))}
                accessibilityLabel={t(`programRetest.${key}.name`)}
              />
              <Text className="w-8 font-mono text-[10px] uppercase text-muted-foreground">{unit(key)}</Text>
            </View>
          </View>
        ))}
      </View>
      {error ? <Text className="font-sans text-sm text-destructive">{error}</Text> : null}
      <View className="flex-row gap-2">
        <Button disabled={retest.saving} onPress={() => void submit()}>
          <Text>{t('programRetest.save')}</Text>
        </Button>
        <Button variant="ghost" disabled={retest.saving} onPress={() => setOpen(false)}>
          <Text>{t('programRetest.cancel')}</Text>
        </Button>
      </View>
    </View>
  )
}
