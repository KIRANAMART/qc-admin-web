'use client';

import { useState } from 'react';
import { Dialog, DialogContent } from '@kiranamart/ui-web';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { isOutdated, toProblem, type Problem } from '../lib/problems';
import type { Decision, VendorApplication } from '../types';
import { ApproveBody } from './approve-body';
import { RejectBody } from './reject-body';
import { RequestChangesBody } from './request-changes-body';

/** Props of the three dialog bodies. */
export interface DecisionBodyProps {
  application: VendorApplication;
  /** Locks the dialog while the request runs. */
  onSaving: (saving: boolean) => void;
  onDone: () => void;
  /** Returns what the dialog should show, or null when the error is dealt with. */
  onProblem: (error: unknown) => Problem | null;
}

const BODIES = {
  approve: ApproveBody,
  'request-changes': RequestChangesBody,
  reject: RejectBody
};

const FAILED: Record<Decision, string> = {
  approve: "Couldn't approve the vendor. Try again.",
  'request-changes': "Couldn't send the request. Try again.",
  reject: "Couldn't reject the application. Try again."
};

/** VND-W1.2: every decision asks first. */
export function DecisionDialog({
  application,
  decision,
  open,
  onOpenChange,
  onOutdated
}: {
  application: VendorApplication;
  decision: Decision;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Someone else was first, or the vendor sent it again: the page must be reloaded. */
  onOutdated: (message: string) => void;
}) {
  const [saving, setSaving] = useState(false);

  const onProblem = (error: unknown): Problem | null => {
    if (error instanceof ApiError && error.status === 401) {
      // Renews the session or signs out, like every other write.
      void handleApiError(error, undefined, 'mutation');
      return null;
    }
    if (isOutdated(error)) {
      onOutdated(error.message);
      onOpenChange(false);
      return null;
    }
    return toProblem(error, FAILED[decision]);
  };

  const Body = BODIES[decision];
  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg'>
        <Body
          application={application}
          onSaving={setSaving}
          onDone={() => onOpenChange(false)}
          onProblem={onProblem}
        />
      </DialogContent>
    </Dialog>
  );
}
