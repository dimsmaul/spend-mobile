import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { LoadState } from '@/components/load-state';
import { PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';

import { useScores } from '../api/scores';
import { ScoreDetails } from '../components/score-details';
import { verdict } from '../domain/score';

/** Every month's score, newest first; picking one shows why it got it. */
export function ScoreHistoryScreen() {
  const { t, formatMonth } = useI18n();
  const scores = useScores();
  const [picked, setPicked] = useState<string | null>(null);

  return (
    <Screen sheet>
      <PageHeader sheet title={t('reports.scoreHistory')} />
      {!scores.data ? (
        <LoadState failed={scores.isError} />
      ) : (
        scores.data.map((score) => {
          const isOpen = picked === score.period;
          return (
            <View key={score.period} className="bg-card border-border rounded-3xl border">
              <Pressable
                role="button"
                aria-expanded={isOpen}
                onPress={() => setPicked(isOpen ? null : score.period)}
                className="active:bg-muted flex-row items-center justify-between gap-3 rounded-3xl p-4">
                <View className="flex-1 gap-1">
                  <Text className="font-semibold">{formatMonth(score.period)}</Text>
                  <Text className="text-muted-foreground text-xs">
                    {t(`reports.${verdict(score.score)}`)}
                  </Text>
                </View>
                <Text className="text-2xl font-bold">{score.score}</Text>
              </Pressable>
              {isOpen && (
                <View className="px-4 pb-4">
                  <ScoreDetails score={score} />
                </View>
              )}
            </View>
          );
        })
      )}
    </Screen>
  );
}
