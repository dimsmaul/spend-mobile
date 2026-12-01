import type { Transaction } from '@/types';

/** Cash flow of the transactions dated `start` to `end` (both included). Transfers count as neither. */
export function buildReport(transactions: Transaction[], start: string, end: string) {
  const inRange = transactions.filter((tx) => tx.date >= start && tx.date <= end);
  const sum = (list: Transaction[]) => list.reduce((total, tx) => total + tx.amount, 0);
  const expenses = inRange.filter((tx) => tx.type === 'EXPENSE');
  const income = sum(inRange.filter((tx) => tx.type === 'INCOME'));
  const expense = sum(expenses);
  const netSavings = Math.max(0, income - expense);

  const byCategory = new Map<string, number>();
  for (const tx of expenses) {
    byCategory.set(tx.category, (byCategory.get(tx.category) ?? 0) + tx.amount);
  }

  return {
    income,
    expense,
    netSavings,
    savingsRate: income > 0 ? Math.round((netSavings / income) * 100) : 0,
    categories: [...byCategory]
      .map(([name, amount]) => ({
        name,
        amount,
        percentage: expense > 0 ? Math.round((amount / expense) * 100) : 0,
      }))
      .sort((a, b) => b.amount - a.amount),
  };
}
