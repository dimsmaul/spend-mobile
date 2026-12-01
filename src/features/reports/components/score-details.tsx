import { Check, TrendingUp } from 'lucide-react-native';
import { View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Progress } from '@/components/ui/progress';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';

import type { MonthlyScore } from '../api/scores';

/** Why a month got its score. */
export function ScoreDetails({ score }: { score: MonthlyScore }) {
  const { t } = useI18n();
  const lists = [
    { title: 'reports.strengths' as const, items: score.strengths, icon: Check },
    { title: 'reports.improvements' as const, items: score.improvements, icon: TrendingUp },
  ];

  return (
    <View className="gap-4">
      <Progress value={score.score} />
      <Text className="text-sm leading-6">{score.summary}</Text>
      {lists.map(
        ({ title, items, icon }) =>
          items.length > 0 && (
            <View key={title} className="gap-2">
              <Text className="text-sm font-semibold">{t(title)}</Text>
              {items.map((item) => (
                <View key={item} className="flex-row gap-2">
                  <Icon as={icon} size={16} className="text-muted-foreground mt-0.5" />
                  <Text className="text-muted-foreground flex-1 text-sm">{item}</Text>
                </View>
              ))}
            </View>
          ),
      )}
    </View>
  );
}
