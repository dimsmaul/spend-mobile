import { useLocalSearchParams } from 'expo-router';

import { RuleScreen } from '@/features/recurring/screens/rule-screen';

export default function RuleRoute() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <RuleScreen id={id} />;
}
