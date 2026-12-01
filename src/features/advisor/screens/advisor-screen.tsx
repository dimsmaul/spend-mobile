import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { ArrowUp, ChevronLeft, ChevronRight, History } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Pressable, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { PageHeader } from '@/components/page-header';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Input } from '@/components/ui/input';
import { Text } from '@/components/ui/text';
import { useCutoff } from '@/features/cutoff/api/cutoff';
import {
  addMonths,
  DEFAULT_CUTOFF,
  periodEnd,
  periodOf,
  periodStart,
  todayLocal,
} from '@/features/cutoff/domain/cutoff';
import { useI18n } from '@/i18n';
import { useSingleFlight } from '@/lib/use-single-flight';
import { cn } from '@/lib/utils';

import { askAdvisor, loadContextData, saveExchange, useMessages } from '../api/advisor';
import { openChat, useChatSession } from '../api/chat-session';
import { buildContext, MAX_CONTEXT } from '../domain/context';
import {
  completeMention,
  findMentions,
  mentionWord,
  PERIOD_KINDS,
  suggestMentions,
} from '../domain/mentions';

function Bubble({ mine, children }: { mine: boolean; children: string }) {
  return (
    <View
      className={cn(
        'max-w-[88%] rounded-3xl px-4 py-3',
        mine ? 'bg-primary self-end' : 'bg-card border-border self-start border',
      )}>
      <Text selectable className={cn('text-sm leading-6', mine && 'text-primary-foreground')}>
        {children}
      </Text>
    </View>
  );
}

