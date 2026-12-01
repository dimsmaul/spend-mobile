import { router } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';

import { HeroArt } from '../components/hero-art';

/** Illustration panel on top, headline and one button below. */
export function WelcomeScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();

  return (
    <View className="bg-background flex-1">
      {/* The panel is light in both colour schemes. */}
      <StatusBar style="dark" />
      <View className="flex-1 overflow-hidden rounded-b-3xl bg-neutral-200">
        <HeroArt />
      </View>
      <View
        className="w-full max-w-xl gap-4 self-center px-5 pt-8"
        style={{ paddingBottom: insets.bottom + 24 }}>
        <Text className="text-4xl font-bold leading-[44px] tracking-tight">
          {t('welcome.title')}
        </Text>
        <Text className="text-muted-foreground text-lg leading-7">{t('welcome.subtitle')}</Text>
        <Button size="lg" className="mt-3" onPress={() => router.push('/login')}>
          <Text>{t('welcome.login')}</Text>
        </Button>
      </View>
    </View>
  );
}
