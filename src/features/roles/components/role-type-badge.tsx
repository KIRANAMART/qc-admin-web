import { Badge } from '@kiranamart/ui-web';

/** System (comes with the platform, read only) or Custom (IAM-W3.1). */
export function RoleTypeBadge({ isSystem }: { isSystem: boolean }) {
  return <Badge variant={isSystem ? 'info' : 'success'}>{isSystem ? 'System' : 'Custom'}</Badge>;
}
