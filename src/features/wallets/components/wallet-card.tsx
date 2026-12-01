import { Banknote, Landmark, Smartphone, TrendingUp } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import type { Wallet, WalletType } from '@/types';

const ICONS: Record<WalletType, typeof Landmark> = {
  BANK: Landmark,
  E_WALLET: Smartphone,
  CASH: Banknote,
  INVESTMENT: TrendingUp,
};

export function WalletCard({ wallet, onPress }: { wallet: Wallet; onPress?: () => void }) {
  const { t, formatCurrency } = useI18n();

  return (
    <Pressable
      role={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      className="bg-card border-border active:bg-muted gap-4 rounded-3xl border p-4">
      <View className="flex-row items-center gap-3">
        <View className="bg-muted h-11 w-11 items-center justify-center rounded-full">
          <Icon as={ICONS[wallet.type] ?? Landmark} size={20} />
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="font-semibold" numberOfLines={1}>
            {wallet.name}
          </Text>
          <Text className="text-muted-foreground text-xs" numberOfLines={1}>
            {wallet.account_number || t('wallets.noAccountNumber')}
          </Text>
        </View>
        <Text className="text-muted-foreground text-xs">{t(`wallets.types.${wallet.type}`)}</Text>
      </View>
      <Text className="text-2xl font-bold" numberOfLines={1} adjustsFontSizeToFit>
        {formatCurrency(wallet.balance)}
      </Text>
    </Pressable>
  );
}
