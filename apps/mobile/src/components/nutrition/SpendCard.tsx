/** F5 (#174): gasto de la semana — solo con datos reales, nunca $0 falso. */
import { View } from 'react-native'
import { useTranslation } from 'react-i18next'
import { Text } from '@/components/ui/text'
import { Kicker } from '@/components/ui/kicker'
import { Card, CardContent } from '@/components/ui/card'
import { todayStr } from '@calistenia/core/lib/dateUtils'
import { formatMoney } from '@calistenia/core/lib/shopping'
import type { SpendSummary } from '@calistenia/core/lib/spend'

export default function SpendCard({ spend }: { spend: SpendSummary }) {
  const { t } = useTranslation()
  return (
        <Card>
          <CardContent className="py-4">
            <Text className="font-mono text-[10px] uppercase tracking-[3px] text-muted-foreground mb-3">
              {t('nutrition.spend.kicker', { defaultValue: 'Gasto' })}
            </Text>
            <View className="flex-row justify-between">
              <View>
                <Kicker size="xs">
                  {t('nutrition.spend.today', { defaultValue: 'Hoy' })}
                </Kicker>
                <Text className="font-bebas text-2xl text-foreground">
                  {/* ≥ del día, no de la semana: un parcial del lunes no vuelve incierto el "Hoy" */}
                  {(() => {
                    const today = spend.byDay.find(d => d.date === todayStr())
                    return `${today?.hasPartial ? '≥' : ''}$${formatMoney(today?.total ?? 0)}`
                  })()}
                </Text>
              </View>
              <View>
                <Kicker size="xs">
                  {t('nutrition.spend.week', { defaultValue: 'Semana' })}
                </Kicker>
                <Text className="font-bebas text-2xl text-foreground">
                  {spend.hasPartial ? '≥' : ''}${formatMoney(spend.weekTotal)}
                </Text>
              </View>
              <View>
                <Kicker size="xs">
                  {t('nutrition.spend.perMeal', { defaultValue: 'Prom/comida' })}
                </Kicker>
                <Text className="font-bebas text-2xl text-foreground">
                  ${formatMoney(spend.avgPerMeal)}
                </Text>
              </View>
            </View>
          </CardContent>
        </Card>
  )
}
