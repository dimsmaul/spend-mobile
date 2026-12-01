import { router } from 'expo-router';
import { History } from 'lucide-react-native';
import { ActivityIndicator, View } from 'react-native';

import { ErrorText } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';

import type { useMonthlyScore } from '../api/scores';
import { ScoreDetails } from './score-details';
import { verdict } from '../domain/score';

/** The AI's rating of the newest released budget month. */
export function ScoreCard({ state }: { state: ReturnType<typeof useMonthlyScore> }) {
  const { t, errorText, formatMonth, formatDate } = useI18n();
  // While the newest month is still being rated, the one before it stays on show.
  const shown = state.scores.find((score) => score.period === state.due) ?? state.scores[0];

  return (
    <View className="bg-card border-border gap-4 rounded-3xl border p-5">
      <View className="flex-row items-start justify-between gap-3">
        <View className="flex-1 gap-1">
          <Text className="text-muted-foreground text-xs">
            {shown ? `${t('reports.score')} · ${formatMonth(shown.period)}` : t('reports.score')}
          </Text>
          {shown && (
            <>
              <Text className="text-4xl font-bold">
                {shown.score}
                <Text className="text-muted-foreground text-sm"> / 100</Text>
              </Text>
              <Text className="text-sm font-medium">{t(`reports.${verdict(shown.score)}`)}</Text>
            </>
          )}
        </View>
        {state.scores.length > 0 && (
          <Button
            variant="outline"
            size="icon"
            accessibilityLabel={t('reports.scoreHistory')}
            onPress={() => router.push('/score-history')}>
            <Icon as={History} size={20} />
          </Button>
        )}
      </View>

      {shown && <ScoreDetails score={shown} />}

      {state.isLoading && <ActivityIndicator className="text-muted-foreground" />}
      {state.rating && (
        <View className="flex-row items-center gap-2">
          <ActivityIndicator className="text-muted-foreground" />
          <Text className="text-muted-foreground flex-1 text-sm">
            {t('reports.rating', { month: formatMonth(state.rating) })}
          </Text>
        </View>
      )}
      {state.error && !state.isRating && (
        <View className="gap-2">
          <ErrorText>{errorText(state.error)}</ErrorText>
          <Button variant="outline" onPress={state.retry}>
            <Text>{t('common.retry')}</Text>
          </Button>
        </View>
      )}
      {!shown && !state.isLoading && !state.isRating && !state.error && (
        <Text className="text-muted-foreground text-sm">{t('reports.noScore')}</Text>
      )}

      <Text className="text-muted-foreground text-xs">
        {t('reports.nextRelease', { date: formatDate(state.nextRelease) })}
      </Text>
    </View>
  );
}
