import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useCutoff } from '@/features/cutoff/api/cutoff';
import { DEFAULT_CUTOFF, periodOf, todayLocal } from '@/features/cutoff/domain/cutoff';
import { useI18n } from '@/i18n';
import { invalidateMoney } from '@/lib/query-client';

import { useBudgets } from '../api/budgets';
import { BudgetCard } from '../components/budget-card';
import { BudgetOverview } from '../components/budget-overview';

export function BudgetsScreen() {
  const { t } = useI18n();
  const client = useQueryClient();
  const budgets = useBudgets();
  const cutoff = useCutoff();
  const [refreshing, setRefreshing] = useState(false);
  const list = budgets.data ?? [];
  const period = periodOf(todayLocal(), cutoff.data ?? DEFAULT_CUTOFF);

  const refresh = async () => {
    setRefreshing(true);
    await invalidateMoney(client);
    setRefreshing(false);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <Text className="text-3xl font-bold tracking-tight">{t('nav.budget')}</Text>

      {budgets.data ? (
        <>
          {budgets.isError && <ErrorText>{t('common.loadFailed')}</ErrorText>}
          <BudgetOverview
            title={t('budget.overallSummary')}
            period={period}
            budgets={list}
            onPress={() => router.push('/budget-history')}
          />

          <Button onPress={() => router.push('/budget-new')}>
            <Icon as={Plus} size={18} />
            <Text>{t('budget.newTarget')}</Text>
          </Button>

          {list.length === 0 && (
            <Text className="text-muted-foreground py-6 text-center text-sm">
              {t('budget.empty')}
            </Text>
          )}
          {list.map((budget) => (
            <BudgetCard
              key={budget.id}
              budget={budget}
              onPress={() => router.push(`/budget/${budget.id}`)}
            />
          ))}
        </>
      ) : (
        <LoadState failed={budgets.isError} />
      )}
    </Screen>
  );
}
