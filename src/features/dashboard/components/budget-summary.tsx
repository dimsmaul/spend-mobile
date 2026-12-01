import { View } from 'react-native';

import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';

export function BudgetSummary({
  spent,
  target,
  percentage,
}: {
  spent: number;
  target: number;
  percentage: number;
}) {
  const { t, formatCurrency } = useI18n();

  return (
    <View className="bg-primary gap-3 rounded-3xl p-5">
      <View className="flex-row items-center justify-between gap-3">
        <Text className="text-primary-foreground flex-1 text-lg font-semibold">
          {t('dashboard.monthBudget')}
        </Text>
        <View className="bg-background rounded-full px-3 py-1">
          <Text className="text-xs font-semibold">{percentage}%</Text>
        </View>
      </View>
      <Text className="text-primary-foreground text-2xl font-bold">{formatCurrency(spent)}</Text>
      <Progress
        value={Math.min(percentage, 100)}
        className="bg-primary-foreground/20 h-2"
        indicatorClassName="bg-primary-foreground"
      />
      <View className="flex-row justify-between gap-3">
        <Text className="text-primary-foreground text-xs">
          {t('dashboard.limit', { amount: formatCurrency(target) })}
        </Text>
        <Text className="text-primary-foreground text-xs">
          {t('dashboard.left', { amount: formatCurrency(target - spent) })}
        </Text>
      </View>
    </View>
  );
}
