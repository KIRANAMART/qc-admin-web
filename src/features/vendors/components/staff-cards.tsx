import { formatDateTime } from '@/features/staff-users/lib/format';
import { formatPhone } from '@/features/vendor-applications/lib/format';
import { loginState } from '../lib/format';
import { ROLE_LABELS } from '../lib/labels';
import type { VendorPerson } from '../types';
import { LoginBadge } from './login-badge';

export function StaffCards({ people }: { people: VendorPerson[] }) {
  return (
    <ul className='flex flex-col gap-2' aria-label='Staff'>
      {people.map((person) => (
        <li key={person.id} className='flex flex-col gap-1 rounded-lg border p-3'>
          <span className='flex items-center justify-between gap-2'>
            <span className='text-sm font-semibold'>{person.name}</span>
            <LoginBadge state={loginState(person)} />
          </span>
          <span className='text-muted-foreground text-xs'>
            {ROLE_LABELS[person.role]} · {formatPhone(person.phone)}
          </span>
          <span className='text-muted-foreground text-xs'>
            Last sign-in: {person.last_login_at ? formatDateTime(person.last_login_at) : 'Never'}
          </span>
        </li>
      ))}
    </ul>
  );
}
