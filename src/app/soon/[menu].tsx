import { useLocalSearchParams } from 'expo-router';

import { ComingSoon } from '@/components/coming-soon';
import { en, type TranslationKey } from '@/i18n/dictionaries';

export default function ComingSoonRoute() {
  const { menu } = useLocalSearchParams<{ menu: string }>();
  const key = `nav.${menu}`;
  return <ComingSoon title={key in en ? (key as TranslationKey) : 'nav.home'} />;
}
