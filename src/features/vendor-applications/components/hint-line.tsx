import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import type { CompareHint } from '../lib/compare';

/** A green tick or an amber warning with its text. */
export function HintLine({ hint, className }: { hint: CompareHint; className?: string }) {
  const ok = hint.tone === 'ok';
  const Icon = ok ? Icons.check : Icons.warning;
  return (
    <span className={cn('flex items-start gap-1.5 text-sm', className)}>
      <Icon
        role='img'
        aria-label={ok ? 'Fine' : 'Look closer'}
        className={cn('mt-0.5 size-4 shrink-0', ok ? 'text-success' : 'text-warning')}
      />
      {hint.text}
    </span>
  );
}
