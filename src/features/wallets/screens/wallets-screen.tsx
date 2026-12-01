import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ArrowLeftRight, Plus } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { invalidateMoney } from '@/lib/query-client';

import { useWallets } from '../api/wallets';
import { WalletCard } from '../components/wallet-card';

export function WalletsScreen() {
  const { t, formatCurrency } = useI18n();
  const client = useQueryClient();
  const wallets = useWallets();
  const [refreshing, setRefreshing] = useState(false);
  const list = wallets.data ?? [];

  const refresh = async () => {
    setRefreshing(true);
    await invalidateMoney(client);
    setRefreshing(false);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <PageHeader title={t('wallets.title')} />

      {wallets.data ? (
        <>
          {wallets.isError && <ErrorText>{t('common.loadFailed')}</ErrorText>}
          <View className="bg-primary gap-2 rounded-3xl p-5">
            <Text className="text-primary-foreground text-sm opacity-70">
              {t('wallets.totalLiquid')}
            </Text>
            <Text
              className="text-primary-foreground text-3xl font-bold"
              numberOfLines={1}
              adjustsFontSizeToFit>
              {formatCurrency(list.reduce((sum, w) => sum + w.balance, 0))}
            </Text>
            <Text className="text-primary-foreground text-xs opacity-70">
              {t('wallets.spread', {
                count: String(list.length),
                banks: String(list.filter((w) => w.type === 'BANK').length),
                ewallets: String(list.filter((w) => w.type === 'E_WALLET').length),
              })}
            </Text>
          </View>

          <View className="flex-row gap-3">
            <Button variant="outline" className="flex-1" onPress={() => router.push('/transfer')}>
              <Icon as={ArrowLeftRight} size={18} />
              <Text>{t('wallets.transferButton')}</Text>
            </Button>
            <Button className="flex-1" onPress={() => router.push('/wallet/new')}>
              <Icon as={Plus} size={18} />
              <Text>{t('wallets.addButton')}</Text>
            </Button>
          </View>

          {list.length === 0 && (
            <Text className="text-muted-foreground py-6 text-center text-sm">
              {t('wallets.empty')}
            </Text>
          )}
          {list.map((wallet) => (
            <WalletCard
              key={wallet.id}
              wallet={wallet}
              onPress={() => router.push(`/wallet/${wallet.id}`)}
            />
          ))}
        </>
      ) : (
        <LoadState failed={wallets.isError} />
      )}
    </Screen>
  );
}
