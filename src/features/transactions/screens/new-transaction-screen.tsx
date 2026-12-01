import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { useWallets } from '@/features/wallets/api/wallets';
import { useI18n } from '@/i18n';

import { useCreateTransaction } from '../api/transactions';
import { TransactionForm } from '../components/transaction-form';

export function NewTransactionScreen() {
  const { t } = useI18n();
  const wallets = useWallets();
  const create = useCreateTransaction();

  return (
    <Screen>
      <PageHeader title={t('transactions.manualTitle')} />
      {wallets.data ? (
        <TransactionForm
          wallets={wallets.data}
          submitLabel={t('transactions.saveTx')}
          onSave={async (input) => {
            await create.mutateAsync(input);
            goBack();
          }}
        />
      ) : (
        <LoadState failed={wallets.isError} />
      )}
    </Screen>
  );
}
