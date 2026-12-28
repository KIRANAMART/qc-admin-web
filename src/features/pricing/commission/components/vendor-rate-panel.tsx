'use client';

import { Button } from '@kiranamart/ui-web';
import { FormSkeleton } from '@/features/catalog-masters/shared/components/form-skeleton';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { PanelProblem } from '@/features/catalog-masters/shared/components/panel-problem';
import type { DefaultRate, VendorRate } from '../../types';
import { useVendorRate } from '../api/use-vendor-rate';
import { NEW } from '../lib/url-state';
import { VendorRateForm } from './vendor-rate-form';

interface Props {
  defaultRate: DefaultRate;
  readOnly: boolean;
  /** Finance staff may not search vendors; they can change the rates that are there. */
  canSearchVendors: boolean;
  onOpen: (vendorId: string) => void;
  onClose: () => void;
}

/** PRC-W2.3: the own rate of one vendor. `selected` is "new" or the id of the vendor. */
export function VendorRatePanel({ selected, ...rest }: Props & { selected: string | null }) {
  const vendorId = selected === NEW ? null : selected;
  const rate = useVendorRate(vendorId);
  const isNew = selected === NEW || rate.data?.own === false;
  return (
    <MasterPanel
      open={selected !== null}
      title={isNew ? 'Add vendor rate' : rest.readOnly ? 'Vendor rate' : 'Change vendor rate'}
      description='Wins over the default for this vendor.'
      onClose={rest.onClose}
    >
      {selected === NEW ? (
        rest.canSearchVendors ? (
          <VendorRateForm key={NEW} vendor={null} onReload={async () => null} {...rest} />
        ) : (
          <NoSearch onClose={rest.onClose} />
        )
      ) : rate.data ? (
        <VendorRateForm
          key={vendorId}
          vendor={rate.data}
          onReload={async (): Promise<VendorRate | null> => {
            const { data, isError } = await rate.refetch();
            return isError ? null : (data ?? null);
          }}
          {...rest}
        />
      ) : rate.isError ? (
        <PanelProblem
          what='vendor'
          error={rate.error}
          onRetry={() => void rate.refetch()}
          onClose={rest.onClose}
        />
      ) : (
        <FormSkeleton label='Loading the rate' fields={3} />
      )}
    </MasterPanel>
  );
}

const NoSearch = ({ onClose }: { onClose: () => void }) => (
  <div className='flex flex-col items-start gap-4 text-sm'>
    <p>
      <strong className='block'>Your role can’t look up vendors.</strong>
      Ask your admin for the right to view vendors, or for a link to the rate of this vendor. Rates
      that are in the list can be changed.
    </p>
    <Button type='button' variant='outline' onClick={onClose}>
      Close
    </Button>
  </div>
);
