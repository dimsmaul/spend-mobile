import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';
import type { Transaction, TransactionType } from '@/types';

const ICONS: Record<TransactionType, typeof ArrowUpRight> = {
  INCOME: ArrowDownLeft,
  EXPENSE: ArrowUpRight,
  TRANSFER: ArrowLeftRight,
};

export function TransactionItem({
  transaction: tx,
  onPress,
  incoming = tx.type === 'INCOME',
}: {
  transaction: Transaction;
  onPress?: () => void;
  /** Money coming in, e.g. a transfer seen from the destination wallet. */
  incoming?: boolean;
}) {
  const { formatCurrency, formatDate } = useI18n();

  return (
    <Pressable
      role={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      className="bg-card border-border active:bg-muted flex-row items-center gap-3 rounded-3xl border p-4">
      <View className="bg-muted h-11 w-11 items-center justify-center rounded-full">
        <Icon as={ICONS[tx.type] ?? ArrowLeftRight} size={20} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="font-semibold" numberOfLines={1}>
          {tx.description || tx.category}
        </Text>
        <Text className="text-muted-foreground text-xs" numberOfLines={1}>
          {[tx.category, tx.wallet_name, formatDate(tx.date)].filter(Boolean).join(' · ')}
        </Text>
      </View>
      {/* Same sign rule as the web app: money in "+" green, everything else "-" red. */}
      <Text
        className={cn(
          'text-sm font-semibold',
          incoming ? 'text-emerald-600 dark:text-emerald-400' : 'text-red-600 dark:text-red-400',
        )}>
        {incoming ? '+' : '-'}
        {formatCurrency(tx.amount)}
      </Text>
    </Pressable>
  );
}
