import { Check, ChevronDown } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import type { Option } from '@/components/chips';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';

/** A pill that opens a bottom list, for choices too long to lay out as chips. */
export function SelectField({
  title,
  options,
  value,
  onChange,
}: {
  title: string;
  options: Option[];
  value: string;
  onChange: (value: string) => void;
}) {
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const selected = options.find((o) => o.value === value);

  return (
    <>
      <Pressable
        role="button"
        accessibilityLabel={title}
        onPress={() => setOpen(true)}
        className="border-input bg-card h-14 flex-row items-center gap-3 rounded-full border px-5">
        <Text className="flex-1" numberOfLines={1}>
          {selected?.label ?? title}
        </Text>
        <Icon as={ChevronDown} size={18} className="text-muted-foreground" />
      </Pressable>

      <Modal visible={open} transparent animationType="slide" onRequestClose={() => setOpen(false)}>
        <Pressable
          accessibilityLabel={title}
          className="flex-1 bg-black/40"
          onPress={() => setOpen(false)}
        />
        <View
          className="bg-card max-h-[70%] rounded-t-3xl pt-5"
          style={{ paddingBottom: insets.bottom + 8 }}>
          <Text className="px-6 pb-3 text-lg font-semibold">{title}</Text>
          <FlatList
            data={options}
            keyExtractor={(option) => option.value}
            renderItem={({ item }) => (
              <Pressable
                role="radio"
                aria-checked={item.value === value}
                onPress={() => {
                  onChange(item.value);
                  setOpen(false);
                }}
                className="active:bg-muted flex-row items-center gap-3 px-6 py-4">
                <Text className="flex-1">{item.label}</Text>
                {item.value === value && <Icon as={Check} size={18} />}
              </Pressable>
            )}
          />
        </View>
      </Modal>
    </>
  );
}
