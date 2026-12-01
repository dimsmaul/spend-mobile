import { useQueryClient } from '@tanstack/react-query';
import { router } from 'expo-router';
import { useIncomingShare } from 'expo-sharing';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import { ErrorText } from '@/components/field';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { fetchCategories, STANDARD_CATEGORIES } from '@/features/categories/api/categories';
import { todayLocal } from '@/features/cutoff/domain/cutoff';
import { addSharedDraft } from '@/features/inbox/api/inbox';
import { analyzeReceipt } from '@/features/scan/api/analyze';
import { readText } from '@/features/scan/api/ocr';
import { parseReceipt } from '@/features/scan/domain/receipt';
import { useI18n } from '@/i18n';
import { features } from '@/lib/features';

import { pickShared, type Shared } from '../domain/shared';

type Mode = 'smart' | 'local';

/**
 * Reads what was shared and puts it in the inbox, without asking anything. The picture stays on
 * the phone: only its text goes to the AI. Build only.
 */
function Intake() {
  const { t, errorText } = useI18n();
  const client = useQueryClient();
  const { resolvedSharedPayloads, isResolving, error: shareError, clearSharedPayloads } =
    useIncomingShare();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  /** The share already handled, so that a re-render never adds it twice. */
  const handled = useRef<string | null>(null);
  const recognised = useRef<string | null>(null);

  const key = resolvedSharedPayloads.map((item) => item.value).join('|');
  const shared = pickShared(resolvedSharedPayloads);

  const process = useCallback(
    async (item: Shared, mode: Mode) => {
      setError(null);
      setBusy(true);
      try {
        const text =
          recognised.current ?? (item.kind === 'image' ? await readText(item.uri) : item.text);
        recognised.current = text;
        // An unreadable category list falls back to the built-in names.
        const stored = await fetchCategories().catch(() => []);
        const names = stored.length > 0 ? stored.map((c) => c.name) : STANDARD_CATEGORIES;
        const today = todayLocal();
        const receipt =
          mode === 'smart'
            ? await analyzeReceipt(text, today, names)
            : parseReceipt(text, today);
        await addSharedDraft(receipt, { today, fallbackName: t('share.defaultName') });
        await client.invalidateQueries({ queryKey: ['inbox'] });
        clearSharedPayloads();
        router.replace('/inbox');
      } catch (err) {
        setError(errorText(err));
      } finally {
        setBusy(false);
      }
    },
    [client, clearSharedPayloads, errorText, t],
  );

  useEffect(() => {
    if (!shared || handled.current === key) return;
    handled.current = key;
    recognised.current = null;
    process(shared, 'smart');
    // `shared` is rebuilt on every render; `key` says when it is really something new.
  }, [key, process]);

  const leave = () => {
    clearSharedPayloads();
    goBack();
  };

  const nothing = !isResolving && !busy && !error && !shared;

  return (
    <>
      {(isResolving || busy) && (
        <View className="items-center gap-3 py-10">
          <ActivityIndicator className="text-muted-foreground" />
          <Text className="text-muted-foreground text-sm">{t('share.working')}</Text>
        </View>
      )}
      <ErrorText>{shareError ? t('share.errors.unreadable') : error}</ErrorText>
      {nothing && (
        <Text className="text-muted-foreground py-6 text-center text-sm">
          {t('share.errors.unsupportedType')}
        </Text>
      )}
      {!busy && error && shared && (
        <>
          <Button size="lg" onPress={() => process(shared, 'smart')}>
            <Text>{t('scan.retry')}</Text>
          </Button>
          {/* Needs no AI: the text is sorted on the phone. */}
          <Button variant="outline" size="lg" onPress={() => process(shared, 'local')}>
            <Text>{t('scan.useLocal')}</Text>
          </Button>
        </>
      )}
      {!busy && !isResolving && (
        <Button variant="ghost" onPress={leave}>
          <Text>{t('common.cancel')}</Text>
        </Button>
      )}
    </>
  );
}

export function ShareScreen() {
  const { t } = useI18n();

  return (
    <Screen>
      <PageHeader title={t('share.title')} />
      {features.receiptScan ? (
        <Intake />
      ) : (
        <Text className="text-muted-foreground text-center text-sm">{t('scan.buildOnlyHint')}</Text>
      )}
    </Screen>
  );
}
