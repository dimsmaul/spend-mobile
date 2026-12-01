import { usePreventRemove } from 'expo-router';
import { createContext, use, useEffect, useRef, useState, type RefObject } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
  type ScrollViewInstance,
  type ScrollViewProps,
} from 'react-native';
import {
  GestureDetector,
  GestureHandlerRootView,
  useNativeGesture,
  usePanGesture,
} from 'react-native-gesture-handler';

import { goBack } from '@/components/go-back';
import { useI18n } from '@/i18n';

const CLOSE_DISTANCE = 120;
/** Points per second: a quick flick closes without travelling the whole distance. */
const CLOSE_SPEED = 800;
const FLICK_DISTANCE = 24;
/** How far a finger moves downwards before it counts as a drag rather than a tap. */
const DRAG_START = 8;
const OPEN_MS = 280;
const CLOSE_MS = 220;

interface SheetScroll {
  ref: RefObject<ScrollViewInstance | null>;
  /** How far the content is scrolled from its top. */
  position: RefObject<number>;
  gesture: ReturnType<typeof useNativeGesture>;
}

const SheetScrollContext = createContext<SheetScroll | null>(null);

/** The scrolling content of a sheet. Once it is at its top, pulling further moves the sheet. */
export function SheetScrollView(props: ScrollViewProps) {
  const scroll = use(SheetScrollContext)!;
  const [viewHeight, setViewHeight] = useState(0);
  const [contentHeight, setContentHeight] = useState(0);
  // Content that fits has nothing to scroll. Scrolling is then switched off, so the scroll view
  // does not take the finger away from the sheet.
  const fits = viewHeight > 0 && contentHeight <= viewHeight + 1;

  return (
    <GestureDetector gesture={scroll.gesture}>
      <ScrollView
        {...props}
        ref={scroll.ref}
        scrollEnabled={!fits}
        onLayout={(event) => setViewHeight(event.nativeEvent.layout.height)}
        onContentSizeChange={(_, size) => {
          setContentHeight(size);
          // Content that shrank to fit is at its top, without a scroll event to say so.
          if (size <= viewHeight + 1) scroll.position.current = 0;
        }}
        // No bounce or stretch at the top: that pull belongs to the sheet.
        bounces={false}
        overScrollMode="never"
        scrollEventThrottle={16}
        onScroll={(event) => {
          scroll.position.current = event.nativeEvent.contentOffset.y;
        }}
      />
    </GestureDetector>
  );
}

/**
 * A bottom sheet covering 95% of the screen, drawn inside a transparent modal route. The native
 * `formSheet` presentation is not used: opening it crashed the app. Close it by dragging it down
 * (by the handle, or by the content once that is at its top), tapping the dimmed area, or with the
 * system back action.
 *
 * The sheet animates itself (the route has no animation): the navigator's closing animation did
 * not play, so the sheet just vanished.
 */
export function SheetFrame({ children }: { children: React.ReactNode }) {
  const { t } = useI18n();
  const { height } = useWindowDimensions();
  const sheetHeight = height * 0.95;
  /** How far the sheet is pushed down; it starts below the screen. */
  const [offset] = useState(() => new Animated.Value(sheetHeight));
  /** Continues the way out that is held back until the sheet has slid away. */
  const [leave, setLeave] = useState<(() => void) | null>(null);
  const closing = useRef(false);

  const scrollRef = useRef<ScrollViewInstance>(null);
  const scrollPosition = useRef(0);
  const scrollGesture = useNativeGesture({});
  /** The finger's travel when the sheet started to follow it; null while it only scrolls. */
  const pulledFrom = useRef<number | null>(null);

  const settle = () =>
    Animated.spring(offset, { toValue: 0, useNativeDriver: true }).start();

  const release = (distance: number, speed: number, canceled: boolean) => {
    const flicked = speed > CLOSE_SPEED && distance > FLICK_DISTANCE;
    if (!canceled && (distance > CLOSE_DISTANCE || flicked)) goBack();
    else settle();
  };

  // The handle always moves the sheet, however far the content is scrolled.
  const handleDrag = usePanGesture({
    runOnJS: true,
    onUpdate: (event) => offset.setValue(Math.max(0, event.translationY)),
    onDeactivate: (event) =>
      release(event.translationY, event.velocityY, event.canceled),
  });

  // The content moves the sheet only while it is at its top, and runs alongside its scrolling,
  // so one swipe can scroll up and then carry on into closing.
  const contentDrag = usePanGesture({
    runOnJS: true,
    simultaneousWith: scrollGesture,
    activeOffsetY: DRAG_START,
    failOffsetX: [-24, 24],
    onUpdate: (event) => {
      if (pulledFrom.current === null) {
        if (scrollPosition.current > 0.5) return;
        pulledFrom.current = event.translationY;
      }
      const distance = event.translationY - pulledFrom.current;
      if (distance <= 0) {
        // Pushed back up: the finger scrolls the content again.
        pulledFrom.current = null;
        offset.setValue(0);
        return;
      }
      offset.setValue(distance);
      scrollRef.current?.scrollTo({ y: 0, animated: false });
    },
    onDeactivate: (event) => {
      if (pulledFrom.current === null) return;
      const distance = event.translationY - pulledFrom.current;
      pulledFrom.current = null;
      release(distance, event.velocityY, event.canceled);
    },
  });

  useEffect(() => {
    Animated.timing(offset, {
      toValue: 0,
      duration: OPEN_MS,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();
  }, [offset]);

  // Every way out passes here: the system back, the dimmed area, dragging and `goBack` after
  // saving or deleting.
  usePreventRemove(!leave, ({ repeat }) => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(offset, {
      toValue: sheetHeight,
      duration: CLOSE_MS,
      easing: Easing.in(Easing.cubic),
      useNativeDriver: true,
    }).start(() => setLeave(() => repeat));
  });

  // Runs after the block above has been lifted.
  useEffect(() => {
    leave?.();
  }, [leave]);

  return (
    <GestureHandlerRootView style={{ flex: 1, justifyContent: 'flex-end' }}>
      {/* The dimming follows the sheet, also while it is dragged. */}
      <Animated.View
        style={[
          StyleSheet.absoluteFill,
          {
            opacity: offset.interpolate({
              inputRange: [0, sheetHeight],
              outputRange: [1, 0],
              extrapolate: 'clamp',
            }),
          },
        ]}>
        <Pressable
          accessibilityLabel={t('common.back')}
          className="flex-1 bg-black/50"
          onPress={goBack}
        />
      </Animated.View>
      <Animated.View style={{ height: sheetHeight, transform: [{ translateY: offset }] }}>
        <View className="bg-background flex-1 overflow-hidden rounded-t-3xl">
          <GestureDetector gesture={handleDrag}>
            <View collapsable={false} className="h-9 items-center justify-center">
              <View className="bg-muted-foreground/40 h-1.5 w-12 rounded-full" />
            </View>
          </GestureDetector>
          <SheetScrollContext
            value={{ ref: scrollRef, position: scrollPosition, gesture: scrollGesture }}>
            <GestureDetector gesture={contentDrag}>
              <View collapsable={false} className="flex-1">
                {children}
              </View>
            </GestureDetector>
          </SheetScrollContext>
        </View>
      </Animated.View>
    </GestureHandlerRootView>
  );
}
