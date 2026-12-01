import { useLocalSearchParams } from 'expo-router';

import { BudgetDetailScreen } from '@/features/budgets/screens/budget-detail-screen';

export default function BudgetRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <BudgetDetailScreen id={id} />;
}
