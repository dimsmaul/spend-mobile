import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';

import { AmountInput } from '@/components/amount-input';
import { Chips } from '@/components/chips';
import { ErrorText, Field } from '@/components/field';
import { SelectField } from '@/components/select-field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { useSingleFlight } from '@/lib/use-single-flight';
import type { Wallet, WalletType } from '@/types';

import type { WalletInput } from '../api/wallets';
import { INSTITUTIONS, matchInstitution } from '../domain/institutions';

const TYPES: WalletType[] = ['BANK', 'E_WALLET', 'CASH'];

/** One form for creating and editing. `onSave` throws when saving fails. */
export function WalletForm({
  wallet,
  submitLabel,
  onSave,
}: {
  wallet?: Wallet;
  submitLabel: string;
  onSave: (input: WalletInput, balanceChanged: boolean) => Promise<void>;
}) {
  const { t, errorText } = useI18n();
  const run = useSingleFlight();
  const [saveError, setSaveError] = useState<string | null>(null);
  const [institution, setInstitution] = useState(
    wallet ? matchInstitution(wallet.name, wallet.type) : 'bca',
  );

  const schema = z.object({
    type: z.enum(['BANK', 'E_WALLET', 'CASH', 'INVESTMENT']),
    name: z.string().trim().min(1, t('wallets.form.errors.nameRequired')),
    accountNumber: z.string().refine((v) => {
      const value = v.trim();
      return !value || (/^[0-9\s-]+$/.test(value) && value.length <= 32);
    }, t('wallets.form.errors.accountInvalid')),
    balance: z
      .string()
      .refine((v) => Number.isFinite(Number(v.trim())), t('wallets.form.errors.balanceInvalid')),
  });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: wallet?.type ?? 'BANK',
      name: wallet?.name ?? '',
      accountNumber: wallet?.account_number ?? '',
      // Shown in whole rupiah; the stored value is only overwritten when this field is changed.
      balance: wallet ? String(Math.round(wallet.balance)) : '',
    },
  });

  const onInstitutionChange = (code: string) => {
    const previous = INSTITUTIONS.find((i) => i.value === institution);
    const next = INSTITUTIONS.find((i) => i.value === code);
    if (!next) return;
    setInstitution(code);
    form.setValue('type', next.type);
    // Keep a label the user typed; only replace an empty or auto-filled one.
    const name = form.getValues('name');
    if (!name || name === previous?.label) form.setValue('name', next.label);
  };

  const { dirtyFields, isSubmitting } = form.formState;

  const submit = form.handleSubmit((values) =>
    run(async () => {
      setSaveError(null);
      try {
        await onSave(
          {
            type: values.type,
            name: values.name,
            account_number: values.accountNumber.trim() || null,
            balance: Number(values.balance.trim()),
          },
          !!dirtyFields.balance,
        );
      } catch (error) {
        setSaveError(errorText(error));
      }
    }),
  );

  const types = wallet?.type === 'INVESTMENT' ? [...TYPES, wallet.type] : TYPES;
  const balanceLabel = wallet ? t('wallets.form.currentBalance') : t('wallets.form.initialBalance');

  return (
    <View className="gap-4">
      <Field label={t('wallets.form.institution')}>
        <SelectField
          title={t('wallets.form.institution')}
          options={INSTITUTIONS}
          value={institution}
          onChange={onInstitutionChange}
        />
      </Field>

      <Controller
        control={form.control}
        name="type"
        render={({ field }) => (
          <Field label={t('wallets.form.type')}>
            <Chips
              options={types.map((type) => ({ value: type, label: t(`wallets.types.${type}`) }))}
              value={field.value}
              onChange={field.onChange}
            />
          </Field>
        )}
      />

      {(
        [
          {
            name: 'name',
            label: t('wallets.form.label'),
            placeholder: t('wallets.form.labelPlaceholder'),
            keyboard: 'default',
          },
          {
            name: 'accountNumber',
            label: t('wallets.form.accountNumber'),
            placeholder: t('wallets.form.accountNumberPlaceholder'),
            keyboard: 'numbers-and-punctuation',
          },
        ] as const
      ).map((input) => (
        <Controller
          key={input.name}
          control={form.control}
          name={input.name}
          render={({ field, fieldState }) => (
            <Field label={input.label} error={fieldState.error?.message}>
              <Input
                accessibilityLabel={input.label}
                placeholder={input.placeholder}
                keyboardType={input.keyboard}
                value={field.value}
                onChangeText={field.onChange}
                onBlur={field.onBlur}
              />
            </Field>
          )}
        />
      ))}

      <Controller
        control={form.control}
        name="balance"
        render={({ field, fieldState }) => (
          <Field label={balanceLabel} error={fieldState.error?.message}>
            <AmountInput
              accessibilityLabel={balanceLabel}
              // An overdrawn wallet is negative, so this keyboard has to offer a minus.
              keyboardType="numbers-and-punctuation"
              placeholder="0"
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          </Field>
        )}
      />

      <ErrorText>{saveError}</ErrorText>

      <Button size="lg" disabled={isSubmitting} onPress={() => submit()}>
        <Text>{submitLabel}</Text>
      </Button>
    </View>
  );
}
