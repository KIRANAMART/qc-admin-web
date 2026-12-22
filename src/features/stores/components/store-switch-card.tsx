'use client';

import { useState } from 'react';
import { Switch } from '@/components/ui/switch';
import { useStoreTimings } from '../api/use-store-timings';
import { switchText } from '../lib/opening-text';
import type { Store, StoreAbilities, SwitchAction } from '../types';
import { StoreSwitchDialog } from './store-switch-dialog';

/** STR-W2.3: whether the store takes orders, and the switch. The switch always asks first. */
export function StoreSwitchCard({ store, abilities }: { store: Store; abilities: StoreAbilities }) {
  const timings = useStoreTimings(store.id, abilities.canViewTimings && store.setup.timings);
  const [action, setAction] = useState<SwitchAction>('close');
  const [dialogOpen, setDialogOpen] = useState(false);
  const { title, text } = switchText(store, timings.data?.now);
  const isOpen = store.status === 'open';

  return (
    <section
      aria-label='Open or close'
      className='bg-muted/50 flex items-center justify-between gap-4 rounded-xl border p-4'
    >
      <div className='flex flex-col gap-0.5'>
        <h2 className='font-semibold'>{title}</h2>
        <p className='text-muted-foreground text-sm'>{text}</p>
      </div>
      {abilities.canSwitch && (
        <>
          <Switch
            aria-label='Taking orders'
            checked={isOpen}
            disabled={!isOpen && !store.can_open}
            // Never moves by itself: it shows the store, and the dialog changes the store.
            onCheckedChange={() => {
              setAction(isOpen ? 'close' : 'open');
              setDialogOpen(true);
            }}
          />
          <StoreSwitchDialog
            store={store}
            action={action}
            open={dialogOpen}
            onOpenChange={setDialogOpen}
          />
        </>
      )}
    </section>
  );
}
