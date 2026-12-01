import { router } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useCutoff } from '@/features/cutoff/api/cutoff';
import {
  addMonths,
  DEFAULT_CUTOFF,
  periodEnd,
  periodOf,
  periodStart,
  todayLocal,
  type CutoffConfig,
} from '@/features/cutoff/domain/cutoff';
import { useI18n } from '@/i18n';

import { useBudgets } from '../api/budgets';
import { BudgetCard } from '../components/budget-card';
import { BudgetOverview } from '../components/budget-overview';

function History({ cutoff }: { cutoff: CutoffConfig }) {
  const { t, formatDate, formatMonth } = useI18n();
  const [monthsBack, setMonthsBack] = useState(0);
  const period = addMonths(periodOf(todayLocal(), cutoff), -monthsBack);
  const budgets = useBudgets(period);
  const withYear = (date: string) => `${formatDate(date)} ${date.slice(0, 4)}`;

  return (
    <>
      <View className="flex-row items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          accessibilityLabel={t('cutoff.previousMonth')}
          onPress={() => setMonthsBack(monthsBack + 1)}>
          <Icon as={ChevronLeft} size={20} />
        </Button>
        <View className="flex-1 items-center">
          <Text className="text-lg font-semibold">{formatMonth(period)}</Text>
          <Text className="text-muted-foreground text-xs">
            {withYear(periodStart(period, cutoff))} – {withYear(periodEnd(period, cutoff))}
          </Text>
        </View>
        {/* Nothing newer than the running period. */}
        <Button
          variant="outline"
          size="icon"
          accessibilityLabel={t('cutoff.nextMonth')}
          disabled={monthsBack === 0}
          onPress={() => setMonthsBack(monthsBack - 1)}>
          <Icon as={ChevronRight} size={20} />
        </Button>
      </View>

      {!budgets.data ? (
        <LoadState failed={budgets.isError} />
      ) : (
        <>
          {budgets.isError && <ErrorText>{t('common.loadFailed')}</ErrorText>}
          {budgets.data.length === 0 ? (
            <Text className="text-muted-foreground py-10 text-center text-sm">
              {t('budget.historyEmpty')}
            </Text>
          ) : (
            <>
              <BudgetOverview
                title={t('budget.summary')}
                period={period}
                budgets={budgets.data}
              />
              {budgets.data.map((budget) => (
                <BudgetCard
                  key={budget.id}
                  budget={budget}
                  onPress={() => router.push(`/budget/${budget.id}`)}
                />
              ))}
            </>
          )}
        </>
      )}
    </>
  );
}

/** Month by month: which budgets there were, their limits and what was spent. */
export function BudgetHistoryScreen() {
  const { t } = useI18n();
  const cutoff = useCutoff();

  return (
    <Screen sheet>
      <PageHeader sheet title={t('budget.summaryTitle')} />
      {cutoff.isPending ? (
        <LoadState failed={false} />
      ) : (
        // As elsewhere, calendar months apply when the cut-off cannot be read.
        <History cutoff={cutoff.data ?? DEFAULT_CUTOFF} />
      )}
    </Screen>
  );
}
