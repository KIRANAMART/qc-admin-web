import type { SessionUser } from '@/lib/auth/types';
import type { Viewer } from '../types';

/** The few facts about the signed-in admin the client screens need (no tokens). */
export function toViewer(user: SessionUser): Viewer {
  return { id: user.id, isSuperAdmin: user.role === 'super_admin', permissions: user.permissions };
}
