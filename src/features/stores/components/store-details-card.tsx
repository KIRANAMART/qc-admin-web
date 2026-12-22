import { Card, CardContent, CardHeader, CardTitle } from '@kiranamart/ui-web';
import { formatDateTime } from '@/features/staff-users/lib/format';
import { addressLine, contactPhone } from '../lib/format';
import type { Store } from '../types';

/** Address, contact and partner. The backend masks phone and email for view-only staff. */
export function StoreDetailsCard({ store }: { store: Store }) {
  const rows: [label: string, value: string | null][] = [
    ['Address', addressLine(store)],
    ['Landmark', store.landmark],
    ['Contact', store.contact_name],
    ['Phone', contactPhone(store)],
    ['Email', store.contact_email],
    ['Partner', store.franchise_partner],
    [
      'Added',
      [formatDateTime(store.created_at), store.created_by && `by ${store.created_by}`]
        .filter(Boolean)
        .join(', ')
    ]
  ];
  return (
    <Card>
      <CardHeader>
        <CardTitle>Details</CardTitle>
      </CardHeader>
      <CardContent>
        <dl className='flex flex-col gap-2'>
          {rows.map(
            ([label, value]) =>
              value && (
                <div key={label} className='grid grid-cols-[5.5rem_1fr] gap-2 text-sm'>
                  <dt className='text-muted-foreground'>{label}</dt>
                  <dd className='break-words'>{value}</dd>
                </div>
              )
          )}
        </dl>
      </CardContent>
    </Card>
  );
}
