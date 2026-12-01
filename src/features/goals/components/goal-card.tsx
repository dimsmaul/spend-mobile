import { Pressable, View } from 'react-native';

import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import type { Goal } from '@/types';

import { goalProgress } from '../domain/goals';

export function GoalCard({ goal, onPress }: { goal: Goal; onPress?: () => void }) {
  const { t, formatCurrency, formatDate } = useI18n();
  const percentage = goalProgress(goal.current_amount, goal.target_amount);
  const reached = goal.target_amount > 0 && goal.current_amount >= goal.target_amount;

  return (
    <Pressable
      role={onPress ? 'button' : undefined}
      disabled={!onPress}
      onPress={onPress}
      className="bg-card border-border active:bg-muted gap-3 rounded-3xl border p-4">
      <View className="flex-row items-center gap-3">
        <View className="bg-muted h-11 w-11 items-center justify-center rounded-full">
          <Text className="text-xl">{goal.icon || '🎯'}</Text>
        </View>
        <View className="flex-1 gap-0.5">
          <Text className="font-semibold" numberOfLines={1}>
            {goal.name}
          </Text>
          <Text className="text-muted-foreground text-xs">
            {goal.deadline
              ? t('goals.deadlineLine', {
                  date: `${formatDate(goal.deadline)} ${goal.deadline.slice(0, 4)}`,
                })
              : t('goals.noDeadline')}
          </Text>
        </View>
        <View className="bg-muted rounded-full px-3 py-1">
          <Text className="text-xs font-semibold">
            {reached ? t('goals.reached') : `${percentage}%`}
          </Text>
        </View>
      </View>
      <Progress value={percentage} />
      <View className="flex-row justify-between gap-3">
        <Text className="text-muted-foreground flex-1 text-xs">
          {t('goals.savedLine', { amount: formatCurrency(goal.current_amount) })}
        </Text>
        <Text className="text-muted-foreground text-xs">
          {t('goals.targetLine', { amount: formatCurrency(goal.target_amount) })}
        </Text>
      </View>
      {/* A goal can be negative after older records are reversed. */}
      {goal.current_amount < 0 && (
        <Text className="text-destructive text-xs">{t('goals.negativeHint')}</Text>
      )}
    </Pressable>
  );
}
