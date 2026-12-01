import { useState } from 'react';

import { ErrorText, Field } from '@/components/field';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { useSingleFlight } from '@/lib/use-single-flight';

import { useMemberAction } from '../api/members';

export function InviteMemberScreen() {
  const { t, errorText } = useI18n();
  const act = useMemberAction();
  const run = useSingleFlight();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);

  const submit = () =>
    run(async () => {
      setError(null);
      if (!name.trim() || !email.trim()) return setError(t('members.errors.required'));
      try {
        await act.mutateAsync({ action: 'invite', name: name.trim(), email: email.trim() });
        goBack();
      } catch (err) {
        setError(errorText(err));
      }
    });

  return (
    <Screen>
      <PageHeader title={t('members.invite')} />
      <Text className="text-muted-foreground text-sm">{t('members.inviteHint')}</Text>
      <Field label={t('members.name')}>
        <Input accessibilityLabel={t('members.name')} value={name} onChangeText={setName} />
      </Field>
      <Field label={t('auth.email')}>
        <Input
          accessibilityLabel={t('auth.email')}
          placeholder={t('auth.emailPlaceholder')}
          value={email}
          onChangeText={setEmail}
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="email-address"
        />
      </Field>
      <ErrorText>{error}</ErrorText>
      <Button size="lg" disabled={act.isPending} onPress={submit}>
        <Text>{t('members.send')}</Text>
      </Button>
    </Screen>
  );
}
