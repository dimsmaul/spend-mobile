import { router } from 'expo-router';
import { ChevronRight, Lock, Plus, Tag } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { useSingleFlight } from '@/lib/use-single-flight';

import { useCategories, useCreateCategory } from '../api/categories';
import { isLocked } from '../domain/categories';

export function CategoriesScreen() {
  const { t, errorText } = useI18n();
  const categories = useCategories();
  const create = useCreateCategory();
  const run = useSingleFlight();
  const [name, setName] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await categories.refetch();
    setRefreshing(false);
  };

  const add = () =>
    run(async () => {
      setError(null);
      try {
        await create.mutateAsync(name);
        setName('');
      } catch (err) {
        setError(errorText(err));
      }
    });

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <PageHeader title={t('categories.title')} />
      <View className="flex-row items-center gap-2">
        <Input
          className="flex-1"
          accessibilityLabel={t('categories.newName')}
          placeholder={t('categories.newName')}
          value={name}
          onChangeText={setName}
          returnKeyType="done"
          onSubmitEditing={add}
        />
        <Button
          className="h-14 w-14 px-0"
          disabled={create.isPending}
          accessibilityLabel={t('categories.add')}
          onPress={add}>
          <Icon as={Plus} size={20} className="text-primary-foreground" />
        </Button>
      </View>
      <ErrorText>{error}</ErrorText>

      {!categories.data ? (
        <LoadState failed={categories.isError} />
      ) : (
        categories.data.map((category) => {
          const locked = isLocked(category.name);
          return (
            <Pressable
              key={category.id}
              role="button"
              disabled={locked}
              onPress={() => router.push(`/category/${category.id}`)}
              className="bg-card border-border active:bg-muted flex-row items-center gap-3 rounded-3xl border p-4">
              <View className="bg-muted h-10 w-10 items-center justify-center rounded-full">
                <Icon as={Tag} size={18} />
              </View>
              <Text className="flex-1 font-medium">{category.name}</Text>
              <Icon
                as={locked ? Lock : ChevronRight}
                size={18}
                className="text-muted-foreground"
              />
            </Pressable>
          );
        })
      )}
      <Text className="text-muted-foreground text-xs">{t('categories.lockedNote')}</Text>
    </Screen>
  );
}
