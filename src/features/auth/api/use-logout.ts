'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useState } from 'react';
import { postAuth } from './post-auth';

/**
 * Header "Sign out" (IAM-W1.3): no confirm dialog. The route clears the cookies and revokes
 * the session on the backend; even if that call fails the user lands on /logged-out.
 */
export function useLogout() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [isPending, setPending] = useState(false);

  const logout = useCallback(async () => {
    setPending(true);
    await postAuth('/api/auth/logout', {}).catch(() => undefined);
    queryClient.clear();
    router.replace('/logged-out');
    router.refresh();
  }, [queryClient, router]);

  return { logout, isPending };
}
