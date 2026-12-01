import { View } from 'react-native';

import { ErrorText } from '@/components/field';
import { Skeleton } from '@/components/ui/skeleton';
import { useI18n } from '@/i18n';

/** Shown while data is not there yet: placeholders, or the load error. */
export function LoadState({ failed }: { failed: boolean }) {
  const { t } = useI18n();
  if (failed) return <ErrorText>{t('common.loadFailed')}</ErrorText>;
  return (
    <View className="gap-3">
      <Skeleton className="h-32 rounded-3xl" />
      <Skeleton className="h-20 rounded-3xl" />
      <Skeleton className="h-20 rounded-3xl" />
    </View>
  );
}
