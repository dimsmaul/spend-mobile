import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { ErrorText, Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useDeleteCategory, useRenameCategory } from '@/features/budgets/api/budgets';
import { useI18n } from '@/i18n';
import { confirm } from '@/lib/confirm';
import { useSingleFlight } from '@/lib/use-single-flight';

import { useCategories, type Category } from '../api/categories';

function Detail({ category }: { category: Category }) {
  const { t, errorText } = useI18n();
  const rename = useRenameCategory();
  const remove = useDeleteCategory();
  const run = useSingleFlight();
  const [name, setName] = useState(category.name);
  const [error, setError] = useState<string | null>(null);
  const busy = rename.isPending || remove.isPending;

  const attempt = (action: () => Promise<void>) =>
    run(async () => {
      setError(null);
      try {
        await action();
        goBack();
      } catch (err) {
        setError(errorText(err));
      }
    });

  const save = () => attempt(() => rename.mutateAsync({ id: category.id, name }));

  const onDelete = async () => {
    const question = t('budget.deleteCategoryConfirm', { name: category.name });
    if (!(await confirm(question, t('common.delete'), t('common.cancel')))) return;
    attempt(() => remove.mutateAsync(category.id));
  };

  return (
    <>
      <Field label={t('categories.name')} hint={t('categories.renameHint')}>
        <Input accessibilityLabel={t('categories.name')} value={name} onChangeText={setName} />
      </Field>
      <ErrorText>{error}</ErrorText>
      <Button size="lg" disabled={busy || name.trim() === category.name} onPress={save}>
        <Text>{t('categories.save')}</Text>
      </Button>
      <Button variant="destructive" size="lg" disabled={busy} onPress={onDelete}>
        <Text>{t('common.delete')}</Text>
      </Button>
    </>
  );
}

export function CategoryDetailScreen() {
  const { t } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const categories = useCategories();
  const category = categories.data?.find((c) => c.id === id);

  return (
    <Screen sheet>
      <PageHeader sheet title={t('categories.detailTitle')} />
      {!categories.data ? (
        <LoadState failed={categories.isError} />
      ) : category ? (
        <Detail key={category.id} category={category} />
      ) : (
        <Text className="text-muted-foreground">{t('categories.errors.notFound')}</Text>
      )}
    </Screen>
  );
}
