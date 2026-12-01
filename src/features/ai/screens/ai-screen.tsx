import { useState } from 'react';
import { ActivityIndicator, Linking } from 'react-native';

import { Chips } from '@/components/chips';
import { DetailRows } from '@/components/detail-rows';
import { ErrorText, Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { useSingleFlight } from '@/lib/use-single-flight';

import { useAiStatus, useSaveAi, type AiStatus, type Provider } from '../api/ai';

const NAMES: Record<Provider, string> = { openrouter: 'OpenRouter', anthropic: 'Anthropic' };
const KEY_PAGES: Record<Provider, string> = {
  openrouter: 'https://openrouter.ai/settings/keys',
  anthropic: 'https://platform.claude.com/settings/keys',
};

function Settings({ status }: { status: AiStatus }) {
  const { t, errorText } = useI18n();
  const save = useSaveAi();
  const run = useSingleFlight();
  const [provider, setProvider] = useState<Provider>(status.provider);
  const [key, setKey] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const chosen = status.providers.find((p) => p.id === provider)!;

  const submit = () =>
    run(async () => {
      setError(null);
      setSaved(false);
      if (!key.trim() && !chosen.hasKey) return setError(t('ai.errors.no_key'));
      try {
        await save.mutateAsync({ provider, key: key.trim() });
        setKey('');
        setSaved(true);
      } catch (err) {
        setError(errorText(err));
      }
    });

  return (
    <>
      <Field label={t('ai.provider')}>
        <Chips<Provider>
          options={status.providers.map((p) => ({ value: p.id, label: NAMES[p.id] }))}
          value={provider}
          onChange={(next) => {
            setProvider(next);
            setKey('');
            setError(null);
            setSaved(false);
          }}
        />
      </Field>
      <DetailRows
        rows={[
          [t('ai.model'), chosen.model],
          [t('ai.keyStatus'), t(chosen.hasKey ? 'ai.keySaved' : 'ai.keyMissing')],
          [t('ai.inUse'), NAMES[status.provider]],
        ]}
      />
      <Field label={t('ai.key')} hint={chosen.hasKey ? t('ai.keyKeep') : undefined}>
        <Input
          accessibilityLabel={t('ai.key')}
          value={key}
          onChangeText={setKey}
          secureTextEntry
          autoCapitalize="none"
          autoCorrect={false}
        />
      </Field>
      <Button variant="outline" onPress={() => Linking.openURL(KEY_PAGES[provider])}>
        <Text>{t('ai.getKey', { name: NAMES[provider] })}</Text>
      </Button>
      <ErrorText>{error}</ErrorText>
      {saved && <Text className="text-muted-foreground text-sm">{t('ai.saved')}</Text>}
      <Button size="lg" disabled={save.isPending} onPress={submit}>
        {save.isPending ? (
          <ActivityIndicator className="text-primary-foreground" />
        ) : (
          <Text>{t('ai.save')}</Text>
        )}
      </Button>
    </>
  );
}

export function AiScreen() {
  const { t, errorText } = useI18n();
  const status = useAiStatus();

  return (
    <Screen>
      <PageHeader title={t('ai.title')} />
      <Text className="text-muted-foreground text-sm">{t('ai.description')}</Text>
      {status.error && <ErrorText>{errorText(status.error)}</ErrorText>}
      {!status.data ? (
        !status.isError && <LoadState failed={false} />
      ) : (
        <Settings status={status.data} />
      )}
    </Screen>
  );
}
