import { Pressable, View } from 'react-native';

import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import type { Budget } from '@/types';

export const usedPercentage = (spent: number, target: number) =>
  target > 0 ? Math.round((spent / target) * 100) : 0;

export function BudgetCard({ budget, onPress }: { budget: Budget; onPress?: () => void }) {
  const { t, formatCurrency } = useI18n();
  const percentage = usedPercentage(budget.spent_amount, budget.target_amount);
  const left = budget.target_amount - budget.spent_amount;

  return (
    <Pressable
      role={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      className="bg-card border-border active:bg-muted gap-3 rounded-3xl border p-4">
      <View className="flex-row items-center gap-3">
        <Text className="flex-1 text-lg font-semibold" numberOfLines={1}>
          {budget.category}
        </Text>
        <View className={cn('rounded-full px-3 py-1', left < 0 ? 'bg-destructive' : 'bg-muted')}>
          <Text className={cn('text-xs font-semibold', left < 0 && 'text-white')}>
            {percentage}%
          </Text>
        </View>
      </View>
      <Text className="text-muted-foreground text-xs">
        {t('budget.usedOf', {
          spent: formatCurrency(budget.spent_amount),
          target: formatCurrency(budget.target_amount),
        })}
      </Text>
      <Progress value={Math.min(percentage, 100)} />
      <Text className={cn('text-xs', left < 0 && 'text-destructive')}>
        {left < 0
          ? t('budget.overBy', { amount: formatCurrency(-left) })
          : t('budget.left', { amount: formatCurrency(left) })}
      </Text>
    </Pressable>
  );
}
