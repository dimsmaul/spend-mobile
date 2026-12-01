import { useState } from 'react';
import { Animated, PanResponder, Pressable, useWindowDimensions, View } from 'react-native';

import { goBack } from '@/components/go-back';
import { useI18n } from '@/i18n';

const CLOSE_DISTANCE = 120;
const CLOSE_SPEED = 0.8;

/**
 * A bottom sheet covering 95% of the screen, drawn inside a transparent modal route. The native
 * `formSheet` presentation is not used: opening it crashed the app. Close it by dragging the
 * handle down, tapping the dimmed area, or with the system back action.
 */
export function SheetFrame({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const { height } = useWindowDimensions();
  const [offset] = useState(() => new Animated.Value(0));
  // Only the handle drags, so scrolling the content never closes the sheet.
  const [drag] = useState(() =>
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderMove: (_, gesture) => offset.setValue(Math.max(0, gesture.dy)),
      onPanResponderRelease: (_, gesture) => {
        if (gesture.dy > CLOSE_DISTANCE || gesture.vy > CLOSE_SPEED) goBack();
        else Animated.spring(offset, { toValue: 0, useNativeDriver: true }).start();
      },
      onPanResponderTerminate: () =>
        Animated.spring(offset, { toValue: 0, useNativeDriver: true }).start(),
    }),
  );

  return (
    <View className="flex-1 justify-end">
      <Pressable
        accessibilityLabel={t('common.back')}
        className="absolute inset-0 bg-black/50"
        onPress={goBack}
      />
      <Animated.View style={{ height: height * 0.95, transform: [{ translateY: offset }] }}>
        <View className="bg-background flex-1 overflow-hidden rounded-t-3xl">
          <View {...drag.panHandlers} className="h-9 items-center justify-center">
            <View className="bg-muted-foreground/40 h-1.5 w-12 rounded-full" />
          </View>
          {children}
        </View>
      </Animated.View>
    </View>
  );
}
