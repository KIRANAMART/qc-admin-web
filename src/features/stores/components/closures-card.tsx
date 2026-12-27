'use client';

import { useState } from 'react';
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  toast
} from '@kiranamart/ui-web';
import { Icons } from '@/components/icons';
import { useRemoveClosure } from '../api/use-remove-closure';
import { closureLength, daysText, isRunning, removeText } from '../lib/timings-text';
import { hoursToInput } from '../schemas/opening-hours';
import type { StoreClosure, StoreTimings } from '../types';
import { ClosureDialog } from './closure-dialog';
import { ConfirmDialog } from './confirm-dialog';

/** Running and planned closures. Each one is saved on its own, separate from the hours. */
export function ClosuresCard({
  storeId,
  timings,
  canEdit
}: {
  storeId: string;
  timings: StoreTimings;
  canEdit: boolean;
}) {
  const { closures } = timings;
  /** The open form: a closure to edit, or 'new'. */
  const [editing, setEditing] = useState<StoreClosure | 'new' | null>(null);
  const [removing, setRemoving] = useState<StoreClosure | null>(null);
  const remove = useRemoveClosure(storeId);

  const onRemove = (closure: StoreClosure) =>
    remove.mutate(closure.id, {
      onSuccess: () => toast.success(`${closure.name} removed`),
      onSettled: () => setRemoving(null)
    });

  return (
    <Card>
      <CardHeader>
        <CardTitle>Holiday closures</CardTitle>
      </CardHeader>
      <CardContent className='flex flex-col gap-3'>
        <p className='text-muted-foreground text-sm'>Whole days when this store takes no orders.</p>
        {closures.length === 0 ? (
          <p className='text-sm'>
            No closures planned.{canEdit && ' Add festivals, stock audits or repair days here.'}
          </p>
        ) : (
          <ul aria-label='Holiday closures' className='divide-y border-y'>
            {closures.map((closure) => (
              <li
                key={closure.id}
                className='flex items-center justify-between gap-2 py-2.5 text-sm'
              >
                <div className='min-w-0'>
                  <p className='font-medium break-words'>{closure.name}</p>
                  <p>{daysText(closure)}</p>
                  <p className='text-muted-foreground text-xs'>{closureLength(closure)}</p>
                </div>
                {canEdit && (
                  <DropdownMenu>
                    <DropdownMenuTrigger
                      render={
                        <Button
                          variant='outline'
                          size='icon'
                          aria-label={`Actions for ${closure.name}`}
                        />
                      }
                    >
                      <Icons.moreHorizontal className='size-4' aria-hidden='true' />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align='end'>
                      <DropdownMenuItem onClick={() => setEditing(closure)}>Edit</DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setRemoving(closure)}>
                        {isRunning(closure) ? 'End now' : 'Remove'}
                      </DropdownMenuItem>
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
              </li>
            ))}
          </ul>
        )}
        {canEdit && (
          <div>
            <Button variant='outline' onClick={() => setEditing('new')}>
              <Icons.add className='size-4' aria-hidden='true' />
              Add closure
            </Button>
          </div>
        )}
      </CardContent>

      {editing && (
        <ClosureDialog
          storeId={storeId}
          timings={timings}
          closure={editing === 'new' ? null : editing}
          onClose={() => setEditing(null)}
        />
      )}
      {removing && (
        <ConfirmDialog
          open
          title={isRunning(removing) ? `End ${removing.name} now?` : `Remove ${removing.name}?`}
          confirmLabel={isRunning(removing) ? 'End closure' : 'Remove closure'}
          destructive
          saving={remove.isPending}
          onConfirm={() => onRemove(removing)}
          onCancel={() => setRemoving(null)}
        >
          {removeText(removing, timings.hours && hoursToInput(timings.hours).days)}
        </ConfirmDialog>
      )}
    </Card>
  );
}
