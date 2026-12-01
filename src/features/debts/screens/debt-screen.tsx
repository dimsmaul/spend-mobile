import { useState } from 'react';
import { View } from 'react-native';

import { DetailRows } from '@/components/detail-rows';
import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useWallets } from '@/features/wallets/api/wallets';
import { useI18n } from '@/i18n';
import { confirm } from '@/lib/confirm';
import { useSingleFlight } from '@/lib/use-single-flight';
import type { Debt, Wallet } from '@/types';

import { useDebts, useDeleteDebt, usePayDebt, useUpdateDebt } from '../api/debts';
import { DebtCard } from '../components/debt-card';
import { EditDebtForm, PaymentForm } from '../components/debt-forms';

type Mode = 'view' | 'edit' | 'pay';

/** Detail, edit and payment all happen inside the same sheet. */
export function DebtScreen({ id }: { id: string }) {
  const { t, formatCurrency, errorText } = useI18n();
  const debts = useDebts();
  const wallets = useWallets();
  const update = useUpdateDebt();
  const pay = usePayDebt();
  const remove = useDeleteDebt();
  const run = useSingleFlight();
  const [mode, setMode] = useState<Mode>('view');
  const [error, setError] = useState<string | null>(null);
  const debt = debts.data?.find((d) => d.id === id);

  const open = (next: Mode) => {
    setError(null);
    setMode(next);
  };

  /** Asks first, then runs a change that moves money or removes the record. */
  const ask = (
    question: string,
    ok: string,
    action: () => Promise<unknown>,
    destructive = true,
  ) =>
    run(async () => {
      if (!(await confirm(question, ok, t('common.cancel'), { destructive }))) return;
      setError(null);
      try {
        await action();
      } catch (err) {
        setError(errorText(err));
      }
    });

  // Pays everything left from the debt's own wallet, or the first one.
  const settle = (target: Debt, list: Wallet[]) => {
    const wallet = list.find((w) => w.id === target.wallet_id) ?? list[0];
    if (!wallet) return setError(t('debts.errors.walletRequired'));
    return ask(
      t('debts.settleConfirm', {
        amount: formatCurrency(target.remaining_amount),
        wallet: wallet.name,
      }),
      t('debts.settle'),
      () =>
        pay.mutateAsync({
          debtId: id,
          amount: target.remaining_amount,
          walletId: wallet.id,
          note: null,
        }),
      false,
    );
  };

  const title =
    mode === 'edit'
      ? t('debts.editTitle')
      : mode === 'pay'
        ? t('debts.payTitle')
        : t('debts.detailTitle');

  return (
    <Screen sheet>
      <PageHeader sheet title={title} />
      {!debts.data || !wallets.data ? (
        <LoadState failed={debts.isError || wallets.isError} />
      ) : !debt && remove.isPending ? null : !debt ? (
        <Text className="text-muted-foreground">{t('debts.errors.notFound')}</Text>
      ) : mode !== 'view' ? (
        <>
          {mode === 'edit' ? (
            <EditDebtForm
              debt={debt}
              onSave={async (details) => {
                await update.mutateAsync({ id, details });
                open('view');
              }}
            />
          ) : (
            <PaymentForm
              debt={debt}
              wallets={wallets.data}
              onSave={async (input) => {
                await pay.mutateAsync(input);
                open('view');
              }}
            />
          )}
          <Button variant="outline" size="lg" onPress={() => open('view')}>
            <Text>{t('common.cancel')}</Text>
          </Button>
        </>
      ) : (
        <>
          <DebtCard debt={debt} />
          <DetailRows
            rows={[
              [t('debts.wallet'), debt.wallet_name ?? '-'],
              [t('debts.notes'), debt.notes ?? '-'],
            ]}
          />
          <ErrorText>{error}</ErrorText>
          {debt.remaining_amount > 0 && (
            <View className="flex-row gap-3">
              <Button className="flex-1" onPress={() => open('pay')}>
                <Text>{t('debts.pay')}</Text>
              </Button>
              <Button
                variant="outline"
                className="flex-1"
                disabled={pay.isPending}
                onPress={() => settle(debt, wallets.data)}>
                <Text>{t('debts.settle')}</Text>
              </Button>
            </View>
          )}
          <View className="flex-row gap-3">
            <Button variant="outline" className="flex-1" onPress={() => open('edit')}>
              <Text>{t('common.edit')}</Text>
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              disabled={remove.isPending}
              onPress={() =>
                ask(
                  t('debts.deleteConfirm', { name: debt.person_name }),
                  t('common.delete'),
                  async () => {
                    await remove.mutateAsync(id);
                    goBack();
                  },
                )
              }>
              <Text className="text-destructive">{t('common.delete')}</Text>
            </Button>
          </View>
        </>
      )}
    </Screen>
  );
}
