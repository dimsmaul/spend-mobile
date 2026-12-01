import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';

import { useBudgets } from '@/features/budgets/api/budgets';
import { usedPercentage } from '@/features/budgets/components/budget-card';
import { useTransactions } from '@/features/transactions/api/transactions';

export function useDashboard() {
  const queryClient = useQueryClient();
  const budgets = useBudgets();
  const transactions = useTransactions();
  const [refreshing, setRefreshing] = useState(false);
  const queries = [budgets, transactions];

  const refresh = async () => {
    setRefreshing(true);
    await queryClient.invalidateQueries();
    setRefreshing(false);
  };

  const targetBudget = (budgets.data ?? []).reduce((sum, b) => sum + b.target_amount, 0);
  const spentBudget = (budgets.data ?? []).reduce((sum, b) => sum + b.spent_amount, 0);

  return {
    targetBudget,
    spentBudget,
    budgetPercentage: usedPercentage(spentBudget, targetBudget),
    recentTransactions: (transactions.data ?? []).slice(0, 5),
    // Figures are only shown once every source has arrived, so a partial total never appears.
    isReady: queries.every((q) => q.data !== undefined),
    loadError: queries.some((q) => q.isError),
    refreshing,
    refresh,
  };
}
