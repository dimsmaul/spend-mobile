import { ChevronLeft, ChevronRight, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Chips } from '@/components/chips';
import { DateField } from '@/components/date-field';
import { ErrorText, Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { useSingleFlight } from '@/lib/use-single-flight';

import { useCutoff, useSaveCutoff } from '../api/cutoff';
import {
  addMonths,
  periodEnd,
  periodOf,
  periodStart,
  todayLocal,
  type CutoffConfig,
} from '../domain/cutoff';

interface SpecialMonth {
  key: number;
  period: string;
  date: string;
}

/** Mounted only once the saved setting is loaded, so saving never overwrites it with defaults. */
function CutoffForm({ saved }: { saved: CutoffConfig }) {
  const { t, formatDate, errorText } = useI18n();
  const save = useSaveCutoff();
  const run = useSingleFlight();
  const [mode, setMode] = useState(saved.mode);
  const [day, setDay] = useState(String(saved.day));
  const [months, setMonths] = useState<SpecialMonth[]>(() =>
    Object.entries(saved.starts)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([period, date], key) => ({ key, period, date })),
  );
  const [message, setMessage] = useState<{ error: boolean; text: string } | null>(null);

  const dayNumber = Number(day);
  const dayValid = Number.isInteger(dayNumber) && dayNumber >= 1 && dayNumber <= 31;
  const duplicate = new Set(months.map((m) => m.period)).size !== months.length;
  const config: CutoffConfig = {
    mode,
    day: dayValid ? dayNumber : 1,
    starts: Object.fromEntries(months.map((m) => [m.period, m.date])),
  };
  const period = periodOf(todayLocal(), config);
  const withYear = (date: string) => `${formatDate(date)} ${date.slice(0, 4)}`;

  const change = (key: number, patch: Partial<SpecialMonth>) => {
    setMessage(null);
    setMonths((current) => current.map((m) => (m.key === key ? { ...m, ...patch } : m)));
  };

  const addMonth = () => {
    setMessage(null);
    setMonths((current) => {
      let next = period;
      while (current.some((m) => m.period === next)) next = addMonths(next, 1);
      const key = Math.max(-1, ...current.map((m) => m.key)) + 1;
      return [...current, { key, period: next, date: periodStart(next, config) }];
    });
  };

  const submit = () =>
    run(async () => {
      setMessage(null);
      if (mode === 'FIXED_DAY' && !dayValid) {
        return setMessage({ error: true, text: t('cutoff.errors.day') });
      }
      if (duplicate) return setMessage({ error: true, text: t('cutoff.errors.duplicate') });
      try {
        await save.mutateAsync(config);
        setMessage({ error: false, text: t('cutoff.saved') });
      } catch (err) {
        setMessage({ error: true, text: errorText(err) });
      }
    });

  return (
    <>
      <Field
        label={t('cutoff.modeLabel')}
        hint={mode === 'FIXED_DAY' ? t('cutoff.modeFixedHint') : t('cutoff.modeWorkdayHint')}>
        <Chips
          options={[
            { value: 'FIXED_DAY', label: t('cutoff.modeFixed') },
            { value: 'LAST_WORKDAY', label: t('cutoff.modeWorkday') },
          ]}
          value={mode}
          onChange={(next) => {
            setMessage(null);
            setMode(next);
          }}
        />
      </Field>

      {mode === 'FIXED_DAY' && (
        <Field label={t('cutoff.dayLabel')} hint={t('cutoff.dayHint')}>
          <Input
            accessibilityLabel={t('cutoff.dayLabel')}
            keyboardType="number-pad"
            maxLength={2}
            value={day}
            onChangeText={(next) => {
              setMessage(null);
              setDay(next);
            }}
          />
        </Field>
      )}

      <Field label={t('cutoff.customTitle')} hint={t('cutoff.customDesc')}>
        {months.map((month) => (
          <View key={month.key} className="bg-card border-border gap-3 rounded-3xl border p-3">
            <View className="flex-row items-center gap-2">
              <Button
                variant="outline"
                size="icon"
                accessibilityLabel={t('cutoff.previousMonth')}
                onPress={() => change(month.key, { period: addMonths(month.period, -1) })}>
                <Icon as={ChevronLeft} size={18} />
              </Button>
              <Text className="flex-1 text-center font-semibold">
                {t('cutoff.customPeriod')} {month.period}
              </Text>
              <Button
                variant="outline"
                size="icon"
                accessibilityLabel={t('cutoff.nextMonth')}
                onPress={() => change(month.key, { period: addMonths(month.period, 1) })}>
                <Icon as={ChevronRight} size={18} />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                accessibilityLabel={t('cutoff.customRemove')}
                onPress={() => {
                  setMessage(null);
                  setMonths((current) => current.filter((m) => m.key !== month.key));
                }}>
                <Icon as={Trash2} size={18} className="text-destructive" />
              </Button>
            </View>
            <DateField
              label={t('cutoff.customStart')}
              value={month.date}
              onChange={(date) => change(month.key, { date })}
            />
          </View>
        ))}
        <Button variant="outline" onPress={addMonth}>
          <Icon as={Plus} size={18} />
          <Text>{t('cutoff.customAdd')}</Text>
        </Button>
      </Field>

      <View className="bg-accent rounded-3xl p-4">
        <Text className="text-accent-foreground text-sm">
          {t('cutoff.preview', {
            period,
            start: withYear(periodStart(period, config)),
            end: withYear(periodEnd(period, config)),
          })}
        </Text>
      </View>

      {message?.error && <ErrorText>{message.text}</ErrorText>}
      {message && !message.error && (
        <Text className="text-sm text-emerald-600 dark:text-emerald-400">{message.text}</Text>
      )}

      <Button size="lg" disabled={save.isPending} onPress={submit}>
        <Text>{t('cutoff.save')}</Text>
      </Button>
    </>
  );
}

export function CutoffScreen() {
  const { t } = useI18n();
  const cutoff = useCutoff();

  return (
    <Screen>
      <PageHeader title={t('cutoff.title')} />
      <Text className="text-muted-foreground text-sm">{t('cutoff.desc')}</Text>
      {cutoff.data ? <CutoffForm saved={cutoff.data} /> : <LoadState failed={cutoff.isError} />}
    </Screen>
  );
}
