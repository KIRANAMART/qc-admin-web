// Server-side route guard (KAN-57). Every admin page (or its segment layout) calls
// requireAccess('<entry code>'): 404 for a hidden release, 403 (forbidden.tsx) without the
// permission. The sidebar only hides links; this is the real check.

import { forbidden, notFound, redirect } from 'next/navigation';
import { enabledReleases } from '@/config/features';
import { getCurrentUser } from '@/lib/auth/session';
import type { SessionUser } from '@/lib/auth/types';
import type { ModuleEntry } from '@/config/modules';
import { checkAccess, entryByCode } from './access';

export async function requireEntryAccess(entry: ModuleEntry): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const result = checkAccess(user.permissions, entry, enabledReleases());
  if (result === 'not-found') notFound();
  if (result === 'forbidden') forbidden();
  return user;
}

export async function requireAccess(code: string): Promise<SessionUser> {
  const entry = entryByCode(code);
  if (!entry) throw new Error(`Unknown module entry ${code}; add it to src/config/modules.ts`);
  return requireEntryAccess(entry);
}
