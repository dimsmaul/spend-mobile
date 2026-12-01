import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { ActivityIndicator, View } from 'react-native';
import { z } from 'zod';

import { ErrorText, Field } from '@/components/field';
import { BackButton } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';

import { signIn } from '../store';

const schema = z.object({ email: z.string().trim().min(1), password: z.string().min(1) });

/** Same page frame, fields and buttons as every other form in the app. */
export function LoginScreen() {
  const { t } = useI18n();
  const [error, setError] = useState<string | null>(null);
  const { control, handleSubmit, formState } = useForm<z.infer<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: { email: '', password: '' },
  });

  const submit = handleSubmit(
    async ({ email, password }) => {
      setError(null);
      const { failed } = await signIn(email, password);
      if (failed) setError(t('auth.signInFailed'));
    },
    () => setError(t('auth.fillBoth')),
  );

  return (
    <Screen>
      <View className="items-start">
        <BackButton
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))}
        />
      </View>

      <View className="gap-2">
        <Text className="text-3xl font-bold tracking-tight">{t('auth.title')}</Text>
        <Text className="text-muted-foreground text-sm">{t('auth.loginDescription')}</Text>
      </View>

      <Controller
        control={control}
        name="email"
        render={({ field }) => (
          <Field label={t('auth.email')}>
            <Input
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder={t('auth.emailPlaceholder')}
              accessibilityLabel={t('auth.email')}
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              keyboardType="email-address"
            />
          </Field>
        )}
      />
      <Controller
        control={control}
        name="password"
        render={({ field }) => (
          <Field label={t('auth.password')}>
            <Input
              value={field.value}
              onChangeText={field.onChange}
              onBlur={field.onBlur}
              placeholder={t('auth.password')}
              accessibilityLabel={t('auth.password')}
              secureTextEntry
              autoComplete="current-password"
              returnKeyType="go"
              onSubmitEditing={() => submit()}
            />
          </Field>
        )}
      />

      <ErrorText>{error}</ErrorText>

      <Button size="lg" disabled={formState.isSubmitting} onPress={() => submit()}>
        {formState.isSubmitting ? (
          <ActivityIndicator className="text-primary-foreground" />
        ) : (
          <Text>{t('auth.signIn')}</Text>
        )}
      </Button>
      <Button variant="ghost" onPress={() => router.push('/accept-invite')}>
        <Text>{t('auth.invite.haveCode')}</Text>
      </Button>
    </Screen>
  );
}
