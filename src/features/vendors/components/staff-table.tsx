import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@kiranamart/ui-web';
import { formatDateTime } from '@/features/staff-users/lib/format';
import { formatPhone } from '@/features/vendor-applications/lib/format';
import { loginState } from '../lib/format';
import { ROLE_LABELS } from '../lib/labels';
import type { VendorPerson } from '../types';
import { LoginBadge } from './login-badge';

export function StaffTable({ people }: { people: VendorPerson[] }) {
  return (
    <div className='overflow-hidden rounded-lg border'>
      <Table aria-label='Staff'>
        <TableHeader className='bg-muted'>
          <TableRow>
            <TableHead>Name</TableHead>
            <TableHead>Role</TableHead>
            <TableHead>Mobile</TableHead>
            <TableHead>Login</TableHead>
            <TableHead>Last sign-in</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {people.map((person) => (
            <TableRow key={person.id}>
              <TableCell className='font-medium'>{person.name}</TableCell>
              <TableCell>{ROLE_LABELS[person.role]}</TableCell>
              <TableCell>{formatPhone(person.phone)}</TableCell>
              <TableCell>
                <LoginBadge state={loginState(person)} />
              </TableCell>
              <TableCell>
                {person.last_login_at ? formatDateTime(person.last_login_at) : 'Never'}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
}
