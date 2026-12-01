import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useTransactions } from '@/features/transactions/api/transactions';
import { TransactionItem } from '@/features/transactions/components/transaction-item';
import { useI18n } from '@/i18n';
import { confirm } from '@/lib/confirm';
import { useSingleFlight } from '@/lib/use-single-flight';

import { useDeleteWallet, useWallets } from '../api/wallets';
import { WalletCard } from '../components/wallet-card';

export function WalletDetailScreen({ id }: { id: string }) {
  const { t, errorText } = useI18n();
  const wallets = useWallets();
  const transactions = useTransactions();
  const remove = useDeleteWallet();
  const run = useSingleFlight();
  const [error, setError] = useState<string | null>(null);
  const wallet = wallets.data?.find((w) => w.id === id);
  const history = (transactions.data ?? []).filter(
    (tx) => tx.wallet_id === id || tx.to_wallet_id === id,
  );

  const onDelete = () =>
    run(async () => {
      const ok = await confirm(t('wallets.deleteConfirm'), t('common.delete'), t('common.cancel'));
      if (!ok) return;
      setError(null);
      try {
        await remove.mutateAsync(id);
        goBack();
      } catch (err) {
        setError(errorText(err));
      }
    });

  return (
    <Screen sheet>
      <PageHeader sheet title={t('wallets.detail.heading')} />
      {!wallets.data ? (
        <LoadState failed={wallets.isError} />
      ) : !wallet && remove.isPending ? null : !wallet ? (
        <Text className="text-muted-foreground">{t('wallets.detail.notFound')}</Text>
      ) : (
        <>
          <WalletCard wallet={wallet} />
          <View className="flex-row gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onPress={() => router.push(`/wallet/${id}/edit`)}>
              <Text>{t('common.edit')}</Text>
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              disabled={remove.isPending}
              onPress={onDelete}>
              <Text className="text-destructive">{t('common.delete')}</Text>
            </Button>
          </View>
          <ErrorText>{error}</ErrorText>

          {!transactions.data ? (
            <LoadState failed={transactions.isError} />
          ) : (
            <>
              <Text className="text-xl font-semibold">
                {t('wallets.detail.history', { count: String(history.length) })}
              </Text>
              {history.length === 0 && (
                <Text className="text-muted-foreground py-6 text-center text-sm">
                  {t('wallets.detail.noTransactions')}
                </Text>
              )}
              {history.map((tx) => (
                <TransactionItem
                  key={tx.id}
                  transaction={tx}
                  incoming={tx.type === 'INCOME' || tx.to_wallet_id === id}
                  onPress={() => router.push(`/transaction/${tx.id}`)}
                />
              ))}
            </>
          )}
        </>
      )}
    </Screen>
  );
}
