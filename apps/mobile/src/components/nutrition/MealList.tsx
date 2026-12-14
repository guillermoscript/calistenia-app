/**
 * Comidas del día: una fila por comida (letra de calidad, qué fue, cuándo,
 * kcal). Tocar la fila despliega fotos, detalle y editar / duplicar / borrar.
 */
import { memo, useCallback, useState, useMemo } from 'react'
import { View, ScrollView, Pressable, Alert } from 'react-native'
import { Image as ExpoImage } from 'expo-image'
import { useTranslation } from 'react-i18next'
import { Copy, Trash2, Pencil, Plus } from 'lucide-react-native'
import { Text } from '@/components/ui/text'
import { LinkRow } from '@/components/home/today-parts'
import { cn } from '@/lib/utils'
import { haptics } from '@/lib/haptics'
import { useThemeColors } from '@/lib/theme'
import { todayStr, localHour } from '@calistenia/core/lib/dateUtils'
import { getMealTimeLabel } from '@calistenia/core/lib/meal-time'
import { formatMoney } from '@calistenia/core/lib/shopping'
import type { EntryCost } from '@calistenia/core/lib/spend'
import type { NutritionEntry, QualityScore } from '@calistenia/core/types'
import QualityBreakdownPanel from './QualityBreakdownPanel'

interface MealListProps {
  entries: NutritionEntry[]
  onDeleteEntry?: (id: string) => void
  onDuplicateEntry?: (entry: NutritionEntry) => Promise<void>
  onEditEntry?: (entry: NutritionEntry) => void
  selectedDate?: string
  /** F5 (#174): costo por entry id. */
  entryCosts?: Record<string, EntryCost>
  /** Comida habitual: se ofrece con un toque cuando el día está vacío. */
  suggestion?: NutritionEntry
  onRepeat?: (entry: NutritionEntry) => void
}

const SCORE_TEXT: Record<QualityScore, string> = {
  A: 'text-emerald-400',
  B: 'text-lime',
  C: 'text-yellow-400',
  D: 'text-orange-400',
  E: 'text-red-400',
}

function foodNames(entry: NutritionEntry) {
  const counts = new Map<string, number>()
  for (const f of entry.foods) {
    if (!f.name) continue
    counts.set(f.name, (counts.get(f.name) || 0) + 1)
  }
  return Array.from(counts.entries())
    .map(([name, count]) => (count > 1 ? `${name} x${count}` : name))
    .join(', ')
}

interface MealRowProps {
  entry: NutritionEntry
  entryId: string
  expanded: boolean
  showDelete: boolean
  showDuplicate: boolean
  showEdit: boolean
  onToggle: (id: string) => void
  onDelete: (entry: NutritionEntry) => void
  onDuplicate: (entry: NutritionEntry) => void
  onEdit: (entry: NutritionEntry) => void
  cost?: EntryCost
}

