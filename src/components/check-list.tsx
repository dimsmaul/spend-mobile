import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import type { Option } from '@/components/chips';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

/** Pick any number of options. */
export function CheckList({
  options,
  value,
  onChange,
}: {
  options: Option[];
  value: string[];
  onChange: (value: string[]) => void;
}) {
  return (
    <View className="bg-card border-border overflow-hidden rounded-3xl border">
      {options.map((option) => {
        const checked = value.includes(option.value);
        return (
          <Pressable
            key={option.value}
            role="checkbox"
            aria-checked={checked}
            onPress={() =>
              onChange(
                checked ? value.filter((v) => v !== option.value) : [...value, option.value],
              )
            }
            className="active:bg-muted flex-row items-center gap-3 px-4 py-3">
            <View
              className={cn(
                'border-input h-6 w-6 items-center justify-center rounded-full border',
                checked && 'bg-primary border-primary',
              )}>
              {checked && <Icon as={Check} size={14} className="text-primary-foreground" />}
            </View>
            <Text className="flex-1">{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}
