import { router } from 'expo-router';
import {
  Bot,
  CalendarClock,
  ChevronRight,
  Languages,
  LogOut,
  Sparkles,
  Tags,
  Users,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Screen } from '@/components/screen';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { signOut, useAuthStore } from '@/features/auth/store';
import { displayName } from '@/features/auth/user';
import { LANGUAGES, useI18n } from '@/i18n';

function Row({
  icon,
  label,
  value,
  onPress,
}: {
  icon: LucideIcon;
  label: string;
  value?: string;
  onPress: () => void;
}) {
  return (
    <Pressable role="button" onPress={onPress} className="active:bg-muted flex-row items-center gap-3 p-5">
      <Icon as={icon} size={22} />
      <Text className="flex-1 font-medium">{label}</Text>
      {value && <Text className="text-muted-foreground text-sm">{value}</Text>}
      <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
    </Pressable>
  );
}

export function ProfileScreen() {
  const { t, locale } = useI18n();
  const user = useAuthStore((s) => s.session?.user);
  const name = displayName(user);

  return (
    <Screen>
      <View className="items-center gap-2 py-4">
        <View className="bg-muted h-24 w-24 items-center justify-center rounded-full">
          <Text className="text-4xl font-bold">{name.charAt(0).toUpperCase()}</Text>
        </View>
        <Text className="text-2xl font-bold tracking-tight">{name}</Text>
        <Text className="text-muted-foreground text-sm">{user?.email}</Text>
      </View>

      <View className="bg-card border-border overflow-hidden rounded-3xl border">
        <Row icon={CalendarClock} label={t('cutoff.title')} onPress={() => router.push('/cutoff')} />
        <View className="bg-border mx-5 h-px" />
        <Row icon={Users} label={t('nav.members')} onPress={() => router.push('/members')} />
        <View className="bg-border mx-5 h-px" />
        <Row icon={Tags} label={t('categories.title')} onPress={() => router.push('/categories')} />
        <View className="bg-border mx-5 h-px" />
        <Row icon={Bot} label={t('bots.title')} onPress={() => router.push('/bots')} />
        <View className="bg-border mx-5 h-px" />
        <Row icon={Sparkles} label={t('ai.title')} onPress={() => router.push('/ai-settings')} />
        <View className="bg-border mx-5 h-px" />
        <Row
          icon={Languages}
          label={t('common.language')}
          value={LANGUAGES.find((l) => l.value === locale)?.label}
          onPress={() => router.push('/language')}
        />
        <View className="bg-border mx-5 h-px" />
        <Row icon={LogOut} label={t('auth.logout')} onPress={() => signOut()} />
      </View>
    </Screen>
  );
}
