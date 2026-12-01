import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { useCutoff } from '@/features/cutoff/api/cutoff';
import { DEFAULT_CUTOFF, periodOf, todayLocal } from '@/features/cutoff/domain/cutoff';
import { useI18n } from '@/i18n';

import { useBudget, useCreateBudget, useUpdateBudget } from '../api/budgets';
import { BudgetForm } from '../components/budget-form';

export function NewBudgetScreen() {
  const { t } = useI18n();
  const cutoff = useCutoff();
  const create = useCreateBudget();
  // As on the web, calendar months apply when the cut-off cannot be read.
  const period = periodOf(todayLocal(), cutoff.data ?? DEFAULT_CUTOFF);

  return (
    <Screen>
      <PageHeader title={t('budget.createTitle')} />
      {cutoff.isPending ? (
        <LoadState failed={false} />
      ) : (
        <BudgetForm
          submitLabel={t('budget.saveTarget')}
          onSave={async (input) => {
            await create.mutateAsync({ ...input, period });
            goBack();
          }}
        />
      )}
    </Screen>
  );
}

export function EditBudgetScreen({ id }: { id: string }) {
  const { t } = useI18n();
  const budget = useBudget(id);
  const update = useUpdateBudget();

  return (
    <Screen>
      <PageHeader title={t('budget.editTitle')} />
      {budget.data ? (
        <BudgetForm
          budget={budget.data}
          submitLabel={t('common.save')}
          onSave={async (input) => {
            await update.mutateAsync({ id, input });
            goBack();
          }}
        />
      ) : budget.data === null ? (
        <Text className="text-muted-foreground">{t('budget.notFoundDesc')}</Text>
      ) : (
        <LoadState failed={budget.isError} />
      )}
    </Screen>
  );
}
