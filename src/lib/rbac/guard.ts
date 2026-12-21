// Server-side route guard (KAN-57). Every admin page (or its segment layout) calls
// requireAccess('<entry code>'): 404 for a hidden release, 403 (forbidden.tsx) without the
// permission. The sidebar only hides links; this is the real check.

import { forbidden, notFound, redirect } from 'next/navigation';
import { cache } from 'react';
import { enabledReleases } from '@/config/features';
import { getCurrentUser } from '@/lib/auth/session';
import type { SessionUser } from '@/lib/auth/types';
import type { ModuleEntry } from '@/config/modules';
import { checkAccess, entryByCode } from './access';

// What the current request was missing, for the 403 page (IAM-W3.3 "Needs: ..."). React's
// cache() is scoped to one server request, so forbidden.tsx of the same request can read it.
const neededSlot = cache((): { code?: string } => ({}));

/** Call right before forbidden() so the 403 page can name the missing permission. */
export function rememberNeededPermission(code: string): void {
  neededSlot().code = code;
}

export function neededPermission(): string | undefined {
  return neededSlot().code;
}

export async function requireEntryAccess(entry: ModuleEntry): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const result = checkAccess(user.permissions, entry, enabledReleases());
  if (result === 'not-found') notFound();
  if (result === 'forbidden') {
    rememberNeededPermission(entry.permission);
    forbidden();
  }
  return user;
}

export async function requireAccess(code: string): Promise<SessionUser> {
  const entry = entryByCode(code);
  if (!entry) throw new Error(`Unknown module entry ${code}; add it to src/config/modules.ts`);
  return requireEntryAccess(entry);
}
