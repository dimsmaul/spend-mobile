import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { DetailRows } from '@/components/detail-rows';
import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useGoals } from '@/features/goals/api/goals';
import { useWallets } from '@/features/wallets/api/wallets';
import { useI18n } from '@/i18n';
import { confirm } from '@/lib/confirm';
import { useSingleFlight } from '@/lib/use-single-flight';
import { cn } from '@/lib/utils';
import type { Transaction, Wallet } from '@/types';

import { useDeleteTransaction, useTransactions, useUpdateTransaction } from '../api/transactions';
import { TransactionForm } from '../components/transaction-form';

const ICONS = { INCOME: ArrowDownLeft, EXPENSE: ArrowUpRight, TRANSFER: ArrowLeftRight };
const TYPE_LABELS = {
  INCOME: 'common.income',
  EXPENSE: 'common.expense',
  TRANSFER: 'common.transfer',
} as const;

function Details({ tx, wallets }: { tx: Transaction; wallets: Wallet[] }) {
  const { t, formatCurrency, formatDate } = useI18n();
  const income = tx.type === 'INCOME';
  const goals = useGoals();
  const goal = goals.data?.find((g) => g.id === tx.goal_id);
  // An archived wallet is not in the list any more; the name joined onto the row still is.
  const walletName = (id: string | null) => wallets.find((w) => w.id === id)?.name ?? '-';
  const rows: [string, string][] = [
    [t('transactions.type'), t(TYPE_LABELS[tx.type])],
    [t('common.description'), tx.description || '-'],
    [t('transactions.txDate'), `${formatDate(tx.date)} ${tx.date.slice(0, 4)}`],
    ...(tx.type === 'TRANSFER'
      ? ([
          [t('wallets.transfer.from'), tx.wallet_name ?? walletName(tx.wallet_id)],
          [t('wallets.transfer.to'), walletName(tx.to_wallet_id)],
          [t('transactions.adminFee'), formatCurrency(tx.admin_fee)],
        ] as [string, string][])
      : ([
          [t('common.category'), tx.category],
          [t('transactions.walletSource'), tx.wallet_name ?? walletName(tx.wallet_id)],
          ...(goal ? [[t('transactions.goalRow'), `${goal.icon || '🎯'} ${goal.name}`]] : []),
        ] as [string, string][])),
  ];

  return (
    <>
      <View className="items-center gap-3 py-2">
        <View className="bg-muted h-14 w-14 items-center justify-center rounded-full">
          <Icon as={ICONS[tx.type] ?? ArrowLeftRight} size={24} />
        </View>
        <Text
          className={cn(
            'text-3xl font-bold',
            tx.type === 'INCOME' && 'text-emerald-600 dark:text-emerald-400',
            tx.type === 'EXPENSE' && 'text-red-600 dark:text-red-400',
          )}
          numberOfLines={1}
          adjustsFontSizeToFit>
          {tx.type === 'TRANSFER' ? '' : income ? '+' : '-'}
          {formatCurrency(tx.amount)}
        </Text>
      </View>

      <DetailRows rows={rows} />
    </>
  );
}

/**
 * What was recorded, with Edit and Delete underneath. Editing swaps the form into the same
 * sheet. A transfer can only be deleted.
 */
export function TransactionScreen({ id }: { id: string }) {
  const { t, errorText } = useI18n();
  const transactions = useTransactions();
  const wallets = useWallets();
  const update = useUpdateTransaction();
  const remove = useDeleteTransaction();
  const run = useSingleFlight();
  const [error, setError] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const tx = transactions.data?.find((item) => item.id === id);
  const isTransfer = tx?.type === 'TRANSFER';

  const onDelete = () =>
    run(async () => {
      const question = isTransfer
        ? t('transactions.transferDeleteConfirm')
        : t('transactions.deleteConfirm');
      if (!(await confirm(question, t('common.delete'), t('common.cancel')))) return;
      setError(null);
      try {
        await remove.mutateAsync(id);
        goBack();
      } catch (err) {
        setError(errorText(err));
      }
    });

  return (
    <Screen sheet>
      <PageHeader
        sheet
        title={
          isTransfer
            ? t('transactions.transferTitle')
            : editing
              ? t('transactions.editTx')
              : t('transactions.detailTitle')
        }
      />
      {!transactions.data || !wallets.data ? (
        <LoadState failed={transactions.isError || wallets.isError} />
      ) : !tx && remove.isPending ? null : !tx ? (
        <Text className="text-muted-foreground">{t('transactions.errNotFound')}</Text>
      ) : editing ? (
        <>
          <TransactionForm
            transaction={tx}
            wallets={wallets.data}
            submitLabel={t('common.save')}
            onSave={async (input) => {
              // Resolves after the lists are refreshed, so the detail shows the new values.
              await update.mutateAsync({ id, input });
              setEditing(false);
            }}
          />
          <Button
            variant="outline"
            size="lg"
            disabled={update.isPending}
            onPress={() => setEditing(false)}>
            <Text>{t('common.cancel')}</Text>
          </Button>
        </>
      ) : (
        <>
          <Details tx={tx} wallets={wallets.data} />
          {isTransfer && (
            <Text className="text-muted-foreground text-sm">{t('transactions.transferNote')}</Text>
          )}
          <ErrorText>{error}</ErrorText>
          <View className="flex-row gap-3">
            {!isTransfer && (
              <Button
                variant="outline"
                className="flex-1"
                disabled={remove.isPending}
                onPress={() => {
                  setError(null);
                  setEditing(true);
                }}>
                <Text>{t('common.edit')}</Text>
              </Button>
            )}
            <Button
              variant="outline"
              className="flex-1"
              disabled={remove.isPending}
              onPress={onDelete}>
              <Text className="text-destructive">{t('common.delete')}</Text>
            </Button>
          </View>
        </>
      )}
    </Screen>
  );
}
