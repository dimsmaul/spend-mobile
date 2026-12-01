import { RefreshControl, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { SheetFrame } from '@/components/sheet-frame';

/** Scrolling page below the status bar, with optional pull-to-refresh. */
export function Screen({
  children,
  refreshing = false,
  onRefresh,
  sheet = false,
}: {
  children: React.ReactNode;
  refreshing?: boolean;
  onRefresh?: () => void;
  /** Shown as a bottom sheet; the route must use the transparent modal presentation. */
  sheet?: boolean;
}) {
  const insets = useSafeAreaInsets();

  const page = (
    <ScrollView
      className="bg-background flex-1"
      contentContainerClassName="w-full max-w-xl gap-5 self-center px-5 pb-8"
      contentContainerStyle={
        sheet ? { paddingBottom: insets.bottom + 32 } : { paddingTop: insets.top + 16 }
      }
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      refreshControl={
        onRefresh ? <RefreshControl refreshing={refreshing} onRefresh={onRefresh} /> : undefined
      }>
      {children}
    </ScrollView>
  );

  return sheet ? <SheetFrame>{page}</SheetFrame> : page;
}
