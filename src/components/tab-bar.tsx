import { router } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { Camera, Home, PiggyBank, Receipt, User, type LucideIcon } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Animated, { Easing, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Icon } from '@/components/ui/icon';
import { useI18n } from '@/i18n';
import type { TranslationKey } from '@/i18n/dictionaries';

// The label is not drawn; screen readers still announce it.
const TABS: Record<string, { icon: LucideIcon; label: TranslationKey }> = {
  index: { icon: Home, label: 'nav.home' },
  transactions: { icon: Receipt, label: 'nav.transactions' },
  budget: { icon: PiggyBank, label: 'nav.budget' },
  profile: { icon: User, label: 'nav.profile' },
};
/** The scan bubble sits after this many tabs, in the middle of the bar. */
const SCAN_SLOT = 2;

/** Icons only, with a soft pill that slides to the active tab and a scan bubble in the middle. */
export function TabBar({ state, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const { t } = useI18n();
  const [width, setWidth] = useState(0);
  const routes = state.routes.filter((route) => TABS[route.name]);
  const activeKey = state.routes[state.index].key;
  const activeIndex = Math.max(
    0,
    routes.findIndex((route) => route.key === activeKey),
  );
  // One slot per tab, plus one for the bubble.
  const slot = routes.length ? width / (routes.length + 1) : 0;
  const activeSlot = activeIndex < SCAN_SLOT ? activeIndex : activeIndex + 1;

  const pill = useAnimatedStyle(() => ({
    transform: [
      {
        translateX: withTiming(activeSlot * slot, {
          duration: 260,
          easing: Easing.out(Easing.cubic),
        }),
      },
    ],
  }));

  const tabs = routes.map((route) => {
    const tab = TABS[route.name];
    const active = route.key === activeKey;

    return (
      <Pressable
        key={route.key}
        role="tab"
        aria-selected={active}
        accessibilityLabel={t(tab.label)}
        onPress={() => {
          const event = emitter.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!active && !event.defaultPrevented) navigateToTab(route.key);
        }}
        className="h-12 flex-1 items-center justify-center">
        <Icon as={tab.icon} size={22} />
      </Pressable>
    );
  });

  return (
    <View
      className="bg-card border-border border-t px-3 pt-2"
      style={{ paddingBottom: Math.max(insets.bottom, 12) }}>
      <View className="flex-row" onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {slot > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[{ position: 'absolute', top: 0, bottom: 0, left: 0, width: slot }, pill]}>
            <View className="bg-accent h-12 w-16 self-center rounded-full" />
          </Animated.View>
        )}
        {tabs.slice(0, SCAN_SLOT)}
        {/* Not a tab: it opens the receipt scan page. */}
        <View className="h-12 flex-1 items-center">
          <Pressable
            role="button"
            accessibilityLabel={t('nav.scan')}
            onPress={() => router.push('/scan')}
            className="bg-primary active:bg-primary/90 border-card -mt-6 h-16 w-16 items-center justify-center rounded-full border-4 shadow-md shadow-black/20">
            <Icon as={Camera} size={26} className="text-primary-foreground" />
          </Pressable>
        </View>
        {tabs.slice(SCAN_SLOT)}
      </View>
    </View>
  );
}
