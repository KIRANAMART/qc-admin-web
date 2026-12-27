'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { productsCount } from '@/features/catalog-masters/shared/lib/format';
import { importedProductsHref, IMPORT_PATH } from '@/features/products/lib/paths';
import { cn } from '@/lib/utils';
import { useCheckImport } from '../api/use-check-import';
import { useStartImport } from '../api/use-start-import';
import { isWorking } from '../lib/file-status';
import { hasStarted, isCheckTooOld, notStarted, toImport } from '../lib/import-state';
import { NEW_IMPORT_PATH } from '../lib/paths';
import type { ImportAbilities, ImportJob } from '../types';
import { StartDialog } from './start-dialog';
import { StopDialog } from './stop-dialog';

/** What can be done now. Who may only look can leave, and see the products. */
export function ImportButtons({ job, abilities }: { job: ImportJob; abilities: ImportAbilities }) {
  const [dialog, setDialog] = useState<'start' | 'stop' | null>(null);
  const check = useCheckImport(job);
  const goOn = useStartImport(job);
  const busy = check.isPending || goOn.isPending;
  const { status, counts } = job;
  const { canImport } = abilities;

  const working = isWorking(job);
  const checked = status === 'checked';
  const tooOld = isCheckTooOld(job);
  const canCheckAgain =
    canImport &&
    job.has_file &&
    !hasStarted(job) &&
    (tooOld || status === 'cancelled' || status === 'failed');
  const left = notStarted(counts);
  const canGoOn =
    canImport &&
    job.has_file &&
    hasStarted(job) &&
    left > 0 &&
    (status === 'stopped' || status === 'failed');

  return (
    <>
      <div className='flex flex-col gap-3 border-t pt-4 sm:flex-row sm:flex-wrap'>
        {canImport && checked && !tooOld && (
          <Button
            type='button'
            disabled={toImport(counts) === 0}
            onClick={() => setDialog('start')}
          >
            Import {productsCount(toImport(counts))}
          </Button>
        )}
        {canCheckAgain && (
          <Button
            type='button'
            loading={check.isPending}
            disabled={busy}
            onClick={() => check.mutate()}
          >
            Check again
          </Button>
        )}
        {canGoOn && (
          <Button
            type='button'
            loading={goOn.isPending}
            disabled={busy}
            onClick={() => goOn.mutate()}
          >
            Import the other {left.toLocaleString('en-IN')}
          </Button>
        )}
        {abilities.canViewProducts && !working && counts.saved > 0 && (
          <Link
            href={importedProductsHref(job.id)}
            className={cn(buttonVariants({ variant: canGoOn ? 'outline' : 'default' }))}
          >
            Show imported products
          </Link>
        )}
        {canImport && !working && (
          <Link href={NEW_IMPORT_PATH} className={cn(buttonVariants({ variant: 'outline' }))}>
            Choose another file
          </Link>
        )}
        {canImport && (working || checked) && (
          <Button type='button' variant='outline' disabled={busy} onClick={() => setDialog('stop')}>
            {status === 'running' ? 'Stop import' : 'Cancel import'}
          </Button>
        )}
        <Link href={IMPORT_PATH} className={cn(buttonVariants({ variant: 'ghost' }))}>
          Back to all files
        </Link>
      </div>
      {canImport && (
        <>
          {/* The job can go on while a question is open: then the question is gone too. */}
          <StartDialog
            open={dialog === 'start' && checked}
            job={job}
            onClose={() => setDialog(null)}
          />
          <StopDialog
            open={dialog === 'stop' && (working || checked)}
            job={job}
            onClose={() => setDialog(null)}
          />
        </>
      )}
    </>
  );
}
