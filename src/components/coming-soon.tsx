import { View } from 'react-native';

import { PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import type { TranslationKey } from '@/i18n/dictionaries';

export function ComingSoon({
  title,
  message = 'common.comingSoon',
}: {
  title: TranslationKey;
  message?: TranslationKey;
}) {
  const { t } = useI18n();

  return (
    <Screen>
      <PageHeader title={t(title)} />
      <View className="border-border items-center rounded-3xl border border-dashed p-8">
        <Text className="text-muted-foreground text-center text-sm">{t(message)}</Text>
      </View>
    </Screen>
  );
}
