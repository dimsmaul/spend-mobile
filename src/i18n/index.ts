import '@/lib/session-storage';

import { create } from 'zustand';

import { parseDate } from '@/lib/date';

import { en, id, type TranslationKey } from './dictionaries';

export type Locale = 'en' | 'id';

/** Each language is named in itself, so it can be found whatever is currently selected. */
export const LANGUAGES: { value: Locale; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'id', label: 'Bahasa Indonesia' },
];

const STORAGE_KEY = 'spend_locale';
const dictionaries = { en, id };
// `localStorage` is absent while the web page is rendered on the server.
const storage = typeof localStorage === 'undefined' ? null : localStorage;

const useLocaleStore = create<{ locale: Locale }>(() => ({
  locale: storage?.getItem(STORAGE_KEY) === 'id' ? 'id' : 'en',
}));

export function useI18n() {
  const locale = useLocaleStore((s) => s.locale);

  return {
    locale,
    setLocale: (next: Locale) => {
      storage?.setItem(STORAGE_KEY, next);
      useLocaleStore.setState({ locale: next });
    },
    t: (key: TranslationKey, params: Record<string, string> = {}) =>
      dictionaries[locale][key].replace(/\{(\w+)\}/g, (match, name) => params[name] ?? match),
    /** The data layer throws translation keys; anything else (a database message) is shown as is. */
    errorText: (error: unknown) => {
      const message = error instanceof Error ? error.message : '';
      if (message in en) return dictionaries[locale][message as TranslationKey];
      return message || dictionaries[locale]['common.somethingWrong'];
    },
    formatCurrency: (amount: number) => {
      const value = Math.round(Number(amount) || 0);
      const digits = Math.abs(value).toLocaleString(locale === 'id' ? 'id-ID' : 'en-US');
      return `${value < 0 ? '-' : ''}Rp ${digits}`;
    },
    /** "2026-01-04" -> "Sun". */
    formatWeekday: (date: string) =>
      parseDate(date).toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
        weekday: 'short',
      }),
    /** "2026-11-30" -> "Monday, 30 November 2026". */
    formatLongDate: (date: string) =>
      parseDate(date).toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      }),
    /** "2026-11" -> "November 2026". */
    formatMonth: (period: string) => {
      const [y, m] = period.split('-').map(Number);
      return new Date(y, m - 1, 1).toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
        month: 'long',
        year: 'numeric',
      });
    },
    /** "2026-11-30" -> "30 Nov". Parsed as a local date so it never shifts by a day. */
    formatDate: (date: string) => {
      const [y, m, d] = date.split('-').map(Number);
      return new Date(y, m - 1, d).toLocaleDateString(locale === 'id' ? 'id-ID' : 'en-US', {
        day: 'numeric',
        month: 'short',
      });
    },
  };
}
