import Link from 'next/link';
import { buttonVariants, cn } from '@kiranamart/ui-web';
import { AuthBanner, type BannerTone } from './auth-banner';
import { AuthHeading } from './auth-heading';

/** One message and one button: session expired / signed out pages (IAM-W1.3). */
export function AuthStatusCard({
  title,
  subtitle,
  tone,
  message,
  action
}: {
  title: string;
  subtitle?: string;
  tone: BannerTone;
  message: string;
  action: { label: string; href: string };
}) {
  return (
    <div className='flex flex-col gap-6'>
      <AuthHeading title={title} subtitle={subtitle} />
      <AuthBanner tone={tone}>{message}</AuthBanner>
      <Link href={action.href} className={cn(buttonVariants({ size: 'lg' }), 'w-full')}>
        {action.label}
      </Link>
    </div>
  );
}
