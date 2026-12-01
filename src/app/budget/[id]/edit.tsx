import { useLocalSearchParams } from 'expo-router';

import { EditBudgetScreen } from '@/features/budgets/screens/budget-form-screen';

export default function EditBudgetRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditBudgetScreen id={id} />;
}
