import { requireAccess } from '@/lib/rbac/guard';

// M16 My Account. Every signed-in role has it, but it still goes through the guard
// so the rule "every admin route calls requireAccess" has no exceptions.
export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  await requireAccess('M16.2');
  return children;
}
