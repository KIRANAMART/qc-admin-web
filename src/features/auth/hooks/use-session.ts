'use client';

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect } from 'react';
import type { SessionUser } from '@/lib/auth/types';

const SESSION_KEY = ['auth', 'session'] as const;
/** Refresh well before the 15-minute access token expires. */
const REFRESH_EVERY_MS = 10 * 60 * 1000;

const jsonPost = (url: string) =>
  fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });

async function fetchSession(): Promise<SessionUser | null> {
  let res = await fetch('/api/auth/me', { cache: 'no-store' });
  if (res.status === 401) {
    // Access token expired: rotate once with the refresh cookie, then retry.
    const refreshed = await jsonPost('/api/auth/refresh');
    if (!refreshed.ok) return null;
    res = await fetch('/api/auth/me', { cache: 'no-store' });
  }
  if (!res.ok) return null;
  return ((await res.json()) as { user: SessionUser }).user;
}

/**
 * The signed-in admin, kept fresh: re-checks on focus and refreshes the token
 * every 10 minutes. When the session is gone, sends the user to /login.
 */
export function useSession() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey: SESSION_KEY,
    queryFn: async () => {
      const user = await fetchSession();
      if (!user) router.replace(`/login?next=${encodeURIComponent(window.location.pathname)}`);
      return user;
    },
    refetchOnWindowFocus: true,
    staleTime: 60 * 1000,
    retry: false
  });

  // Proactive token refresh while the dashboard is open.
  useEffect(() => {
    const id = window.setInterval(async () => {
      const res = await jsonPost('/api/auth/refresh');
      if (!res.ok) void queryClient.invalidateQueries({ queryKey: SESSION_KEY });
    }, REFRESH_EVERY_MS);
    return () => window.clearInterval(id);
  }, [queryClient]);

  const logout = useCallback(async () => {
    await jsonPost('/api/auth/logout');
    queryClient.removeQueries({ queryKey: SESSION_KEY });
    router.replace('/login');
    router.refresh();
  }, [queryClient, router]);

  return { user: query.data ?? null, isLoading: query.isLoading, logout };
}
