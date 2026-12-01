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

import { useDeleteRule, usePauseRule, useRules, useUpdateRule } from '../api/recurring';
import { RuleCard } from '../components/rule-card';
import { RuleForm } from '../components/rule-form';

/** Detail and edit happen inside the same sheet. */
export function RuleScreen({ id }: { id: string }) {
  const { t, formatDate, errorText } = useI18n();
  const rules = useRules();
  const wallets = useWallets();
  const update = useUpdateRule();
  const pause = usePauseRule();
  const remove = useDeleteRule();
  const run = useSingleFlight();
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const rule = rules.data?.find((r) => r.id === id);

  const attempt = (action: () => Promise<void>) =>
    run(async () => {
      setError(null);
      try {
        await action();
      } catch (err) {
        setError(errorText(err));
      }
    });

  const onDelete = (name: string) =>
    attempt(async () => {
      const question = t('recurring.deleteConfirm', { name });
      if (!(await confirm(question, t('common.delete'), t('common.cancel')))) return;
      await remove.mutateAsync(id);
      goBack();
    });

  return (
    <Screen sheet>
      <PageHeader
        sheet
        title={editing ? t('recurring.editTitle') : t('recurring.detailTitle')}
      />
      {!rules.data || !wallets.data ? (
        <LoadState failed={rules.isError || wallets.isError} />
      ) : !rule && remove.isPending ? null : !rule ? (
        <Text className="text-muted-foreground">{t('recurring.errors.notFound')}</Text>
      ) : editing ? (
        <>
          <RuleForm
            rule={rule}
            wallets={wallets.data}
            submitLabel={t('common.save')}
            onSave={async (input) => {
              await update.mutateAsync({ id, input });
              setEditing(false);
            }}
          />
          <Button variant="outline" size="lg" onPress={() => setEditing(false)}>
            <Text>{t('common.cancel')}</Text>
          </Button>
        </>
      ) : (
        <>
          <RuleCard rule={rule} />
          <DetailRows
            rows={[
              [t('transactions.type'), t(rule.type === 'INCOME' ? 'common.income' : 'common.expense')],
              [t('common.category'), rule.category],
              [t('recurring.sourceWallet'), rule.wallet_name ?? '-'],
              [t('recurring.interval'), t(`recurring.intervals.${rule.interval}`)],
              [
                t('recurring.nextDate'),
                `${formatDate(rule.next_due_date)} ${rule.next_due_date.slice(0, 4)}`,
              ],
            ]}
          />
          <ErrorText>{error}</ErrorText>
          <Button
            size="lg"
            disabled={pause.isPending}
            onPress={() =>
              attempt(() => pause.mutateAsync({ id, paused: !rule.is_paused }))
            }>
            <Text>{rule.is_paused ? t('recurring.resume') : t('recurring.pause')}</Text>
          </Button>
          <View className="flex-row gap-3">
            <Button
              variant="outline"
              className="flex-1"
              onPress={() => {
                setError(null);
                setEditing(true);
              }}>
              <Text>{t('common.edit')}</Text>
            </Button>
            <Button
              variant="outline"
              className="flex-1"
              disabled={remove.isPending}
              onPress={() => onDelete(rule.name)}>
              <Text className="text-destructive">{t('common.delete')}</Text>
            </Button>
          </View>
        </>
      )}
    </Screen>
  );
}
