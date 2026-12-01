import { View } from 'react-native';

import { Text } from '@/components/ui/text';
import { cn } from '@/lib/utils';

/** The "label ........ value" card used by every detail sheet. */
export function DetailRows({ rows }: { rows: [label: string, value: string][] }) {
  return (
    <View className="bg-card border-border rounded-3xl border px-5">
      {rows.map(([label, value], index) => (
        <View
          key={label}
          className={cn('flex-row gap-4 py-4', index > 0 && 'border-border border-t')}>
          <Text className="text-muted-foreground text-sm">{label}</Text>
          <Text className="flex-1 text-right text-sm font-medium">{value}</Text>
        </View>
      ))}
    </View>
  );
}
