import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';

import { useCreateWallet, useUpdateWallet, useWallets } from '../api/wallets';
import { WalletForm } from '../components/wallet-form';

export function NewWalletScreen() {
  const { t } = useI18n();
  const create = useCreateWallet();

  return (
    <Screen>
      <PageHeader title={t('wallets.addTitle')} />
      <WalletForm
        submitLabel={t('wallets.addSubmit')}
        onSave={async (input) => {
          await create.mutateAsync(input);
          goBack();
        }}
      />
    </Screen>
  );
}

export function EditWalletScreen({ id }: { id: string }) {
  const { t } = useI18n();
  const wallets = useWallets();
  const update = useUpdateWallet();
  const wallet = wallets.data?.find((w) => w.id === id);

  return (
    <Screen>
      <PageHeader title={t('wallets.editTitle')} />
      {!wallets.data ? (
        <LoadState failed={wallets.isError} />
      ) : !wallet ? (
        <Text className="text-muted-foreground">{t('wallets.detail.notFound')}</Text>
      ) : (
        <WalletForm
          wallet={wallet}
          submitLabel={t('common.save')}
          onSave={async ({ balance, ...input }, balanceChanged) => {
            await update.mutateAsync({
              id,
              input: balanceChanged ? { ...input, balance } : input,
            });
            goBack();
          }}
        />
      )}
    </Screen>
  );
}
