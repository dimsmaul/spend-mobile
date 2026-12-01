import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { FileSpreadsheet } from 'lucide-react-native';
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
import { confirm } from '@/lib/confirm';
import { useSingleFlight } from '@/lib/use-single-flight';

import { useApproveMany, useInbox } from '../api/inbox';
import { InboxCard } from '../components/inbox-card';

export function InboxScreen() {
  const { t, formatCurrency, errorText } = useI18n();
  const client = useQueryClient();
  const inbox = useInbox();
  const wallets = useWallets();
  const approve = useApproveMany();
  const run = useSingleFlight();
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const items = inbox.data ?? [];
  // A draft without a usable wallet is never put on some other wallet: it has to be opened.
  const ready = items.filter((item) => wallets.data?.some((w) => w.id === item.wallet_id));

  const refresh = async () => {
    setRefreshing(true);
    await client.invalidateQueries({ queryKey: ['inbox'] });
    setRefreshing(false);
  };

  const approveAll = () =>
    run(async () => {
      const total = ready.reduce((sum, item) => sum + item.amount, 0);
      const question = t('inbox.approveAllConfirm', {
        count: String(ready.length),
        amount: formatCurrency(total),
      });
      const ok = await confirm(question, t('inbox.approve'), t('common.cancel'));
      if (!ok) return;
      setError(null);
      try {
        await approve.mutateAsync(
          ready.map((item) => ({ item, walletId: item.wallet_id!, category: item.category })),
        );
      } catch (err) {
        setError(errorText(err));
      }
    });

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <PageHeader title={t('inbox.title')} />
      <Text className="text-muted-foreground text-sm">{t('inbox.description')}</Text>
      <Button onPress={() => router.push('/inbox-import')}>
        <Icon as={FileSpreadsheet} size={18} className="text-primary-foreground" />
        <Text>{t('inbox.importCsv')}</Text>
      </Button>

      {!inbox.data || !wallets.data ? (
        <LoadState failed={inbox.isError || wallets.isError} />
      ) : (
        <>
          {inbox.isError && <ErrorText>{t('common.loadFailed')}</ErrorText>}
          <ErrorText>{error}</ErrorText>
          {items.length === 0 ? (
            <View className="items-center gap-1 py-10">
              <Text className="font-semibold">{t('inbox.emptyTitle')}</Text>
              <Text className="text-muted-foreground text-center text-sm">
                {t('inbox.emptyDesc')}
              </Text>
            </View>
          ) : (
            <>
              <View className="flex-row items-center justify-between gap-3">
                <Text className="flex-1 font-semibold">
                  {t('inbox.pending', { count: String(items.length) })}
                </Text>
                {ready.length > 0 && (
                  <Button variant="outline" size="sm" disabled={approve.isPending} onPress={approveAll}>
                    <Text>{t('inbox.approveAll', { count: String(ready.length) })}</Text>
                  </Button>
                )}
              </View>
              {ready.length < items.length && (
                <Text className="text-muted-foreground text-xs">{t('inbox.needsWallet')}</Text>
              )}
              {items.map((item) => (
                <InboxCard
                  key={item.id}
                  item={item}
                  onPress={() => router.push(`/inbox-item/${item.id}`)}
                />
              ))}
            </>
          )}
        </>
      )}
    </Screen>
  );
}
