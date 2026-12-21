'use client';

import { useRouter } from 'next/navigation';
import {
  Button,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@kiranamart/ui-web';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Icons } from '@/components/icons';
import type { SessionUser } from '@/lib/auth/types';
import { useLogout } from '../api/use-logout';
import { useSession } from '../hooks/use-session';

export function initials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    parts.length > 1 ? parts[0]![0]! + parts.at(-1)![0]! : (parts[0] ?? '?').slice(0, 2);
  return letters.toUpperCase();
}

export function roleLine(user: SessionUser): string {
  const role =
    user.roleLabel ?? user.role.charAt(0).toUpperCase() + user.role.slice(1).split('_').join(' ');
  return user.scopeLabel ? `${role} · ${user.scopeLabel}` : role;
}

/**
 * Header user menu (IAM-W1.3): name, email, role and scope; My profile, Change password,
 * Sign out. Sign out has no confirm dialog and always ends on /logged-out.
 */
export function UserMenu() {
  const router = useRouter();
  const { user } = useSession();
  const { logout, isPending } = useLogout();

  if (!user) return null;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button variant='ghost' size='sm' className='gap-2 px-1.5' aria-label='Account menu' />
        }
      >
        <Avatar className='size-7'>
          <AvatarFallback className='text-xs'>{initials(user.name)}</AvatarFallback>
        </Avatar>
        <span className='hidden max-w-32 truncate text-sm md:inline'>
          {user.name.split(' ')[0]}
        </span>
        <Icons.chevronDown className='text-muted-foreground hidden size-4 md:inline' />
      </DropdownMenuTrigger>
      <DropdownMenuContent align='end' className='w-64'>
        <DropdownMenuGroup>
          <DropdownMenuLabel className='flex flex-col gap-0.5'>
            <span className='truncate text-sm font-medium'>{user.name}</span>
            <span className='text-muted-foreground truncate text-xs font-normal'>{user.email}</span>
            <span className='text-muted-foreground truncate text-xs font-normal'>
              {roleLine(user)}
            </span>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem onClick={() => router.push('/dashboard/account')}>
            <Icons.profile />
            My profile
          </DropdownMenuItem>
          {/* The change-password form comes with the staff users section (IAM-F2). */}
          <DropdownMenuItem onClick={() => router.push('/dashboard/account')}>
            <Icons.lock />
            Change password
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem disabled={isPending} onClick={() => void logout()}>
          <Icons.logout />
          {isPending ? 'Signing out…' : 'Sign out'}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
