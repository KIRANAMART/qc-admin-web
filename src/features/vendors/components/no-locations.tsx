import { EmptyPanel } from '@/components/empty-panel';

export function NoLocations() {
  return (
    <EmptyPanel
      title='No locations yet'
      text="The vendor adds shop locations in the vendor portal. Customers can't order until one has hours and a delivery area."
    />
  );
}
