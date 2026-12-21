'use client';

import Link from 'next/link';
import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  buttonVariants,
  toast
} from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ApiError } from '@/lib/api/api-error';
import { cn } from '@/lib/utils';
import { useDeleteRole } from '../api/use-delete-role';
import { usersWithRoleHref } from '../lib/paths';
import type { Role } from '../types';

/**
 * IAM-W3.1 delete: a plain confirm when nobody has the role; a "blocked" dialog with a link to
 * those staff users when it is in use (a role in use is never deleted).
 */
export function DeleteRoleDialog({
  role,
  onOpenChange
}: {
  role: Role | null;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={role !== null} onOpenChange={onOpenChange}>
      <DialogContent>
        {role &&
          (role.users_count > 0 ? (
            <Blocked role={role} close={() => onOpenChange(false)} />
          ) : (
            <Confirm role={role} close={() => onOpenChange(false)} />
          ))}
      </DialogContent>
    </Dialog>
  );
}

function Blocked({ role, close }: { role: Role; close: () => void }) {
  const n = role.users_count;
  const users = `${n} staff ${n === 1 ? 'user' : 'users'}`;
  return (
    <>
      <DialogHeader>
        <DialogTitle>Can&apos;t delete &quot;{role.name}&quot; yet</DialogTitle>
        <DialogDescription>
          {users} still {n === 1 ? 'has' : 'have'} this role. Give them another role first, then
          delete.
        </DialogDescription>
      </DialogHeader>
      <DialogFooter>
        <Button type='button' variant='outline' onClick={close}>
          Cancel
        </Button>
        <Link href={usersWithRoleHref(role.id)} className={cn(buttonVariants())}>
          View {users}
        </Link>
      </DialogFooter>
    </>
  );
}

function Confirm({ role, close }: { role: Role; close: () => void }) {
  const remove = useDeleteRole();
  const [problem, setProblem] = useState<{ message: string; requestId?: string } | null>(null);

  const onDelete = async () => {
    setProblem(null);
    try {
      await remove.mutateAsync(role.id);
    } catch (error) {
      setProblem(
        error instanceof ApiError
          ? { message: error.message, requestId: error.requestId }
          : { message: 'Something went wrong. Please try again.' }
      );
      return;
    }
    toast.success(`Role "${role.name}" deleted`);
    close();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Delete &quot;{role.name}&quot;?</DialogTitle>
        <DialogDescription>
          No staff have this role. It will be removed for good and the change is written to the
          audit log.
        </DialogDescription>
      </DialogHeader>
      {problem && (
        <div className='my-2'>
          <AuthBanner tone='error' requestId={problem.requestId}>
            {problem.message}
          </AuthBanner>
        </div>
      )}
      <DialogFooter>
        <Button type='button' variant='outline' onClick={close}>
          Cancel
        </Button>
        <Button
          type='button'
          variant='destructive'
          loading={remove.isPending}
          onClick={() => void onDelete()}
        >
          {remove.isPending ? 'Deleting…' : 'Delete role'}
        </Button>
      </DialogFooter>
    </>
  );
}
