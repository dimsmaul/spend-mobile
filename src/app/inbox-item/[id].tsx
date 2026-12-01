import { useLocalSearchParams } from 'expo-router';

import { InboxItemScreen } from '@/features/inbox/screens/inbox-item-screen';

export default function InboxItemRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <InboxItemScreen id={id} />;
}
