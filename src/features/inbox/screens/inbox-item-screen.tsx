import { useState } from 'react';

import { Chips } from '@/components/chips';
import { ErrorText, Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { STANDARD_CATEGORIES, useCategories } from '@/features/categories/api/categories';
import { useWallets } from '@/features/wallets/api/wallets';
import { useI18n } from '@/i18n';
import { confirm } from '@/lib/confirm';
import { useSingleFlight } from '@/lib/use-single-flight';
import type { InboxItem, Wallet } from '@/types';

import { useApproveItem, useDiscardItem, useInbox } from '../api/inbox';
import { InboxCard } from '../components/inbox-card';
import { ReceiptPhoto } from '../components/receipt-photo';

/** The wallet and category can be corrected here before the draft is recorded. */
function Review({ item, wallets }: { item: InboxItem; wallets: Wallet[] }) {
  const { t, errorText } = useI18n();
  const categories = useCategories();
  const approve = useApproveItem();
  const discard = useDiscardItem();
  const run = useSingleFlight();
  const [walletId, setWalletId] = useState(() =>
    wallets.some((w) => w.id === item.wallet_id) ? item.wallet_id! : '',
  );
  const [category, setCategory] = useState(item.category || 'Lainnya');
  const [error, setError] = useState<string | null>(null);
  const stored = categories.data?.map((c) => c.name) ?? [];
  const names = stored.length > 0 ? stored : STANDARD_CATEGORIES;
  const busy = approve.isPending || discard.isPending;

  const attempt = (action: () => Promise<void>) =>
    run(async () => {
      setError(null);
      try {
        await action();
      } catch (err) {
        setError(errorText(err));
      }
    });

  return (
    <>
      <InboxCard item={item} />
      {item.date_guessed && <ErrorText>{t('inbox.dateGuessed')}</ErrorText>}
      {item.photo && <ReceiptPhoto path={item.photo} />}
      <Field label={t('transactions.walletSource')}>
        <Chips
          options={wallets.map((w) => ({ value: w.id, label: w.name }))}
          value={walletId}
          onChange={setWalletId}
        />
      </Field>
      <Field label={t('common.category')}>
        <Chips
          options={(names.includes(category) ? names : [category, ...names]).map((value) => ({
            value,
            label: value,
          }))}
          value={category}
          onChange={setCategory}
        />
      </Field>
      <Text className="text-muted-foreground text-xs">{t('inbox.approveNote')}</Text>
      <ErrorText>{error}</ErrorText>
      <Button
        size="lg"
        disabled={busy}
        onPress={() =>
          attempt(async () => {
            await approve.mutateAsync({ item, walletId, category });
            goBack();
          })
        }>
        <Text>{t('inbox.approve')}</Text>
      </Button>
      <Button
        variant="outline"
        size="lg"
        disabled={busy}
        onPress={() =>
          attempt(async () => {
            const ok = await confirm(
              t('inbox.discardConfirm'),
              t('inbox.discard'),
              t('common.cancel'),
            );
            if (!ok) return;
            await discard.mutateAsync(item.id);
            goBack();
          })
        }>
        <Text className="text-destructive">{t('inbox.discard')}</Text>
      </Button>
    </>
  );
}

export function InboxItemScreen({ id }: { id: string }) {
  const { t } = useI18n();
  const inbox = useInbox();
  const wallets = useWallets();
  const item = inbox.data?.find((row) => row.id === id);

  return (
    <Screen sheet>
      <PageHeader sheet title={t('inbox.detailTitle')} />
      {!inbox.data || !wallets.data ? (
        <LoadState failed={inbox.isError || wallets.isError} />
      ) : item ? (
        <Review item={item} wallets={wallets.data} />
      ) : (
        <Text className="text-muted-foreground">{t('inbox.errors.notPending')}</Text>
      )}
    </Screen>
  );
}
