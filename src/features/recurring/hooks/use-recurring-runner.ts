import { useQueryClient, type QueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { AppState } from 'react-native';

import { useI18n } from '@/i18n';
import { notify } from '@/lib/confirm';
import { invalidateMoney } from '@/lib/query-client';

import { runDueRules, type RunResult } from '../api/recurring';

let running: Promise<RunResult> | null = null;

/** Callers that overlap share one run. */
function runOnce(client: QueryClient): Promise<RunResult> {
  running ??= runDueRules()
    .then(async (result) => {
      if (result.created > 0 || result.errors.length > 0) {
        await Promise.all([
          invalidateMoney(client),
          client.invalidateQueries({ queryKey: ['recurring'] }),
        ]);
      }
      return result;
    })
    .finally(() => {
      running = null;
    });
  return running;
}

/**
 * Records whatever is due while `enabled`: at start, and each time the app comes back to the
 * foreground (a phone app can stay open for days). Says what happened.
 */
export function useRecurringRunner(enabled: boolean) {
  const client = useQueryClient();
  const { t, errorText } = useI18n();

  useEffect(() => {
    if (!enabled) return;
    let active = true;
    const run = () =>
      runOnce(client)
        .then((result) => {
          if (!active) return;
          if (result.errors.length > 0) {
            const message = errorText(new Error(result.errors[0].message));
            notify(t('recurring.autoRun.error', { message }), t('common.ok'));
          } else if (result.created > 0) {
            notify(
              t('recurring.autoRun.created', { count: String(result.created) }),
              t('common.ok'),
            );
          }
        })
        // Offline or unreachable: it is tried again on the next return to the app.
        .catch(() => {});
    run();
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') run();
    });
    return () => {
      active = false;
      subscription.remove();
    };
    // Only signing in or out should restart this; the translation functions change every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, client]);
}
