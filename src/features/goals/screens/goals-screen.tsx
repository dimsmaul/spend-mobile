import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { Plus } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { invalidateMoney } from '@/lib/query-client';

import { useGoals } from '../api/goals';
import { GoalCard } from '../components/goal-card';
import { goalProgress } from '../domain/goals';

export function GoalsScreen() {
  const { t, formatCurrency } = useI18n();
  const client = useQueryClient();
  const goals = useGoals();
  const [refreshing, setRefreshing] = useState(false);
  const list = goals.data ?? [];
  const target = list.reduce((sum, g) => sum + g.target_amount, 0);
  const saved = list.reduce((sum, g) => sum + g.current_amount, 0);

  const refresh = async () => {
    setRefreshing(true);
    await invalidateMoney(client);
    setRefreshing(false);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <PageHeader title={t('goals.title')} />
      {!goals.data ? (
        <LoadState failed={goals.isError} />
      ) : (
        <>
          {goals.isError && <ErrorText>{t('goals.errors.loadFailed')}</ErrorText>}
          <View className="bg-primary gap-3 rounded-3xl p-5">
            <Text className="text-primary-foreground text-xs">{t('goals.summaryTitle')}</Text>
            <Text className="text-primary-foreground text-3xl font-bold">
              {formatCurrency(saved)}
            </Text>
            <Text className="text-primary-foreground text-sm">
              {t('goals.summaryLine', {
                target: formatCurrency(target),
                pct: String(goalProgress(saved, target)),
              })}
            </Text>
            <Progress
              value={goalProgress(saved, target)}
              className="bg-primary-foreground/20 h-2"
              indicatorClassName="bg-primary-foreground"
            />
          </View>
          <Button onPress={() => router.push('/goal-new')}>
            <Icon as={Plus} size={18} className="text-primary-foreground" />
            <Text>{t('goals.create')}</Text>
          </Button>
          {list.length === 0 && (
            <Text className="text-muted-foreground py-6 text-center text-sm">
              {t('goals.empty')}
            </Text>
          )}
          {list.map((goal) => (
            <GoalCard key={goal.id} goal={goal} onPress={() => router.push(`/goal/${goal.id}`)} />
          ))}
        </>
      )}
    </Screen>
  );
}
