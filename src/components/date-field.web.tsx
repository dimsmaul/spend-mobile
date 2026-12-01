import { useState } from 'react';

import { Input } from '@/components/ui/input';
import { isDateString } from '@/lib/date';

/** The native picker has no web version, so web types the date as YYYY-MM-DD. */
export function DateField({
  value,
  onChange,
  label,
}: {
  value: string;
  onChange: (value: string) => void;
  label: string;
}) {
  const [text, setText] = useState(value);

  return (
    <Input
      accessibilityLabel={label}
      value={text}
      placeholder="YYYY-MM-DD"
      onChangeText={(next) => {
        setText(next);
        if (isDateString(next)) onChange(next);
      }}
      onBlur={() => setText(value)}
    />
  );
}
