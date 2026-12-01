import { useLocalSearchParams } from 'expo-router';

import { TransactionScreen } from '@/features/transactions/screens/transaction-screen';

export default function TransactionRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <TransactionScreen id={id} />;
}
