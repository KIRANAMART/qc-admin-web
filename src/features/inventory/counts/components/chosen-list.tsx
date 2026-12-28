import { Button } from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';

/** What was picked so far, each with a cross. */
export function ChosenList({
  label,
  items,
  disabled,
  onRemove
}: {
  label: string;
  items: { id: string; name: string }[];
  disabled: boolean;
  onRemove: (id: string) => void;
}) {
  if (items.length === 0) return null;
  return (
    <ul aria-label={label} className='flex flex-col divide-y rounded-lg border'>
      {items.map(({ id, name }) => (
        <li key={id} className='flex items-center justify-between gap-2 py-1 pr-1 pl-3 text-sm'>
          <span className='min-w-0 break-words'>{name}</span>
          <Button
            type='button'
            variant='ghost'
            size='icon'
            aria-label={`Remove ${name}`}
            disabled={disabled}
            onClick={() => onRemove(id)}
          >
            <Icons.close className='size-4' aria-hidden='true' />
          </Button>
        </li>
      ))}
    </ul>
  );
}
