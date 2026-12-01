import { Check } from 'lucide-react-native';
import { Pressable, View } from 'react-native';

import { goBack, PageHeader } from '@/components/page-header';
import { Screen } from '@/components/screen';
import { Icon } from '@/components/ui/icon';
import { Text } from '@/components/ui/text';
import { LANGUAGES, useI18n } from '@/i18n';
import { cn } from '@/lib/utils';

/** The language changes only when one is picked here. */
export function LanguageScreen() {
  const { t, locale, setLocale } = useI18n();

  return (
    <Screen sheet>
      <PageHeader sheet title={t('common.language')} />
      <Text className="text-muted-foreground text-sm">{t('common.languageHint')}</Text>
      <View role="radiogroup" className="bg-card border-border overflow-hidden rounded-3xl border">
        {LANGUAGES.map((language, index) => {
          const selected = language.value === locale;
          return (
            <Pressable
              key={language.value}
              role="radio"
              aria-checked={selected}
              onPress={() => {
                setLocale(language.value);
                goBack();
              }}
              className={cn(
                'active:bg-muted flex-row items-center gap-3 p-5',
                index > 0 && 'border-border border-t',
              )}>
              <Text className="flex-1 font-medium">{language.label}</Text>
              {selected && (
                <View className="bg-primary h-6 w-6 items-center justify-center rounded-full">
                  <Icon as={Check} size={14} className="text-primary-foreground" />
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </Screen>
  );
}
