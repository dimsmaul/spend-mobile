import { useState } from 'react';

import { AmountInput } from '@/components/amount-input';
import { Chips } from '@/components/chips';
import { ErrorText, Field } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { parseAmount } from '@/lib/amount';
import { useSingleFlight } from '@/lib/use-single-flight';
import type { Wallet } from '@/types';

import { useTransferWallets, useWallets } from '../api/wallets';

function TransferForm({ wallets }: { wallets: Wallet[] }) {
  const { t, errorText } = useI18n();
  const transfer = useTransferWallets();
  const run = useSingleFlight();
  const [from, setFrom] = useState(wallets[0].id);
  const [to, setTo] = useState(wallets[1].id);
  const [amount, setAmount] = useState('');
  const [fee, setFee] = useState('0');
  const [error, setError] = useState<string | null>(null);
  const options = wallets.map((w) => ({ value: w.id, label: w.name }));

  // The data layer rejects a zero amount and a transfer to the same wallet.
  const submit = () =>
    run(async () => {
      setError(null);
      try {
        await transfer.mutateAsync({
          fromWalletId: from,
          toWalletId: to,
          amount: parseAmount(amount),
          adminFee: parseAmount(fee),
          note: t('wallets.transfer.note'),
        });
        goBack();
      } catch (err) {
        setError(errorText(err));
      }
    });

  return (
    <>
      <Field label={t('wallets.transfer.from')}>
        <Chips options={options} value={from} onChange={setFrom} />
      </Field>
      <Field label={t('wallets.transfer.to')}>
        <Chips options={options} value={to} onChange={setTo} />
      </Field>
      <Field label={t('wallets.transfer.amount')}>
        <AmountInput
          accessibilityLabel={t('wallets.transfer.amount')}
          placeholder={t('wallets.transfer.amountPlaceholder')}
          value={amount}
          onChange={setAmount}
        />
      </Field>
      <Field label={t('wallets.transfer.fee')}>
        <AmountInput
          accessibilityLabel={t('wallets.transfer.fee')}
          placeholder={t('wallets.transfer.feePlaceholder')}
          value={fee}
          onChange={setFee}
        />
      </Field>
      <ErrorText>{error}</ErrorText>
      <Button size="lg" disabled={transfer.isPending} onPress={submit}>
        <Text>{t('wallets.transfer.submit')}</Text>
      </Button>
    </>
  );
}

export function TransferScreen() {
  const { t } = useI18n();
  const wallets = useWallets();

  return (
    <Screen>
      <PageHeader title={t('wallets.transfer.title')} />
      {!wallets.data ? (
        <LoadState failed={wallets.isError} />
      ) : wallets.data.length < 2 ? (
        <Text className="text-muted-foreground">{t('wallets.transfer.needTwo')}</Text>
      ) : (
        <TransferForm wallets={wallets.data} />
      )}
    </Screen>
  );
}
