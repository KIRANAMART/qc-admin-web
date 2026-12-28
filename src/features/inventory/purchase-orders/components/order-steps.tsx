import { cn } from '@/lib/utils';
import type { PurchaseOrderStatus } from '../../types';

const STEPS = [
  { status: 'draft', label: 'Draft' },
  { status: 'sent', label: 'Sent' },
  { status: 'partly_received', label: 'Partly received' },
  { status: 'closed', label: 'Closed' }
] as const;

/** The whole life of an order. A cancelled one left it, so nothing is shown. */
export function OrderSteps({ status }: { status: PurchaseOrderStatus }) {
  const now = STEPS.findIndex((step) => step.status === status);
  if (now < 0) return null;
  return (
    <ol aria-label='Steps of the order' className='flex flex-wrap gap-2'>
      {STEPS.map(({ status: step, label }, i) => (
        <li
          key={step}
          aria-current={i === now ? 'step' : undefined}
          className={cn(
            'text-muted-foreground rounded-full border px-3 py-1 text-sm',
            i < now && 'border-primary text-foreground',
            i === now && 'bg-primary text-primary-foreground border-primary font-medium'
          )}
        >
          {label}
        </li>
      ))}
    </ol>
  );
}
