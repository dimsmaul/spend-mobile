import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { useWallets } from '@/features/wallets/api/wallets';
import { useI18n } from '@/i18n';

import { useTransactions, useUpdateTransaction } from '../api/transactions';
import { TransactionForm } from '../components/transaction-form';

export function EditTransactionScreen({ id }: { id: string }) {
  const { t } = useI18n();
  const transactions = useTransactions();
  const wallets = useWallets();
  const update = useUpdateTransaction();
  const tx = transactions.data?.find((item) => item.id === id);

  return (
    <Screen>
      <PageHeader title={t('transactions.editTx')} />
      {!transactions.data || !wallets.data ? (
        <LoadState failed={transactions.isError || wallets.isError} />
      ) : !tx ? (
        <Text className="text-muted-foreground">{t('transactions.errNotFound')}</Text>
      ) : tx.type === 'TRANSFER' ? (
        <Text className="text-muted-foreground">{t('transactions.errTransferEdit')}</Text>
      ) : (
        <TransactionForm
          transaction={tx}
          wallets={wallets.data}
          submitLabel={t('common.save')}
          onSave={async (input) => {
            await update.mutateAsync({ id, input });
            goBack();
          }}
        />
      )}
    </Screen>
  );
}