const MealRow = memo(function MealRow({
  entry, entryId, expanded, showDelete, showDuplicate, showEdit,
  onToggle, onDelete, onDuplicate, onEdit, cost,
}: MealRowProps) {
  const { t } = useTranslation()

  const groupedFoods = useMemo(() => {
    const grouped: { food: NutritionEntry['foods'][number]; count: number }[] = []
    for (const food of entry.foods) {
      const existing = grouped.find(g => g.food.name === food.name && food.name)
      if (existing) existing.count++
      else grouped.push({ food, count: 1 })
    }
    return grouped
  }, [entry.foods])

  const photoUrls = entry.photoUrls ?? []
  const hasPhotos = photoUrls.length > 0
  const type = t(`meal.${entry.mealType}`)
  const hint = [
    type,
    getMealTimeLabel(entry),
    cost && cost.coverage !== 'none' && cost.total > 0
      ? `${cost.coverage === 'partial' ? '≥' : ''}$${formatMoney(cost.total)}`
      : null,
  ].filter(Boolean).join(' · ')

  return (
    <View className="border-b border-border">
      <LinkRow
        bordered={false}
        title={foodNames(entry) || type}
        hint={hint}
        onPress={() => onToggle(entryId)}
        icon={
          <Text
            className={cn('pt-0.5 font-bebas text-lg leading-none', entry.qualityScore ? SCORE_TEXT[entry.qualityScore] : 'text-muted-foreground')}
            accessibilityLabel={entry.qualityScore ? `${t('nutrition.dayDetail.quality')} ${entry.qualityScore}` : undefined}
          >
            {entry.qualityScore ?? (entry.foods.length > 0 ? '?' : '·')}
          </Text>
        }
        right={
          <View className="flex-row items-baseline gap-1">
            <Text className="font-bebas text-[22px] leading-none text-foreground">{Math.round(entry.totalCalories)}</Text>
            <Text className="font-mono text-[10px] text-muted-foreground">kcal</Text>
          </View>
        }
      />
      {/* Expanded: photos + AI quality feedback + per-food breakdown */}
      {expanded && (
        <View className="gap-3 border-t border-border py-3">
          {/* Macros de la comida */}
          <View className="flex-row gap-4">
            <Text className="font-mono text-[10px] uppercase text-sky-400">{t('nutrition.protein')} {Math.round(entry.totalProtein)} g</Text>
            <Text className="font-mono text-[10px] uppercase text-amber-400">{t('nutrition.carbs')} {Math.round(entry.totalCarbs)} g</Text>
            <Text className="font-mono text-[10px] uppercase text-pink-400">{t('nutrition.fat')} {Math.round(entry.totalFat)} g</Text>
          </View>
          {/* Photo gallery */}
          {hasPhotos && (
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerClassName="gap-2"
            >
              {photoUrls.map((url, pi) => (
                <ExpoImage
                  key={url}
                  source={{ uri: url }}
                  style={{ width: 168, height: 112, borderRadius: 8 }}
                  contentFit="cover"
                  recyclingKey={url}
                  cachePolicy="memory-disk"
                  accessibilityLabel={`Foto ${pi + 1} de ${entry.mealType}`}
                />
              ))}
            </ScrollView>
          )}

          {/* AI quality feedback: score, summary, positives/negatives, suggestion */}
          {entry.qualityScore && entry.qualityBreakdown && (
            <QualityBreakdownPanel
              score={entry.qualityScore}
              breakdown={entry.qualityBreakdown}
              message={entry.qualityMessage}
              suggestion={entry.qualitySuggestion}
            />
          )}

          {/* Per-food breakdown */}
          <View className="gap-2">
          {groupedFoods.map((g, fi) => (
            <View key={fi} className="flex-row items-center gap-2">
              <Text className="flex-1 font-sans text-xs text-foreground/80" numberOfLines={1}>
                {g.food.name || '—'}
                {g.count > 1 && (
                  <Text className="text-lime-400 font-sans-medium"> x{g.count}</Text>
                )}
              </Text>
              <Text className="font-mono text-[10px] text-muted-foreground">
                {g.food.portionAmount ?? ''}{g.food.portionUnit ?? ''}
              </Text>
              <Text className="font-mono text-[10px] text-muted-foreground w-16 text-right">
                {Math.round(g.food.calories * g.count)} kcal
              </Text>
            </View>
          ))}
          </View>

          {/* Action buttons */}
          {(showDelete || showDuplicate || showEdit) && (
            <View className="flex-row justify-end gap-1 pt-1 mt-1 border-t border-border/30">
              {showEdit && (
                <Pressable
                  onPress={() => onEdit(entry)}
                  className="flex-row items-center gap-1.5 rounded-lg px-3 py-1.5 active:bg-sky-400/10"
                >
                  <Pencil size={13} color="#38bdf8" />
                  <Text className="font-mono text-[10px] text-sky-400 tracking-wider">
                    {t('common.edit', { defaultValue: 'Editar' }).toUpperCase()}
                  </Text>
                </Pressable>
              )}
              {showDuplicate && (
                <Pressable
                  onPress={() => onDuplicate(entry)}
                  className="flex-row items-center gap-1.5 rounded-lg px-3 py-1.5 active:bg-lime-400/10"
                >
                  <Copy size={13} color="#a3e635" />
                  <Text className="font-mono text-[10px] text-lime-400 tracking-wider">
                    {t('nutrition.duplicate', { defaultValue: 'Duplicar' }).toUpperCase()}
                  </Text>
                </Pressable>
              )}
              {showDelete && (
                <Pressable
                  onPress={() => onDelete(entry)}
                  className="flex-row items-center gap-1.5 rounded-lg px-3 py-1.5 active:bg-red-500/10"
                >
                  <Trash2 size={13} color="#f87171" />
                  <Text className="font-mono text-[10px] text-red-400 tracking-wider">
                    {t('common.delete', { defaultValue: 'Eliminar' }).toUpperCase()}
                  </Text>
                </Pressable>
              )}
            </View>
          )}
        </View>
      )}
    </View>
  )
})

