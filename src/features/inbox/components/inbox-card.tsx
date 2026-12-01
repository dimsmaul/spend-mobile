import { ArrowUpRight } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import type { InboxItem } from '@/types';

export function InboxCard({ item, onPress }: { item: InboxItem; onPress?: () => void }) {
  const { t, formatCurrency, formatDate } = useI18n();

  return (
    <Pressable
      role={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      className="bg-card border-border active:bg-muted flex-row items-center gap-3 rounded-3xl border p-4">
      <View className="bg-muted h-11 w-11 items-center justify-center rounded-full">
        <Icon as={ArrowUpRight} size={20} />
      </View>
      <View className="flex-1 gap-0.5">
        <Text className="font-semibold" numberOfLines={1}>
          {item.description}
        </Text>
        <Text className="text-muted-foreground text-xs" numberOfLines={1}>
          {[
            t(`inbox.source.${item.source}`),
            item.wallet_name,
            `${formatDate(item.date)} ${item.date.slice(0, 4)}`,
          ]
            .filter(Boolean)
            .join(' · ')}
        </Text>
      </View>
      <Text className="text-sm font-semibold">{formatCurrency(item.amount)}</Text>
    </Pressable>
  );
}
