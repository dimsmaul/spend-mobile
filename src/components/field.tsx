import { View } from 'react-native';

import { Text } from '@/components/ui/text';

export function ErrorText({ children }: { children?: string | null }) {
  if (!children) return null;
  return (
    <Text role="alert" className="text-destructive text-sm">
      {children}
    </Text>
  );
}

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string;
  error?: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <View className="gap-1.5">
      <Text className="text-muted-foreground px-1 text-sm font-medium">{label}</Text>
      {children}
      {hint && <Text className="text-muted-foreground px-1 text-xs">{hint}</Text>}
      <ErrorText>{error}</ErrorText>
    </View>
  );
}
