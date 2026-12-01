import DateTimePicker from '@expo/ui/community/datetime-picker';
import { CalendarDays } from 'lucide-react-native';
import { useState } from 'react';
import { Platform, Pressable, View } from 'react-native';

import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { parseDate, toDateString } from '@/lib/date';

/** Native date picker. `value` and the result are YYYY-MM-DD. */
export function DateField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const { locale, formatDate } = useI18n();
  const [open, setOpen] = useState(false);
  const pick = (date: Date) => {
    setOpen(false);
    onChange(toDateString(date));
  };

  // iOS has a compact picker that is its own button.
  if (Platform.OS === 'ios') {
    return (
      <View className="border-input bg-card h-14 flex-row items-center gap-3 rounded-full border px-5">
        <Icon as={CalendarDays} size={18} />
        <DateTimePicker
          value={parseDate(value)}
          display="compact"
          locale={locale === 'id' ? 'id_ID' : 'en_US'}
          onValueChange={(_, date) => pick(date)}
          style={{ flex: 1, height: 40 }}
        />
      </View>
    );
  }

  return (
    // One wrapper, so opening the dialog never adds a row (and its gap) to the form.
    <View>
      <Pressable
        role="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        className="border-input bg-card h-14 flex-row items-center gap-3 rounded-full border px-5">
        <Icon as={CalendarDays} size={18} />
        <Text>{`${formatDate(value)} ${value.slice(0, 4)}`}</Text>
      </Pressable>
      {open && (
        // The dialog floats above the screen; its host view must not take any space.
        <View pointerEvents="none" className="absolute h-0 w-0">
          <DateTimePicker
            value={parseDate(value)}
            presentation="dialog"
            onValueChange={(_, date) => pick(date)}
            onDismiss={() => setOpen(false)}
          />
        </View>
      )}
    </View>
  );
}
