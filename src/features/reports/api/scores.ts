// The monthly scores, read and made through the `score` Edge Function.
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useRef } from 'react';

import { fetchBudgets } from '@/features/budgets/api/budgets';
import { useCutoff } from '@/features/cutoff/api/cutoff';
import {
  addMonths,
  DEFAULT_CUTOFF,
  periodEnd,
  periodOf,
  todayLocal,
} from '@/features/cutoff/domain/cutoff';
import { useDebts } from '@/features/debts/api/debts';
import { useTransactions } from '@/features/transactions/api/transactions';
import { useWallets } from '@/features/wallets/api/wallets';
import { useI18n } from '@/i18n';
import { callFunction } from '@/lib/edge-function';

import { releasedPeriod, scoreFacts, unratedPeriods } from '../domain/score';

export interface MonthlyScore {
  period: string;
  score: number;
  summary: string;
  strengths: string[];
  improvements: string[];
}

const KEY = ['financial-scores'];

export async function fetchScores(): Promise<MonthlyScore[]> {
  const data = await callFunction('score', 'reports', { action: 'list' });
  if (!Array.isArray(data?.scores)) throw new Error('reports.errors.failed');
  return data.scores as MonthlyScore[];
}

async function generateScore(period: string, facts: object, locale: string) {
  const data = await callFunction('score', 'reports', {
    action: 'generate',
    period,
    facts,
    locale,
  });
  if (!data?.score) throw new Error('reports.errors.failed');
}

export const useScores = () => useQuery({ queryKey: KEY, queryFn: fetchScores, retry: false });

/** The stored scores, plus the rating of any recent released month that does not have one yet. */
export function useMonthlyScore() {
  const { locale } = useI18n();
  const client = useQueryClient();

  const cutoffQuery = useCutoff();
  const cutoff = cutoffQuery.data ?? DEFAULT_CUTOFF;
  const due = releasedPeriod(periodOf(todayLocal(), cutoff), cutoff, todayLocal());

  const scores = useScores();
  const transactions = useTransactions();
  const wallets = useWallets();
  const debts = useDebts();

  // A score is kept for good, so it is only made when every figure has really arrived.
  const ready = [cutoffQuery, transactions, wallets, debts].every((query) => query.isSuccess);
  const missing =
    ready && scores.data
      ? unratedPeriods(due, cutoff, transactions.data ?? [], scores.data.map((s) => s.period))
      : [];

  const generate = useMutation({
    mutationFn: async (periods: string[]) => {
      // One at a time, oldest first; each one shows up as soon as it is saved.
      for (const period of periods) {
        const facts = scoreFacts(period, cutoff, {
          transactions: transactions.data ?? [],
          wallets: wallets.data ?? [],
          budgets: await fetchBudgets(period),
          debts: debts.data ?? [],
        });
        if (!facts) continue;
        await generateScore(period, facts, locale);
        await client.invalidateQueries({ queryKey: KEY });
      }
    },
  });

  // Asked automatically once per visit; after a failure only the retry button asks again.
  const asked = useRef(false);
  const wanted = missing.join();
  const start = generate.mutate;
  useEffect(() => {
    if (!wanted || asked.current) return;
    asked.current = true;
    start(wanted.split(','));
  }, [wanted, start]);

  return {
    scores: scores.data ?? [],
    due,
    // The next score comes out on the last day of the month after the newest released one.
    nextRelease: periodEnd(addMonths(due, 1), cutoff),
    isLoading: scores.isPending,
    isRating: generate.isPending,
    /** The month being rated right now. */
    rating: generate.isPending ? (missing[0] ?? null) : null,
    error: (generate.error ?? scores.error) as Error | null,
    reload: () => scores.refetch(),
    retry: () => (scores.isError ? void scores.refetch() : generate.mutate(missing)),
  };
}
