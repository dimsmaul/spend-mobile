import '@/global.css';

import { PortalHost } from '@rn-primitives/portal';
import { QueryClientProvider } from '@tanstack/react-query';
import { Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import * as SystemUI from 'expo-system-ui';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { DialogHost } from '@/components/dialog-host';
import { initAuth, useAuthStore } from '@/features/auth/store';
import { useRecurringRunner } from '@/features/recurring/hooks/use-recurring-runner';
import { queryClient } from '@/lib/query-client';
import { NAV_THEME } from '@/lib/theme';

SplashScreen.preventAutoHideAsync();

/** Inside the query provider, so the runner can refresh what it changed. */
function RecurringRunner({ enabled }: { enabled: boolean }) {
  useRecurringRunner(enabled);
  return null;
}

export default function RootLayout() {
  const scheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const session = useAuthStore((s) => s.session);
  const acceptingInvite = useAuthStore((s) => s.acceptingInvite);
  const signedIn = !!session && !acceptingInvite;
  const isLoading = useAuthStore((s) => s.isLoading);

  // Detail pages are bottom sheets drawn by `SheetFrame`, over the page underneath.
  const sheet = {
    presentation: 'transparentModal' as const,
    // `SheetFrame` slides the sheet in and out itself.
    animation: 'none' as const,
    contentStyle: { backgroundColor: 'transparent' },
  };

  // The native window behind React is not themed by itself. It shows wherever no view is drawn:
  // behind transparent system bars, the keyboard and screen transitions.
  useEffect(() => {
    SystemUI.setBackgroundColorAsync(NAV_THEME[scheme].colors.background);
  }, [scheme]);

  useEffect(() => initAuth(), []);
  useEffect(() => {
    if (!isLoading) SplashScreen.hideAsync();
  }, [isLoading]);

  // The splash screen stays up until the stored session is known.
  if (isLoading) return null;

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={NAV_THEME[scheme]}>
        <StatusBar style="auto" />
        <RecurringRunner enabled={signedIn} />
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Protected guard={signedIn}>
            <Stack.Screen name="(tabs)" />
            <Stack.Screen name="transaction/new" />
            <Stack.Screen name="transaction/[id]/index" options={sheet} />
            <Stack.Screen name="transaction/[id]/edit" />
            <Stack.Screen name="wallets" />
            <Stack.Screen name="transfer" />
            <Stack.Screen name="wallet/new" />
            <Stack.Screen name="wallet/[id]/index" options={sheet} />
            <Stack.Screen name="wallet/[id]/edit" />
            <Stack.Screen name="budget-new" />
            <Stack.Screen name="budget-history" options={sheet} />
            <Stack.Screen name="budget/[id]/index" options={sheet} />
            <Stack.Screen name="budget/[id]/edit" />
            <Stack.Screen name="cutoff" />
            <Stack.Screen name="calendar" />
            <Stack.Screen name="calendar-day/[date]" options={sheet} />
            <Stack.Screen name="goals" />
            <Stack.Screen name="goal-new" />
            <Stack.Screen name="goal/[id]" options={sheet} />
            <Stack.Screen name="debts" />
            <Stack.Screen name="debt-new" />
            <Stack.Screen name="debt/[id]" options={sheet} />
            <Stack.Screen name="recurring" />
            <Stack.Screen name="recurring-new" />
            <Stack.Screen name="rule/[id]" options={sheet} />
            <Stack.Screen name="reports" />
            <Stack.Screen name="scan" />
            <Stack.Screen name="share" />
            <Stack.Screen name="inbox" />
            <Stack.Screen name="inbox-import" />
            <Stack.Screen name="inbox-item/[id]" options={sheet} />
            <Stack.Screen name="advisor" />
            <Stack.Screen name="advisor-history" options={sheet} />
            <Stack.Screen name="score-history" options={sheet} />
            <Stack.Screen name="language" options={sheet} />
            <Stack.Screen name="members" />
            <Stack.Screen name="member-invite" />
            <Stack.Screen name="member/[id]" options={sheet} />
            <Stack.Screen name="categories" />
            <Stack.Screen name="bots" />
            <Stack.Screen name="ai-settings" />
            <Stack.Screen name="category/[id]" options={sheet} />
            <Stack.Screen name="soon/[menu]" />
          </Stack.Protected>
          <Stack.Protected guard={!signedIn}>
            {/* Declared first, so it is where a signed-out user lands. */}
            <Stack.Screen name="welcome" />
            <Stack.Screen name="login" />
            <Stack.Screen name="accept-invite" />
          </Stack.Protected>
        </Stack>
        <PortalHost />
        <DialogHost />
      </ThemeProvider>
    </QueryClientProvider>
  );
}
