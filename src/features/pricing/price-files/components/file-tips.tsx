import { InfoCard } from '@/features/vendor-applications/components/info-card';

export function FileTips() {
  return (
    <InfoCard title='Good to know'>
      <ul className='flex list-disc flex-col gap-1.5 pl-5 text-sm'>
        <li>
          A row needs <strong>store_code</strong>, <strong>sku</strong> and{' '}
          <strong>selling_price</strong>. Write a city code like BLR to change all its stores.
        </li>
        <li>Prices are in rupees, with a point: 32.50.</li>
        <li>
          An empty price changes nothing. Write <strong>[rule]</strong> to go back to the price
          rule.
        </li>
        <li>Prices from a file count as set by hand.</li>
        <li>A row with a problem is left out, the others are saved.</li>
      </ul>
    </InfoCard>
  );
}
