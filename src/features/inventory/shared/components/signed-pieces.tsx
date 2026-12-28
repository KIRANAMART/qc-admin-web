import { cn } from '@/lib/utils';
import { signed } from '../lib/text';

/** Red goes out, green comes in; the sign says it too. */
export const SignedPieces = ({ n, className }: { n: number; className?: string }) => (
  <strong
    className={cn(
      'font-medium tabular-nums',
      n < 0 ? 'text-destructive' : n > 0 && 'text-success',
      className
    )}
  >
    {signed(n)}
  </strong>
);
