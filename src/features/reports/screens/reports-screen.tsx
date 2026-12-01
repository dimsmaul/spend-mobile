import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { View } from 'react-native';

import { DetailRows } from '@/components/detail-rows';
import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { useCutoff } from '@/features/cutoff/api/cutoff';
import {
  DEFAULT_CUTOFF,
  periodEnd,
  periodOf,
  periodStart,
  todayLocal,
} from '@/features/cutoff/domain/cutoff';
import { useTransactions } from '@/features/transactions/api/transactions';
import { useI18n } from '@/i18n';
import { invalidateMoney } from '@/lib/query-client';

import { useMonthlyScore } from '../api/scores';
import { ScoreCard } from '../components/score-card';
import { buildReport } from '../domain/report';

/** The running budget period: savings rate, cash flow and where the money went. */
export function ReportsScreen() {
  const { t, formatCurrency, formatDate } = useI18n();
  const client = useQueryClient();
  const transactions = useTransactions();
  const cutoffQuery = useCutoff();
  const [refreshing, setRefreshing] = useState(false);
  const score = useMonthlyScore();
  // As elsewhere, calendar months apply when the cut-off cannot be read.
  const cutoff = cutoffQuery.data ?? DEFAULT_CUTOFF;
  const period = periodOf(todayLocal(), cutoff);
  const start = periodStart(period, cutoff);
  const end = periodEnd(period, cutoff);
  const report = buildReport(transactions.data ?? [], start, end);
  const withYear = (date: string) => `${formatDate(date)} ${date.slice(0, 4)}`;

  const refresh = async () => {
    setRefreshing(true);
    await Promise.all([invalidateMoney(client), score.reload()]);
    setRefreshing(false);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <PageHeader title={t('reports.title')} />
      <ScoreCard state={score} />
      <Text className="text-muted-foreground text-sm">
        {`${withYear(start)} – ${withYear(end)}`}
      </Text>
      {!transactions.data || cutoffQuery.isPending ? (
        <LoadState failed={transactions.isError} />
      ) : (
        <>
          {transactions.isError && <ErrorText>{t('common.loadFailed')}</ErrorText>}
          <View className="bg-primary gap-3 rounded-3xl p-5">
            <Text className="text-primary-foreground text-xs">{t('reports.savingsRate')}</Text>
            <Text className="text-primary-foreground text-3xl font-bold">
              {report.savingsRate}%
            </Text>
            <Progress
              value={report.savingsRate}
              className="bg-primary-foreground/20 h-2"
              indicatorClassName="bg-primary-foreground"
            />
            <Text className="text-primary-foreground text-xs">
              {report.income > 0 ? t('reports.savingsHint') : t('reports.noIncome')}
            </Text>
          </View>

          <DetailRows
            rows={[
              [t('reports.inflow'), `+${formatCurrency(report.income)}`],
              [t('reports.outflow'), `-${formatCurrency(report.expense)}`],
              [t('reports.netSavings'), formatCurrency(report.netSavings)],
            ]}
          />

          <Text className="text-xl font-semibold">{t('reports.breakdown')}</Text>
          {report.categories.length === 0 ? (
            <Text className="text-muted-foreground py-6 text-center text-sm">
              {t('reports.noExpense')}
            </Text>
          ) : (
            <View className="bg-card border-border gap-4 rounded-3xl border p-5">
              {report.categories.map((category) => (
                <View key={category.name} className="gap-2">
                  <View className="flex-row justify-between gap-3">
                    <Text className="flex-1 text-sm font-medium">{category.name}</Text>
                    <Text className="text-muted-foreground text-xs">
                      {`${formatCurrency(category.amount)} (${category.percentage}%)`}
                    </Text>
                  </View>
                  <Progress value={category.percentage} />
                </View>
              ))}
            </View>
          )}
        </>
      )}
    </Screen>
  );
}
