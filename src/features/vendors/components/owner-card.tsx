import { formatDateTime } from '@/features/staff-users/lib/format';
import { InfoCard } from '@/features/vendor-applications/components/info-card';
import { InfoList } from '@/features/vendor-applications/components/info-list';
import { formatPhone } from '@/features/vendor-applications/lib/format';
import { loginState } from '../lib/format';
import type { Vendor } from '../types';
import { LoginBadge } from './login-badge';

export function OwnerCard({ vendor: { owner } }: { vendor: Vendor }) {
  return (
    <InfoCard title='Owner'>
      {owner ? (
        <InfoList
          rows={[
            ['Name', owner.name],
            ['Mobile', formatPhone(owner.phone)],
            ['Email', owner.email],
            ['Login', <LoginBadge key='login' state={loginState(owner)} />],
            ['Last sign-in', owner.last_login_at ? formatDateTime(owner.last_login_at) : 'Never']
          ]}
        />
      ) : (
        <p className='text-muted-foreground text-sm'>This vendor has no owner login.</p>
      )}
    </InfoCard>
  );
}
