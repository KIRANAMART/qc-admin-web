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
import { useOpenStore } from '../api/use-open-store';
import { useStore } from '../api/use-store';
import { useStoreTimings } from '../api/use-store-timings';
import { openDialogText } from '../lib/opening-text';
import type { SwitchBodyProps, SwitchProblem } from './store-switch-dialog';

/** "Open Indiranagar?": one confirmation, no reason. */
export function OpenStoreBody({ store, onSaving, onDone, onProblem }: SwitchBodyProps) {
  const openStore = useOpenStore(store.id);
  const city = useStore(store.id).data?.city;
  // The switch needs stores.timings.edit, and any action includes view (IAM-B3).
  const timings = useStoreTimings(store.id, true).data;
  const [problem, setProblem] = useState<SwitchProblem | null>(null);

  const onConfirm = async () => {
    setProblem(null);
    onSaving(true);
    try {
      await openStore.mutateAsync();
      toast.success(`${store.name} is open`);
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
        <DialogTitle>Open {store.name}?</DialogTitle>
        <DialogDescription>
          {city && city.status !== 'live'
            ? `${city.name} is still Coming soon. Customers can order once the city is live.`
            : openDialogText(timings?.now)}
        </DialogDescription>
      </DialogHeader>
      {problem && (
        <AuthBanner tone='error' requestId={problem.requestId}>
          {problem.message}
        </AuthBanner>
      )}
      <DialogFooter>
        <Button type='button' variant='outline' disabled={openStore.isPending} onClick={onDone}>
          Cancel
        </Button>
        <Button type='button' loading={openStore.isPending} onClick={() => void onConfirm()}>
          {openStore.isPending ? 'Opening…' : 'Open store'}
        </Button>
      </DialogFooter>
    </>
  );
}
