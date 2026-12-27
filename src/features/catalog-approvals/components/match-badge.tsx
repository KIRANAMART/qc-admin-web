import { Badge } from '@kiranamart/ui-web';
import { MATCH_LABELS } from '../lib/labels';
import type { CatalogMatch } from '../types';

/** What the automatic check found in the catalog. */
export const MatchBadge = ({ match }: { match: CatalogMatch }) =>
  match === 'none' ? (
    <span className='text-muted-foreground text-xs'>{MATCH_LABELS.none}</span>
  ) : (
    <Badge variant={match === 'same_barcode' ? 'warning' : 'info'}>{MATCH_LABELS[match]}</Badge>
  );
