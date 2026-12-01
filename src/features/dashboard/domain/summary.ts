import { periodOf, type CutoffConfig } from '@/features/cutoff/domain/cutoff';
import type { Budget, Debt, Transaction, Wallet } from '@/types';

export function summarize(input: {
  wallets: Wallet[];
  debts: Debt[];
  budgets: Budget[];
  transactions: Transaction[];
  cutoff: CutoffConfig;
  period: string;
}) {
  const sum = <T>(rows: T[], pick: (row: T) => number) => rows.reduce((s, r) => s + pick(r), 0);

  const totalCash = sum(input.wallets, (w) => w.balance);
  const payables = input.debts.filter((d) => d.type === 'PAYABLE' && d.status !== 'PAID');
  // Investments are switched off in the web app, so they are not part of net worth either.
  const netWorth = totalCash - sum(payables, (d) => d.remaining_amount);

  // Cash flow of the current budget month (cut-off aware).
  const thisMonth = input.transactions.filter((t) => periodOf(t.date, input.cutoff) === input.period);
  const ofType = (type: Transaction['type']) =>
    sum(
      thisMonth.filter((t) => t.type === type),
      (t) => t.amount,
    );

  const targetBudget = sum(input.budgets, (b) => b.target_amount);
  const spentBudget = sum(input.budgets, (b) => b.spent_amount);

  return {
    totalCash,
    netWorth,
    monthIncome: ofType('INCOME'),
    monthExpense: ofType('EXPENSE'),
    targetBudget,
    spentBudget,
    budgetPercentage: targetBudget > 0 ? Math.round((spentBudget / targetBudget) * 100) : 0,
  };
}
