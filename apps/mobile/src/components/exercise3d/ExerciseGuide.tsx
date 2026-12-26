import { useMemo, useState } from 'react'
import { Modal, Pressable, ScrollView, View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import { Check, Pause, Play, Rotate3d, X } from 'lucide-react-native'
import { useExercise3d } from '@calistenia/core/hooks/useExercise3d'
import { useLocalize } from '@calistenia/core/hooks/useLocalize'
import { explanationSteps } from '@calistenia/core/lib/exercise3d'

import { Text } from '@/components/ui/text'
import { cn } from '@/lib/utils'
import { MUTED } from '@/components/session/constants'
import ExerciseStage from './ExerciseStage'

const RED = 'hsl(0 84% 60%)'

interface ExerciseGuideProps {
  exercise: { id?: string; name: string; muscles?: string; note?: string }
  onClose: () => void
  onVideo?: () => void
}

/**
 * Cómo se hace un ejercicio: modelo 3D que se gira, músculos, errores comunes y pasos.
 * Se monta solo mientras está abierta. Modal nativo (no gorhom) por MIUI.
 */
export default function ExerciseGuide({ exercise, onClose, onVideo }: ExerciseGuideProps) {
  const { t } = useTranslation()
  const l = useLocalize()
  const insets = useSafeAreaInsets()
  const { model, entry } = useExercise3d(exercise.id, exercise.name)
  const [paused, setPaused] = useState(false)
  const [slow, setSlow] = useState(false)
  const [muscle, setMuscle] = useState(0)
  const [mistake, setMistake] = useState<number | null>(null)
  const [wrong, setWrong] = useState(true)

  const steps = useMemo(() => explanationSteps(l(entry?.description)), [entry, l])
  const chosen = mistake === null ? null : model?.mistakes[mistake] ?? null

  const pickMistake = (index: number) => {
    setMuscle(0)
    setPaused(false)
    setWrong(true)
    setMistake(mistake === index ? null : index)
  }

  return (
    <Modal visible transparent animationType="slide" statusBarTranslucent onRequestClose={onClose}>
      <View className="flex-1 justify-end">
        <Pressable className="absolute inset-0 bg-black/60" onPress={onClose} accessibilityLabel={t('common.close')} />
        <View className="h-[92%] overflow-hidden rounded-t-3xl border-t border-border bg-background">
          {model && (
            <View className="h-[42%] border-b border-border bg-muted/30">
              <ExerciseStage
                model={model}
                interactive
                paused={paused}
                speed={slow ? 0.4 : 1}
                muscle={muscle}
                mistake={mistake}
                wrong={wrong}
                className="flex-1"
              />
              {!chosen && (
                <View pointerEvents="none" className="absolute left-4 top-4 flex-row items-center gap-1.5">
                  <Rotate3d size={16} color={MUTED} />
                  <Text className="text-[12px] text-muted-foreground">{t('exercise3d.drag')}</Text>
                </View>
              )}
              <View pointerEvents="box-none" className="absolute inset-x-3 bottom-3 flex-row items-center gap-2">
                <Pressable
                  onPress={() => setPaused(p => !p)}
                  className="size-11 items-center justify-center rounded-full border border-border bg-background/80 active:opacity-70"
                  accessibilityRole="button"
                  accessibilityLabel={paused ? t('exercise3d.play') : t('exercise3d.pause')}
                >
                  {paused ? <Play size={16} color="white" fill="white" /> : <Pause size={16} color="white" fill="white" />}
                </Pressable>
                <Pressable
                  onPress={() => setSlow(s => !s)}
                  className={cn('h-11 justify-center rounded-full border px-4', slow ? 'border-lime bg-lime' : 'border-border bg-background/80')}
                  accessibilityRole="button"
                  accessibilityState={{ selected: slow }}
                >
                  <Text className={cn('font-sans-medium text-[13px]', slow ? 'text-lime-foreground' : 'text-foreground')}>{t('exercise3d.slow')}</Text>
                </Pressable>
                {chosen && (
                  <View className="ml-auto flex-row gap-1 rounded-full border border-border bg-background/80 p-1">
                    <Pressable
                      onPress={() => setWrong(true)}
                      className={cn('h-9 flex-row items-center gap-1 rounded-full px-3', wrong && 'bg-red-500')}
                      accessibilityRole="button"
                      accessibilityState={{ selected: wrong }}
                    >
                      <X size={14} color={wrong ? 'white' : MUTED} />
                      <Text className={cn('font-sans-medium text-[13px]', wrong ? 'text-white' : 'text-muted-foreground')}>{t('exercise3d.wrong')}</Text>
                    </Pressable>
                    <Pressable
                      onPress={() => setWrong(false)}
                      className={cn('h-9 flex-row items-center gap-1 rounded-full px-3', !wrong && 'bg-lime')}
                      accessibilityRole="button"
                      accessibilityState={{ selected: !wrong }}
                    >
                      <Check size={14} color={!wrong ? 'black' : MUTED} />
                      <Text className={cn('font-sans-medium text-[13px]', !wrong ? 'text-lime-foreground' : 'text-muted-foreground')}>{t('exercise3d.right')}</Text>
                    </Pressable>
                  </View>
                )}
              </View>
            </View>
          )}

          <ScrollView className="flex-1" contentContainerClassName="gap-6 px-5 py-5" contentContainerStyle={{ paddingBottom: Math.max(insets.bottom, 20) }}>
            <View className={cn(!model && 'pr-12')}>
              <Text className="font-bebas text-[34px] leading-none tracking-[1px] text-foreground">{exercise.name}</Text>
              {!!exercise.muscles && <Text className="mt-1.5 text-[14px] text-muted-foreground">{exercise.muscles}</Text>}
              {model && !model.exact && (
                <View className="mt-3 rounded-xl border border-amber-400/30 bg-amber-400/10 px-3.5 py-2.5">
                  <Text className="text-[13px] leading-snug text-foreground">{t('exercise3d.similar')}</Text>
                </View>
              )}
            </View>

            {model && model.muscles.length > 0 && (
              <View>
                <Text className="mb-2 font-sans-bold text-[15px] text-foreground">{t('exercise3d.muscles')}</Text>
                <View className="flex-row flex-wrap gap-2">
                  {model.muscles.map(([name], i) => {
                    const on = muscle === i + 1
                    return (
                      <Pressable
                        key={name}
                        onPress={() => { setMistake(null); setMuscle(on ? 0 : i + 1) }}
                        className={cn('min-h-11 justify-center rounded-full border px-4', on ? 'border-lime bg-lime/10' : 'border-border bg-card')}
                        accessibilityRole="button"
                        accessibilityState={{ selected: on }}
                      >
                        <Text className={cn('text-[13px]', on ? 'text-lime' : 'text-foreground')}>
                          {t(`exercise3d.muscle.${name.toLowerCase().replace(/ /g, '_')}`)}
                        </Text>
                      </Pressable>
                    )
                  })}
                </View>
              </View>
            )}

            {steps.length > 0 && (
              <View>
                <Text className="mb-3 font-sans-bold text-[15px] text-foreground">{t('exercise3d.howTo')}</Text>
                <View className="gap-3">
                  {steps.map((step, i) => (
                    <View key={i} className="flex-row gap-3">
                      <View className="size-6 items-center justify-center rounded-full bg-lime/15">
                        <Text className="font-mono text-[12px] text-lime">{i + 1}</Text>
                      </View>
                      <Text className="flex-1 text-[15px] leading-6 text-foreground">{step}</Text>
                    </View>
                  ))}
                </View>
              </View>
            )}

            {!!exercise.note && (
              <View>
                <Text className="mb-2 font-sans-bold text-[15px] text-foreground">{t('exercise3d.tip')}</Text>
                <Text className="text-[14px] leading-5 text-muted-foreground">{exercise.note}</Text>
              </View>
            )}

            {model && model.mistakes.length > 0 && (
              <View>
                <Text className="font-sans-bold text-[15px] text-foreground">{t('exercise3d.mistakes')}</Text>
                <Text className="mb-2.5 mt-0.5 text-[13px] text-muted-foreground">{t('exercise3d.mistakesHint')}</Text>
                <View className="gap-2">
                  {model.mistakes.map((m, i) => (
                    <Pressable
                      key={m.id}
                      onPress={() => pickMistake(i)}
                      className={cn(
                        'min-h-12 flex-row items-center gap-3 rounded-xl border px-3.5',
                        mistake === i ? 'border-red-500/60 bg-red-500/10' : 'border-border bg-card',
                      )}
                      accessibilityRole="button"
                      accessibilityState={{ selected: mistake === i }}
                    >
                      <X size={16} color={RED} />
                      <Text className="flex-1 text-[14px] text-foreground">{l(m.label)}</Text>
                    </Pressable>
                  ))}
                </View>
              </View>
            )}

            {onVideo && (
              <Pressable
                onPress={onVideo}
                className="h-12 flex-row items-center justify-center gap-2 rounded-lg border border-border active:opacity-70"
                accessibilityRole="button"
              >
                <Play size={16} color="white" fill="white" />
                <Text className="font-sans-medium text-[14px] text-foreground">{t('session.helpVideo')}</Text>
              </Pressable>
            )}
          </ScrollView>

          <Pressable
            onPress={onClose}
            className="absolute right-3 top-3 size-11 items-center justify-center rounded-full border border-border bg-background/80 active:opacity-70"
            accessibilityRole="button"
            accessibilityLabel={t('common.close')}
          >
            <X size={20} color="white" />
          </Pressable>
        </View>
      </View>
    </Modal>
  )
}
