import { router } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';

import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useCategories } from '@/features/categories/api/categories';
import { useCutoff } from '@/features/cutoff/api/cutoff';
import { DEFAULT_CUTOFF, periodOf } from '@/features/cutoff/domain/cutoff';
import { useTransactions } from '@/features/transactions/api/transactions';
import { TransactionItem } from '@/features/transactions/components/transaction-item';
import { useI18n } from '@/i18n';
import { confirm } from '@/lib/confirm';
import { useSingleFlight } from '@/lib/use-single-flight';

import { useBudget, useDeleteBudget } from '../api/budgets';
import { BudgetCard } from '../components/budget-card';

export function BudgetDetailScreen({ id }: { id: string }) {
  const { t, errorText } = useI18n();
  const query = useBudget(id);
  const categories = useCategories();
  const transactions = useTransactions();
  const cutoff = useCutoff();
  const remove = useDeleteBudget();
  const run = useSingleFlight();
  const [error, setError] = useState<string | null>(null);
  const budget = query.data;

  // The expenses that count: this budget's categories, within its period (cut-off aware).
  const covered = new Set(
    categories.data?.filter((c) => budget?.category_ids.includes(c.id)).map((c) => c.name),
  );
  const matching = (transactions.data ?? []).filter(
    (tx) =>
      tx.type === 'EXPENSE' &&
      covered.has(tx.category) &&
      periodOf(tx.date, cutoff.data ?? DEFAULT_CUTOFF) === budget?.period,
  );
  const historyReady = transactions.data && categories.data && !cutoff.isPending;

  const onDelete = () =>
    run(async () => {
      const ok = await confirm(t('budget.confirmDelete'), t('common.delete'), t('common.cancel'));
      if (!ok) return;
      setError(null);
      try {
        await remove.mutateAsync(id);
        goBack();
      } catch (err) {
        setError(errorText(err));
      }
    });

  return (
    <Screen sheet>
      <PageHeader
        sheet
        title={
          budget
            ? t('budget.detailTitle', { category: budget.category })
            : t('budget.editAction')
        }
      />
      {query.isPending || query.isError ? (
        <LoadState failed={query.isError} />
      ) : !budget && remove.isPending ? null : !budget ? (
        <Text className="text-muted-foreground">{t('budget.notFoundDesc')}</Text>
      ) : (
        <>
          <Text className="text-muted-foreground text-sm">
            {t('budget.period', { period: budget.period })}
          </Text>
          <BudgetCard budget={budget} />
          <View className="flex-row gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onPress={() => router.push(`/budget/${id}/edit`)}>
              <Text>{t('budget.editAction')}</Text>
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              disabled={remove.isPending}
              onPress={onDelete}>
              <Text className="text-destructive">{t('budget.deleteAction')}</Text>
            </Button>
          </View>
          <ErrorText>{error}</ErrorText>

          {historyReady ? (
            <>
              <Text className="text-xl font-semibold">
                {t('budget.historyTitle', { count: String(matching.length) })}
              </Text>
              {matching.length === 0 && (
                <Text className="text-muted-foreground py-6 text-center text-sm">
                  {t('budget.noTx')}
                </Text>
              )}
              {matching.map((tx) => (
                <TransactionItem
                  key={tx.id}
                  transaction={tx}
                  onPress={() => router.push(`/transaction/${tx.id}`)}
                />
              ))}
            </>
          ) : (
            <LoadState failed={transactions.isError || categories.isError} />
          )}
        </>
      )}
    </Screen>
  );
}
