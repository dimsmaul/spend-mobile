import { zodResolver } from '@hookform/resolvers/zod';
import { Calculator } from 'lucide-react-native';
import { useState } from 'react';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';

import { AmountInput } from '@/components/amount-input';
import { CalculatorModal } from '@/components/calculator-modal';
import { Chips } from '@/components/chips';
import { DateField } from '@/components/date-field';
import { ErrorText, Field } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { STANDARD_CATEGORIES, useCategories } from '@/features/categories/api/categories';
import { startingCategory } from '@/features/categories/domain/categories';
import { todayLocal } from '@/features/cutoff/domain/cutoff';
import { useGoals } from '@/features/goals/api/goals';
import { goalsOfWallet } from '@/features/goals/domain/goals';
import { useI18n } from '@/i18n';
import { parseAmount } from '@/lib/amount';
import { useSingleFlight } from '@/lib/use-single-flight';
import type { Transaction, Wallet } from '@/types';

import type { TransactionInput } from '../api/transactions';

/** One form for creating and editing. `onSave` throws when saving fails. */
export function TransactionForm({
  transaction,
  initial,
  wallets,
  submitLabel,
  onSave,
}: {
  transaction?: Transaction;
  /** Starting values for a new transaction, e.g. from a scanned receipt. '' means unknown. */
  initial?: { amount: string; description: string; date: string; category: string };
  wallets: Wallet[];
  submitLabel: string;
  onSave: (input: TransactionInput) => Promise<void>;
}) {
  const { t, errorText } = useI18n();
  const run = useSingleFlight();
  const categories = useCategories();
  const goals = useGoals();
  const [calculatorOpen, setCalculatorOpen] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const schema = z.object({
    type: z.enum(['EXPENSE', 'INCOME']),
    amount: z.string().refine((v) => parseAmount(v) > 0, t('transactions.errAmountInvalid')),
    // As on the web, a description is required only for a new transaction.
    description: transaction ? z.string() : z.string().trim().min(1, t('transactions.errStoreEmpty')),
    date: z.string().min(1, t('transactions.errDate')),
    category: z.string(),
    wallet_id: z.string(),
    goal_id: z.string(),
  });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: transaction?.type === 'INCOME' ? 'INCOME' : 'EXPENSE',
      amount: transaction ? String(Math.round(transaction.amount)) : (initial?.amount ?? ''),
      description: transaction?.description ?? initial?.description ?? '',
      date: transaction?.date ?? initial?.date ?? todayLocal(),
      category: transaction?.category ?? initial?.category ?? 'Kuliner',
      wallet_id: transaction?.wallet_id ?? '',
      goal_id: transaction?.goal_id ?? '',
    },
  });
  const type = useWatch({ control: form.control, name: 'type' });
  const pickedWallet = useWatch({ control: form.control, name: 'wallet_id' });
  const pickedGoal = useWatch({ control: form.control, name: 'goal_id' });
  const picked = useWatch({ control: form.control, name: 'category' });
  const stored = categories.data?.map((c) => c.name) ?? [];
  const names = stored.length > 0 ? stored : STANDARD_CATEGORIES;
  // An existing record keeps its category even when it was deleted since.
  const category = transaction ? picked : startingCategory(picked, stored);
  const categoryNames = names.includes(category) ? names : [category, ...names];
  // A new transaction goes to the first wallet until another one is picked.
  const fallbackWallet = transaction ? '' : (wallets[0]?.id ?? '');
  const noWallet = !transaction && wallets.length === 0;

  // Only the goals connected to the chosen wallet. The link a transaction already has stays
  // available while its wallet is unchanged, so editing something else never drops it.
  const walletId = pickedWallet || fallbackWallet;
  const connected = goalsOfWallet(
    goals.data ?? [],
    wallets.find((w) => w.id === walletId),
  );
  const kept =
    transaction?.goal_id && walletId === transaction.wallet_id
      ? goals.data?.find((g) => g.id === transaction.goal_id)
      : undefined;
  const goalOptions = kept && !connected.includes(kept) ? [...connected, kept] : connected;
  const goalFor = (goalId: string) => {
    if (type !== 'EXPENSE' || !goalId) return null;
    // Without the goal list nothing can be checked, so the choice is left as it is.
    return !goals.data || goalOptions.some((g) => g.id === goalId) ? goalId : null;
  };

  const submit = form.handleSubmit((values) =>
    run(async () => {
      setSaveError(null);
      try {
        await onSave({
          ...values,
          category,
          amount: parseAmount(values.amount),
          wallet_id: values.wallet_id || fallbackWallet,
          goal_id: goalFor(values.goal_id),
        });
      } catch (error) {
        setSaveError(errorText(error));
      }
    }),
  );

  return (
    <View className="gap-4">
      <Controller
        control={form.control}
        name="type"
        render={({ field }) => (
          <Chips
            options={[
              { value: 'EXPENSE', label: t('common.expense') },
              { value: 'INCOME', label: t('common.income') },
            ]}
            value={field.value}
            onChange={field.onChange}
          />
        )}
      />

      <Controller
        control={form.control}
        name="amount"
        render={({ field, fieldState }) => (
          <Field label={t('transactions.amountRp')} error={fieldState.error?.message}>
            <View className="flex-row items-center gap-2">
              <AmountInput
                className="flex-1"
                accessibilityLabel={t('transactions.amountRp')}
                placeholder={t('transactions.amountPlaceholder')}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
              />
              <Button
                variant="outline"
                className="h-14 w-14 px-0"
                accessibilityLabel={t('transactions.openCalculator')}
                onPress={() => setCalculatorOpen(true)}>
                <Icon as={Calculator} size={20} />
              </Button>
            </View>
            {calculatorOpen && (
              <CalculatorModal
                initialValue={parseAmount(field.value)}
                onApply={(result) => field.onChange(String(result))}
                onClose={() => setCalculatorOpen(false)}
              />
            )}
          </Field>
        )}
      />

      <Controller
        control={form.control}
        name="description"
        render={({ field, fieldState }) => (
          <Field label={t('common.description')} error={fieldState.error?.message}>
            <Input
              accessibilityLabel={t('common.description')}
              placeholder={t('transactions.descPlaceholder')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
            />
          </Field>
        )}
      />

      <Controller
        control={form.control}
        name="date"
        render={({ field, fieldState }) => (
          <Field label={t('transactions.txDate')} error={fieldState.error?.message}>
            {field.value ? (
              <DateField
                label={t('transactions.txDate')}
                value={field.value}
                onChange={field.onChange}
              />
            ) : (
              // Unknown date: it is set only when the user asks for it.
              <Button variant="outline" size="lg" onPress={() => field.onChange(todayLocal())}>
                <Text>{t('transactions.pickDate')}</Text>
              </Button>
            )}
          </Field>
        )}
      />

      <Controller
        control={form.control}
        name="category"
        render={({ field }) => (
          <Field label={t('common.category')}>
            <Chips
              options={categoryNames.map((name) => ({ value: name, label: name }))}
              value={category}
              onChange={field.onChange}
            />
          </Field>
        )}
      />

      <Controller
        control={form.control}
        name="wallet_id"
        render={({ field }) => (
          <Field label={t('transactions.walletSource')}>
            <Chips
              options={wallets.map((w) => ({ value: w.id, label: w.name }))}
              value={field.value || fallbackWallet}
              onChange={field.onChange}
            />
          </Field>
        )}
      />

      {type === 'EXPENSE' && goalOptions.length > 0 && (
        <Field
          label={t('transactions.goalAlloc')}
          hint={goalFor(pickedGoal) ? t('transactions.goalHint') : undefined}>
          <Chips
            options={[
              { value: '', label: t('transactions.noGoal') },
              ...goalOptions.map((g) => ({
                value: g.id,
                label: `${g.icon || '🎯'} ${g.name}`,
              })),
            ]}
            value={goalFor(pickedGoal) ?? ''}
            onChange={(value) => form.setValue('goal_id', value)}
          />
        </Field>
      )}
      {goals.isError && <ErrorText>{t('goals.errors.loadFailed')}</ErrorText>}

      {noWallet && <ErrorText>{t('transactions.noWallet')}</ErrorText>}
      <ErrorText>{saveError}</ErrorText>

      <Button
        size="lg"
        disabled={noWallet || goals.isPending || form.formState.isSubmitting}
        onPress={() => submit()}>
        <Text>{submitLabel}</Text>
      </Button>
    </View>
  );
}
