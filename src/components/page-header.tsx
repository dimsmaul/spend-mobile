import { ChevronLeft } from 'lucide-react-native';
import { Platform, View } from 'react-native';

import { goBack } from '@/components/go-back';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';

export { goBack };

export function BackButton({ onPress = goBack }: { onPress?: () => void }) {
  const { t } = useI18n();

  return (
    // Just the chevron. The negative margin lines it up with the page edge, since the
    // tap area stays wider than the icon.
    <Button
      variant="ghost"
      size="icon"
      className="-ml-2.5 active:bg-transparent active:opacity-50 dark:active:bg-transparent"
      accessibilityLabel={t('common.back')}
      onPress={onPress}>
      <Icon as={ChevronLeft} size={26} />
    </Button>
  );
}

export function PageHeader({
  title,
  sheet = false,
  right,
}: {
  title: string;
  sheet?: boolean;
  /** An action at the far end of the header. */
  right?: React.ReactNode;
}) {
  // A bottom sheet is closed by swiping it down. Web has no swipe, so it keeps the button.
  const showBack = !sheet || Platform.OS === 'web';

  return (
    <View className="flex-row items-center gap-3">
      {showBack && <BackButton />}
      <Text className="flex-1 text-2xl font-bold tracking-tight" numberOfLines={2}>
        {title}
      </Text>
      {right}
    </View>
  );
}
