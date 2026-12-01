import { router } from 'expo-router';
import { ChevronRight, UserPlus } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { ErrorText } from '@/components/field';
import { LoadState } from '@/components/load-state';
import { PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { useI18n } from '@/i18n';

import { useMembers } from '../api/members';

export function MembersScreen() {
  const { t, errorText } = useI18n();
  const members = useMembers();
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    setRefreshing(true);
    await members.refetch();
    setRefreshing(false);
  };

  return (
    <Screen refreshing={refreshing} onRefresh={refresh}>
      <PageHeader title={t('nav.members')} />
      {members.error && <ErrorText>{errorText(members.error)}</ErrorText>}
      {!members.data ? (
        !members.isError && <LoadState failed={false} />
      ) : (
        <>
          <Text className="text-muted-foreground text-sm">{t('members.sharedNote')}</Text>
          <Button onPress={() => router.push('/member-invite')}>
            <Icon as={UserPlus} size={18} className="text-primary-foreground" />
            <Text>{t('members.invite')}</Text>
          </Button>
          {members.data.map((member) => (
            <Pressable
              key={member.id}
              role="button"
              onPress={() => router.push(`/member/${member.id}`)}
              className="bg-card border-border active:bg-muted flex-row items-center gap-3 rounded-3xl border p-4">
              <View className="bg-muted h-12 w-12 items-center justify-center rounded-full">
                <Text className="text-lg font-bold">{member.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View className="flex-1">
                <Text className="font-semibold" numberOfLines={1}>
                  {member.name}
                </Text>
                <Text className="text-muted-foreground text-xs" numberOfLines={1}>
                  {member.email}
                </Text>
                <Text className="text-muted-foreground text-xs">
                  {t(`members.status.${member.status}`)}
                </Text>
              </View>
              <Icon as={ChevronRight} size={18} className="text-muted-foreground" />
            </Pressable>
          ))}
        </>
      )}
    </Screen>
  );
}
