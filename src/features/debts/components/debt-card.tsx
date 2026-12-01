import { ArrowDownLeft, ArrowUpRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import type { Debt } from '@/types';

import { paidPercent } from '../domain/debts';

export function DebtCard({ debt, onPress }: { debt: Debt; onPress?: () => void }) {
  const { t, formatCurrency, formatDate } = useI18n();
  const settled = debt.remaining_amount <= 0;

  return (
    <Pressable
      role={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      className="bg-card border-border active:bg-muted gap-3 rounded-3xl border p-4">
      <View className="flex-row items-center gap-3">
        <View className="bg-muted h-11 w-11 items-center justify-center rounded-full">
          <Icon as={debt.type === 'RECEIVABLE' ? ArrowDownLeft : ArrowUpRight} size={20} />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="font-semibold" numberOfLines={1}>
            {debt.person_name}
          </Text>
          <Text className="text-muted-foreground text-xs" numberOfLines={1}>
            {[
              debt.type === 'RECEIVABLE' ? t('debts.receivable') : t('debts.payable'),
              settled
                ? t('debts.settled')
                : debt.status === 'PARTIALLY_PAID'
                  ? t('debts.partial')
                  : null,
            ]
              .filter(Boolean)
              .join(' · ')}
          </Text>
        </View>
        <Text
          className={cn('text-sm font-bold', settled && 'text-muted-foreground line-through')}>
          {formatCurrency(debt.remaining_amount)}
        </Text>
      </View>
      <Progress value={paidPercent(debt.amount, debt.remaining_amount)} />
      <View className="flex-row justify-between gap-3">
        <Text className="text-muted-foreground flex-1 text-xs">
          {t('debts.paidOf', {
            paid: formatCurrency(debt.amount - debt.remaining_amount),
            total: formatCurrency(debt.amount),
          })}
        </Text>
        <Text className="text-muted-foreground text-xs">
          {`${formatDate(debt.due_date)} ${debt.due_date.slice(0, 4)}`}
        </Text>
      </View>
    </Pressable>
  );
}
