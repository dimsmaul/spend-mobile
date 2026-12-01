import { Pressable, View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

export interface Option<T extends string = string> {
  value: T;
  label: string;
}

/** Pill buttons where one is chosen: types, filters, categories, wallets. */
export function Chips<T extends string>({
  options,
  value,
  onChange,
  compact = false,
}: {
  options: Option<T>[];
  value: T;
  onChange: (value: T) => void;
  /** Tighter pills, for a row shared with something else. */
  compact?: boolean;
}) {
  return (
    <View role="radiogroup" className="flex-row flex-wrap gap-2">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable
            key={option.value}
            role="radio"
            aria-checked={active}
            onPress={() => onChange(option.value)}
            className={cn(
              'border-border h-11 justify-center rounded-full border px-5',
              compact && 'px-3.5',
              active ? 'bg-primary border-primary' : 'bg-card',
            )}>
            <Text className={cn('text-sm font-medium', active && 'text-primary-foreground')}>
              {option.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
