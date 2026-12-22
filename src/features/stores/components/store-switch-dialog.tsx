'use client';

import { useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Dialog, DialogContent, toast } from '@kiranamart/ui-web';
import { ApiError } from '@/lib/api/api-error';
import { handleApiError } from '@/lib/api/handle-api-error';
import { storeKeys } from '../api/keys';
import type { SwitchableStore, SwitchAction } from '../types';
import { CloseStoreBody } from './close-store-body';
import { OpenStoreBody } from './open-store-body';

export interface SwitchProblem {
  message: string;
  requestId?: string;
}

/** Props of both dialog bodies. */
export interface SwitchBodyProps {
  store: SwitchableStore;
  /** Locks the dialog while the request runs. */
  onSaving: (saving: boolean) => void;
  onDone: () => void;
  /** Returns what the dialog should show, or null when the error is dealt with. */
  onProblem: (error: unknown) => SwitchProblem | null;
}

/** STR-W2.3: closing asks for a reason, opening asks once. Used by the list and the store page. */
export function StoreSwitchDialog({
  store,
  action,
  open,
  onOpenChange
}: {
  store: SwitchableStore;
  action: SwitchAction;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const [saving, setSaving] = useState(false);

  const reload = () => {
    void queryClient.invalidateQueries({ queryKey: storeKeys.store(store.id) });
    void queryClient.invalidateQueries({ queryKey: storeKeys.lists });
  };

  const onProblem = (error: unknown): SwitchProblem | null => {
    const failed = `Couldn't ${action} the store.`;
    if (!(error instanceof ApiError)) return { message: failed };
    if (error.status === 401) {
      // Renews the session or signs out, like every other write.
      void handleApiError(error, undefined, 'mutation');
      return null;
    }
    if (error.code === 'STORE_ALREADY_OPEN' || error.code === 'STORE_ALREADY_CLOSED') {
      // Someone else was first ("Ravi Kumar already closed this store."): show the new state.
      toast.error(error.message);
      reload();
      onOpenChange(false);
      return null;
    }
    if (error.status === 409) reload();
    return { message: error.isRetryable ? failed : error.message, requestId: error.requestId };
  };

  const Body = action === 'close' ? CloseStoreBody : OpenStoreBody;
  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent>
        <Body
          store={store}
          onSaving={setSaving}
          onDone={() => onOpenChange(false)}
          onProblem={onProblem}
        />
      </DialogContent>
    </Dialog>
  );
}
