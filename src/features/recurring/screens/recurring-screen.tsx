import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useWallets } from '@/features/wallets/api/wallets';
import { useI18n } from '@/i18n';

import { useRules } from '../api/recurring';
import { RuleCard } from '../components/rule-card';
import { monthlyAmount } from '../domain/schedule';

export function RecurringScreen() {
  const { t, formatCurrency } = useI18n();
  const client = useQueryClient();
  const rules = useRules();
  const wallets = useWallets();
  const [refreshing, setRefreshing] = useState(false);
  const list = rules.data ?? [];
  const active = list.filter((r) => !r.is_paused);
  const monthly = active
    .filter((r) => r.type !== 'INCOME')
    .reduce((sum, r) => sum + monthlyAmount(r.amount, r.interval), 0);
  // Active rules whose wallet is gone cannot run, so say which ones.
  const stuck = wallets.data
    ? active.filter((r) => !wallets.data.some((w) => w.id === r.wallet_id))
    : [];

  const refresh = async () => {
    setRefreshing(true);
    await client.invalidateQueries({ queryKey: ['recurring'] });
    setRefreshing(false);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <PageHeader title={t('recurring.title')} />
      {!rules.data ? (
        <LoadState failed={rules.isError} />
      ) : (
        <>
          {rules.isError && <ErrorText>{t('recurring.errors.loadFailed')}</ErrorText>}
          <View className="bg-primary gap-2 rounded-3xl p-5">
            <Text className="text-primary-foreground text-xs">{t('recurring.commitment')}</Text>
            <Text
              className="text-primary-foreground text-3xl font-bold"
              numberOfLines={1}
              adjustsFontSizeToFit>
              {formatCurrency(monthly)}
              {t('recurring.perMonth')}
            </Text>
            <Text className="text-primary-foreground text-xs">
              {t('recurring.activeCount', { count: String(active.length) })}
            </Text>
          </View>
          {stuck.length > 0 && (
            <ErrorText>
              {t('recurring.walletMissing', {
                count: String(stuck.length),
                names: stuck.map((r) => r.name).join(', '),
              })}
            </ErrorText>
          )}
          <Button onPress={() => router.push('/recurring-new')}>
            <Icon as={Plus} size={18} className="text-primary-foreground" />
            <Text>{t('recurring.add')}</Text>
          </Button>
          {list.length === 0 && (
            <Text className="text-muted-foreground py-6 text-center text-sm">
              {t('recurring.empty')}
            </Text>
          )}
          {list.map((rule) => (
            <RuleCard key={rule.id} rule={rule} onPress={() => router.push(`/rule/${rule.id}`)} />
          ))}
        </>
      )}
    </Screen>
  );
}
