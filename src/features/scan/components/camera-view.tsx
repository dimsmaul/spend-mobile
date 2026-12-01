// Importing VisionCamera runs native code, so this file may only be loaded in a build. The scan
// screen requires it behind `features.receiptScan`; nothing else may import it.
import { useIsFocused } from 'expo-router';
import { useEffect, useState } from 'react';
import { AppState, Linking, StyleSheet, View } from 'react-native';
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  usePhotoOutput,
} from 'react-native-vision-camera';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';

/** Takes one photo and returns its file address. */
export type Capture = (flash: boolean) => Promise<string>;

/** The camera is released while the page is covered or the app is in the background. */
function useCameraActive() {
  const focused = useIsFocused();
  const [appState, setAppState] = useState(AppState.currentState);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', setAppState);
    return () => subscription.remove();
  }, []);
  return focused && appState === 'active';
}

/** Live preview filling its parent. Reports how to take a photo once it is ready. */
export function CameraView({
  onReady,
  onError,
}: {
  onReady: (camera: { capture: Capture; hasFlash: boolean } | null) => void;
  onError: (error: Error) => void;
}) {
  const { t } = useI18n();
  const { hasPermission, canRequestPermission, requestPermission } = useCameraPermission();
  const device = useCameraDevice('back');
  const photoOutput = usePhotoOutput({ qualityPrioritization: 'quality' });
  const active = useCameraActive();
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (canRequestPermission) requestPermission();
  }, [canRequestPermission, requestPermission]);

  const ready = hasPermission && !!device && active && started;
  const hasFlash = device?.hasFlash ?? false;
  useEffect(() => {
    onReady(
      ready
        ? {
            hasFlash,
            capture: async (flash) => {
              const photo = await photoOutput.capturePhotoToFile(
                { flashMode: flash && hasFlash ? 'on' : 'off' },
                {},
              );
              return photo.filePath.startsWith('file://')
                ? photo.filePath
                : `file://${photo.filePath}`;
            },
          }
        : null,
    );
  }, [ready, hasFlash, photoOutput, onReady]);

  if (!hasPermission || !device) {
    return (
      <View className="flex-1 items-center justify-center gap-4 p-8">
        <Text className="text-muted-foreground text-center text-sm">
          {t(hasPermission ? 'scan.noDevice' : 'scan.errors.noCamera')}
        </Text>
        {!hasPermission && !canRequestPermission && (
          <Button variant="outline" onPress={() => Linking.openSettings()}>
            <Text>{t('scan.openSettings')}</Text>
          </Button>
        )}
      </View>
    );
  }

  return (
    <Camera
      style={StyleSheet.absoluteFill}
      device={device}
      outputs={[photoOutput]}
      isActive={active}
      enableNativeTapToFocusGesture
      enableNativeZoomGesture
      onStarted={() => setStarted(true)}
      onStopped={() => setStarted(false)}
      onError={onError}
    />
  );
}
