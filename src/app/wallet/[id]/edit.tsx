import { useLocalSearchParams } from 'expo-router';

import { EditWalletScreen } from '@/features/wallets/screens/wallet-form-screen';

export default function EditWalletRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditWalletScreen id={id} />;
}
