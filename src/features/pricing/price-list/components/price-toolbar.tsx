import { Button } from '@kiranamart/ui-web';

/** What can be done with the ticked prices of this page. For more than one page there is the file. */
export function PriceToolbar({
  count,
  onBackToRule,
  onCopy,
  onClear
}: {
  count: number;
  onBackToRule: () => void;
  onCopy: () => void;
  onClear: () => void;
}) {
  return (
    <div
      role='toolbar'
      aria-label='Selected prices'
      className='bg-muted flex flex-wrap items-center gap-2 rounded-lg border px-3 py-2'
    >
      <strong className='text-sm max-md:w-full md:mr-2'>{count} selected</strong>
      <Button type='button' variant='outline' size='sm' onClick={onBackToRule}>
        Back to the rule
      </Button>
      <Button type='button' variant='outline' size='sm' onClick={onCopy}>
        Copy to other stores
      </Button>
      <Button type='button' variant='ghost' size='sm' onClick={onClear}>
        Clear
      </Button>
    </div>
  );
}
