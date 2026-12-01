import { useLocalSearchParams } from 'expo-router';

import { CalendarDayScreen } from '@/features/calendar/screens/calendar-day-screen';
import { todayLocal } from '@/features/cutoff/domain/cutoff';
import { isDateString } from '@/lib/date';

export default function CalendarDayRoute() {
  // Route params are text from outside, so anything unreadable falls back to today.
  const { date } = useLocalSearchParams<{ date: string }>();
  return <CalendarDayScreen date={isDateString(date) ? date : todayLocal()} />;
}
