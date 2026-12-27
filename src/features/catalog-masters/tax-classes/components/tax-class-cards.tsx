import type { ReactNode } from 'react';
import { SkeletonCards } from '../../shared/components/list-skeletons';
import { MasterCard } from '../../shared/components/master-card';
import { productsCount } from '../../shared/lib/format';
import { formatHsn } from '../lib/hsn';
import type { TaxClass } from '../types';

/** CAT-W1.4 below 768 px: one card per tax class, the rate on the right. */
export function TaxClassCards({
  taxClasses,
  loading,
  onOpen,
  menu
}: {
  taxClasses: TaxClass[];
  loading: boolean;
  onOpen: (taxClass: TaxClass) => void;
  menu: (taxClass: TaxClass) => ReactNode;
}) {
  if (loading) return <SkeletonCards label='Loading tax classes' />;
  return (
    <ul aria-label='Tax classes' className='flex flex-col gap-2'>
      {taxClasses.map((taxClass) => (
        <MasterCard
          key={taxClass.id}
          title={
            <button
              type='button'
              className='min-h-9 text-left font-semibold'
              onClick={() => onOpen(taxClass)}
            >
              {taxClass.name}
            </button>
          }
          aside={<span className='text-sm font-semibold'>{taxClass.gst_rate}%</span>}
          menu={menu(taxClass)}
          lines={[`HSN ${formatHsn(taxClass.hsn_code)}`, productsCount(taxClass.products)]}
        />
      ))}
    </ul>
  );
}
