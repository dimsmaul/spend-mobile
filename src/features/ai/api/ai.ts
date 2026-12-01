import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { callFunction } from '@/lib/edge-function';

export type Provider = 'openrouter' | 'anthropic';

export interface AiStatus {
  provider: Provider;
  providers: { id: Provider; model: string; hasKey: boolean }[];
}

const call = (body: Record<string, unknown>) => callFunction('ai', 'ai', body);

export async function fetchAiStatus(): Promise<AiStatus> {
  const data = await call({ action: 'status' });
  if (!Array.isArray(data?.providers)) throw new Error('ai.errors.failed');
  return data as unknown as AiStatus;
}

export function useAiStatus() {
  // A refusal (not allowed, not deployed) does not change by asking again.
  return useQuery({ queryKey: ['ai-settings'], queryFn: fetchAiStatus, retry: false });
}

export function useSaveAi() {
  const client = useQueryClient();
  return useMutation({
    /** An empty key keeps the one already saved for that provider. */
    mutationFn: async (input: { provider: Provider; key: string }) => {
      await call({ action: 'save', ...input });
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['ai-settings'] }),
  });
}