/** Chat about your money. Only the records mentioned with "@" are sent along. */
export function AdvisorScreen() {
  const { t, locale, errorText, formatMonth } = useI18n();
  const insets = useSafeAreaInsets();
  const client = useQueryClient();
  const choice = useChatSession((s) => s.choice);
  const messages = useMessages(choice);
  const cutoffQuery = useCutoff();
  const run = useSingleFlight();
  const scroll = useRef<React.ComponentRef<typeof ScrollView>>(null);
  const [text, setText] = useState('');
  const [monthsBack, setMonthsBack] = useState(0);
  // The question being answered, and how long the chat was when it was sent.
  const [pending, setPending] = useState<{ text: string; after: number } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const cutoff = cutoffQuery.data ?? DEFAULT_CUTOFF;
  const label = addMonths(periodOf(todayLocal(), cutoff), -monthsBack);
  const period = { label, start: periodStart(label, cutoff), end: periodEnd(label, cutoff) };
  const mentions = findMentions(text);
  const suggestions = suggestMentions(text, locale);
  const usesPeriod = mentions.some((kind) => PERIOD_KINDS.includes(kind));

  const send = () =>
    run(async () => {
      const question = text.trim();
      // The period must follow the saved cut-off, so wait until it is known.
      if (!question || cutoffQuery.isPending) return;
      setError(null);
      setPending({ text: question, after: messages.data?.length ?? 0 });
      // The bubble takes over the question, so the box is free right away.
      setText('');
      try {
        const kinds = findMentions(question);
        const data = await loadContextData(client, kinds, period);
        const context = buildContext(kinds, data, period, todayLocal());
        if (context.length > MAX_CONTEXT) throw new Error('advisor.errors.context_too_long');
        const answer = await askAdvisor({
          message: question,
          context,
          history: (messages.data ?? []).slice(-10).map(({ role, text: body }) => ({
            role,
            text: body,
          })),
        });
        const session = await saveExchange(question, answer, choice);
        // Stay in the chat this went into (the history button is off while sending).
        openChat(session);
        await client.invalidateQueries({ queryKey: ['advisor'] });
        setMonthsBack(0);
      } catch (err) {
        // The question goes back into the box, so it can be sent again.
        setText(question);
        setError(errorText(err));
      } finally {
        setPending(null);
      }
    });

  return (
    <KeyboardAvoidingView
      behavior="padding"
      className="bg-background flex-1"
      style={{ paddingTop: insets.top + 16 }}>
      <View className="w-full max-w-xl self-center px-5 pb-3">
        <PageHeader
          title={t('advisor.title')}
          right={
            <Button
              variant="ghost"
              size="icon"
              className="-mr-2.5 active:bg-transparent active:opacity-50 dark:active:bg-transparent"
              accessibilityLabel={t('advisor.history')}
              disabled={!!pending}
              onPress={() => router.push('/advisor-history')}>
              <Icon as={History} size={24} />
            </Button>
          }
        />
      </View>

      <ScrollView
        ref={scroll}
        className="flex-1"
        contentContainerClassName="w-full max-w-xl gap-3 self-center px-5 pb-4"
        keyboardShouldPersistTaps="handled"
        onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
        {!messages.data ? (
          <LoadState failed={messages.isError} />
        ) : (
          <>
            <Bubble mine={false}>{t('advisor.greeting')}</Bubble>
            {messages.data.map((message) => (
              <Bubble key={message.id} mine={message.role === 'user'}>
                {message.text}
              </Bubble>
            ))}
            {pending && (
              <>
                {/* hidden once the saved question has arrived, so it never shows twice */}
                {messages.data.length <= pending.after && <Bubble mine>{pending.text}</Bubble>}
                <View className="flex-row items-center gap-2 self-start py-2">
                  <ActivityIndicator className="text-muted-foreground" />
                  <Text className="text-muted-foreground text-sm">{t('advisor.typing')}</Text>
                </View>
              </>
            )}
            {messages.data.length === 0 && !pending && (
              <View className="gap-2">
                {(['advisor.prompt1', 'advisor.prompt2', 'advisor.prompt3'] as const).map((key) => (
                  <Button
                    key={key}
                    variant="outline"
                    className="h-auto py-3"
                    onPress={() => setText(t(key))}>
                    <Text className="flex-1 text-sm">{t(key)}</Text>
                  </Button>
                ))}
              </View>
            )}
          </>
        )}
      </ScrollView>

      <View
        className="border-border bg-background w-full max-w-xl gap-2 self-center border-t px-5 pt-3"
        style={{ paddingBottom: insets.bottom + 12 }}>
        <ErrorText>{error}</ErrorText>

        {suggestions.length > 0 ? (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerClassName="gap-2"
            keyboardShouldPersistTaps="handled">
            {suggestions.map((kind) => (
              <Pressable
                key={kind}
                role="button"
                onPress={() => setText(completeMention(text, kind, locale))}
                className="bg-card border-border active:bg-muted h-10 justify-center rounded-full border px-4">
                <Text className="text-sm font-medium">@{mentionWord(kind, locale)}</Text>
              </Pressable>
            ))}
          </ScrollView>
        ) : (
          // What leaves the app with the next message.
          <Text className="text-muted-foreground px-1 text-xs">
            {mentions.length
              ? t('advisor.sending', {
                  list: mentions.map((kind) => `@${mentionWord(kind, locale)}`).join(', '),
                })
              : t('advisor.sendingNothing')}
          </Text>
        )}

        {usesPeriod && (
          <View className="flex-row items-center gap-2">
            <Button
              variant="outline"
              size="icon"
              accessibilityLabel={t('cutoff.previousMonth')}
              onPress={() => setMonthsBack(monthsBack + 1)}>
              <Icon as={ChevronLeft} size={18} />
            </Button>
            <Text className="flex-1 text-center text-sm font-medium">{formatMonth(label)}</Text>
            <Button
              variant="outline"
              size="icon"
              accessibilityLabel={t('cutoff.nextMonth')}
              disabled={monthsBack === 0}
              onPress={() => setMonthsBack(monthsBack - 1)}>
              <Icon as={ChevronRight} size={18} />
            </Button>
          </View>
        )}

        <View className="flex-row items-end gap-2">
          <Input
            multiline
            className="h-auto max-h-32 min-h-14 flex-1 rounded-3xl py-4"
            accessibilityLabel={t('advisor.placeholder')}
            placeholder={t('advisor.placeholder')}
            value={text}
            onChangeText={setText}
            editable={!pending}
            maxLength={4000}
          />
          <Button
            className="h-14 w-14 px-0"
            accessibilityLabel={t('advisor.send')}
            disabled={!text.trim() || !!pending || !messages.data}
            onPress={send}>
            <Icon as={ArrowUp} size={22} className="text-primary-foreground" />
          </Button>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
