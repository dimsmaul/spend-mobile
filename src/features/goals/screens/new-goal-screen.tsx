import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { useWallets } from '@/features/wallets/api/wallets';
import { useI18n } from '@/i18n';

import { useCreateGoal } from '../api/goals';
import { GoalForm } from '../components/goal-form';

export function NewGoalScreen() {
  const { t } = useI18n();
  const wallets = useWallets();
  const create = useCreateGoal();

  return (
    <Screen>
      <PageHeader title={t('goals.createTitle')} />
      {wallets.data ? (
        <GoalForm
          wallets={wallets.data}
          submitLabel={t('goals.save')}
          onSave={async (input, saved) => {
            await create.mutateAsync({ ...input, current_amount: saved });
            goBack();
          }}
        />
      ) : (
        <LoadState failed={wallets.isError} />
      )}
    </Screen>
  );
}
