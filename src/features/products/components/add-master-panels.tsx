'use client';

import { BrandForm } from '@/features/catalog-masters/brands/components/brand-form';
import { MasterPanel } from '@/features/catalog-masters/shared/components/master-panel';
import { TaxClassForm } from '@/features/catalog-masters/tax-classes/components/tax-class-form';
import { useTaxClassSearch } from '../hooks/use-tax-class-search';
import type { Picked } from '../schemas/product';

/** "Add brand" beside the product form; the new one is picked at once. */
export function AddBrandPanel({
  open,
  name,
  onAdded,
  onClose
}: {
  open: boolean;
  /** Filled in already, e.g. as a vendor wrote it. */
  name?: string;
  onAdded: (brand: Picked) => void;
  onClose: () => void;
}) {
  return (
    <MasterPanel
      open={open}
      title='Add brand'
      description='Only the name is needed. It is picked for this product.'
      onClose={onClose}
    >
      <BrandForm
        startName={name}
        // Opening another brand here would leave the product.
        canEdit={false}
        onSaved={({ id, name }) => {
          onAdded({ id, name });
          onClose();
        }}
        onCancel={onClose}
      />
    </MasterPanel>
  );
}

/** "Add tax class" beside the product form. */
export function AddTaxClassPanel({
  open,
  onAdded,
  onClose
}: {
  open: boolean;
  onAdded: (taxClass: Picked) => void;
  onClose: () => void;
}) {
  const { rates } = useTaxClassSearch();
  return (
    <MasterPanel
      open={open}
      title='Add tax class'
      description='It is picked for this product.'
      onClose={onClose}
    >
      <TaxClassForm
        rates={rates}
        onSaved={({ id, name }) => onAdded({ id, name })}
        onClose={onClose}
      />
    </MasterPanel>
  );
}
