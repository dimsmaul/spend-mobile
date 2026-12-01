import { router } from 'expo-router';
import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { DetailRows } from '@/components/detail-rows';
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
import { useTransactions } from '@/features/transactions/api/transactions';
import { useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

import { compactAmount, dailyTotals, rangeGrid, rangeSummary } from '../domain/calendar';

function Calendar({ cutoff }: { cutoff: CutoffConfig }) {
  const { t, locale, formatCurrency, formatMonth, formatWeekday, formatDate } = useI18n();
  const transactions = useTransactions();
  const today = todayLocal();
  // Months away from the period today falls in.
  const [offset, setOffset] = useState(0);
  const period = addMonths(periodOf(today, cutoff), offset);
  const start = periodStart(period, cutoff);
  const end = periodEnd(period, cutoff);
  const totals = dailyTotals(transactions.data ?? []);
  const summary = rangeSummary(transactions.data ?? [], start, end);
  const cells = rangeGrid(start, end);
  const weeks = Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const withYear = (date: string) => `${formatDate(date)} ${date.slice(0, 4)}`;

  return (
    <>
      <View className="flex-row items-center gap-3">
        <Button
          variant="outline"
          size="icon"
          accessibilityLabel={t('cutoff.previousMonth')}
          onPress={() => setOffset(offset - 1)}>
          <Icon as={ChevronLeft} size={20} />
        </Button>
        <View className="flex-1 items-center">
          <Text className="text-lg font-semibold">{formatMonth(period)}</Text>
          <Text className="text-muted-foreground text-xs">
            {withYear(start)} – {withYear(end)}
          </Text>
        </View>
        <Button
          variant="outline"
          size="icon"
          accessibilityLabel={t('cutoff.nextMonth')}
          onPress={() => setOffset(offset + 1)}>
          <Icon as={ChevronRight} size={20} />
        </Button>
        <Button variant="outline" size="sm" onPress={() => setOffset(0)}>
          <Text>{t('calendar.today')}</Text>
        </Button>
      </View>

      {!transactions.data ? (
        <LoadState failed={transactions.isError} />
      ) : (
        <>
          {transactions.isError && <ErrorText>{t('common.loadFailed')}</ErrorText>}
          <View className="bg-card border-border gap-1 rounded-3xl border p-2">
            <View className="flex-row">
              {/* 4 January 2026 is a Sunday. */}
              {[4, 5, 6, 7, 8, 9, 10].map((day) => (
                <Text key={day} className="text-muted-foreground flex-1 text-center text-xs">
                  {formatWeekday(`2026-01-${String(day).padStart(2, '0')}`)}
                </Text>
              ))}
            </View>
            {weeks.map((week) => (
              <View key={week[0].date} className="flex-row">
                {week.map((cell) => {
                  const total = totals.get(cell.date);
                  // A period can span two months, so say where each month begins.
                  const showMonth = cell.date === start || cell.day === 1;
                  return (
                    <Pressable
                      key={cell.date}
                      role="button"
                      accessibilityLabel={`${cell.date}${total?.expense ? ` ${formatCurrency(total.expense)}` : ''}`}
                      onPress={() => router.push(`/calendar-day/${cell.date}`)}
                      className={cn(
                        'active:bg-muted h-16 flex-1 items-center justify-center rounded-2xl',
                        !cell.inPeriod && 'opacity-30',
                      )}>
                      <Text className="text-muted-foreground h-3 text-[9px] leading-3">
                        {showMonth ? formatDate(cell.date).replace(/\d+/g, '').trim() : ''}
                      </Text>
                      <View
                        className={cn(
                          'h-7 w-7 items-center justify-center rounded-full',
                          cell.date === today && 'bg-primary',
                        )}>
                        <Text
                          className={cn(
                            'text-sm font-medium',
                            cell.date === today && 'text-primary-foreground',
                          )}>
                          {cell.day}
                        </Text>
                      </View>
                      <View className="h-3 items-center justify-center">
                        {total?.expense ? (
                          <Text
                            className="text-[10px] font-medium leading-3 text-red-600 dark:text-red-400"
                            numberOfLines={1}>
                            {compactAmount(total.expense, locale)}
                          </Text>
                        ) : total?.income ? (
                          <View className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                        ) : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            ))}
          </View>

          <DetailRows
            rows={[
              [t('calendar.totalSpending'), formatCurrency(summary.spending)],
              [t('calendar.totalIncome'), formatCurrency(summary.income)],
              [t('calendar.activeDays'), String(summary.activeDays)],
              [t('calendar.averageDaily'), formatCurrency(summary.averageDaily)],
            ]}
          />
        </>
      )}
    </>
  );
}

/** Spending per day and the totals of one budget period, following the cut-off setting. */
export function CalendarScreen() {
  const { t } = useI18n();
  const cutoff = useCutoff();

  return (
    <Screen>
      <PageHeader title={t('calendar.title')} />
      {cutoff.isPending ? (
        <LoadState failed={false} />
      ) : (
        // As elsewhere, calendar months apply when the cut-off cannot be read.
        <Calendar cutoff={cutoff.data ?? DEFAULT_CUTOFF} />
      )}
    </Screen>
  );
}
