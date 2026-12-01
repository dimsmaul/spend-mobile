import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { callFunction } from '@/lib/edge-function';

export type Platform = 'telegram' | 'discord' | 'whatsapp';

export interface Bot {
  platform: Platform;
  /** The server has what it needs for this platform. */
  available: boolean;
  linked: boolean;
  /** Who is connected, as the platform names them. */
  label: string | null;
}

const call = (body: Record<string, unknown>) => callFunction('bot', 'bots', body);

export async function fetchBots(): Promise<Bot[]> {
  const data = await call({ action: 'status' });
  if (!Array.isArray(data?.bots)) throw new Error('bots.errors.failed');
  return data.bots as Bot[];
}

/** The address that opens the chat app with a one-time linking code. */
export async function connectBot(platform: Platform): Promise<string> {
  const data = await call({ action: 'connect', platform });
  if (typeof data?.url !== 'string') throw new Error('bots.errors.failed');
  return data.url;
}

/** A value to paste into the platform's own dashboard, for what a server may not change. */
export interface ManualStep {
  name: 'redirect_url' | 'callback_url' | 'verify_token';
  value: string;
}

/** Saves the pasted values. Ends with either the address to open or steps left by hand. */
export async function setUpBot(
  platform: Platform,
  values: Record<string, string>,
): Promise<{ url?: string; manual?: ManualStep[] }> {
  const data = await call({ action: 'setup', platform, values });
  if (Array.isArray(data?.manual)) return { manual: data.manual as ManualStep[] };
  if (typeof data?.url !== 'string') throw new Error('bots.errors.failed');
  return { url: data.url };
}

export async function fetchReceiptPhoto(path: string): Promise<string> {
  const data = await call({ action: 'photo', path });
  if (typeof data?.url !== 'string') throw new Error('bots.errors.failed');
  return data.url;
}

export function useBots() {
  // A refusal (not allowed, not deployed) does not change by asking again.
  return useQuery({ queryKey: ['bots'], queryFn: fetchBots, retry: false });
}

export function useDisconnectBot() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (platform: Platform) => {
      await call({ action: 'disconnect', platform });
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['bots'] }),
  });
}

export function useReceiptPhoto(path: string) {
  // The signed link lasts five minutes.
  return useQuery({
    queryKey: ['receipt-photo', path],
    queryFn: () => fetchReceiptPhoto(path),
    staleTime: 4 * 60_000,
    gcTime: 4 * 60_000,
    retry: false,
  });
}
