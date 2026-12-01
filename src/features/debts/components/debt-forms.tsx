import { useState } from 'react';
import { View } from 'react-native';

import { AmountInput } from '@/components/amount-input';
import { Chips } from '@/components/chips';
import { DateField } from '@/components/date-field';
import { ErrorText, Field } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { todayLocal } from '@/features/cutoff/domain/cutoff';
import { useI18n } from '@/i18n';
import { parseAmount } from '@/lib/amount';
import { useSingleFlight } from '@/lib/use-single-flight';
import type { Debt, DebtType, Wallet } from '@/types';

import type { DebtDetails, DebtInput, PaymentInput } from '../api/debts';

/** Runs a save once at a time and shows what went wrong. */
function useSave() {
  const { errorText } = useI18n();
  const run = useSingleFlight();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const save = (problem: string | null, action: () => Promise<void>) =>
    run(async () => {
      setError(problem);
      if (problem) return;
      setBusy(true);
      try {
        await action();
      } catch (err) {
        setError(errorText(err));
      } finally {
        setBusy(false);
      }
    });
  return { busy, error, save };
}

const walletOptions = (wallets: Wallet[]) => wallets.map((w) => ({ value: w.id, label: w.name }));

export function NewDebtForm({
  wallets,
  onSave,
}: {
  wallets: Wallet[];
  onSave: (input: DebtInput) => Promise<void>;
}) {
  const { t } = useI18n();
  const { busy, error, save } = useSave();
  const [type, setType] = useState<DebtType>('RECEIVABLE');
  const [person, setPerson] = useState('');
  const [amount, setAmount] = useState('');
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? '');
  const [dueDate, setDueDate] = useState(todayLocal);
  const [notes, setNotes] = useState('');

  const submit = () =>
    save(
      !person.trim()
        ? t('debts.errors.nameRequired')
        : !(parseAmount(amount) > 0)
          ? t('debts.errors.invalidAmount')
          : !walletId
            ? t('debts.errors.noWallet')
            : null,
      () =>
        onSave({
          type,
          person_name: person.trim(),
          amount: parseAmount(amount),
          wallet_id: walletId,
          due_date: dueDate,
          notes: notes.trim() || null,
        }),
    );

  return (
    <View className="gap-4">
      <Chips<DebtType>
        options={[
          { value: 'RECEIVABLE', label: t('debts.receivable') },
          { value: 'PAYABLE', label: t('debts.payable') },
        ]}
        value={type}
        onChange={setType}
      />
      <Text className="text-muted-foreground text-xs">
        {type === 'RECEIVABLE' ? t('debts.receivableHint') : t('debts.payableHint')}
      </Text>
      <Field label={t('debts.person')}>
        <Input
          accessibilityLabel={t('debts.person')}
          placeholder={t('debts.personPlaceholder')}
          value={person}
          onChangeText={setPerson}
        />
      </Field>
      <Field label={t('debts.totalAmount')}>
        <AmountInput
          accessibilityLabel={t('debts.totalAmount')}
          placeholder="1000000"
          value={amount}
          onChange={setAmount}
        />
      </Field>
      <Field label={t('debts.wallet')}>
        <Chips options={walletOptions(wallets)} value={walletId} onChange={setWalletId} />
      </Field>
      <Field label={t('debts.dueDate')}>
        <DateField label={t('debts.dueDate')} value={dueDate} onChange={setDueDate} />
      </Field>
      <Field label={t('debts.notes')}>
        <Input accessibilityLabel={t('debts.notes')} value={notes} onChangeText={setNotes} />
      </Field>
      <ErrorText>{error}</ErrorText>
      <Button size="lg" disabled={busy} onPress={submit}>
        <Text>{t('debts.save')}</Text>
      </Button>
    </View>
  );
}

/** Only the descriptive fields: amounts change through payments. */
export function EditDebtForm({
  debt,
  onSave,
}: {
  debt: Debt;
  onSave: (details: DebtDetails) => Promise<void>;
}) {
  const { t } = useI18n();
  const { busy, error, save } = useSave();
  const [person, setPerson] = useState(debt.person_name);
  const [dueDate, setDueDate] = useState(debt.due_date);
  const [notes, setNotes] = useState(debt.notes ?? '');

  const submit = () =>
    save(person.trim() ? null : t('debts.errors.nameRequired'), () =>
      onSave({ person_name: person.trim(), due_date: dueDate, notes: notes.trim() || null }),
    );

  return (
    <View className="gap-4">
      <Field label={t('debts.person')}>
        <Input accessibilityLabel={t('debts.person')} value={person} onChangeText={setPerson} />
      </Field>
      <Field label={t('debts.dueDate')}>
        <DateField label={t('debts.dueDate')} value={dueDate} onChange={setDueDate} />
      </Field>
      <Field label={t('debts.notes')}>
        <Input accessibilityLabel={t('debts.notes')} value={notes} onChangeText={setNotes} />
      </Field>
      <ErrorText>{error}</ErrorText>
      <Button size="lg" disabled={busy} onPress={submit}>
        <Text>{t('common.save')}</Text>
      </Button>
    </View>
  );
}

export function PaymentForm({
  debt,
  wallets,
  onSave,
}: {
  debt: Debt;
  wallets: Wallet[];
  onSave: (input: PaymentInput) => Promise<void>;
}) {
  const { t, formatCurrency } = useI18n();
  const { busy, error, save } = useSave();
  const [amount, setAmount] = useState('');
  const [walletId, setWalletId] = useState(debt.wallet_id ?? wallets[0]?.id ?? '');
  const [note, setNote] = useState('');

  const submit = () => {
    const value = parseAmount(amount);
    return save(
      !(value > 0)
        ? t('debts.errors.invalidAmount')
        : value > debt.remaining_amount
          ? t('debts.errors.exceedsRemaining')
          : !walletId
            ? t('debts.errors.walletRequired')
            : null,
      () => onSave({ debtId: debt.id, amount: value, walletId, note: note.trim() || null }),
    );
  };

  return (
    <View className="gap-4">
      <Text className="text-muted-foreground text-sm">
        {t('debts.payRemaining', { amount: formatCurrency(debt.remaining_amount) })}
      </Text>
      <Field label={t('debts.paymentAmount')}>
        <AmountInput
          accessibilityLabel={t('debts.paymentAmount')}
          placeholder="500000"
          value={amount}
          onChange={setAmount}
        />
      </Field>
      <Field label={t('debts.payWallet')}>
        <Chips options={walletOptions(wallets)} value={walletId} onChange={setWalletId} />
      </Field>
      <Field label={t('debts.paymentNote')}>
        <Input accessibilityLabel={t('debts.paymentNote')} value={note} onChangeText={setNote} />
      </Field>
      <ErrorText>{error}</ErrorText>
      <Button size="lg" disabled={busy} onPress={submit}>
        <Text>{t('debts.confirmPayment')}</Text>
      </Button>
    </View>
  );
}
