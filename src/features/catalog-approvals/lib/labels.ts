import type { CatalogMatch, ProductRequest, RejectReason, RequestListItem } from '../types';

export const MATCH_LABELS: Record<CatalogMatch, string> = {
  same_barcode: 'Same barcode',
  similar: 'Similar',
  none: 'Nothing similar'
};

export const REJECT_REASON_LABELS: Record<RejectReason, string> = {
  photos_not_usable: 'Photos not usable',
  details_wrong: 'Details missing or wrong',
  not_allowed_to_sell: 'Not allowed to sell',
  outside_categories: 'Outside our categories',
  needs_prescription: 'Needs a prescription',
  other: 'Other'
};

type Outcome = Pick<RequestListItem, 'status' | 'decision'>;

/** What came out of a request; "To review" while nothing did. */
export function outcomeLabel({ status, decision }: Outcome): string {
  switch (status) {
    case 'waiting':
      return 'To review';
    case 'rejected':
      return 'Rejected';
    case 'withdrawn':
      return 'Withdrawn';
    case 'approved':
      return decision === 'added_to_existing' ? 'Added to existing' : 'New product';
  }
}

type Branded = Pick<RequestListItem, 'brand' | 'brand_name' | 'unbranded'>;

/** The vendor typed a brand that is not in Brands yet. */
export const isNewBrand = ({ brand, brand_name, unbranded }: Branded) =>
  !brand && !unbranded && !!brand_name;

export const brandText = ({ brand, brand_name, unbranded }: Branded) =>
  brand?.name ?? (unbranded ? 'No brand' : (brand_name ?? 'No brand given'));

export const rejectText = ({
  reject_reason: reason,
  message
}: Pick<ProductRequest, 'reject_reason' | 'message'>) =>
  [reason && `${REJECT_REASON_LABELS[reason]}.`, message && `"${message}"`]
    .filter(Boolean)
    .join(' ');
