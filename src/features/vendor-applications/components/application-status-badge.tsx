import { Badge } from '@kiranamart/ui-web';
import { isResubmitted } from '../lib/application';
import { STATUS_LABELS } from '../lib/labels';
import type { VendorApplicationListItem } from '../types';

const VARIANTS = {
  draft: 'outline',
  submitted: 'info',
  changes_requested: 'warning',
  approved: 'success',
  rejected: 'destructive'
} as const;

/** "Resubmitted" is only a label: for the API the application is submitted again. */
export function ApplicationStatusBadge({
  application
}: {
  application: Pick<VendorApplicationListItem, 'status' | 'submit_count'>;
}) {
  return (
    <Badge variant={VARIANTS[application.status]}>
      {isResubmitted(application) ? 'Resubmitted' : STATUS_LABELS[application.status]}
    </Badge>
  );
}
