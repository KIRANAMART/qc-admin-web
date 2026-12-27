import { hoursText } from '../lib/timings-text';
import { hoursToInput, WEEKDAYS } from '../schemas/opening-hours';
import type { StoreTimings } from '../types';

/** The hours as plain text, for staff who can't change them. */
export function OpeningHoursList({ hours }: { hours: StoreTimings['hours'] }) {
  if (!hours) return <p className='text-muted-foreground text-sm'>No hours yet.</p>;
  const { days } = hoursToInput(hours);
  return (
    <dl className='divide-y text-sm'>
      {WEEKDAYS.map((name, i) => (
        <div key={name} className='grid grid-cols-[7rem_1fr] py-2.5'>
          <dt className='font-medium'>{name}</dt>
          <dd>{hoursText(days[i]!)}</dd>
        </div>
      ))}
    </dl>
  );
}
