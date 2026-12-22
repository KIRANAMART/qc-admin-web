'use client';

import { useState } from 'react';
import {
  Button,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  toast
} from '@kiranamart/ui-web';
import { AuthBanner } from '@/features/auth/components/auth-banner';
import { useApproveApplication } from '../api/use-approve-application';
import { applicationName } from '../lib/application';
import type { Problem } from '../lib/problems';
import type { DecisionBodyProps } from './decision-dialog';

/** "Approve this vendor?": says exactly what will happen. No reason needed. */
export function ApproveBody({ application, onSaving, onDone, onProblem }: DecisionBodyProps) {
  const approve = useApproveApplication(application);
  const [problem, setProblem] = useState<Problem | null>(null);
  const name = applicationName(application);
  const { city } = application.business;
  const saving = approve.isPending;

  const onApprove = async () => {
    setProblem(null);
    onSaving(true);
    try {
      await approve.mutateAsync();
      toast.success(`${name} is now a vendor`);
      onDone();
    } catch (error) {
      setProblem(onProblem(error));
    } finally {
      onSaving(false);
    }
  };

  return (
    <>
      <DialogHeader>
        <DialogTitle>Approve this vendor?</DialogTitle>
        <DialogDescription>
          {name}
          {city.name && `, ${city.name}`}, will become a vendor.
        </DialogDescription>
      </DialogHeader>
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.message}
        </AuthBanner>
      )}
      <ul className='flex list-disc flex-col gap-1 pl-5'>
        <li>The vendor and one owner login are created.</li>
        <li>
          {application.owner.name ?? 'The owner'} gets an SMS and email with a link to set a
          password, valid 48 hours.
        </li>
        <li>Nothing is on sale until they add a location and products.</li>
      </ul>
      <DialogFooter>
        <Button variant='outline' disabled={saving} onClick={onDone}>
          Cancel
        </Button>
        <Button loading={saving} onClick={() => void onApprove()}>
          {saving ? 'Approving…' : 'Approve vendor'}
        </Button>
      </DialogFooter>
    </>
  );
}
