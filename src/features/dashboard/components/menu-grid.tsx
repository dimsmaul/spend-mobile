import { router, type Href } from 'expo-router';
import {
  BarChart3,
  Bot,
  CalendarDays,
  Handshake,
  Inbox,
  Repeat,
  Target,
  Wallet,
  type LucideIcon,
} from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import type { TranslationKey } from '@/i18n/dictionaries';

// The web menu without what the bottom tabs already open. Screens not built yet show "coming soon".
const MENU: { label: TranslationKey; icon: LucideIcon; href: Href }[] = [
  { label: 'nav.calendar', icon: CalendarDays, href: '/calendar' },
  { label: 'nav.inbox', icon: Inbox, href: '/inbox' },
  { label: 'nav.wallets', icon: Wallet, href: '/wallets' },
  { label: 'nav.debts', icon: Handshake, href: '/debts' },
  { label: 'nav.goals', icon: Target, href: '/goals' },
  { label: 'nav.recurring', icon: Repeat, href: '/recurring' },
  { label: 'nav.reports', icon: BarChart3, href: '/reports' },
  { label: 'nav.advisor', icon: Bot, href: '/advisor' },
];

/** Sections without their own tab, four to a row. */
export function MenuGrid() {
  const { t } = useI18n();

  return (
    <View className="flex-row flex-wrap gap-y-4">
      {MENU.map((item) => (
        <Pressable
          key={item.label}
          role="button"
          accessibilityLabel={t(item.label)}
          onPress={() => router.navigate(item.href)}
          className="w-1/4 items-center gap-2 active:opacity-60">
          <View className="bg-muted h-14 w-14 items-center justify-center rounded-full">
            <Icon as={item.icon} size={26} />
          </View>
          <Text className="text-center text-xs font-medium" numberOfLines={1}>
            {t(item.label)}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}
