import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { View } from 'react-native';
import { z } from 'zod';

import { AmountInput } from '@/components/amount-input';
import { ErrorText, Field } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { parseAmount } from '@/lib/amount';
import { useSingleFlight } from '@/lib/use-single-flight';
import type { Budget } from '@/types';

import type { BudgetInput } from '../api/budgets';
import { CategoryPicker } from './category-picker';

/** One form for creating and editing. `onSave` throws when saving fails. */
export function BudgetForm({
  budget,
  submitLabel,
  onSave,
}: {
  budget?: Budget;
  submitLabel: string;
  onSave: (input: BudgetInput) => Promise<void>;
}) {
  const { t, errorText } = useI18n();
  const run = useSingleFlight();
  const [saveError, setSaveError] = useState<string | null>(null);

  const schema = z.object({
    category: z.string().trim().min(1, t('budget.errors.categoryRequired')),
    target: z.string().refine((v) => parseAmount(v) > 0, t('budget.errors.targetRequired')),
    category_ids: z.array(z.string()),
  });

  const form = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      category: budget?.category ?? '',
      target: budget ? String(Math.round(budget.target_amount)) : '',
      category_ids: budget?.category_ids ?? [],
    },
  });

  const submit = form.handleSubmit(({ target, ...values }) =>
    run(async () => {
      setSaveError(null);
      try {
        await onSave({ ...values, target_amount: parseAmount(target) });
      } catch (error) {
        setSaveError(errorText(error));
      }
    }),
  );

  return (
    <View className="gap-4">
      <Controller
        control={form.control}
        name="category"
        render={({ field, fieldState }) => (
          <Field label={t('budget.categoryName')} error={fieldState.error?.message}>
            <Input
              accessibilityLabel={t('budget.categoryName')}
              placeholder={t('budget.createCategoryPh')}
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
            />
          </Field>
        )}
      />
      <Controller
        control={form.control}
        name="target"
        render={({ field, fieldState }) => (
          <Field label={t('budget.limitAmount')} error={fieldState.error?.message}>
            <AmountInput
              accessibilityLabel={t('budget.limitAmount')}
              placeholder={t('budget.limitPh')}
              value={field.value}
              onChange={field.onChange}
              onBlur={field.onBlur}
            />
          </Field>
        )}
      />
      <Controller
        control={form.control}
        name="category_ids"
        render={({ field }) => (
          <Field label={t('budget.coveredCategories')}>
            <CategoryPicker value={field.value} onChange={field.onChange} />
          </Field>
        )}
      />

      <ErrorText>{saveError}</ErrorText>
      <Button size="lg" disabled={form.formState.isSubmitting} onPress={() => submit()}>
        <Text>{submitLabel}</Text>
      </Button>
    </View>
  );
}
