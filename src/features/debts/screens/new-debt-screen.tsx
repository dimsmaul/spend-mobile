import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { useWallets } from '@/features/wallets/api/wallets';
import { useI18n } from '@/i18n';

import { useCreateDebt } from '../api/debts';
import { NewDebtForm } from '../components/debt-forms';

export function NewDebtScreen() {
  const { t } = useI18n();
  const wallets = useWallets();
  const create = useCreateDebt();

  return (
    <Screen>
      <PageHeader title={t('debts.createTitle')} />
      {wallets.data ? (
        <NewDebtForm
          wallets={wallets.data}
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
