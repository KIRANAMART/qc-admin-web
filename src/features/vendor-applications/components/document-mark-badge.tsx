import { Badge } from '@kiranamart/ui-web';
import { isNewFile } from '../lib/application';
import { MARK_LABELS } from '../lib/labels';
import type { VendorApplication, VendorApplicationDocument } from '../types';

const VARIANTS = { to_check: 'outline', ok: 'success', needs_change: 'warning' } as const;

export function DocumentMarkBadge({
  application,
  document
}: {
  application: VendorApplication;
  document: VendorApplicationDocument;
}) {
  if (isNewFile(application, document)) return <Badge variant='info'>New file</Badge>;
  return <Badge variant={VARIANTS[document.mark]}>{MARK_LABELS[document.mark]}</Badge>;
}
