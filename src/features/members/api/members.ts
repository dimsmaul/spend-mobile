import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { callFunction } from '@/lib/edge-function';

export interface Member {
  id: string;
  email: string;
  name: string;
  status: 'active' | 'invited';
  /** The signed-in account, which cannot remove itself. */
  self: boolean;
}

export type MemberAction =
  | { action: 'invite'; email: string; name: string }
  | { action: 'resend' | 'remove'; id: string };

const call = (body: MemberAction | { action: 'list' }) =>
  callFunction('members', 'members', body);

export async function fetchMembers(): Promise<Member[]> {
  const data = await call({ action: 'list' });
  if (!Array.isArray(data?.members)) throw new Error('members.errors.failed');
  return data.members as Member[];
}

export function useMembers() {
  // A refusal (not an admin, not deployed) does not change by asking again.
  return useQuery({ queryKey: ['members'], queryFn: fetchMembers, retry: false });
}

export function useMemberAction() {
  const client = useQueryClient();
  return useMutation({
    mutationFn: async (input: MemberAction) => {
      await call(input);
    },
    onSettled: () => client.invalidateQueries({ queryKey: ['members'] }),
  });
}
