// The figures a month is rated on. Ported from spend/src/features/reports/hooks/score-facts.ts and
// report-series.ts: keep them in step, so web and mobile rate a month on the same numbers.
import { addMonths, periodEnd, periodOf, type CutoffConfig } from '@/features/cutoff/domain/cutoff';
import type { Budget, Debt, Transaction, Wallet } from '@/types';

/** How many released months are filled in when they have no score yet. */
export const BACKFILL_MONTHS = 3;

/**
 * The newest month whose score is out. It comes out on the month's last day, which is the day
 * before the next cut-off (payday).
 */
export const releasedPeriod = (current: string, cutoff: CutoffConfig, today: string) =>
  today >= periodEnd(current, cutoff) ? current : addMonths(current, -1);

const lastPeriods = (current: string, count: number) =>
  Array.from({ length: count }, (_, i) => addMonths(current, i - count + 1));

const monthOf = (tx: Transaction, cutoff: CutoffConfig) => periodOf(tx.date.slice(0, 10), cutoff);

/** The recent released months that have transactions but no score, oldest first. */
export function unratedPeriods(
  due: string,
  cutoff: CutoffConfig,
  transactions: Transaction[],
  rated: string[],
) {
  const used = new Set(transactions.map((tx) => monthOf(tx, cutoff)));
  return lastPeriods(due, BACKFILL_MONTHS).filter(
    (period) => used.has(period) && !rated.includes(period),
  );
}

const total = (list: Transaction[], type: Transaction['type']) =>
  list.filter((tx) => tx.type === type).reduce((sum, tx) => sum + tx.amount, 0);

interface ScoreInput {
  transactions: Transaction[];
  wallets: Wallet[];
  budgets: Budget[];
  debts: Debt[];
}

/** Null when the month has nothing to rate. Names of people and account numbers are left out. */
export function scoreFacts(period: string, cutoff: CutoffConfig, input: ScoreInput) {
  const end = periodEnd(period, cutoff);
  const inMonth = input.transactions.filter((tx) => monthOf(tx, cutoff) === period);
  if (inMonth.length === 0) return null;

  const income = total(inMonth, 'INCOME');
  const expense = total(inMonth, 'EXPENSE');

  const byCategory = new Map<string, number>();
  for (const tx of inMonth.filter((t) => t.type === 'EXPENSE')) {
    byCategory.set(tx.category, (byCategory.get(tx.category) ?? 0) + tx.amount);
  }

  // Average of the months with spending among the last three, so a new user is not averaged with zeros.
  const spent = lastPeriods(period, 3)
    .map((month) => total(input.transactions.filter((tx) => monthOf(tx, cutoff) === month), 'EXPENSE'))
    .filter((amount) => amount > 0);
  const averageExpense = spent.length
    ? Math.round(spent.reduce((a, b) => a + b, 0) / spent.length)
    : 0;

  // Balances are only known for now, so later income and spending are taken back out. Without this
  // a score made after payday would count the new salary.
  const after = input.transactions.filter((tx) => tx.date.slice(0, 10) > end);
  const later = total(after, 'INCOME') - total(after, 'EXPENSE');
  const balance = input.wallets.reduce((sum, wallet) => sum + wallet.balance, 0) - later;

  return {
    period,
    income,
    expense,
    net: income - expense,
    savingsRatePercent: income > 0 ? Math.round(((income - expense) / income) * 100) : null,
    topExpenseCategories: [...byCategory]
      .map(([name, amount]) => ({ name, amount }))
      .sort((a, b) => b.amount - a.amount)
      .slice(0, 5),
    averageMonthlyExpense: averageExpense,
    balanceAtMonthEnd: balance,
    emergencyFundMonths:
      averageExpense > 0 ? Math.round((balance / averageExpense) * 10) / 10 : null,
    budgets: input.budgets.map((b) => ({
      name: b.category,
      limit: b.target_amount,
      spent: b.spent_amount,
    })),
    overspentBudgets: input.budgets.filter((b) => b.spent_amount > b.target_amount).length,
    // Only today's figure is known for debts.
    debtOwedNow: input.debts
      .filter((d) => d.type === 'PAYABLE' && d.status !== 'PAID')
      .reduce((sum, d) => sum + d.remaining_amount, 0),
  };
}

export const verdict = (score: number) =>
  score >= 80 ? 'veryHealthy' : score >= 60 ? 'healthy' : score >= 40 ? 'needsWork' : 'critical';
