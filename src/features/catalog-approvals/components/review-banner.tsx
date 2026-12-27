import Link from 'next/link';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { productHref } from '@/features/products/lib/paths';
import { sizeLabel } from '@/features/products/lib/pack-size';
import { formatDateTime } from '@/features/staff-users/lib/format';
import { vendorHref } from '@/features/vendors/lib/paths';
import { rejectText } from '../lib/labels';
import type { ProductRequest, RequestAbilities } from '../types';

const LINK = 'font-medium underline underline-offset-4';

/** The one thing to know first: what was decided, or what the check of the catalog found. */
export function ReviewBanner({
  request,
  abilities,
  onSearch
}: {
  request: ProductRequest;
  abilities: RequestAbilities;
  onSearch?: () => void;
}) {
  const { status, vendor } = request;
  if (status !== 'waiting') return <Result request={request} abilities={abilities} />;
  return (
    <>
      {!vendor.active && (
        <AuthBanner tone='warning'>
          <p>
            <strong>{vendor.name} is suspended.</strong> You can still decide. The vendor can sell
            it only after being active again.{' '}
            {abilities.canViewVendors && (
              <Link href={vendorHref(vendor.id)} className={LINK}>
                Open vendor
              </Link>
            )}
          </p>
        </AuthBanner>
      )}
      {request.match === 'same_barcode' && <SameBarcode request={request} />}
      {request.match === 'none' && (
        <AuthBanner tone='info'>
          <p>
            <strong>Nothing similar found.</strong> No product has this barcode, or this brand with
            a name like it.{' '}
            {onSearch && (
              <button type='button' className={LINK} onClick={onSearch}>
                Search catalog
              </button>
            )}
          </p>
        </AuthBanner>
      )}
    </>
  );
}

function SameBarcode({ request }: { request: ProductRequest }) {
  const product = request.matches.find(({ match }) => match === 'same_barcode');
  const same = product?.sizes.find((size) => size.same === 'barcode');
  const saved = product?.pack_sizes.find(({ id }) => id === same?.pack_size_id);
  return (
    <AuthBanner tone='warning'>
      <p>
        <strong>This product is already in the catalog.</strong>{' '}
        {product && saved
          ? `Barcode ${saved.barcode} belongs to ${product.name}, ${saved.label}.`
          : 'Another product has the same barcode.'}
      </p>
    </AuthBanner>
  );
}

function Result({ request, abilities }: { request: ProductRequest; abilities: RequestAbilities }) {
  const { status, decision, product } = request;
  if (status === 'withdrawn') {
    return (
      <AuthBanner tone='info'>
        <p>
          <strong>The vendor withdrew this request.</strong> There is nothing left to decide.
        </p>
      </AuthBanner>
    );
  }
  const when = `by ${request.decided_by ?? 'staff'}, ${formatDateTime(request.decided_at)}.`;
  if (status === 'rejected') {
    return (
      <AuthBanner tone='error'>
        <p>
          <strong>Rejected {when}</strong> {rejectText(request)}
        </p>
      </AuthBanner>
    );
  }
  const merged = decision === 'added_to_existing';
  return (
    <AuthBanner tone='success'>
      <p>
        <strong>
          {merged ? `Added to ${product?.name ?? 'an existing product'}` : 'Approved'} {when}
        </strong>{' '}
        {merged
          ? sizesText(request)
          : `It is now product ${product?.number ?? ''}. The vendor can set price and stock.`}{' '}
        {product && abilities.canViewProducts && (
          <Link href={productHref(product.number)} className={LINK}>
            Open product
          </Link>
        )}
      </p>
    </AuthBanner>
  );
}

/** "500 ml matched, 200 ml added as a new size." */
const sizesText = ({ sizes }: ProductRequest) =>
  `${sizes
    .map(
      ({ size, unit, added }) =>
        `${sizeLabel(size, unit)} ${added ? 'added as a new size' : 'matched'}`
    )
    .join(', ')}.`;
