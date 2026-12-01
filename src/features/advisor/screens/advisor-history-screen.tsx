import { Check, Plus } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { toDateString } from '@/lib/date';

import { useSessions } from '../api/advisor';
import { openChat, useChatSession, type SessionChoice } from '../api/chat-session';

/** Past chats, newest first, and the way to start a new one. */
export function AdvisorHistoryScreen() {
  const { t, formatLongDate } = useI18n();
  const sessions = useSessions();
  const choice = useChatSession((s) => s.choice);
  // "Following the newest" means the first in the list is the open one.
  const openId = choice === undefined ? sessions.data?.[0]?.id : choice;

  const pick = (next: SessionChoice) => {
    openChat(next);
    goBack();
  };

  return (
    <Screen sheet>
      <PageHeader sheet title={t('advisor.history')} />
      <Button onPress={() => pick(null)}>
        <Icon as={Plus} size={18} className="text-primary-foreground" />
        <Text>{t('advisor.newChat')}</Text>
      </Button>

      {!sessions.data ? (
        <LoadState failed={sessions.isError} />
      ) : (
        <>
          {sessions.isError && <ErrorText>{t('common.loadFailed')}</ErrorText>}
          {sessions.data.length === 0 && (
            <Text className="text-muted-foreground py-6 text-center text-sm">
              {t('advisor.historyEmpty')}
            </Text>
          )}
          {sessions.data.map((session) => (
            <Pressable
              key={session.id}
              role="button"
              aria-selected={session.id === openId}
              onPress={() => pick(session.id)}
              className="bg-card border-border active:bg-muted flex-row items-center gap-3 rounded-3xl border p-4">
              <View className="flex-1 gap-1">
                <Text className="font-semibold" numberOfLines={2}>
                  {session.title || t('advisor.untitled')}
                </Text>
                <Text className="text-muted-foreground text-xs">
                  {/* The stored time is UTC; show the day it was here. */}
                  {`${formatLongDate(toDateString(new Date(session.createdAt)))} · ${t(
                    'advisor.messageCount',
                    { count: String(session.messages) },
                  )}`}
                </Text>
              </View>
              {session.id === openId && (
                <View className="bg-primary h-6 w-6 items-center justify-center rounded-full">
                  <Icon as={Check} size={14} className="text-primary-foreground" />
                </View>
              )}
            </Pressable>
          ))}
        </>
      )}
    </Screen>
  );
}
