import { Input } from '@/components/ui/input';
import { useI18n } from '@/i18n';
import { groupDigits, readAmountInput } from '@/lib/amount';

/** A money field: shows thousands separators while `value` stays plain digits. */
export function AmountInput({
  value,
  onChange,
  ...props
}: Omit<React.ComponentProps<typeof Input>, 'value' | 'onChange' | 'onChangeText'> & {
  value: string;
  onChange: (value: string) => void;
}) {
  const { locale } = useI18n();
  // The same separator as the amounts shown elsewhere in the app.
  const shown = groupDigits(value, locale === 'id' ? '.' : ',');

  return (
    <Input
      keyboardType="number-pad"
      {...props}
      value={shown}
      onChangeText={(text) => onChange(readAmountInput(text, shown))}
    />
  );
}
