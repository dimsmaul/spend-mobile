import { Check, Plus, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { ErrorText } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useCategories, useCreateCategory } from '@/features/categories/api/categories';
import { isLocked } from '@/features/categories/domain/categories';
import { useI18n } from '@/i18n';
import { confirm } from '@/lib/confirm';
import { useSingleFlight } from '@/lib/use-single-flight';
import { cn } from '@/lib/utils';

import { useDeleteCategory } from '../api/budgets';

/** Pick which categories a budget covers; categories can be added or removed on the spot. */
export function CategoryPicker({
  value,
  onChange,
}: {
  value: string[];
  onChange: (ids: string[]) => void;
}) {
  const { t, errorText } = useI18n();
  const categories = useCategories();
  const create = useCreateCategory();
  const remove = useDeleteCategory();
  const run = useSingleFlight();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const list = categories.data ?? [];

  const attempt = (action: () => Promise<void>) =>
    run(async () => {
      setError(null);
      try {
        await action();
      } catch (err) {
        setError(errorText(err));
      }
    });

  const add = () =>
    attempt(async () => {
      if (!name.trim()) return;
      const created = await create.mutateAsync(name);
      onChange([...value, created.id]);
      setName('');
    });

  const onDelete = (id: string, categoryName: string) =>
    attempt(async () => {
      const question = t('budget.deleteCategoryConfirm', { name: categoryName });
      if (!(await confirm(question, t('common.delete'), t('common.cancel')))) return;
      await remove.mutateAsync(id);
      onChange(value.filter((v) => v !== id));
    });

  return (
    <View className="gap-3">
      <View className="bg-card border-border overflow-hidden rounded-3xl border">
        {categories.data && list.length === 0 && (
          <Text className="text-muted-foreground p-4 text-sm">{t('budget.noCategories')}</Text>
        )}
        {list.map((category) => {
          const checked = value.includes(category.id);
          return (
            <View key={category.id} className="flex-row items-center">
              <Pressable
                role="checkbox"
                aria-checked={checked}
                accessibilityLabel={category.name}
                onPress={() =>
                  onChange(
                    checked ? value.filter((v) => v !== category.id) : [...value, category.id],
                  )
                }
                className="active:bg-muted flex-1 flex-row items-center gap-3 px-4 py-3">
                <View
                  className={cn(
                    'border-input h-6 w-6 items-center justify-center rounded-full border',
                    checked && 'bg-primary border-primary',
                  )}>
                  {checked && <Icon as={Check} size={14} className="text-primary-foreground" />}
                </View>
                <Text>{category.name}</Text>
              </Pressable>
              {!isLocked(category.name) && (
                <Button
                  variant="ghost"
                  size="icon"
                  className="mr-2"
                  disabled={remove.isPending}
                  accessibilityLabel={t('budget.deleteCategoryAria', { name: category.name })}
                  onPress={() => onDelete(category.id, category.name)}>
                  <Icon as={Trash2} size={16} className="text-muted-foreground" />
                </Button>
              )}
            </View>
          );
        })}
      </View>

      <View className="flex-row items-center gap-2">
        <Input
          className="flex-1"
          accessibilityLabel={t('budget.newCategoryPh')}
          placeholder={t('budget.newCategoryPh')}
          value={name}
          onChangeText={setName}
          onSubmitEditing={add}
        />
        <Button
          variant="outline"
          className="h-14 w-14 px-0"
          accessibilityLabel={t('budget.addCategoryAria')}
          disabled={create.isPending || !name.trim()}
          onPress={add}>
          <Icon as={Plus} size={20} />
        </Button>
      </View>
      <ErrorText>{error ?? (categories.isError ? t('common.loadFailed') : null)}</ErrorText>
    </View>
  );
}
