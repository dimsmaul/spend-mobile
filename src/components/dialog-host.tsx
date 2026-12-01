import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { closeDialog, useDialogs, type Dialog } from '@/lib/confirm';

/**
 * Draws the dialogs asked for with `confirm` and `notify`. Mounted once, at the root. A `Modal`
 * sits above everything, including the bottom sheets.
 */
export function DialogHost() {
  const current = useDialogs((state) => state.queue[0]);
  // Kept after closing, so the card does not empty while it fades out.
  const [shown, setShown] = useState<Dialog | undefined>(current);
  if (current && current !== shown) setShown(current);

  const answer = (ok: boolean) => shown && closeDialog(shown.id, ok);
  // The system back and a tap outside mean "no"; for a notice they only close it.
  const dismiss = () => answer(false);

  return (
    <Modal
      visible={!!current}
      transparent
      animationType="fade"
      statusBarTranslucent
      navigationBarTranslucent
      onRequestClose={dismiss}>
      <View className="flex-1 items-center justify-center px-6">
        <Pressable
          accessibilityLabel={shown?.cancelLabel ?? shown?.okLabel}
          className="absolute inset-0 bg-black/50"
          onPress={dismiss}
        />
        {shown && (
          <View
            role="alertdialog"
            className="bg-card border-border w-full max-w-sm gap-5 rounded-3xl border p-6">
            <Text className="text-center text-base leading-6">{shown.message}</Text>
            <View className="flex-row gap-3">
              {shown.cancelLabel !== null && (
                <Button variant="outline" size="lg" className="flex-1" onPress={dismiss}>
                  <Text>{shown.cancelLabel}</Text>
                </Button>
              )}
              <Button
                variant={shown.destructive ? 'destructive' : 'default'}
                size="lg"
                className="flex-1"
                onPress={() => answer(true)}>
                <Text numberOfLines={1}>{shown.okLabel}</Text>
              </Button>
            </View>
          </View>
        )}
      </View>
    </Modal>
  );
}
