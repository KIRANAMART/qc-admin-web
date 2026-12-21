import type { ReactNode } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';

export type BannerTone = 'error' | 'warning' | 'info' | 'success';

// Token colours only (border + icon); the text stays foreground for contrast.
const TONES: Record<BannerTone, { className: string; icon: keyof typeof Icons }> = {
  error: { className: 'border-destructive [&>svg]:text-destructive', icon: 'alertCircle' },
  warning: { className: 'border-warning [&>svg]:text-warning', icon: 'warning' },
  info: { className: 'border-info [&>svg]:text-info', icon: 'info' },
  success: { className: 'border-success [&>svg]:text-success', icon: 'circleCheck' }
};

/** The coloured message box above the form (IAM-W1 error, warn, info and ok states). */
export function AuthBanner({
  tone,
  requestId,
  children
}: {
  tone: BannerTone;
  requestId?: string;
  children: ReactNode;
}) {
  const { className, icon } = TONES[tone];
  const Icon = Icons[icon];
  return (
    <Alert
      className={cn('bg-card', className)}
      role={tone === 'error' || tone === 'warning' ? 'alert' : 'status'}
    >
      <Icon aria-hidden='true' />
      <AlertDescription className='text-foreground'>
        {children}
        {requestId && <> Request id {requestId}.</>}
      </AlertDescription>
    </Alert>
  );
}
