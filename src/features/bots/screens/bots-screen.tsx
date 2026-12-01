import { useQueryClient } from '@tanstack/react-query';
import { Gamepad2, MessageCircle, Send, type LucideIcon } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { AppState, Linking, View } from 'react-native';

import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { confirm } from '@/lib/confirm';
import { useSingleFlight } from '@/lib/use-single-flight';

import { connectBot, useBots, useDisconnectBot, type Bot, type Platform } from '../api/bots';
import { BotSetupForm } from '../components/bot-setup-form';

const LOOK: Record<Platform, { icon: LucideIcon; name: string }> = {
  telegram: { icon: Send, name: 'Telegram' },
  discord: { icon: Gamepad2, name: 'Discord' },
  whatsapp: { icon: MessageCircle, name: 'WhatsApp' },
};

function BotCard({ bot }: { bot: Bot }) {
  const { t, errorText } = useI18n();
  const disconnect = useDisconnectBot();
  const run = useSingleFlight();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  /** The setup form: the first time through "Connect", later to replace the bot. */
  const [settingUp, setSettingUp] = useState(false);
  const { icon, name } = LOOK[bot.platform];

  const attempt = (action: () => Promise<void>) =>
    run(async () => {
      setError(null);
      setBusy(true);
      try {
        await action();
      } catch (err) {
        setError(errorText(err));
      } finally {
        setBusy(false);
      }
    });

  const connect = () =>
    attempt(async () => {
      await Linking.openURL(await connectBot(bot.platform));
    });

  const remove = () =>
    attempt(async () => {
      const question = t('bots.disconnectConfirm', { name });
      if (!(await confirm(question, t('bots.disconnect'), t('common.cancel')))) return;
      await disconnect.mutateAsync(bot.platform);
    });

  return (
    <View className="bg-card border-border gap-3 rounded-3xl border p-4">
      <View className="flex-row items-center gap-3">
        <View className="bg-muted h-12 w-12 items-center justify-center rounded-full">
          <Icon as={icon} size={22} />
        </View>
        <View className="flex-1">
          <Text className="font-semibold">{name}</Text>
          <Text className="text-muted-foreground text-xs">
            {bot.linked
              ? t('bots.connectedAs', { label: bot.label || name })
              : t(bot.available ? `bots.hint.${bot.platform}` : 'bots.firstTime')}
          </Text>
        </View>
      </View>
      {settingUp ? (
        <>
          <BotSetupForm platform={bot.platform} name={name} onDone={() => setSettingUp(false)} />
          <Button variant="ghost" onPress={() => setSettingUp(false)}>
            <Text>{t('common.cancel')}</Text>
          </Button>
        </>
      ) : bot.linked ? (
        <Button variant="outline" disabled={busy} onPress={remove}>
          <Text className="text-destructive">{t('bots.disconnect')}</Text>
        </Button>
      ) : (
        <Button disabled={busy} onPress={bot.available ? connect : () => setSettingUp(true)}>
          <Text>{t('bots.connect')}</Text>
        </Button>
      )}
      {!settingUp && bot.available && (
        <Button variant="ghost" onPress={() => setSettingUp(true)}>
          <Text className="text-muted-foreground">{t('bots.replace')}</Text>
        </Button>
      )}
      <ErrorText>{error}</ErrorText>
    </View>
  );
}

export function BotsScreen() {
  const { t, errorText } = useI18n();
  const client = useQueryClient();
  const bots = useBots();
  const [refreshing, setRefreshing] = useState(false);

  // Linking finishes in the chat app, so the status is read again on the way back.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') client.invalidateQueries({ queryKey: ['bots'] });
    });
    return () => subscription.remove();
  }, [client]);

  const refresh = async () => {
    setRefreshing(true);
    await bots.refetch();
    setRefreshing(false);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <PageHeader title={t('bots.title')} />
      <Text className="text-muted-foreground text-sm">{t('bots.description')}</Text>
      {bots.error && <ErrorText>{errorText(bots.error)}</ErrorText>}
      {!bots.data ? (
        !bots.isError && <LoadState failed={false} />
      ) : (
        bots.data.map((bot) => <BotCard key={bot.platform} bot={bot} />)
      )}
      <Text className="text-muted-foreground text-xs">{t('bots.privacy')}</Text>
    </Screen>
  );
}
