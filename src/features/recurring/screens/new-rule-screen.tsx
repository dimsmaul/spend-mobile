import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { useWallets } from '@/features/wallets/api/wallets';
import { useI18n } from '@/i18n';

import { useCreateRule } from '../api/recurring';
import { RuleForm } from '../components/rule-form';

export function NewRuleScreen() {
  const { t } = useI18n();
  const wallets = useWallets();
  const create = useCreateRule();

  return (
    <Screen>
      <PageHeader title={t('recurring.createTitle')} />
      {wallets.data ? (
        <RuleForm
          wallets={wallets.data}
          submitLabel={t('recurring.save')}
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
