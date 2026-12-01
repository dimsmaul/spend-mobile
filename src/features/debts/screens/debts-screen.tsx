import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, View } from 'react-native';

import { Chips } from '@/components/chips';
import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { invalidateMoney } from '@/lib/query-client';
import type { DebtType } from '@/types';

import { useDebts } from '../api/debts';
import { DebtCard } from '../components/debt-card';

type Tab = 'ALL' | DebtType | 'PAID';

export function DebtsScreen() {
  const { t, formatCurrency } = useI18n();
  const client = useQueryClient();
  const debts = useDebts();
  const [tab, setTab] = useState<Tab>('ALL');
  const [refreshing, setRefreshing] = useState(false);
  const list = debts.data ?? [];
  const total = (type: DebtType) =>
    list.filter((d) => d.type === type).reduce((sum, d) => sum + d.remaining_amount, 0);
  const visible = list.filter((d) => {
    if (tab === 'ALL') return true;
    if (tab === 'PAID') return d.remaining_amount <= 0;
    return d.type === tab && d.remaining_amount > 0;
  });

  const refresh = async () => {
    setRefreshing(true);
    await invalidateMoney(client);
    setRefreshing(false);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <PageHeader title={t('debts.title')} />
      {!debts.data ? (
        <LoadState failed={debts.isError} />
      ) : (
        <>
          {debts.isError && <ErrorText>{t('debts.errors.loadFailed')}</ErrorText>}
          <View className="flex-row gap-3">
            <View className="bg-primary flex-1 gap-2 rounded-3xl p-4">
              <Text className="text-primary-foreground text-xs">{t('debts.owedToMe')}</Text>
              <Text
                className="text-primary-foreground text-xl font-bold"
                numberOfLines={1}
                adjustsFontSizeToFit>
                {formatCurrency(total('RECEIVABLE'))}
              </Text>
            </View>
            <View className="bg-card border-border flex-1 gap-2 rounded-3xl border p-4">
              <Text className="text-muted-foreground text-xs">{t('debts.owedByMe')}</Text>
              <Text className="text-xl font-bold" numberOfLines={1} adjustsFontSizeToFit>
                {formatCurrency(total('PAYABLE'))}
              </Text>
            </View>
          </View>
          <Button onPress={() => router.push('/debt-new')}>
            <Icon as={Plus} size={18} className="text-primary-foreground" />
            <Text>{t('debts.record')}</Text>
          </Button>
          <ScrollView horizontal showsHorizontalScrollIndicator={false}>
            <Chips<Tab>
              compact
              options={[
                { value: 'ALL', label: t('common.all') },
                { value: 'RECEIVABLE', label: t('debts.receivable') },
                { value: 'PAYABLE', label: t('debts.payable') },
                { value: 'PAID', label: t('debts.settled') },
              ]}
              value={tab}
              onChange={setTab}
            />
          </ScrollView>
          {visible.length === 0 && (
            <Text className="text-muted-foreground py-6 text-center text-sm">
              {t('debts.empty')}
            </Text>
          )}
          {visible.map((debt) => (
            <DebtCard key={debt.id} debt={debt} onPress={() => router.push(`/debt/${debt.id}`)} />
          ))}
        </>
      )}
    </Screen>
  );
}
