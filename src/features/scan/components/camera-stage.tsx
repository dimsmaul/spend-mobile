import { Image as ImageIcon, Zap, ZapOff } from 'lucide-react-native';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Chips } from '@/components/chips';
import { ErrorText } from '@/components/field';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { useSingleFlight } from '@/lib/use-single-flight';

import type { Capture } from './camera-view';

export type Mode = 'smart' | 'fast';

/**
 * The scan page before there is a photo: the live camera, with the mode tabs and the flash,
 * shutter and gallery buttons fixed at the bottom. Build only.
 */
export function CameraStage({
  mode,
  onModeChange,
  onPhoto,
  onGallery,
  error,
}: {
  mode: Mode;
  onModeChange: (mode: Mode) => void;
  onPhoto: (uri: string) => void;
  onGallery: () => void;
  error: string | null;
}) {
  // Loaded here, not at the top of the file: see camera-view.tsx.
  const { CameraView } = require('./camera-view') as typeof import('./camera-view');
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const run = useSingleFlight();
  const [camera, setCamera] = useState<{ capture: Capture; hasFlash: boolean } | null>(null);
  const [flash, setFlash] = useState(false);
  const [capturing, setCapturing] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const onError = useCallback((err: Error) => setCameraError(err.message), []);

  const capture = () =>
    run(async () => {
      if (!camera) return;
      setCameraError(null);
      setCapturing(true);
      try {
        onPhoto(await camera.capture(flash));
      } catch {
        setCameraError(t('scan.errors.capture'));
      } finally {
        setCapturing(false);
      }
    });

  return (
    <View className="bg-background flex-1" style={{ paddingTop: insets.top + 16 }}>
      <View className="px-5 pb-4">
        <PageHeader title={t('scan.title')} />
      </View>

      <View className="bg-muted mx-5 flex-1 overflow-hidden rounded-3xl">
        <CameraView onReady={setCamera} onError={onError} />
      </View>

      <View className="gap-4 px-5 pt-4" style={{ paddingBottom: Math.max(insets.bottom, 16) }}>
        <ErrorText>{error ?? cameraError}</ErrorText>

        <View className="items-center gap-2">
          <Chips<Mode>
            options={[
              { value: 'smart', label: t('scan.modeSmart') },
              { value: 'fast', label: t('scan.modeFast') },
            ]}
            value={mode}
            onChange={onModeChange}
          />
          <Text className="text-muted-foreground text-center text-xs">
            {mode === 'smart' ? t('scan.smartHint') : t('scan.fastHint')}
          </Text>
        </View>

        <View className="flex-row items-center justify-between px-6">
          <Button
            variant={flash ? 'default' : 'outline'}
            className="h-14 w-14 px-0"
            disabled={!camera?.hasFlash}
            accessibilityLabel={t(flash ? 'scan.flashOn' : 'scan.flashOff')}
            onPress={() => setFlash(!flash)}>
            <Icon
              as={flash ? Zap : ZapOff}
              size={22}
              className={flash ? 'text-primary-foreground' : undefined}
            />
          </Button>

          <Pressable
            role="button"
            accessibilityLabel={t('scan.capture')}
            disabled={!camera || capturing}
            onPress={capture}
            className="border-primary h-20 w-20 items-center justify-center rounded-full border-4 active:opacity-70 disabled:opacity-40">
            <View className="bg-primary h-16 w-16 items-center justify-center rounded-full">
              {capturing && <ActivityIndicator className="text-primary-foreground" />}
            </View>
          </Pressable>

          <Button
            variant="outline"
            className="h-14 w-14 px-0"
            disabled={capturing}
            accessibilityLabel={t('scan.gallery')}
            onPress={onGallery}>
            <Icon as={ImageIcon} size={22} />
          </Button>
        </View>
      </View>
    </View>
  );
}
