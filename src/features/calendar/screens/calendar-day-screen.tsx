import { router } from 'expo-router';

import { DetailRows } from '@/components/detail-rows';
import { LoadState } from '@/components/load-state';
import { PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { useTransactions } from '@/features/transactions/api/transactions';
import { TransactionItem } from '@/features/transactions/components/transaction-item';
import { useI18n } from '@/i18n';

import { dailyTotals } from '../domain/calendar';

/** Everything on one day. */
export function CalendarDayScreen({ date }: { date: string }) {
  const { t, formatCurrency, formatLongDate } = useI18n();
  const transactions = useTransactions();
  const list = (transactions.data ?? []).filter((tx) => tx.date === date);
  const total = dailyTotals(list).get(date) ?? { expense: 0, income: 0 };

  return (
    <Screen sheet>
      <PageHeader sheet title={formatLongDate(date)} />
      {!transactions.data ? (
        <LoadState failed={transactions.isError} />
      ) : (
        <>
          <DetailRows
            rows={[
              [t('common.expense'), formatCurrency(total.expense)],
              [t('common.income'), formatCurrency(total.income)],
            ]}
          />
          {list.length === 0 && (
            <Text className="text-muted-foreground py-6 text-center text-sm">
              {t('calendar.noTransactions')}
            </Text>
          )}
          {list.map((tx) => (
            <TransactionItem
              key={tx.id}
              transaction={tx}
              onPress={() => router.push(`/transaction/${tx.id}`)}
            />
          ))}
        </>
      )}
    </Screen>
  );
}
