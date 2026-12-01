import { useState } from 'react';
import { View } from 'react-native';

import { AmountInput } from '@/components/amount-input';
import { DetailRows } from '@/components/detail-rows';
import { ErrorText, Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useWallets } from '@/features/wallets/api/wallets';
import { useI18n } from '@/i18n';
import { parseAmount } from '@/lib/amount';
import { confirm } from '@/lib/confirm';
import { useSingleFlight } from '@/lib/use-single-flight';

import { useDeleteGoal, useDepositGoal, useGoals, useUpdateGoal } from '../api/goals';
import { GoalCard } from '../components/goal-card';
import { GoalForm } from '../components/goal-form';
import { goalRemaining, isConnected } from '../domain/goals';

type Mode = 'view' | 'edit' | 'deposit';

/** Detail, edit and deposit all happen inside the same sheet. */
export function GoalScreen({ id }: { id: string }) {
  const { t, formatCurrency, errorText } = useI18n();
  const goals = useGoals();
  const wallets = useWallets();
  const update = useUpdateGoal();
  const deposit = useDepositGoal();
  const remove = useDeleteGoal();
  const run = useSingleFlight();
  const [mode, setMode] = useState<Mode>('view');
  const [amount, setAmount] = useState('');
  const [error, setError] = useState<string | null>(null);
  const goal = goals.data?.find((g) => g.id === id);

  const open = (next: Mode) => {
    setError(null);
    setAmount('');
    setMode(next);
  };

  const onDeposit = () =>
    run(async () => {
      setError(null);
      try {
        await deposit.mutateAsync({ id, amount: parseAmount(amount) });
        open('view');
      } catch (err) {
        setError(errorText(err));
      }
    });

  const onDelete = (name: string) =>
    run(async () => {
      const question = t('goals.deleteConfirm', { name });
      if (!(await confirm(question, t('common.delete'), t('common.cancel')))) return;
      setError(null);
      try {
        await remove.mutateAsync(id);
        goBack();
      } catch (err) {
        setError(errorText(err));
      }
    });

  const title =
    mode === 'edit'
      ? t('goals.editTitle')
      : mode === 'deposit'
        ? t('goals.depositTitle', { name: goal?.name ?? '' })
        : t('goals.detailTitle');

  return (
    <Screen sheet>
      <PageHeader sheet title={title} />
      {!goals.data || !wallets.data ? (
        <LoadState failed={goals.isError || wallets.isError} />
      ) : !goal && remove.isPending ? null : !goal ? (
        <Text className="text-muted-foreground">{t('goals.errors.notFound')}</Text>
      ) : mode === 'edit' ? (
        <>
          <GoalForm
            goal={goal}
            wallets={wallets.data}
            submitLabel={t('common.save')}
            onSave={async (input) => {
              await update.mutateAsync({ id, input });
              open('view');
            }}
          />
          <Button variant="outline" size="lg" onPress={() => open('view')}>
            <Text>{t('common.cancel')}</Text>
          </Button>
        </>
      ) : mode === 'deposit' ? (
        <>
          <Text className="text-muted-foreground text-sm">{t('goals.depositNote')}</Text>
          <Field label={t('goals.depositAmount')}>
            <AmountInput
              accessibilityLabel={t('goals.depositAmount')}
              placeholder="500000"
              value={amount}
              onChange={setAmount}
            />
          </Field>
          <ErrorText>{error}</ErrorText>
          <Button size="lg" disabled={deposit.isPending} onPress={onDeposit}>
            <Text>{t('goals.deposit')}</Text>
          </Button>
          <Button variant="outline" size="lg" onPress={() => open('view')}>
            <Text>{t('common.cancel')}</Text>
          </Button>
        </>
      ) : (
        <>
          <GoalCard goal={goal} />
          <DetailRows
            rows={[
              [
                t('goals.remaining'),
                formatCurrency(goalRemaining(goal.current_amount, goal.target_amount)),
              ],
              [
                t('goals.walletsLabel'),
                wallets.data
                  .filter((w) => isConnected(goal, w))
                  .map((w) => w.name)
                  .join(', ') || t('goals.notConnected'),
              ],
            ]}
          />
          <ErrorText>{error}</ErrorText>
          <Button size="lg" onPress={() => open('deposit')}>
            <Text>{t('goals.deposit')}</Text>
          </Button>
          <View className="flex-row gap-3">
            <Button variant="outline" className="flex-1" onPress={() => open('edit')}>
              <Text>{t('common.edit')}</Text>
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              disabled={remove.isPending}
              onPress={() => onDelete(goal.name)}>
              <Text className="text-destructive">{t('common.delete')}</Text>
            </Button>
          </View>
        </>
      )}
    </Screen>
  );
}
