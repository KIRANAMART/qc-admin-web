import { changeKind, fieldLabel, formatValue, type ChangeKind } from '../lib/format';
import type { FieldChange } from '../types';

const TITLES: Record<Exclude<ChangeKind, 'none'>, string> = {
  created: 'Values when created',
  removed: 'Values before removal',
  updated: 'Changes'
};

/**
 * IAM-W4.2 Changes table: only changed fields. Created shows After only, deleted Before only.
 * Below 640 px each field is a card with Before above After.
 */
export function AuditChanges({
  changes,
  reason
}: {
  changes: Record<string, FieldChange>;
  reason: string | null;
}) {
  const kind = changeKind(changes);
  const rows = Object.entries(changes);

  if (kind === 'none') {
    return (
      <section className='flex flex-col gap-2'>
        <h3 className='text-sm font-semibold'>Details</h3>
        <p className='text-muted-foreground text-sm'>
          {reason ? `Reason: ${reason}` : 'No field changes are recorded for this event.'}
        </p>
      </section>
    );
  }

  const showBefore = kind !== 'created';
  const showAfter = kind !== 'removed';

  return (
    <section className='flex flex-col gap-2'>
      <div className='flex items-baseline justify-between gap-2'>
        <h3 className='text-sm font-semibold'>{TITLES[kind]}</h3>
        <span className='text-muted-foreground text-xs'>
          {rows.length} {rows.length === 1 ? 'field' : 'fields'}
        </span>
      </div>
      <table className='hidden w-full border-collapse overflow-hidden rounded-md border text-sm sm:table'>
        <thead className='bg-muted/50 text-muted-foreground text-left'>
          <tr>
            <th scope='col' className='w-[28%] px-2 py-1.5 font-medium'>
              Field
            </th>
            {showBefore && (
              <th scope='col' className='px-2 py-1.5 font-medium'>
                Before
              </th>
            )}
            {showAfter && (
              <th scope='col' className='px-2 py-1.5 font-medium'>
                After
              </th>
            )}
          </tr>
        </thead>
        <tbody>
          {rows.map(([field, change]) => (
            <tr key={field} className='border-t align-top'>
              <th scope='row' className='px-2 py-1.5 text-left font-medium'>
                {fieldLabel(field)}
              </th>
              {showBefore && (
                <td className='text-muted-foreground px-2 py-1.5 wrap-anywhere'>
                  {formatValue(change.from, field)}
                </td>
              )}
              {showAfter && (
                <td className='px-2 py-1.5 wrap-anywhere'>{formatValue(change.to, field)}</td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <ul className='flex flex-col gap-2 sm:hidden'>
        {rows.map(([field, change]) => (
          <li key={field} className='flex flex-col gap-0.5 rounded-md border p-2 text-sm'>
            <span className='font-medium'>{fieldLabel(field)}</span>
            {showBefore && (
              <span className='text-muted-foreground'>
                Before: {formatValue(change.from, field)}
              </span>
            )}
            {showAfter && <span>After: {formatValue(change.to, field)}</span>}
          </li>
        ))}
      </ul>
      {reason && <p className='text-muted-foreground text-sm'>Reason: {reason}</p>}
    </section>
  );
}
