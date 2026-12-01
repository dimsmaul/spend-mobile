import { Repeat } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import type { RecurringRule } from '@/types';

export function RuleCard({ rule, onPress }: { rule: RecurringRule; onPress?: () => void }) {
  const { t, formatCurrency, formatDate } = useI18n();

  return (
    <Pressable
      role={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      className={cn(
        'bg-card border-border active:bg-muted flex-row items-center gap-3 rounded-3xl border p-4',
        rule.is_paused && 'opacity-60',
      )}>
      <View className="bg-muted h-11 w-11 items-center justify-center rounded-full">
        <Icon as={Repeat} size={20} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="font-semibold" numberOfLines={1}>
          {rule.name}
        </Text>
        <Text className="text-muted-foreground text-xs" numberOfLines={1}>
          {[
            t(`recurring.intervals.${rule.interval}`),
            rule.is_paused
              ? t('recurring.paused')
              : `${formatDate(rule.next_due_date)} ${rule.next_due_date.slice(0, 4)}`,
            rule.wallet_name,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </View>
      <Text
        className={cn(
          'text-sm font-semibold',
          rule.type === 'INCOME'
            ? 'text-emerald-600 dark:text-emerald-400'
            : 'text-red-600 dark:text-red-400',
        )}>
        {rule.type === 'INCOME' ? '+' : '-'}
        {formatCurrency(rule.amount)}
      </Text>
    </Pressable>
  );
}
