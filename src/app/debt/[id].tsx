import { useLocalSearchParams } from 'expo-router';

import { DebtScreen } from '@/features/debts/screens/debt-screen';

export default function DebtRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <DebtScreen id={id} />;
}
