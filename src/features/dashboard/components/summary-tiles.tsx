import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';

/** The two large tiles from the design: a dark one and a light one. */
export function SummaryTiles({
  netWorth,
  totalCash,
  monthIncome,
  monthExpense,
}: {
  netWorth: number;
  totalCash: number;
  monthIncome: number;
  monthExpense: number;
}) {
  const { t, formatCurrency } = useI18n();
  const flow = monthIncome - monthExpense;

  return (
    <View className="flex-row gap-3">
      <View className="bg-primary min-h-48 flex-1 justify-between gap-4 rounded-3xl p-4">
        <Text className="text-primary-foreground text-xl font-semibold">
          {t('dashboard.netWorth')}
        </Text>
        <View className="gap-1">
          <Text
            className="text-primary-foreground text-2xl font-bold"
            numberOfLines={1}
            adjustsFontSizeToFit>
            {formatCurrency(netWorth)}
          </Text>
          <Text className="text-primary-foreground text-xs opacity-70">
            {t('dashboard.liquidCash', { amount: formatCurrency(totalCash) })}
          </Text>
        </View>
      </View>

      <View className="bg-card border-border min-h-48 flex-1 justify-between gap-4 rounded-3xl border p-4 shadow-sm shadow-black/5">
        <Text className="text-xl font-semibold">{t('dashboard.cashFlow')}</Text>
        <View className="gap-1">
          <Text className="text-2xl font-bold" numberOfLines={1} adjustsFontSizeToFit>
            {flow >= 0 ? '+' : '-'}
            {formatCurrency(Math.abs(flow))}
          </Text>
          <Text className="text-muted-foreground text-xs">
            {t('dashboard.cashFlowIncome', { amount: formatCurrency(monthIncome) })}
          </Text>
          <Text className="text-muted-foreground text-xs">
            {t('dashboard.cashFlowExpense', { amount: formatCurrency(monthExpense) })}
          </Text>
        </View>
      </View>
    </View>
  );
}
