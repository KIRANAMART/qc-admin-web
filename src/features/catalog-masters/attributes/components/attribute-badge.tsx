import { Badge } from '@kiranamart/ui-web';
import { CatalogStatusBadge } from '../../shared/components/catalog-status-badge';
import type { Attribute } from '../types';

export function AttributeBadge({
  attribute
}: {
  attribute: Pick<Attribute, 'built_in' | 'status'>;
}) {
  if (attribute.built_in) return <Badge variant='outline'>Built in</Badge>;
  return <CatalogStatusBadge status={attribute.status} />;
}
