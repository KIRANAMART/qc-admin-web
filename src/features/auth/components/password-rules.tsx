import { Icons } from '@/components/icons';
import { cn } from '@/lib/utils';
import { PASSWORD_RULES } from '../schemas/reset-password';

/**
 * Live checklist under the new password (IAM-W1.2b): grey until typing starts.
 * `showHistory` = false on the invite page: a new user has no old passwords (KAN-171).
 */
export function PasswordRules({
  value,
  showHistory = true
}: {
  value: string;
  showHistory?: boolean;
}) {
  const started = value.length > 0;
  return (
    <ul className='flex flex-col gap-1 text-sm' aria-label='Password rules'>
      {PASSWORD_RULES.map((rule) => {
        const ok = rule.test(value);
        const Icon = !started ? Icons.circle : ok ? Icons.check : Icons.close;
        return (
          <li
            key={rule.id}
            className={cn('flex items-center gap-2', !started && 'text-muted-foreground')}
          >
            <Icon
              className={cn(
                'size-4 shrink-0',
                started && (ok ? 'text-success' : 'text-destructive')
              )}
              aria-hidden='true'
            />
            <span>{rule.label}</span>
            <span className='sr-only'>{!started ? '' : ok ? '(done)' : '(missing)'}</span>
          </li>
        );
      })}
      {showHistory && (
        <li className='text-muted-foreground flex items-center gap-2'>
          <Icons.circle className='size-4 shrink-0' aria-hidden='true' />
          <span>Not one of your last 3 passwords</span>
        </li>
      )}
    </ul>
  );
}
