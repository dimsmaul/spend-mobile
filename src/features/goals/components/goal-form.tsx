import { useState } from 'react';
import { View } from 'react-native';

import { AmountInput } from '@/components/amount-input';
import { CheckList } from '@/components/check-list';
import { DateField } from '@/components/date-field';
import { ErrorText, Field } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { todayLocal } from '@/features/cutoff/domain/cutoff';
import { useI18n } from '@/i18n';
import { parseAmount } from '@/lib/amount';
import { useSingleFlight } from '@/lib/use-single-flight';
import type { Goal, Wallet } from '@/types';

import type { GoalInput } from '../api/goals';
import { isConnected } from '../domain/goals';

/** One form for creating and editing. `onSave` throws when saving fails. */
export function GoalForm({
  goal,
  wallets,
  submitLabel,
  onSave,
}: {
  goal?: Goal;
  wallets: Wallet[];
  submitLabel: string;
  /** `saved` is the starting amount, only asked for a new goal. */
  onSave: (input: GoalInput, saved: number) => Promise<void>;
}) {
  const { t, errorText } = useI18n();
  const run = useSingleFlight();
  const [icon, setIcon] = useState(goal ? (goal.icon ?? '') : '🎯');
  const [name, setName] = useState(goal?.name ?? '');
  const [target, setTarget] = useState(goal ? String(Math.round(goal.target_amount)) : '');
  const [saved, setSaved] = useState('');
  const [deadline, setDeadline] = useState(goal?.deadline ?? '');
  // As on the web, a new goal starts connected to the first wallet.
  const [walletIds, setWalletIds] = useState(() =>
    goal
      ? wallets.filter((w) => isConnected(goal, w)).map((w) => w.id)
      : wallets.slice(0, 1).map((w) => w.id),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = () =>
    run(async () => {
      setError(null);
      if (!name.trim()) return setError(t('goals.errors.nameRequired'));
      if (!(parseAmount(target) > 0)) return setError(t('goals.errors.targetRequired'));
      setBusy(true);
      try {
        // The goal's primary wallet stays first while it is still selected.
        const ordered = [...walletIds].sort(
          (a, b) => Number(b === goal?.wallet_id) - Number(a === goal?.wallet_id),
        );
        await onSave(
          {
            name: name.trim(),
            target_amount: parseAmount(target),
            deadline: deadline || null,
            icon: icon.trim() || null,
            wallet_ids: ordered,
          },
          parseAmount(saved),
        );
      } catch (err) {
        setError(errorText(err));
      } finally {
        setBusy(false);
      }
    });

  return (
    <View className="gap-4">
      <Field label={t('goals.emoji')}>
        <Input accessibilityLabel={t('goals.emoji')} value={icon} onChangeText={setIcon} />
      </Field>
      <Field label={t('goals.name')}>
        <Input
          accessibilityLabel={t('goals.name')}
          placeholder={t('goals.namePlaceholder')}
          value={name}
          onChangeText={setName}
        />
      </Field>
      <Field label={t('goals.targetAmount')}>
        <AmountInput
          accessibilityLabel={t('goals.targetAmount')}
          placeholder={t('goals.targetPlaceholder')}
          value={target}
          onChange={setTarget}
        />
      </Field>
      {!goal && (
        <Field label={t('goals.initialSaved')}>
          <AmountInput
            accessibilityLabel={t('goals.initialSaved')}
            placeholder="0"
            value={saved}
            onChange={setSaved}
          />
        </Field>
      )}

      <Field label={t('goals.targetDate')}>
        {deadline ? (
          <View className="gap-2">
            <DateField label={t('goals.targetDate')} value={deadline} onChange={setDeadline} />
            <Button variant="ghost" size="sm" onPress={() => setDeadline('')}>
              <Text>{t('goals.removeDate')}</Text>
            </Button>
          </View>
        ) : (
          <Button variant="outline" size="lg" onPress={() => setDeadline(todayLocal())}>
            <Text>{t('goals.setDate')}</Text>
          </Button>
        )}
      </Field>

      <Field label={t('goals.connectWallets')}>
        <CheckList
          options={wallets.map((w) => ({ value: w.id, label: w.name }))}
          value={walletIds}
          onChange={setWalletIds}
        />
      </Field>

      <ErrorText>{error}</ErrorText>
      <Button size="lg" disabled={busy} onPress={submit}>
        <Text>{submitLabel}</Text>
      </Button>
    </View>
  );
}
