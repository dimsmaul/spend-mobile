import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 1000 * 60 * 5, retry: 1 },
  },
});

/** Everything a change to money can move. */
export function invalidateMoney(client: QueryClient) {
  return Promise.all(
    ['transactions', 'wallets', 'budgets', 'goals', 'debts'].map((key) =>
      client.invalidateQueries({ queryKey: [key] }),
    ),
  );
}
