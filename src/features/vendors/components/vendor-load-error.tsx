import { LoadError } from '@/features/staff-users/components/load-error';
import { BackToVendors } from './back-to-vendors';

export function VendorLoadError({ error, onRetry }: { error: unknown; onRetry: () => void }) {
  return (
    <div className='flex flex-col items-start gap-3'>
      <LoadError what='this vendor' error={error} onRetry={onRetry} />
      <BackToVendors />
    </div>
  );
}
