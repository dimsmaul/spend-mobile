import { useState } from 'react';
import { View } from 'react-native';

import { AmountInput } from '@/components/amount-input';
import { Chips } from '@/components/chips';
import { DateField } from '@/components/date-field';
import { ErrorText, Field } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { STANDARD_CATEGORIES, useCategories } from '@/features/categories/api/categories';
import { startingCategory } from '@/features/categories/domain/categories';
import { todayLocal } from '@/features/cutoff/domain/cutoff';
import { useI18n } from '@/i18n';
import { parseAmount } from '@/lib/amount';
import { useSingleFlight } from '@/lib/use-single-flight';
import type { Interval, RecurringRule, Wallet } from '@/types';

import type { RuleInput } from '../api/recurring';

const INTERVALS: Interval[] = ['MONTHLY', 'WEEKLY', 'YEARLY'];

/** One form for creating and editing. `onSave` throws when saving fails. */
export function RuleForm({
  rule,
  wallets,
  submitLabel,
  onSave,
}: {
  rule?: RecurringRule;
  wallets: Wallet[];
  submitLabel: string;
  onSave: (input: RuleInput) => Promise<void>;
}) {
  const { t, errorText } = useI18n();
  const run = useSingleFlight();
  const categories = useCategories();
  const [type, setType] = useState<RuleInput['type']>(rule?.type === 'INCOME' ? 'INCOME' : 'EXPENSE');
  const [name, setName] = useState(rule?.name ?? '');
  const [amount, setAmount] = useState(rule ? String(Math.round(rule.amount)) : '');
  const [picked, setCategory] = useState(rule?.category ?? 'Tagihan');
  const [interval, setInterval] = useState<Interval>(rule?.interval ?? 'MONTHLY');
  // A rule whose wallet is gone has to be given a new one.
  const [walletId, setWalletId] = useState(() => {
    if (!rule) return wallets[0]?.id ?? '';
    return wallets.some((w) => w.id === rule.wallet_id) ? (rule.wallet_id ?? '') : '';
  });
  const [nextDate, setNextDate] = useState(() => rule?.next_due_date ?? todayLocal());
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const stored = categories.data?.map((c) => c.name) ?? [];
  const names = stored.length > 0 ? stored : STANDARD_CATEGORIES;
  const category = rule ? picked : startingCategory(picked, stored);
  const categoryNames = names.includes(category) ? names : [category, ...names];

  const submit = () =>
    run(async () => {
      setError(null);
      if (!name.trim()) return setError(t('recurring.errors.nameRequired'));
      if (!(parseAmount(amount) > 0)) return setError(t('recurring.errors.invalidAmount'));
      if (!walletId) {
        return setError(
          t(wallets.length ? 'recurring.errors.walletRequired' : 'recurring.errors.noWallet'),
        );
      }
      setBusy(true);
      try {
        await onSave({
          type,
          name: name.trim(),
          amount: parseAmount(amount),
          category,
          interval,
          wallet_id: walletId,
          next_due_date: nextDate,
        });
      } catch (err) {
        setError(errorText(err));
      } finally {
        setBusy(false);
      }
    });

  return (
    <View className="gap-4">
      <Chips<RuleInput['type']>
        options={[
          { value: 'EXPENSE', label: t('common.expense') },
          { value: 'INCOME', label: t('common.income') },
        ]}
        value={type}
        onChange={setType}
      />
      <Field label={t('recurring.name')}>
        <Input
          accessibilityLabel={t('recurring.name')}
          placeholder={t('recurring.namePlaceholder')}
          value={name}
          onChangeText={setName}
        />
      </Field>
      <Field label={t('recurring.amount')}>
        <AmountInput
          accessibilityLabel={t('recurring.amount')}
          placeholder="150000"
          value={amount}
          onChange={setAmount}
        />
      </Field>
      <Field label={t('common.category')}>
        <Chips
          options={categoryNames.map((value) => ({ value, label: value }))}
          value={category}
          onChange={setCategory}
        />
      </Field>
      <Field label={t('recurring.interval')}>
        <Chips<Interval>
          options={INTERVALS.map((value) => ({ value, label: t(`recurring.intervals.${value}`) }))}
          value={interval}
          onChange={setInterval}
        />
      </Field>
      <Field label={t('recurring.sourceWallet')}>
        <Chips
          options={wallets.map((w) => ({ value: w.id, label: w.name }))}
          value={walletId}
          onChange={setWalletId}
        />
      </Field>
      <Field label={t('recurring.nextDate')} hint={t('recurring.nextDateHint')}>
        <DateField label={t('recurring.nextDate')} value={nextDate} onChange={setNextDate} />
      </Field>
      <ErrorText>{error}</ErrorText>
      <Button size="lg" disabled={busy} onPress={submit}>
        <Text>{submitLabel}</Text>
      </Button>
    </View>
  );
}
