import { Upload } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';

import { Chips } from '@/components/chips';
import { DetailRows } from '@/components/detail-rows';
import { ErrorText, Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useWallets } from '@/features/wallets/api/wallets';
import { useI18n } from '@/i18n';
import { useSingleFlight } from '@/lib/use-single-flight';
import type { Wallet } from '@/types';

import { fetchImportedRows, useImportRows } from '../api/inbox';
import { pickTextFile } from '../api/pick-file';
import { markImported, parseStatement, type Statement } from '../domain/csv';

const PREVIEW = 100;

interface Loaded {
  fileName: string;
  statement: Statement;
  rows: (Statement['rows'][number] & { imported: boolean })[];
}

/** Choose a file, check what was read, then save it as drafts. */
function Importer({ wallets }: { wallets: Wallet[] }) {
  const { t, formatCurrency, formatDate, errorText } = useI18n();
  const save = useImportRows();
  const run = useSingleFlight();
  const [walletId, setWalletId] = useState(wallets[0]?.id ?? '');
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fresh = loaded?.rows.filter((row) => !row.imported) ?? [];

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

  const choose = () =>
    attempt(async () => {
      const file = await pickTextFile();
      if (!file) return;
      setLoaded(null);
      const statement = parseStatement(file.text);
      if (!statement) throw new Error('inbox.errors.format');
      const rows = markImported(statement.rows, await fetchImportedRows());
      setLoaded({ fileName: file.name, statement, rows });
    });

  const submit = () =>
    attempt(async () => {
      const wallet = wallets.find((w) => w.id === walletId);
      if (!loaded || !wallet) throw new Error('inbox.errors.walletRequired');
      await save.mutateAsync({
        walletId,
        fileName: loaded.fileName,
        rows: fresh.map((row, index) => ({
          date: row.date,
          amount: row.amount,
          description:
            row.description || t('inbox.defaultDesc', { bank: wallet.name, n: String(index + 1) }),
        })),
      });
      goBack();
    });

  return (
    <>
      <Field label={t('inbox.wallet')}>
        <Chips
          options={wallets.map((w) => ({ value: w.id, label: w.name }))}
          value={walletId}
          onChange={setWalletId}
        />
      </Field>
      <Button variant="outline" size="lg" disabled={busy} onPress={choose}>
        <Icon as={Upload} size={18} />
        <Text>{loaded ? loaded.fileName : t('inbox.chooseFile')}</Text>
      </Button>
      <Text className="text-muted-foreground text-xs">{t('inbox.fileHint')}</Text>
      <ErrorText>{error}</ErrorText>

      {loaded && (
        <>
          <DetailRows
            rows={[
              [t('inbox.found.new'), String(fresh.length)],
              [t('inbox.found.imported'), String(loaded.rows.length - fresh.length)],
              [t('inbox.found.incoming'), String(loaded.statement.incoming)],
              [t('inbox.found.unreadable'), String(loaded.statement.unreadable)],
              [
                t('inbox.found.total'),
                formatCurrency(fresh.reduce((sum, row) => sum + row.amount, 0)),
              ],
            ]}
          />
          <Text className="text-sm font-semibold">{t('inbox.checkPreview')}</Text>
          {fresh.slice(0, PREVIEW).map((row, index) => (
            <View
              key={index}
              className="bg-card border-border flex-row items-center gap-3 rounded-3xl border p-4">
              <View className="flex-1 gap-0.5">
                <Text className="text-sm font-medium" numberOfLines={1}>
                  {row.description || '-'}
                </Text>
                <Text className="text-muted-foreground text-xs">
                  {`${formatDate(row.date)} ${row.date.slice(0, 4)}`}
                </Text>
              </View>
              <Text className="text-sm font-semibold">{formatCurrency(row.amount)}</Text>
            </View>
          ))}
          {fresh.length > PREVIEW && (
            <Text className="text-muted-foreground text-center text-xs">
              {t('inbox.more', { count: String(fresh.length - PREVIEW) })}
            </Text>
          )}
          <Button size="lg" disabled={busy || fresh.length === 0 || !walletId} onPress={submit}>
            <Text>{t('inbox.importCount', { count: String(fresh.length) })}</Text>
          </Button>
        </>
      )}
    </>
  );
}

export function InboxImportScreen() {
  const { t } = useI18n();
  const wallets = useWallets();

  return (
    <Screen>
      <PageHeader title={t('inbox.importCsv')} />
      {wallets.data ? (
        <Importer wallets={wallets.data} />
      ) : (
        <LoadState failed={wallets.isError} />
      )}
    </Screen>
  );
}
