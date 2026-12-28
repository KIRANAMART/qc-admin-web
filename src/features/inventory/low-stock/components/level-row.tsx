import { Input } from '@kiranamart/ui-web';
import { PackSizeCell } from '@/features/pricing/shared/components/pack-size-cell';
import { stockName } from '../../shared/lib/text';
import type { StockItem } from '../../types';

/** One product with the field for its level. */
export function LevelRow({
  item,
  text,
  problem,
  onChange
}: {
  item: StockItem;
  text: string;
  problem?: string;
  onChange: (text: string) => void;
}) {
  const id = `level-${item.id}`;
  return (
    <li className='flex flex-col gap-1.5 rounded-lg border p-2.5'>
      <div className='flex items-center justify-between gap-3'>
        <div className='flex min-w-0 flex-1 flex-col gap-1'>
          {item.pack_size && <PackSizeCell packSize={item.pack_size} />}
          <span className='text-muted-foreground text-xs'>
            {item.available.toLocaleString('en-IN')} available
          </span>
        </div>
        <Input
          id={id}
          aria-label={`Reorder at, ${stockName(item.pack_size)}`}
          aria-invalid={problem !== undefined || undefined}
          aria-describedby={problem ? `${id}-error` : undefined}
          className='w-20 shrink-0'
          inputMode='numeric'
          autoComplete='off'
          placeholder='Level'
          maxLength={5}
          value={text}
          onChange={(e) => onChange(e.target.value)}
        />
      </div>
      {problem && (
        <p id={`${id}-error`} role='alert' className='text-destructive text-right text-xs'>
          {problem}
        </p>
      )}
    </li>
  );
}
