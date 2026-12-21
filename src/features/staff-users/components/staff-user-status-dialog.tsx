'use client';

import { useState } from 'react';
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  FieldGroup,
  toast
} from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { ApiError } from '@/lib/api/api-error';
import { useAppForm } from '@/lib/form';
import { useDeactivateStaffUser } from '../api/use-deactivate-staff-user';
import { useReactivateStaffUser } from '../api/use-reactivate-staff-user';
import { deactivateSchema } from '../schemas/staff-user-status';
import type { StaffUser } from '../types';

/** IAM-W2.3 deactivate (reason required) or reactivate dialog, chosen by the user's status. */
export function StaffUserStatusDialog({
  user,
  open,
  onOpenChange
}: {
  user: StaffUser;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        {user.status === 'inactive' ? (
          <ReactivateBody user={user} close={() => onOpenChange(false)} />
        ) : (
          <DeactivateBody user={user} close={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

const problemText = (error: unknown) =>
  error instanceof ApiError
    ? { message: error.message, requestId: error.requestId }
    : { message: 'Something went wrong. Please try again.', requestId: undefined };

function DeactivateBody({ user, close }: { user: StaffUser; close: () => void }) {
  const deactivate = useDeactivateStaffUser(user.id);
  const [problem, setProblem] = useState<ReturnType<typeof problemText> | null>(null);
  const form = useAppForm({
    defaultValues: { reason: '' },
    validators: { onSubmit: deactivateSchema },
    onSubmit: async ({ value }) => {
      setProblem(null);
      try {
        await deactivate.mutateAsync(value);
      } catch (error) {
        setProblem(problemText(error));
        return;
      }
      toast.success(`${user.name} deactivated`);
      close();
    }
  });

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        void form.handleSubmit();
      }}
    >
      <DialogHeader>
        <DialogTitle>Deactivate {user.name}?</DialogTitle>
        <DialogDescription>
          They are signed out on all devices now and can&apos;t sign in until reactivated. Their
          history and audit log entries are kept.
        </DialogDescription>
      </DialogHeader>
      <FieldGroup className='my-4'>
        {problem && (
          <AuthBanner tone='error' requestId={problem.requestId}>
            {problem.message}
          </AuthBanner>
        )}
        <form.AppField
          name='reason'
          children={(field) => (
            <field.TextareaField
              label='Reason (saved in the audit log)'
              required
              maxLength={250}
              showCount
              placeholder='e.g. Left the company'
            />
          )}
        />
      </FieldGroup>
      <DialogFooter>
        <Button type='button' variant='outline' onClick={close}>
          Cancel
        </Button>
        <form.Subscribe selector={(state) => state.isSubmitting}>
          {(isSubmitting) => (
            <Button type='submit' variant='destructive' loading={isSubmitting}>
              {isSubmitting ? 'Deactivating…' : 'Deactivate'}
            </Button>
          )}
        </form.Subscribe>
      </DialogFooter>
    </form>
  );
}

function ReactivateBody({ user, close }: { user: StaffUser; close: () => void }) {
  const reactivate = useReactivateStaffUser(user.id);
  const [problem, setProblem] = useState<ReturnType<typeof problemText> | null>(null);

  const onConfirm = async () => {
    setProblem(null);
    try {
      await reactivate.mutateAsync();
    } catch (error) {
      setProblem(problemText(error));
      return;
    }
    toast.success(`${user.name} reactivated`);
    close();
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Reactivate {user.name}?</DialogTitle>
        <DialogDescription>
          The same roles and scope come back. If they never set a password, a new invite link is
          emailed.
        </DialogDescription>
      </DialogHeader>
      {problem && (
        <div className='my-4'>
          <AuthBanner tone='error' requestId={problem.requestId}>
            {problem.message}
          </AuthBanner>
        </div>
      )}
      <DialogFooter>
        <Button type='button' variant='outline' onClick={close}>
          Cancel
        </Button>
        <Button type='button' loading={reactivate.isPending} onClick={() => void onConfirm()}>
          {reactivate.isPending ? 'Reactivating…' : 'Reactivate'}
        </Button>
      </DialogFooter>
    </>
  );
}
