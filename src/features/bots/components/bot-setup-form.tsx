import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { ActivityIndicator, Linking, View } from 'react-native';

import { ErrorText, Field } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { useSingleFlight } from '@/lib/use-single-flight';

import { setUpBot, type ManualStep, type Platform } from '../api/bots';

/** What each platform needs, and where those values are made. */
const SETUP = {
  // `text` leaves the command typed in, ready to send.
  telegram: { portal: 'https://t.me/BotFather?text=%2Fnewbot', fields: ['token'] },
  discord: {
    portal: 'https://discord.com/developers/applications',
    fields: ['bot_token', 'client_secret'],
  },
  whatsapp: {
    portal: 'https://developers.facebook.com/apps',
    fields: ['token', 'phone_number_id', 'waba_id', 'app_secret'],
  },
} as const;

const HIDDEN = new Set(['token', 'bot_token', 'client_secret', 'app_secret']);

/**
 * Done once per platform, for everyone. The values go to the server and are never shown again.
 */
export function BotSetupForm({
  platform,
  name,
  onDone,
}: {
  platform: Platform;
  name: string;
  /** The values are saved and nothing is left to do here. */
  onDone: () => void;
}) {
  const { t, errorText } = useI18n();
  const client = useQueryClient();
  const run = useSingleFlight();
  const [values, setValues] = useState<Record<string, string>>({});
  const [manual, setManual] = useState<ManualStep[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const { portal, fields } = SETUP[platform];

  /** Reads the status first, so the card already offers "Connect" when the form closes. */
  const finish = async () => {
    await client.invalidateQueries({ queryKey: ['bots'] });
    onDone();
  };

  const save = () =>
    run(async () => {
      setError(null);
      if (fields.some((key) => !values[key]?.trim())) return setError(t('bots.setup.errFill'));
      setBusy(true);
      try {
        const result = await setUpBot(platform, values);
        setValues({});
        if (result.manual) setManual(result.manual);
        else {
          await Linking.openURL(result.url!);
          await finish();
        }
      } catch (err) {
        setError(errorText(err));
      } finally {
        setBusy(false);
      }
    });

  if (manual) {
    return (
      <View className="gap-3">
        <Text className="text-sm">{t(`bots.setup.manual.${platform === 'discord' ? 'discord' : 'whatsapp'}`)}</Text>
        {manual.map((step) => (
          <View key={step.name} className="bg-muted gap-1 rounded-3xl p-4">
            <Text className="text-muted-foreground text-xs">{t(`bots.setup.values.${step.name}`)}</Text>
            <Text selectable className="text-xs">
              {step.value}
            </Text>
          </View>
        ))}
        <Button variant="outline" onPress={() => Linking.openURL(portal)}>
          <Text>{t('bots.setup.open', { name })}</Text>
        </Button>
        <Button onPress={finish}>
          <Text>{t('bots.setup.manualDone')}</Text>
        </Button>
      </View>
    );
  }

  return (
    <View className="gap-3">
      <Text className="text-muted-foreground text-sm">{t(`bots.setup.steps.${platform}`)}</Text>
      <Button variant="outline" onPress={() => Linking.openURL(portal)}>
        <Text>{t('bots.setup.open', { name })}</Text>
      </Button>
      {fields.map((key) => (
        <Field key={key} label={t(`bots.setup.fields.${key}`)}>
          <Input
            accessibilityLabel={t(`bots.setup.fields.${key}`)}
            value={values[key] ?? ''}
            onChangeText={(text) => setValues((current) => ({ ...current, [key]: text }))}
            autoCapitalize="none"
            autoCorrect={false}
            secureTextEntry={HIDDEN.has(key)}
          />
        </Field>
      ))}
      <ErrorText>{error}</ErrorText>
      <Button disabled={busy} onPress={save}>
        {busy ? (
          <ActivityIndicator className="text-primary-foreground" />
        ) : (
          <Text>{t('bots.connect')}</Text>
        )}
      </Button>
    </View>
  );
}
