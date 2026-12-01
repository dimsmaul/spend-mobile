import { useLocalSearchParams } from 'expo-router';

import { WalletDetailScreen } from '@/features/wallets/screens/wallet-detail-screen';

export default function WalletRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <WalletDetailScreen id={id} />;
}
