import { ChevronRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import type { Budget } from '@/types';

import { usedPercentage } from './budget-card';

/** All budgets of one period added up. Shows a chevron when it opens something. */
export function BudgetOverview({
  title,
  period,
  budgets,
  onPress,
}: {
  title: string;
  period: string;
  budgets: Budget[];
  onPress?: () => void;
}) {
  const { t, formatCurrency } = useI18n();
  const target = budgets.reduce((sum, b) => sum + b.target_amount, 0);
  const spent = budgets.reduce((sum, b) => sum + b.spent_amount, 0);
  const percentage = usedPercentage(spent, target);

  return (
    <Pressable
      role={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      className="bg-primary active:bg-primary/90 gap-3 rounded-3xl p-5">
      <View className="flex-row items-center gap-2">
        <Text className="text-primary-foreground flex-1 text-xs">{title}</Text>
        <Text className="text-primary-foreground text-xs font-semibold">
          {t('budget.usedPct', { pct: String(percentage) })}
        </Text>
        {onPress && <Icon as={ChevronRight} size={18} className="text-primary-foreground" />}
      </View>
      <Text className="text-primary-foreground text-3xl font-bold">{formatCurrency(spent)}</Text>
      <Text className="text-primary-foreground text-sm">
        {t('budget.limitLabel', { amount: formatCurrency(target) })}
      </Text>
      <Progress
        value={Math.min(percentage, 100)}
        className="bg-primary-foreground/20 h-2"
        indicatorClassName="bg-primary-foreground"
      />
      <View className="flex-row justify-between gap-3">
        <Text className="text-primary-foreground flex-1 text-xs">
          {t('budget.remainingLabel', { amount: formatCurrency(target - spent) })}
        </Text>
        <Text className="text-primary-foreground text-xs">{t('budget.period', { period })}</Text>
      </View>
    </Pressable>
  );
}
