/** Something shared from another app arrives as a link to the "expo-sharing" host. */
export function redirectSystemPath({ path }: { path: string; initial: boolean }): string {
  try {
    if (new URL(path).hostname === 'expo-sharing') return '/share';
  } catch {
    // Not a full address: an ordinary in-app path.
  }
  return path;
}
