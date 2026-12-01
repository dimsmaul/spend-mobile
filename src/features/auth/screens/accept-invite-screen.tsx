import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { ErrorText, Field } from '@/components/field';
import { BackButton } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { useSingleFlight } from '@/lib/use-single-flight';

import { acceptInvite, signOut, useAuthStore } from '../store';

const MIN_PASSWORD = 8;

/** Email + the code from the invitation email + a new password. */
export function AcceptInviteScreen() {
  const { t } = useI18n();
  const run = useSingleFlight();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const leave = async () => {
    // Half way through, the code has already signed in: that session is dropped.
    if (useAuthStore.getState().acceptingInvite) await signOut();
    if (router.canGoBack()) router.back();
    else router.replace('/login');
  };

  const submit = () =>
    run(async () => {
      setError(null);
      if (!email.trim() || !code.trim()) return setError(t('auth.invite.errFill'));
      // Checked first: the code is used up once it is accepted.
      if (password.length < MIN_PASSWORD) return setError(t('auth.invite.errShort'));
      setBusy(true);
      const failed = await acceptInvite(email.trim(), code.trim(), password);
      setBusy(false);
      if (failed) setError(t(failed === 'code' ? 'auth.invite.errCode' : 'auth.invite.errPassword'));
    });

  return (
    <Screen>
      <View className="items-start">
        <BackButton onPress={leave} />
      </View>

      <View className="gap-2">
        <Text className="text-3xl font-bold tracking-tight">{t('auth.invite.title')}</Text>
        <Text className="text-muted-foreground text-sm">{t('auth.invite.description')}</Text>
      </View>

      <Field label={t('auth.email')}>
        <Input
          accessibilityLabel={t('auth.email')}
          placeholder={t('auth.emailPlaceholder')}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="email"
          keyboardType="email-address"
        />
      </Field>
      <Field label={t('auth.invite.code')}>
        <Input
          accessibilityLabel={t('auth.invite.code')}
          value={code}
          onChangeText={setCode}
          autoComplete="one-time-code"
          keyboardType="number-pad"
        />
      </Field>
      <Field label={t('auth.invite.newPassword')} hint={t('auth.invite.passwordHint')}>
        <Input
          accessibilityLabel={t('auth.invite.newPassword')}
          value={password}
          onChangeText={setPassword}
          secureTextEntry
          autoComplete="new-password"
        />
      </Field>

      <ErrorText>{error}</ErrorText>

      <Button size="lg" disabled={busy} onPress={submit}>
        {busy ? (
          <ActivityIndicator className="text-primary-foreground" />
        ) : (
          <Text>{t('auth.invite.submit')}</Text>
        )}
      </Button>
    </Screen>
  );
}
