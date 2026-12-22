import { Badge } from '@kiranamart/ui-web';
import type { LoginState } from '../lib/format';

const LOOKS = {
  active: { label: 'Active', variant: 'success' },
  invited: { label: 'Invited', variant: 'warning' },
  expired: { label: 'Invite expired', variant: 'destructive' },
  off: { label: 'Off', variant: 'secondary' }
} as const;

/** Whether this person can sign in to the vendor portal. */
export function LoginBadge({ state }: { state: LoginState }) {
  const { label, variant } = LOOKS[state];
  return <Badge variant={variant}>{label}</Badge>;
}
