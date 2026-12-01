import { ActivityIndicator, Image, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { useReceiptPhoto } from '@/features/bots/api/bots';
import { useI18n } from '@/i18n';

/** The photo sent to a bot, to check the draft against. It is kept for seven days. */
export function ReceiptPhoto({ path }: { path: string }) {
  const { t, errorText } = useI18n();
  const photo = useReceiptPhoto(path);

  return (
    <View className="bg-muted h-72 items-center justify-center overflow-hidden rounded-3xl">
      {photo.data ? (
        <Image
          source={{ uri: photo.data }}
          accessibilityLabel={t('scan.photo')}
          resizeMode="contain"
          style={{ width: '100%', height: '100%' }}
        />
      ) : photo.isError ? (
        <Text className="text-muted-foreground px-6 text-center text-sm">
          {errorText(photo.error)}
        </Text>
      ) : (
        <ActivityIndicator className="text-muted-foreground" />
      )}
    </View>
  );
}
