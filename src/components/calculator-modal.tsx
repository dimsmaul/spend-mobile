import { useState } from 'react';
import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { calculate } from '@/lib/calculator';
import { cn } from '@/lib/utils';

const KEYS = [
  ['C', '⌫', '/', '*'],
  ['7', '8', '9', '-'],
  ['4', '5', '6', '+'],
  ['1', '2', '3', '='],
  ['0', '000', '.'],
];
const SYMBOL: Record<string, string> = { '/': '÷', '*': '×' };
const OPERATORS = ['+', '-', '*', '/'];

function press(display: string, key: string): string {
  if (key === 'C') return '0';
  if (key === '⌫') return display.length <= 1 ? '0' : display.slice(0, -1);
  if (key === '=') return String(calculate(display));
  if (OPERATORS.includes(key)) {
    return OPERATORS.includes(display.slice(-1)) ? display.slice(0, -1) + key : display + key;
  }
  return display === '0' && key !== '.' ? key : display + key;
}

/** Mount it only while open, so it always starts from the current amount. */
export function CalculatorModal({
  initialValue,
  onApply,
  onClose,
}: {
  initialValue: number;
  onApply: (result: number) => void;
  onClose: () => void;
}) {
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const [display, setDisplay] = useState(initialValue ? String(initialValue) : '0');

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <Pressable
        accessibilityLabel={t('common.cancel')}
        className="flex-1 bg-black/40"
        onPress={onClose}
      />
      <View
        className="bg-card gap-3 rounded-t-3xl p-5"
        style={{ paddingBottom: insets.bottom + 20 }}>
        <Text className="text-lg font-semibold">{t('calculator.title')}</Text>
        <View className="bg-muted rounded-3xl p-4">
          <Text className="text-right text-3xl font-bold" numberOfLines={1}>
            {display}
          </Text>
        </View>
        {KEYS.map((row) => (
          <View key={row.join()} className="flex-row gap-2">
            {row.map((key) => (
              <Button
                key={key}
                variant={key === '=' ? 'default' : /\d|\./.test(key) ? 'secondary' : 'outline'}
                className={cn('flex-1', row.length === 3 && key === '0' && 'flex-[2]')}
                onPress={() => setDisplay((current) => press(current, key))}>
                <Text className="text-base font-semibold">{SYMBOL[key] ?? key}</Text>
              </Button>
            ))}
          </View>
        ))}
        <Button
          size="lg"
          onPress={() => {
            onApply(Math.max(0, calculate(display)));
            onClose();
          }}>
          <Text>{t('calculator.useAmount')}</Text>
        </Button>
      </View>
    </Modal>
  );
}
