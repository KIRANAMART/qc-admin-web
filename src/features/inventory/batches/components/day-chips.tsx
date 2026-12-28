import { Button } from '@kiranamart/ui-web';
import { DAY_CHOICES } from '../lib/url-state';

type Days = (typeof DAY_CHOICES)[number];

/** Counts days until the last day to sell, not until the best before date. */
export function DayChips({ value, onChange }: { value: Days; onChange: (days: Days) => void }) {
  return (
    <div
      role='group'
      aria-label='Last day to sell within'
      className='flex flex-wrap items-center gap-2 print:hidden'
    >
      <span className='text-sm font-medium max-md:w-full'>Last day to sell within</span>
      {DAY_CHOICES.map((days) => (
        <Button
          key={days}
          type='button'
          variant={days === value ? 'secondary' : 'outline'}
          aria-pressed={days === value}
          className='rounded-full max-md:h-11'
          onClick={() => onChange(days)}
        >
          {days} days
        </Button>
      ))}
    </div>
  );
}
