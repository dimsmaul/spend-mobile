import { router } from 'expo-router';

/** Leaves the current page, also when it was opened directly. */
export function goBack() {
  if (router.canGoBack()) router.back();
  else router.replace('/');
}
