import type { SizeLine } from '../lib/compare';

/** Pack sizes one below the other, each with its MRP and barcode. */
export const SizeLines = ({ sizes }: { sizes: SizeLine[] }) =>
  sizes.length === 0 ? (
    '-'
  ) : (
    <ul className='flex flex-col gap-1.5'>
      {sizes.map(({ id, title, barcode }) => (
        <li key={id} className='flex flex-col'>
          {title}
          <span className='text-muted-foreground text-xs'>
            {barcode ? `Barcode ${barcode}` : 'No barcode'}
          </span>
        </li>
      ))}
    </ul>
  );
