import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { DetailRows } from '@/components/detail-rows';
import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';
import { confirm } from '@/lib/confirm';
import { useSingleFlight } from '@/lib/use-single-flight';

import { useMemberAction, useMembers, type Member, type MemberAction } from '../api/members';

function Detail({ member }: { member: Member }) {
  const { t, errorText } = useI18n();
  const act = useMemberAction();
  const run = useSingleFlight();
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const attempt = (input: MemberAction, done: () => void) =>
    run(async () => {
      setError(null);
      setNotice(null);
      try {
        await act.mutateAsync(input);
        done();
      } catch (err) {
        setError(errorText(err));
      }
    });

  const remove = async () => {
    const question = t('members.removeConfirm', { name: member.name });
    if (!(await confirm(question, t('common.delete'), t('common.cancel')))) return;
    attempt({ action: 'remove', id: member.id }, goBack);
  };

  return (
    <>
      <DetailRows
        rows={[
          [t('members.name'), member.name],
          [t('auth.email'), member.email],
          [t('members.statusLabel'), t(`members.status.${member.status}`)],
        ]}
      />
      {member.self ? (
        <Text className="text-muted-foreground text-sm">{t('members.selfNote')}</Text>
      ) : (
        <>
          {member.status === 'invited' && (
            <Button
              variant="outline"
              size="lg"
              disabled={act.isPending}
              onPress={() =>
                attempt({ action: 'resend', id: member.id }, () => setNotice(t('members.sent')))
              }>
              <Text>{t('members.resend')}</Text>
            </Button>
          )}
          <Button variant="destructive" size="lg" disabled={act.isPending} onPress={remove}>
            <Text>{t('members.remove')}</Text>
          </Button>
        </>
      )}
      {notice && <Text className="text-muted-foreground text-sm">{notice}</Text>}
      <ErrorText>{error}</ErrorText>
    </>
  );
}

export function MemberDetailScreen() {
  const { t, errorText } = useI18n();
  const { id } = useLocalSearchParams<{ id: string }>();
  const members = useMembers();
  const member = members.data?.find((m) => m.id === id);

  return (
    <Screen sheet>
      <PageHeader sheet title={t('members.detailTitle')} />
      {members.error && <ErrorText>{errorText(members.error)}</ErrorText>}
      {!members.data ? (
        !members.isError && <LoadState failed={false} />
      ) : member ? (
        <Detail member={member} />
      ) : (
        <Text className="text-muted-foreground">{t('members.errors.not_found')}</Text>
      )}
    </Screen>
  );
}
