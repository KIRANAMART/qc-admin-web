'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Dialog, DialogContent, toast } from '@kiranamart/ui-web';
import { toProblem, type Problem } from '@/features/vendor-applications/lib/problems';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { vendorKeys } from '../api/keys';
import type { SwitchableVendor, VendorSwitch } from '../types';
import { ReactivateBody } from './reactivate-body';
import { SuspendBody } from './suspend-body';

/** Props of both dialog bodies. */
export interface SwitchBodyProps {
  vendor: SwitchableVendor;
  /** Locks the dialog while the request runs. */
  onSaving: (saving: boolean) => void;
  onDone: () => void;
  /** Returns what the dialog should show, or null when the error is dealt with. */
  onProblem: (error: unknown) => Problem | null;
}

/** Someone else was first ("Ravi Kumar already suspended this vendor."). */
const ALREADY_DONE = new Set(['VENDOR_ALREADY_SUSPENDED', 'VENDOR_NOT_SUSPENDED']);

/** VND-W2.2: suspending asks for a reason, reactivating asks once. Used by the list and the page. */
export function VendorSwitchDialog({
  vendor,
  action,
  open,
  onOpenChange
}: {
  vendor: SwitchableVendor;
  action: VendorSwitch;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);

  const onProblem = (error: unknown): Problem | null => {
    if (error instanceof ApiError && error.status === 401) {
      // Renews the session or signs out, like every other write.
      void handleApiError(error, undefined, 'mutation');
      return null;
    }
    if (error instanceof ApiError && ALREADY_DONE.has(error.code)) {
      toast.error(error.message);
      void queryClient.invalidateQueries({ queryKey: vendorKeys.detail(vendor.id) });
      void queryClient.invalidateQueries({ queryKey: vendorKeys.lists });
      onOpenChange(false);
      return null;
    }
    return toProblem(error, `Couldn't ${action} the vendor. Nothing has changed, try again.`);
  };

  const Body = action === 'suspend' ? SuspendBody : ReactivateBody;
  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent className='max-h-[calc(100dvh-2rem)] overflow-y-auto sm:max-w-lg'>
        <Body
          vendor={vendor}
          onSaving={setSaving}
          onDone={() => onOpenChange(false)}
          onProblem={onProblem}
        />
      </DialogContent>
    </Dialog>
  );
}
