import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, RefreshControl, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chips } from '@/components/chips';
import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { invalidateMoney } from '@/lib/query-client';

import { useTransactions } from '../api/transactions';
import { TransactionItem } from '../components/transaction-item';

type Filter = 'ALL' | 'EXPENSE' | 'INCOME';

export function TransactionsScreen() {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const client = useQueryClient();
  const transactions = useTransactions();
  const [filter, setFilter] = useState<Filter>('ALL');
  const [refreshing, setRefreshing] = useState(false);
  const visible = (transactions.data ?? []).filter((tx) => filter === 'ALL' || tx.type === filter);

  const refresh = async () => {
    setRefreshing(true);
    await invalidateMoney(client);
    setRefreshing(false);
  };

  // A FlatList, so a long history only renders the rows on screen.
  return (
    <FlatList
      className="bg-background flex-1"
      contentContainerClassName="w-full max-w-xl gap-3 self-center px-5 pb-8"
      contentContainerStyle={{ paddingTop: insets.top + 16 }}
      data={visible}
      keyExtractor={(tx) => tx.id}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={refresh} />}
      renderItem={({ item }) => (
        <TransactionItem transaction={item} onPress={() => router.push(`/transaction/${item.id}`)} />
      )}
      ListHeaderComponent={
        <View className="gap-4 pb-2">
          <Text className="text-3xl font-bold tracking-tight">{t('nav.transactions')}</Text>
          <View className="flex-row items-center gap-3">
            {/* Scrolls sideways on narrow screens, so the add button always stays in view. */}
            <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-1">
              <Chips<Filter>
                compact
                options={[
                  { value: 'ALL', label: t('common.all') },
                  { value: 'EXPENSE', label: t('common.expense') },
                  { value: 'INCOME', label: t('common.income') },
                ]}
                value={filter}
                onChange={setFilter}
              />
            </ScrollView>
            <Button
              className="h-11 w-11 px-0"
              accessibilityLabel={t('transactions.manualEntry')}
              onPress={() => router.push('/transaction/new')}>
              <Icon as={Plus} size={20} />
            </Button>
          </View>
          {transactions.isError && <ErrorText>{t('common.loadFailed')}</ErrorText>}
        </View>
      }
      ListEmptyComponent={
        transactions.data ? (
          <Text className="text-muted-foreground py-10 text-center text-sm">
            {t('transactions.emptyFilter')}
          </Text>
        ) : transactions.isError ? undefined : (
          <LoadState failed={false} />
        )
      }
    />
  );
}
