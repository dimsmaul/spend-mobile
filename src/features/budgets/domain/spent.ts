import { periodOf, type CutoffConfig } from '@/features/cutoff/domain/cutoff';

export interface ExpenseRow {
  amount: number;
  date: string;
  category: string;
}

/**
 * What each budget has really spent: the expenses of the budget's period (cut-off aware)
 * whose category is one of the budget's categories.
 */
export function sumSpentByBudget(
  budgets: { id: string; period: string }[],
  categoryIdsByBudget: Map<string, string[]>,
  categoryNameById: Map<string, string>,
  expenses: ExpenseRow[],
  cutoff: CutoffConfig,
): Map<string, number> {
  const withPeriod = expenses.map((e) => ({ ...e, period: periodOf(String(e.date), cutoff) }));
  return new Map(
    budgets.map((b) => {
      const covered = new Set(
        (categoryIdsByBudget.get(b.id) ?? []).map((id) => categoryNameById.get(id)),
      );
      const total = withPeriod
        .filter((e) => e.period === b.period && covered.has(e.category))
        .reduce((sum, e) => sum + Number(e.amount), 0);
      return [b.id, total];
    }),
  );
}