function MealList({ entries, onDeleteEntry, onDuplicateEntry, onEditEntry, selectedDate, entryCosts, suggestion, onRepeat }: MealListProps) {
  const { t } = useTranslation()
  const colors = useThemeColors()
  const [expandedId, setExpandedId] = useState<string | null>(null)

  const isToday = !selectedDate || selectedDate === todayStr()

  // Stable callbacks so memoized MealCards only re-render when their own props change.
  const handleToggle = useCallback((id: string) => {
    setExpandedId(prev => (prev === id ? null : id))
  }, [])

  const handleDelete = useCallback((entry: NutritionEntry) => {
    if (!onDeleteEntry || !entry.id) return
    Alert.alert(
      t('nutrition.deleteMeal', { defaultValue: 'Eliminar comida' }),
      t('nutrition.deleteMealConfirm', { defaultValue: '¿Eliminar este registro de comida?' }),
      [
        {
          text: t('common.cancel', { defaultValue: 'Cancelar' }),
          style: 'cancel',
        },
        {
          text: t('common.delete', { defaultValue: 'Eliminar' }),
          style: 'destructive',
          onPress: () => onDeleteEntry(entry.id!),
        },
      ]
    )
  }, [onDeleteEntry, t])

  const handleDuplicate = useCallback((entry: NutritionEntry) => {
    onDuplicateEntry?.(entry)
  }, [onDuplicateEntry])

  const handleEdit = useCallback((entry: NutritionEntry) => {
    onEditEntry?.(entry)
  }, [onEditEntry])

  // Contextual empty-state message
  const emptyMessage = isToday
    ? (() => {
        const hour = localHour()
        if (hour < 10) return t('nutrition.whatBreakfast', { defaultValue: '¿Qué desayunaste hoy?' })
        if (hour < 15) return t('nutrition.didYouLunch', { defaultValue: '¿Ya almorzaste?' })
        return t('nutrition.whatDidYouEat', { defaultValue: '¿Qué comiste hoy?' })
      })()
    : t('nutrition.noRecordsToday', { defaultValue: 'Sin registros este día' })

  if (entries.length === 0) {
    if (isToday && suggestion && onRepeat) {
      return (
        <View className="border-t border-border">
          <LinkRow
            title={foodNames(suggestion) || t('nutrition.noName')}
            hint={t('nutrition.usualMeal', { kcal: Math.round(suggestion.totalCalories) })}
            icon={<Plus size={16} color={colors.lime} />}
            right={<Text className="font-mono text-[10px] uppercase tracking-[2px] text-lime">{t('nutrition.logger.repeat')}</Text>}
            onPress={() => { haptics.medium(); onRepeat(suggestion) }}
          />
        </View>
      )
    }
    return (
      <View className="items-center border-y border-border py-5">
        <Text className="text-center font-sans text-sm text-muted-foreground">{emptyMessage}</Text>
      </View>
    )
  }

  return (
    <View className="border-t border-border">
      {entries.map((entry, idx) => {
        const entryId = entry.id ?? `entry-${idx}`
        return (
          <MealRow
            key={entryId}
            entry={entry}
            entryId={entryId}
            expanded={expandedId === entryId}
            showDelete={!!onDeleteEntry && !!entry.id}
            // Duplicar siempre cae en HOY (logged_at lo pone el server), así que
            // en un día pasado archivaría mal la copia: solo se ofrece hoy.
            showDuplicate={!!onDuplicateEntry && !!entry.id && isToday}
            showEdit={!!onEditEntry && !!entry.id}
            onToggle={handleToggle}
            onDelete={handleDelete}
            onDuplicate={handleDuplicate}
            onEdit={handleEdit}
            cost={entry.id ? entryCosts?.[entry.id] : undefined}
          />
        )
      })}
    </View>
  )
}

export default memo(MealList)
