import { Badge } from '@kiranamart/ui-web';
import { actionLabel, type ActionTone } from '../lib/format';

const VARIANT = {
  created: 'success',
  updated: 'info',
  removed: 'destructive',
  warning: 'warning',
  neutral: 'outline'
} as const satisfies Record<ActionTone, string>;

/** Created / Updated / Deleted / Signed in... badge (IAM-W4.1 colours from the design system). */
export function AuditActionBadge({ action }: { action: string }) {
  const { label, tone } = actionLabel(action);
  return (
    <Badge variant={VARIANT[tone]} title={action}>
      {label}
    </Badge>
  );
}
