import { Camera, ChevronDown, ChevronUp } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Image, View } from 'react-native';

import { DetailRows } from '@/components/detail-rows';
import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { STANDARD_CATEGORIES, useCategories } from '@/features/categories/api/categories';
import { todayLocal } from '@/features/cutoff/domain/cutoff';
import { useCreateTransaction } from '@/features/transactions/api/transactions';
import { TransactionForm } from '@/features/transactions/components/transaction-form';
import { useWallets } from '@/features/wallets/api/wallets';
import { useI18n } from '@/i18n';
import { features } from '@/lib/features';
import { useSingleFlight } from '@/lib/use-single-flight';

import { analyzeReceipt } from '../api/analyze';
import { readText } from '../api/ocr';
import { pickFromGallery } from '../api/pick-photo';
import { CameraStage, type Mode } from '../components/camera-stage';
import { parseReceipt, type ScannedReceipt } from '../domain/receipt';

type Stage = 'idle' | 'ocr' | 'ai';

interface Result {
  /** Changes on every reading, so the form starts again from the new values. */
  key: number;
  receipt: ScannedReceipt;
  readBy: Mode;
}

/** Photo -> text on the phone -> (smart: AI) -> a form to check before anything is saved. */
function Scanner() {
  const { t, errorText, formatCurrency } = useI18n();
  const wallets = useWallets();
  const categories = useCategories();
  const create = useCreateTransaction();
  const run = useSingleFlight();
  const [mode, setMode] = useState<Mode>('smart');
  const [stage, setStage] = useState<Stage>('idle');
  const [photo, setPhoto] = useState<string | null>(null);
  const [text, setText] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [showText, setShowText] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const busy = stage !== 'idle';

  const show = (receipt: ScannedReceipt, readBy: Mode) =>
    setResult((current) => ({ key: (current?.key ?? 0) + 1, receipt, readBy }));

  /** Turns recognised text into a result with the chosen mode. */
  const understand = async (recognised: string, using: Mode) => {
    if (using === 'fast') return show(parseReceipt(recognised, todayLocal()), 'fast');
    setStage('ai');
    // An unreadable category list falls back to the built-in names.
    const stored = (categories.data ?? []).map((c) => c.name);
    const names = stored.length > 0 ? stored : STANDARD_CATEGORIES;
    show(await analyzeReceipt(recognised, todayLocal(), names), 'smart');
  };

  const attempt = (action: () => Promise<void>) =>
    run(async () => {
      setError(null);
      try {
        await action();
      } catch (err) {
        setError(errorText(err));
      } finally {
        setStage('idle');
      }
    });

  const read = async (uri: string) => {
    setPhoto(uri);
    setText(null);
    setResult(null);
    setShowText(false);
    setStage('ocr');
    const recognised = await readText(uri);
    setText(recognised);
    await understand(recognised, mode);
  };

  const choose = () =>
    attempt(async () => {
      const uri = await pickFromGallery();
      if (uri) await read(uri);
    });

  const retake = () => {
    setPhoto(null);
    setError(null);
  };

  if (!photo) {
    return (
      <CameraStage
        mode={mode}
        onModeChange={setMode}
        onPhoto={(uri) => attempt(() => read(uri))}
        onGallery={choose}
        error={error}
      />
    );
  }

  return (
    <Screen>
      <PageHeader title={t('scan.title')} />
      <View className="bg-muted h-56 overflow-hidden rounded-3xl">
        <Image
          source={{ uri: photo }}
          accessibilityLabel={t('scan.photo')}
          resizeMode="contain"
          style={{ flex: 1 }}
        />
      </View>
      <Button variant="outline" size="lg" disabled={busy} onPress={retake}>
        <Icon as={Camera} size={20} />
        <Text>{t('scan.retake')}</Text>
      </Button>
      {busy && (
        <View className="flex-row items-center justify-center gap-2 py-2">
          <ActivityIndicator className="text-muted-foreground" />
          <Text className="text-muted-foreground text-sm">
            {stage === 'ocr' ? t('scan.reading') : t('scan.analyzing')}
          </Text>
        </View>
      )}

      <ErrorText>{error}</ErrorText>
      {error && text && !busy && (
        <View className="gap-3">
          {mode === 'smart' && (
            <Button variant="outline" onPress={() => attempt(() => understand(text, 'smart'))}>
              <Text>{t('scan.retry')}</Text>
            </Button>
          )}
          {/* The text is already there, so this needs no network. */}
          <Button variant="outline" onPress={() => attempt(() => understand(text, 'fast'))}>
            <Text>{t('scan.useLocal')}</Text>
          </Button>
        </View>
      )}

      {result && !busy && (
        <>
          <Text className="text-xl font-semibold">{t('scan.review')}</Text>
          <Text className="text-muted-foreground text-xs">
            {result.readBy === 'smart' ? t('scan.readByAi') : t('scan.readLocally')}
          </Text>
          {(!result.receipt.date || !result.receipt.total) && (
            <ErrorText>{t('scan.missing')}</ErrorText>
          )}
          {!wallets.data ? (
            <LoadState failed={wallets.isError} />
          ) : (
            <TransactionForm
              key={result.key}
              initial={{
                amount: result.receipt.total ? String(result.receipt.total) : '',
                description: result.receipt.storeName,
                date: result.receipt.date ?? '',
                category: result.receipt.category,
              }}
              wallets={wallets.data}
              submitLabel={t('transactions.saveTx')}
              onSave={async (input) => {
                await create.mutateAsync(input);
                goBack();
              }}
            />
          )}

          {result.receipt.items.length > 0 && (
            <>
              <Text className="font-semibold">
                {t('scan.items', { count: String(result.receipt.items.length) })}
              </Text>
              <DetailRows
                rows={result.receipt.items.map((item, index) => [
                  `${index + 1}. ${item.name}`,
                  formatCurrency(item.price),
                ])}
              />
              <Text className="text-muted-foreground text-xs">{t('scan.itemsNote')}</Text>
            </>
          )}
        </>
      )}

      {text && !busy && (
        <>
          <Button variant="ghost" onPress={() => setShowText(!showText)}>
            <Text>{showText ? t('scan.hideText') : t('scan.showText')}</Text>
            <Icon as={showText ? ChevronUp : ChevronDown} size={16} />
          </Button>
          {showText && (
            <View className="bg-muted rounded-3xl p-4">
              <Text selectable className="text-xs leading-5">
                {text}
              </Text>
            </View>
          )}
        </>
      )}
    </Screen>
  );
}

export function ScanScreen() {
  const { t } = useI18n();
  if (features.receiptScan) return <Scanner />;

  return (
    <Screen>
      <PageHeader title={t('scan.title')} />
      <View className="border-border gap-2 rounded-3xl border border-dashed p-8">
        <Text className="text-center font-semibold">{t('scan.buildOnly')}</Text>
        <Text className="text-muted-foreground text-center text-sm">{t('scan.buildOnlyHint')}</Text>
      </View>
    </Screen>
  );
}
