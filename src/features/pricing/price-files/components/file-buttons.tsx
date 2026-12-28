'use client';

import Link from 'next/link';
import { useState } from 'react';
import { Button, buttonVariants } from '@kiranamart/ui-web';
import { cn } from '@/lib/utils';
import { fileChangesHref, NEW_PRICE_FILE_PATH, PRICE_FILES_PATH } from '../../shared/lib/paths';
import type { PriceFile, PricingAbilities } from '../../types';
import { useCheckPriceFile } from '../api/use-check-price-file';
import { useStartPriceFile } from '../api/use-start-price-file';
import { countsOf, hasStarted, isCheckTooOld, isWorking, pricesCount } from '../lib/file-state';
import { SaveDialog } from './save-dialog';
import { StopDialog } from './stop-dialog';

/** What can be done with the file now. */
export function FileButtons({ file, abilities }: { file: PriceFile; abilities: PricingAbilities }) {
  const [dialog, setDialog] = useState<'save' | 'stop' | null>(null);
  const check = useCheckPriceFile(file);
  const goOn = useStartPriceFile(file);
  const { status } = file;
  const { change, saved } = countsOf(file);
  const started = hasStarted(file);
  const working = isWorking(file);
  const checked = status === 'checked';
  const tooOld = isCheckTooOld(file);
  const broken = status === 'stopped' || status === 'failed';
  const canCheck =
    file.has_file && !started && (tooOld || status === 'cancelled' || status === 'failed');
  const canGoOn = file.has_file && started && broken && change > 0;
  const busy = check.isPending || goOn.isPending;
  const outline = cn(buttonVariants({ variant: 'outline' }));

  return (
    <>
      <div className='flex flex-col gap-3 border-t pt-4 sm:flex-row sm:flex-wrap'>
        {checked && !tooOld && (
          <Button type='button' disabled={change === 0} onClick={() => setDialog('save')}>
            Save {pricesCount(change)}
          </Button>
        )}
        {canCheck && (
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
            onClick={() => goOn.mutate(true)}
          >
            Save the other {change.toLocaleString('en-IN')}
          </Button>
        )}
        {!working && saved > 0 && abilities.canViewHistory && (
          <Link href={fileChangesHref} className={canGoOn ? outline : cn(buttonVariants())}>
            Show in price history
          </Link>
        )}
        {!working && (
          <Link href={NEW_PRICE_FILE_PATH} className={outline}>
            Choose another file
          </Link>
        )}
        {(working || checked) && (
          <Button type='button' variant='outline' disabled={busy} onClick={() => setDialog('stop')}>
            {status === 'running' ? 'Stop' : 'Cancel file'}
          </Button>
        )}
        <Link href={PRICE_FILES_PATH} className={cn(buttonVariants({ variant: 'ghost' }))}>
          Back to price files
        </Link>
      </div>
      {/* The worker can go on while a question is open: then the question is gone too. */}
      {dialog === 'save' && checked && <SaveDialog file={file} onClose={() => setDialog(null)} />}
      {dialog === 'stop' && (working || checked) && (
        <StopDialog file={file} onClose={() => setDialog(null)} />
      )}
    </>
  );
}
