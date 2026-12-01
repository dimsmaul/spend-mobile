import { useRef } from 'react';

/**
 * Runs an async action at most once at a time. A ref (not state), so a second tap that lands
 * before the button re-renders as disabled is ignored too: money is never saved twice.
 */
export function useSingleFlight() {
  const running = useRef(false);

  return async (action: () => Promise<void>) => {
    if (running.current) return;
    running.current = true;
    try {
      await action();
    } finally {
      running.current = false;
    }
  };
}
